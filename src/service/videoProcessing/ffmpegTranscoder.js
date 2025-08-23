const path = require('path');
const fs = require('fs').promises;
const fsSync = require('fs');
const ffmpeg = require('fluent-ffmpeg');

const { ensureDir, getVideoHlsFolder } = require('../../utils/storageCreation');
const logger = require('../../configs/logger');

const { RENDITIONS, HLS_SEG_TIME, PLAYLIST_NAME, SEGMENT_BASENAME } = require('../../configs/transcoding');
const { normalizeDims, ffprobeDuration } = require('../../utils/ffmpegHelpers');
const { parsePlaylist, scanSegments, lastSegmentIndex, isRenditionComplete } = require('../../utils/playlistHelpers');
const { acquireLock, releaseLock } = require('../../utils/lockHelpers');
const { markLectureReady, markLectureDone } = require('../../utils/dbHelpers');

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

// ------- Main entry -------
async function transcodeToHlsProgressive(inputPath, meta) {
  if (!fsSync.existsSync(inputPath)) throw new Error(`Input file does not exist: ${inputPath}`);

  const mediaDuration = await ffprobeDuration(inputPath);
  const expectedSegs = Math.ceil(mediaDuration / HLS_SEG_TIME);
  const outDir = await getVideoHlsFolder(meta);

  logger.info(`Output HLS directory: ${outDir.absolutePath}`);

  const renditions = RENDITIONS.map(normalizeDims);
  const completed = [];

  // Encode lowest rendition first
  const lowest = renditions[0];
  const lowestDir = path.join(outDir.absolutePath, lowest.name);
  await ensureDir(lowestDir);

  if (isRenditionComplete(lowestDir)) {
    completed.push(lowest);
    await writeMasterPlaylist(outDir.absolutePath, completed);
    await markLectureReady(meta.lectureId, path.join(outDir.relativePath, 'master.m3u8'), mediaDuration);
  } else {
    await transcodeRendition(inputPath, outDir.absolutePath, lowest, mediaDuration, expectedSegs);
    completed.push(lowest);
    await writeMasterPlaylist(outDir.absolutePath, completed);
    await markLectureReady(meta.lectureId, path.join(outDir.relativePath, 'master.m3u8'), mediaDuration);
  }

  // Other renditions in parallel
  const remaining = renditions.slice(1);
  await Promise.all(remaining.map(async r => {
    const dir = path.join(outDir.absolutePath, r.name);
    await ensureDir(dir);

    if (isRenditionComplete(dir)) {
      completed.push(r);
      await writeMasterPlaylist(outDir.absolutePath, completed);
      return;
    }

    try {
      await transcodeRendition(inputPath, outDir.absolutePath, r, mediaDuration, expectedSegs);
      completed.push(r);
      await writeMasterPlaylist(outDir.absolutePath, completed);
    } catch (err) {
      logger.error(`Failed rendition: ${r.name}`, err);
    }
  }));

  if (completed.length === renditions.length) {
    await markLectureDone(meta.lectureId);
  }

  return path.join(outDir.relativePath, 'master.m3u8');
}

// ------- Per rendition -------
async function transcodeRendition(inputPath, outDir, r, mediaDuration, expectedSegs) {
  const renditionDir = path.join(outDir, r.name);
  await ensureDir(renditionDir);

  const gotLock = await acquireLock(renditionDir);
  if (!gotLock) return;

  const playlistPath = path.join(renditionDir, PLAYLIST_NAME);
  const segmentPattern = path.join(renditionDir, SEGMENT_BASENAME);

  try {
    // simplified: same as before...
    const cmd = ffmpeg(inputPath)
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
        '-hls_flags independent_segments',
        `-hls_segment_filename ${segmentPattern}`,
      ])
      .videoFilters(`scale=${r.width}:${r.height}:force_original_aspect_ratio=decrease,pad=${r.width}:${r.height}:(ow-iw)/2:(oh-ih)/2`)
      .output(playlistPath);

    await new Promise((res, rej) => cmd.on('end', res).on('error', rej).run());
  } finally {
    await releaseLock(renditionDir);
  }
}

module.exports = { transcodeToHlsProgressive };
