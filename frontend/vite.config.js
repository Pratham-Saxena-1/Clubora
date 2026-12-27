import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { isKnownAppPrefix } from './src/utils/routing.js';

const ROOT_DIR = path.dirname(fileURLToPath(import.meta.url));

function resolveSafeStaticFile(baseDir, pathname) {
  const cleanPath = path.posix.normalize(pathname).replace(/^\/+/, '');
  if (!cleanPath || cleanPath.startsWith('..')) return null;
  const resolved = path.resolve(baseDir, cleanPath);
  if (!resolved.startsWith(baseDir + path.sep)) return null;
  try {
    return fs.statSync(resolved).isFile() ? resolved : null;
  } catch {
    return null;
  }
}

function attachHttp404Middleware(middlewares, staticDirs, getHtmlForUrl) {
  middlewares.use(async (req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      next();
      return;
    }

    const requestUrl = req.url || '/';
    let pathname = '/';
    try {
      pathname = new URL(requestUrl, 'http://localhost').pathname;
    } catch {
      res.statusCode = 400;
      res.end('Bad Request');
      return;
    }

    if (isKnownAppPrefix(pathname)) {
      next();
      return;
    }

    for (const dir of staticDirs) {
      if (resolveSafeStaticFile(dir, pathname)) {
        next();
        return;
      }
    }

    const accept = String(req.headers.accept || '');
    const isMissingFileRequest = Boolean(path.posix.extname(pathname));
    const prefersJson = /application\/json/i.test(accept) && !/text\/html/i.test(accept);

    res.statusCode = 404;
    if (isMissingFileRequest || prefersJson) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(req.method === 'HEAD' ? undefined : JSON.stringify({ error: { message: 'Not Found', code: 'NOT_FOUND' } }));
      return;
    }

    try {
      const html = await getHtmlForUrl(requestUrl);
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(req.method === 'HEAD' ? undefined : html);
    } catch (err) {
      next(err);
    }
  });
}

function http404Plugin() {
  return {
    name: 'clubora-http-404',
    configureServer(server) {
      const publicDir = path.join(ROOT_DIR, 'public');
      attachHttp404Middleware(server.middlewares, [publicDir], async (url) => {
        const template = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
        return server.transformIndexHtml(url, template);
      });
    },
    configurePreviewServer(server) {
      const distDir = path.join(ROOT_DIR, 'dist');
      const publicDir = path.join(ROOT_DIR, 'public');
      attachHttp404Middleware(server.middlewares, [distDir, publicDir], async () => {
        return fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), http404Plugin()],
  server: {
    proxy: {
      '/api': {
        target: process.env.VITE_API_BASE_URL || 'http://localhost:5000',
        changeOrigin: true,
      },
      '/uploads': {
        target: process.env.VITE_API_BASE_URL || 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'vendor-xlsx', test: /node_modules[\\/]xlsx/, priority: 30 },
            { name: 'vendor-qr', test: /node_modules[\\/]html5-qrcode/, priority: 30 },
            { name: 'vendor-react', test: /node_modules[\\/](react|react-dom|react-router|react-router-dom)[\\/]/, priority: 20 },
            { name: 'vendor-ui', test: /node_modules[\\/](lucide-react|axios)[\\/]/, priority: 15 },
          ],
        },
      },
    },
  },
});
