const path = require('path');
const fs = require('fs');
const { PLAYLIST_NAME } = require('../configs/transcoding');

function parsePlaylist(content) {
  const hasEndlist = content.includes('#EXT-X-ENDLIST');
  const durations = [...content.matchAll(/#EXTINF:([\d.]+)/g)].map(m => parseFloat(m[1])).filter(Number.isFinite);
  const elapsed = durations.reduce((a, b) => a + b, 0);
  const segmentUris = [...content.matchAll(/^(?!#).*\.ts\s*$/gmi)].map(m => m[0].trim());
  return { hasEndlist, elapsed, segmentUris };
}

function scanSegments(dir) {
  return fs.readdirSync(dir).filter(f => f.endsWith('.ts')).sort();
}

function lastSegmentIndex(segments) {
  if (segments.length === 0) return -1;
  const m = segments[segments.length - 1].match(/seg_(\d+)\.ts$/);
  return m ? parseInt(m[1], 10) : segments.length - 1;
}

function isRenditionComplete(renditionDir) {
  const playlistPath = path.join(renditionDir, PLAYLIST_NAME);
  if (!fs.existsSync(playlistPath)) return false;
  const content = fs.readFileSync(playlistPath, 'utf8');
  const { hasEndlist, segmentUris } = parsePlaylist(content);
  if (!hasEndlist) return false;
  for (const uri of segmentUris) {
    if (!fs.existsSync(path.join(renditionDir, uri))) return false;
  }
  return segmentUris.length > 0;
}

module.exports = {
  parsePlaylist,
  scanSegments,
  lastSegmentIndex,
  isRenditionComplete
};
