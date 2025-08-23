const ffmpeg = require('fluent-ffmpeg');

function makeEven(n) {
  return n % 2 === 0 ? n : n - 1;
}

function normalizeDims(r) {
  return { ...r, width: makeEven(r.width), height: makeEven(r.height) };
}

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

module.exports = { makeEven, normalizeDims, ffprobeDuration };
