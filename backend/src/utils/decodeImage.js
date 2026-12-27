const { PNG } = require('pngjs');
const jpeg = require('jpeg-js');

// Reject corrupt uploads and bound decoded size before allocating image buffers.
function decodeImage(bytes) {
  if (bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') {
    if (bytes.readUInt32BE(16) * bytes.readUInt32BE(20) > 24000000) {
      throw new Error('Image too large');
    }
    return PNG.sync.read(bytes);
  }
  if (bytes.subarray(0, 3).toString('hex') === 'ffd8ff') {
    return jpeg.decode(bytes, { maxResolutionInMP: 24, maxMemoryUsageInMB: 256 });
  }
  throw new Error('Expected a PNG or JPEG');
}

module.exports = { decodeImage };
