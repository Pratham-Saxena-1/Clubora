const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
const fontkit = require('fontkit');
const fs = require('fs');
const path = require('path');

const FONT_PATHS = {
  latinRegular: path.join(__dirname, '..', '..', 'node_modules', '@fontsource', 'noto-sans', 'files', 'noto-sans-latin-400-normal.woff2'),
  latinBold: path.join(__dirname, '..', '..', 'node_modules', '@fontsource', 'noto-sans', 'files', 'noto-sans-latin-700-normal.woff2'),
  latinItalic: path.join(__dirname, '..', '..', 'node_modules', '@fontsource', 'noto-sans', 'files', 'noto-sans-latin-400-italic.woff2'),
  devanagariRegular: path.join(__dirname, '..', '..', 'node_modules', '@fontsource', 'noto-sans-devanagari', 'files', 'noto-sans-devanagari-devanagari-400-normal.woff2'),
  devanagariBold: path.join(__dirname, '..', '..', 'node_modules', '@fontsource', 'noto-sans-devanagari', 'files', 'noto-sans-devanagari-devanagari-700-normal.woff2'),
};

let cachedFontBuffers = null;

function getFontBuffers() {
  if (!cachedFontBuffers) {
    cachedFontBuffers = {
      latinRegular: fs.readFileSync(FONT_PATHS.latinRegular),
      latinBold: fs.readFileSync(FONT_PATHS.latinBold),
      latinItalic: fs.readFileSync(FONT_PATHS.latinItalic),
      devanagariRegular: fs.readFileSync(FONT_PATHS.devanagariRegular),
      devanagariBold: fs.readFileSync(FONT_PATHS.devanagariBold),
    };
  }
  return cachedFontBuffers;
}

const DEVANAGARI_REGEX = /([\u0900-\u097F\uA8E0-\uA8FF]+)/g;

function segmentByScript(text) {
  const input = String(text ?? '');
  const parts = [];
  let lastIndex = 0;

  for (const match of input.matchAll(DEVANAGARI_REGEX)) {
    const idx = match.index;
    if (idx > lastIndex) {
      parts.push({ text: input.slice(lastIndex, idx), isDevanagari: false });
    }
    parts.push({ text: match[0], isDevanagari: true });
    lastIndex = idx + match[0].length;
  }

  if (lastIndex < input.length) {
    parts.push({ text: input.slice(lastIndex), isDevanagari: false });
  }
  return parts;
}

function widthOfMixedText(text, size, primaryFont, devFont) {
  return segmentByScript(text).reduce((total, seg) => {
    const font = seg.isDevanagari ? devFont : primaryFont;
    return total + safeWidth(seg.text, size, font, primaryFont);
  }, 0);
}

function safeWidth(text, size, font, fallbackFont) {
  try {
    return font.widthOfTextAtSize(text, size);
  } catch {
    const sanitized = Array.from(text).filter(ch => {
      try {
        fallbackFont.encodeText(ch);
        return true;
      } catch {
        return false;
      }
    }).join('');
    return sanitized ? fallbackFont.widthOfTextAtSize(sanitized, size) : 0;
  }
}

function drawCenteredMixedText(page, text, { centerX, y, size, primaryFont, devFont, color }) {
  const segments = segmentByScript(text);
  const totalWidth = widthOfMixedText(text, size, primaryFont, devFont);
  let cursorX = centerX - totalWidth / 2;

  for (const seg of segments) {
    const font = seg.isDevanagari ? devFont : primaryFont;
    try {
      const segW = font.widthOfTextAtSize(seg.text, size);
      page.drawText(seg.text, { x: cursorX, y, size, font, color });
      cursorX += segW;
    } catch {
      const clean = Array.from(seg.text).filter(ch => {
        try {
          primaryFont.encodeText(ch);
          return true;
        } catch {
          return false;
        }
      }).join('');
      if (clean) {
        const cleanW = primaryFont.widthOfTextAtSize(clean, size);
        page.drawText(clean, { x: cursorX, y, size, font: primaryFont, color });
        cursorX += cleanW;
      }
    }
  }
}

const generateCertificatePDF = async ({
  studentName,
  eventName,
  completionDate,
  issueDate = new Date(),
  clubName,
  clubLogoPath,
  certificateId
}) => {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);

  const width = 841.89;
  const height = 595.28;
  const page = pdfDoc.addPage([width, height]);
  const centerX = width / 2;

  const fontBuffers = getFontBuffers();
  const [fontRegular, fontBold, fontItalic, devRegular, devBold] = await Promise.all([
    pdfDoc.embedFont(fontBuffers.latinRegular),
    pdfDoc.embedFont(fontBuffers.latinBold),
    pdfDoc.embedFont(fontBuffers.latinItalic),
    pdfDoc.embedFont(fontBuffers.devanagariRegular),
    pdfDoc.embedFont(fontBuffers.devanagariBold),
  ]);

  const gold = rgb(0.83, 0.68, 0.21);
  const darkNavy = rgb(0.06, 0.09, 0.16);
  const slate = rgb(0.39, 0.45, 0.55);
  const cream = rgb(0.99, 0.98, 0.96);

  page.drawRectangle({ x: 0, y: 0, width, height, color: cream });

  page.drawRectangle({
    x: 20,
    y: 20,
    width: width - 40,
    height: height - 40,
    borderColor: gold,
    borderWidth: 4,
  });

  page.drawRectangle({
    x: 28,
    y: 28,
    width: width - 56,
    height: height - 56,
    borderColor: darkNavy,
    borderWidth: 1,
  });

  const cornerSize = 18;
  [
    [32, height - 32 - cornerSize],
    [width - 32 - cornerSize, height - 32 - cornerSize],
    [32, 32],
    [width - 32 - cornerSize, 32],
  ].forEach(([cx, cy]) => {
    page.drawRectangle({ x: cx, y: cy, width: cornerSize, height: cornerSize, color: gold });
  });

  let logoYOffset = 0;
  if (clubLogoPath) {
    try {
      const fullLogoPath = path.join(__dirname, '..', '..', clubLogoPath.replace(/^\//, ''));
      if (fs.existsSync(fullLogoPath)) {
        const logoBytes = fs.readFileSync(fullLogoPath);
        const embeddedLogo = clubLogoPath.toLowerCase().endsWith('.png')
          ? await pdfDoc.embedPng(logoBytes)
          : await pdfDoc.embedJpg(logoBytes);
        if (embeddedLogo) {
          const logoDim = embeddedLogo.scaleToFit(50, 50);
          page.drawImage(embeddedLogo, {
            x: centerX - logoDim.width / 2,
            y: height - 85,
            width: logoDim.width,
            height: logoDim.height,
          });
          logoYOffset = 25;
        }
      }
    } catch (e) {
      console.warn('Could not embed club logo in certificate:', e.message);
    }
  }

  const brandText = `${(clubName || 'CAMPUS CLUB').toUpperCase()}  •  OFFICIAL CREDENTIAL`;
  drawCenteredMixedText(page, brandText, {
    centerX,
    y: height - 90 - logoYOffset,
    size: 11,
    primaryFont: fontBold,
    devFont: devBold,
    color: gold,
  });

  drawCenteredMixedText(page, 'CERTIFICATE OF PARTICIPATION', {
    centerX,
    y: height - 130 - logoYOffset,
    size: 26,
    primaryFont: fontBold,
    devFont: devBold,
    color: darkNavy,
  });

  drawCenteredMixedText(page, 'THIS ACKNOWLEDGES THAT', {
    centerX,
    y: height - 165 - logoYOffset,
    size: 11,
    primaryFont: fontRegular,
    devFont: devRegular,
    color: slate,
  });

  const nameText = studentName || 'Distinguished Participant';
  const nameWidth = widthOfMixedText(nameText, 30, fontBold, devBold);
  drawCenteredMixedText(page, nameText, {
    centerX,
    y: height - 210 - logoYOffset,
    size: 30,
    primaryFont: fontBold,
    devFont: devBold,
    color: darkNavy,
  });

  const lineHalf = Math.max(nameWidth / 2 + 30, 140);
  page.drawLine({
    start: { x: centerX - lineHalf, y: height - 220 - logoYOffset },
    end: { x: centerX + lineHalf, y: height - 220 - logoYOffset },
    thickness: 1.5,
    color: gold,
  });

  drawCenteredMixedText(page, 'has actively participated and successfully completed all designated sessions of', {
    centerX,
    y: height - 250 - logoYOffset,
    size: 14,
    primaryFont: fontItalic,
    devFont: devRegular,
    color: slate,
  });

  const eventText = `"${eventName || 'Campus Event'}"`;
  drawCenteredMixedText(page, eventText, {
    centerX,
    y: height - 285 - logoYOffset,
    size: 20,
    primaryFont: fontBold,
    devFont: devBold,
    color: darkNavy,
  });

  const formattedDate = completionDate
    ? new Date(completionDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
    : new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

  const orgText = `Conducted on ${formattedDate} under the auspices of ${clubName || 'Clubora'}.`;
  drawCenteredMixedText(page, orgText, {
    centerX,
    y: height - 320 - logoYOffset,
    size: 12,
    primaryFont: fontRegular,
    devFont: devRegular,
    color: slate,
  });

  page.drawLine({ start: { x: 90, y: 110 }, end: { x: 270, y: 110 }, thickness: 1, color: slate });
  const issued = new Date(issueDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  drawCenteredMixedText(page, issued, {
    centerX: 180,
    y: 118,
    size: 11,
    primaryFont: fontRegular,
    devFont: devRegular,
    color: darkNavy,
  });
  drawCenteredMixedText(page, 'DATE OF ISSUANCE', {
    centerX: 180,
    y: 95,
    size: 9,
    primaryFont: fontBold,
    devFont: devBold,
    color: slate,
  });

  page.drawLine({ start: { x: width - 270, y: 110 }, end: { x: width - 90, y: 110 }, thickness: 1, color: slate });
  const signTitle = `${clubName || 'Club'} President`;
  drawCenteredMixedText(page, signTitle, {
    centerX: width - 180,
    y: 118,
    size: 11,
    primaryFont: fontRegular,
    devFont: devRegular,
    color: darkNavy,
  });
  drawCenteredMixedText(page, 'AUTHORIZED SIGNATORY', {
    centerX: width - 180,
    y: 95,
    size: 9,
    primaryFont: fontBold,
    devFont: devBold,
    color: slate,
  });

  // Credential IDs must print literally. Standard Helvetica does not ligate "ff".
  const idFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const identifier = `Credential ID: ${certificateId}`;
  page.drawText(identifier, {
    x: centerX - idFont.widthOfTextAtSize(identifier, 9) / 2,
    y: 50, size: 9, font: idFont, color: slate,
  });

  drawCenteredMixedText(page, 'Verify authenticity online with Clubora Credential Engine', {
    centerX,
    y: 38,
    size: 8,
    primaryFont: fontRegular,
    devFont: devRegular,
    color: gold,
  });

  const pdfBytes = await pdfDoc.save();
  const certsDir = path.join(__dirname, '..', '..', 'uploads', 'certificates');
  if (!fs.existsSync(certsDir)) {
    fs.mkdirSync(certsDir, { recursive: true });
  }

  const fileName = `certificate-${certificateId}-${Date.now()}.pdf`;
  const filePath = path.join(certsDir, fileName);
  fs.writeFileSync(filePath, pdfBytes);

  return `/uploads/certificates/${fileName}`;
};

module.exports = {
  generateCertificatePDF,
};
