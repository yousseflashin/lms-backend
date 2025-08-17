const path = require('path');
const fs = require('fs').promises;
const fsSync = require('fs');
const ffmpeg = require('fluent-ffmpeg');
const { ensureDir, getVideoHlsFolder } = require('../../utils/storageCreation');
const logger = require('../../configs/logger');
const prisma = require('../../configs/prismaClient'); // <-- Prisma client

// ------- Renditions -------
const RENDITIONS = [
  { name: '360p',  width: 640,  height: 360,  vb: '800k',  ab: '64k'  },
  { name: '480p',  width: 854,  height: 480,  vb: '1400k', ab: '96k'  },
  { name: '720p',  width: 1280, height: 720,  vb: '3000k', ab: '128k' },
  { name: '1080p', width: 1920, height: 1080, vb: '5000k', ab: '192k' },
];

const HLS_SEG_TIME = 10; // seconds
const LOCK_NAME = 'encode.lock';
const PLAYLIST_NAME = 'index.m3u8';
const SEGMENT_BASENAME = 'seg_%03d.ts';

// Force even numbers for libx264
const makeEven = n => (n % 2 === 0 ? n : n - 1);
const normalizeDims = r => ({ ...r, width: makeEven(r.width), height: makeEven(r.height) });

// ------- FFprobe helpers -------
function ffprobeDuration(inputPath) {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(inputPath, (err, data) => {
      if (err) return reject(err);
      const streams = data.streams || [];
      const fmt = data.format || {};
      let dur = Number(fmt.duration);
      if (!Number.isFinite(dur)) {
        const v = streams.find(s => s.codec_type === 'video');
        dur = v && Number.isFinite(Number(v.duration)) ? Number(v.duration) : NaN;
      }
      if (!Number.isFinite(dur)) return reject(new Error('Unable to read media duration via ffprobe'));
      resolve(dur);
    });
  });
}

// ------- Playlist helpers -------
function parsePlaylist(content) {
  const hasEndlist = content.includes('#EXT-X-ENDLIST');
  const durations = [...content.matchAll(/#EXTINF:([\d.]+)/g)].map(m => parseFloat(m[1])).filter(Number.isFinite);
  const elapsed = durations.reduce((a, b) => a + b, 0);
  const segmentUris = [...content.matchAll(/^(?!#).*\.ts\s*$/gmi)].map(m => m[0].trim());
  return { hasEndlist, elapsed, segmentUris };
}

function scanSegments(dir) {
  return fsSync.readdirSync(dir).filter(f => f.endsWith('.ts')).sort();
}

function lastSegmentIndex(segments) {
  if (segments.length === 0) return -1;
  const m = segments[segments.length - 1].match(/seg_(\d+)\.ts$/);
  return m ? parseInt(m[1], 10) : segments.length - 1;
}

// Is rendition complete = playlist exists + ENDLIST present + every referenced segment exists
function isRenditionComplete(renditionDir) {
  const playlistPath = path.join(renditionDir, PLAYLIST_NAME);
  if (!fsSync.existsSync(playlistPath)) return false;
  const content = fsSync.readFileSync(playlistPath, 'utf8');
  const { hasEndlist, segmentUris } = parsePlaylist(content);
  if (!hasEndlist) return false;
  for (const uri of segmentUris) {
    const p = path.join(renditionDir, uri);
    if (!fsSync.existsSync(p)) return false;
  }
  return segmentUris.length > 0;
}

// Safe remove ENDLIST before appending
async function stripEndlistIfPresent(playlistPath) {
  if (!fsSync.existsSync(playlistPath)) return;
  const content = await fs.readFile(playlistPath, 'utf8');
  if (content.includes('#EXT-X-ENDLIST')) {
    await fs.writeFile(playlistPath, content.replace(/#EXT-X-ENDLIST\s*/g, ''));
  }
}

// ------- Lock helpers (avoid concurrent encodes of same rendition) -------
function lockPath(dir) { return path.join(dir, LOCK_NAME); }

async function acquireLock(dir) {
  await ensureDir(dir);
  const lp = lockPath(dir);
  if (fsSync.existsSync(lp)) {
    try {
      const stat = await fs.stat(lp);
      const ageMs = Date.now() - stat.mtimeMs;
      if (ageMs < 6 * 60 * 60 * 1000) {
        logger.warn(`Lock present for ${dir}, skipping start (age ${Math.round(ageMs/1000)}s).`);
        return false;
      }
      logger.warn(`Stale lock detected for ${dir}, removing and continuing.`);
      await fs.unlink(lp);
    } catch { /* ignore */ }
  }
  await fs.writeFile(lp, String(process.pid));
  return true;
}

async function releaseLock(dir) {
  const lp = lockPath(dir);
  if (fsSync.existsSync(lp)) {
    try { await fs.unlink(lp); } catch { /* ignore */ }
  }
}

// ------- Master playlist -------
async function writeMasterPlaylist(outDir, renditions) {
  const masterPlaylist = path.join(outDir, 'master.m3u8');
  const lines = ['#EXTM3U'];
  for (const r of renditions) {
    lines.push(`#EXT-X-STREAM-INF:BANDWIDTH=${getBandwidth(r.vb)},RESOLUTION=${r.width}x${r.height}`);
    lines.push(`${r.name}/${PLAYLIST_NAME}`);
  }
  await fs.writeFile(masterPlaylist, lines.join('\n') + '\n');
}

function getBandwidth(bitRateStr) {
  return parseInt(String(bitRateStr).replace(/[^\d]/g, ''), 10) * 1000;
}

// ------- DB helpers -------
async function markLectureReady(lectureId, masterUrl, durationSec) {
  try {
    await prisma.lecture.update({
      where: { id: lectureId },
      data: {
        videoProcessState: 'ready',
        durationSec: Math.round(durationSec),
      },
    });
    logger.info(`[DB] Lecture ${lectureId} marked ready.`);
  } catch (e) {
    logger.error(`[DB] Failed to update Lecture ${lectureId}: ${e.message}`);
  }
}

async function markLectureDone(lectureId) {
  try {
    await prisma.lecture.update({
      where: { id: lectureId },
      data: { videoProcessState: 'done' },
    });
    logger.info(`[DB] Lecture ${lectureId} marked done.`);
  } catch (e) {
    logger.error(`[DB] Failed to finalize Lecture ${lectureId}: ${e.message}`);
  }
}

// ------- Main entry -------
async function transcodeToHlsProgressive(inputPath, meta) {
  if (!fsSync.existsSync(inputPath)) throw new Error(`Input file does not exist: ${inputPath}`);

  const mediaDuration = await ffprobeDuration(inputPath);
  const expectedSegs = Math.ceil(mediaDuration / HLS_SEG_TIME);
  const outDir = await getVideoHlsFolder(meta);

  logger.info(`Output HLS directory: ${outDir.absolutePath} (duration ~${mediaDuration.toFixed(2)}s, expected ~${expectedSegs} segs)`);

  const renditions = RENDITIONS.map(normalizeDims);
  const completed = [];

  // --- Step 1: 360p first ---
  const lowest = renditions[0];
  const lowestDir = path.join(outDir.absolutePath, lowest.name);
  await ensureDir(lowestDir);

  if (isRenditionComplete(lowestDir)) {
    logger.info(`Lowest rendition ${lowest.name} already complete — skipping.`);
    completed.push(lowest);
    await writeMasterPlaylist(outDir.absolutePath, completed);
    logger.info(`Master created with ${lowest.name} (cached).`);
    // mark DB as ready immediately
    await markLectureReady(meta.lectureId, path.join(outDir.relativePath, 'master.m3u8'), mediaDuration);
  } else {
    await transcodeRendition(inputPath, outDir.absolutePath, lowest, mediaDuration, expectedSegs);
    completed.push(lowest);
    await writeMasterPlaylist(outDir.absolutePath, completed);
    logger.info(`Master created with ${lowest.name} (fresh).`);
    // mark DB as ready immediately
    await markLectureReady(meta.lectureId, path.join(outDir.relativePath, 'master.m3u8'), mediaDuration);
  }

  // --- Step 2: Remaining renditions in parallel ---
  const remaining = renditions.slice(1);
  await Promise.all(remaining.map(async r => {
    const dir = path.join(outDir.absolutePath, r.name);
    await ensureDir(dir);

    if (isRenditionComplete(dir)) {
      logger.info(`Skipping ${r.name}, already complete.`);
      completed.push(r);
      await writeMasterPlaylist(outDir.absolutePath, completed);
      return;
    }

    try {
      await transcodeRendition(inputPath, outDir.absolutePath, r, mediaDuration, expectedSegs);
      completed.push(r);
      await writeMasterPlaylist(outDir.absolutePath, completed);
      logger.info(`Master updated: now has ${completed.length} rendition(s).`);
    } catch (err) {
      logger.error(`Failed rendition: ${r.name}`, err);
    }
  }));

  // if all renditions are done, mark DB as done
  if (completed.length === renditions.length) {
    await markLectureDone(meta.lectureId);
  }

  return path.join(outDir.relativePath, 'master.m3u8');
}

// ------- Per-rendition encode with resume -------
async function transcodeRendition(inputPath, outDir, r, mediaDuration, expectedSegs) {
  const renditionDir = path.join(outDir, r.name);
  await ensureDir(renditionDir);

  const gotLock = await acquireLock(renditionDir);
  if (!gotLock) return;

  const playlistPath = path.join(renditionDir, PLAYLIST_NAME);
  const segmentPattern = path.join(renditionDir, SEGMENT_BASENAME);

  try {
    let existingPlaylist = fsSync.existsSync(playlistPath) ? fsSync.readFileSync(playlistPath, 'utf8') : '';
    const { elapsed: elapsedFromPl, hasEndlist } = existingPlaylist ? parsePlaylist(existingPlaylist) : { elapsed: 0, hasEndlist: false };
    const existingSegs = scanSegments(renditionDir);
    const lastIdx = lastSegmentIndex(existingSegs);
    const startNumber = lastIdx >= 0 ? lastIdx + 1 : 0;
    const appendMode = startNumber > 0;

    if (appendMode) {
      if (existingSegs.length >= expectedSegs && hasEndlist) {
        logger.info(`[${r.name}] Already complete — skipping.`);
        return;
      }
      if (existingSegs.length > expectedSegs * 1.5) {
        logger.warn(`[${r.name}] Too many segments — refusing to append.`);
        return;
      }
    }

    if (appendMode && hasEndlist) {
      await stripEndlistIfPresent(playlistPath);
    }

    const seekSeconds = appendMode ? Math.max(0, Math.min(elapsedFromPl, mediaDuration - 0.01)) : 0;
    const remaining = Math.max(0, mediaDuration - seekSeconds);
    if (remaining < 0.5) {
      if (!hasEndlist) {
        existingPlaylist = fsSync.existsSync(playlistPath) ? fsSync.readFileSync(playlistPath, 'utf8') : '#EXTM3U\n';
        if (!existingPlaylist.includes('#EXT-X-ENDLIST')) {
          await fs.writeFile(playlistPath, existingPlaylist.trimEnd() + '\n#EXT-X-ENDLIST\n');
          logger.info(`[${r.name}] Wrote ENDLIST on near-complete resume.`);
        }
      }
      return;
    }

    const videoFilter = `scale=${r.width}:${r.height}:force_original_aspect_ratio=decrease,pad=${r.width}:${r.height}:(ow-iw)/2:(oh-ih)/2`;
    const cmd = ffmpeg(inputPath);

    if (appendMode && seekSeconds > 0) {
      cmd.inputOptions(['-ss', seekSeconds.toFixed(3)]);
    }

    cmd
      .outputOptions([
        '-preset veryfast',
        '-g 48',
        '-sc_threshold 0',
        '-c:v libx264',
        `-b:v ${r.vb}`,
        '-c:a aac',
        `-b:a ${r.ab}`,
        '-ac 2',
        '-ar 48000',
        '-f hls',
        `-hls_time ${HLS_SEG_TIME}`,
        '-hls_playlist_type vod',
        '-hls_list_size 0',
        '-hls_flags independent_segments' + (appendMode ? '+append_list+omit_endlist' : ''),
        `-hls_segment_filename ${segmentPattern}`,
        ...(appendMode ? [`-start_number ${startNumber}`] : []),
      ])
      .videoFilters(videoFilter)
      .output(playlistPath)
      .on('start', cmdline => logger.info(`[ffmpeg] ${r.name} start: ${cmdline}`))
      .on('stderr', line => logger.debug(`[ffmpeg stderr] ${r.name}: ${line}`))
      .on('error', err => {
        logger.error(`[ffmpeg] ${r.name} failed:`, err);
        throw err;
      })
      .on('end', async () => {
        try {
          const content = await fs.readFile(playlistPath, 'utf8');
          if (!content.includes('#EXT-X-ENDLIST')) {
            await fs.writeFile(playlistPath, content.trimEnd() + '\n#EXT-X-ENDLIST\n');
            logger.info(`[${r.name}] Appended ENDLIST at completion.`);
          }
        } catch (e) {
          logger.warn(`[${r.name}] Could not verify/append ENDLIST: ${e.message}`);
        }
      })
      .run();

    await new Promise((res, rej) => {
      cmd.once('end', res).once('error', rej);
    });

    if (!isRenditionComplete(renditionDir)) {
      logger.warn(`[${r.name}] Completed run but rendition not detected as complete.`);
    } else {
      logger.info(`[${r.name}] Rendition complete.`);
    }
  } finally {
    await releaseLock(renditionDir);
  }
}

module.exports = { transcodeToHlsProgressive };