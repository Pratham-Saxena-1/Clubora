const fs = require('fs');
const path = require('path');

const FRONTEND_DIST_404 = path.join(__dirname, '../../../frontend/dist/404.html');
const FRONTEND_PUBLIC_404 = path.join(__dirname, '../../../frontend/public/404.html');

const FALLBACK_404_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>404 — Page Not Found | Clubora</title>
    <style>
      body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #faf7ee; color: #213b32; font-family: Inter, system-ui, sans-serif; text-align: center; padding: 24px; }
      @media (prefers-color-scheme: dark) { body { background: #151c19; color: #f4f1e6; } }
      h1 { margin: 0; font: 400 clamp(4.5rem, 15vw, 8rem)/0.95 'Times New Roman', serif; }
      a { display: inline-block; margin-top: 16px; padding: 10px 20px; border-radius: 9999px; background: #345f4d; color: #fffef9; text-decoration: none; }
    </style>
  </head>
  <body>
    <main>
      <h1>404</h1>
      <p>The page you are looking for does not exist.</p>
      <a href="/">Go to Home</a>
    </main>
  </body>
</html>`;

function resolve404HtmlPath() {
  if (fs.existsSync(FRONTEND_DIST_404)) return FRONTEND_DIST_404;
  if (fs.existsSync(FRONTEND_PUBLIC_404)) return FRONTEND_PUBLIC_404;
  return null;
}

const notFoundHandler = (req, res) => {
  const pathUrl = req.originalUrl || req.url || '';
  const isApiOrUpload = pathUrl.startsWith('/api') || pathUrl.startsWith('/uploads');
  const prefersJson = req.accepts(['html', 'json']) === 'json' || !req.accepts('html');

  res.status(404);

  if (isApiOrUpload || prefersJson) {
    return res.json({
      error: {
        message: 'Resource not found',
        code: 'NOT_FOUND',
      },
    });
  }

  const htmlFile = resolve404HtmlPath();
  if (htmlFile) {
    return res.type('html').send(req.method === 'HEAD' ? undefined : fs.readFileSync(htmlFile, 'utf8'));
  }

  return res.type('html').send(req.method === 'HEAD' ? undefined : FALLBACK_404_HTML);
};

module.exports = notFoundHandler;
