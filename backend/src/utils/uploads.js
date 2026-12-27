const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../../uploads');

// Only remove local upload paths. Never interpret arbitrary form answers as filesystem paths.
function removeUpload(url) {
  if (typeof url !== 'string' || !/^\/uploads\/(?:[\w-]+\/)?[\w-]+(?:\.[\w-]+)?$/.test(url)) return;
  const file = path.resolve(root, url.slice('/uploads/'.length));
  if (!file.startsWith(root + path.sep)) return;
  try {
    fs.unlinkSync(file);
  } catch (error) {
    if (error.code !== 'ENOENT') console.warn('Could not retire uploaded file', error.message);
  }
}

function discardUploads(files) {
  for (const file of files) {
    if (file?.path) removeUpload('/uploads/' + path.relative(root, file.path).split(path.sep).join('/'));
  }
}

module.exports = { removeUpload, discardUploads };
