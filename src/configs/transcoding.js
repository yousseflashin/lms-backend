const PLAYLIST_NAME = 'index.m3u8';
const SEGMENT_BASENAME = 'seg_%03d.ts';
const LOCK_NAME = 'encode.lock';
const HLS_SEG_TIME = 10;

const RENDITIONS = [
  { name: '360p',  width: 640,  height: 360,  vb: '800k',  ab: '64k'  },
  { name: '480p',  width: 854,  height: 480,  vb: '1400k', ab: '96k'  },
  { name: '720p',  width: 1280, height: 720,  vb: '3000k', ab: '128k' },
  { name: '1080p', width: 1920, height: 1080, vb: '5000k', ab: '192k' },
];

module.exports = {
  RENDITIONS,
  HLS_SEG_TIME,
  LOCK_NAME,
  PLAYLIST_NAME,
  SEGMENT_BASENAME
};
