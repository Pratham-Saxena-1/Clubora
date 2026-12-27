const { readFile } = require('node:fs/promises');
const { createCanvas, ImageData } = require('@napi-rs/canvas');
const { decodeImage } = require('./decodeImage');
const jsQR = require('jsqr');

// Match the scanner's plain text and JSON payload formats.
function tokenFromText(text) {
  const raw = text?.trim();
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    const value = parsed?.qrToken ?? parsed?.token;
    if (typeof value === 'string' && value.trim()) return value.trim();
  } catch {
    // A plain-text pass needs no JSON decoding.
  }
  return raw;
}

function scan(canvas) {
  const { width, height } = canvas;
  const { data } = canvas.getContext('2d').getImageData(0, 0, width, height);
  return tokenFromText(jsQR(data, width, height)?.data);
}

async function readTicket(file) {
  const data = await readFile(file.path);
  if (file.mimetype === 'application/pdf') {
    const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const task = getDocument({
      data: new Uint8Array(data), isEvalSupported: false, maxImageSize: 16000000,
      useSystemFonts: true, verbosity: 0
    });
    try {
      const pdf = await task.promise;
      for (let i = 1; i <= Math.min(pdf.numPages, 3); i++) {
        const page = await pdf.getPage(i);
        const view = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: Math.min(2, 1600 / Math.max(view.width, view.height)) });
        const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
        await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
        const token = scan(canvas);
        if (token) return token;
      }
      return null;
    } finally {
      await task.destroy();
    }
  }

  // Retain other image formats accepted by the ticket picker. Students get
  // the original file plus a dedicated code when its format cannot be scanned.
  if (!['image/png', 'image/jpeg', 'image/jpg'].includes(file.mimetype)) return null;
  const image = decodeImage(data);
  const source = createCanvas(image.width, image.height);
  source.getContext('2d').putImageData(
    new ImageData(new Uint8ClampedArray(image.data), image.width, image.height), 0, 0
  );
  const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
  const canvas = createCanvas(Math.ceil(image.width * scale), Math.ceil(image.height * scale));
  const context = canvas.getContext('2d');
  context.fillStyle = 'white';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return scan(canvas);
}

module.exports = { readTicket, tokenFromText };
