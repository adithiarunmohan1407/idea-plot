'use strict';

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { createApp } = require('../lib/app');

const root = path.resolve(__dirname, '..');
function loadEnv() {
  if (typeof process.loadEnvFile === 'function') {
    try { process.loadEnvFile(path.join(root, '.env')); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
}
function mime(file) {
  if (file.endsWith('.html')) return 'text/html; charset=utf-8';
  if (file.endsWith('.js')) return 'text/javascript; charset=utf-8';
  if (file.endsWith('.css')) return 'text/css; charset=utf-8';
  if (file.endsWith('.svg')) return 'image/svg+xml';
  if (file.endsWith('.png')) return 'image/png';
  if (file.endsWith('.ico')) return 'image/x-icon';
  return 'application/octet-stream';
}
function createServer(options = {}) {
  const app = options.app || createApp(options);
  return http.createServer((req, res) => {
    const pathname = new URL(req.url || '/', 'http://local').pathname;
    if (pathname.startsWith('/api/')) return app(req, res);
    if (pathname === '/favicon.ico') { res.statusCode = 204; return res.end(); }
    let file;
    if (pathname === '/' || pathname === '/index.html') file = path.join(root, 'index.html');
    else if (pathname.startsWith('/assets/')) {
      file = path.resolve(root, `.${pathname}`);
      if (!file.startsWith(path.join(root, 'assets') + path.sep)) { res.statusCode = 403; return res.end(); }
    }
    if (!file || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.statusCode = 404; return res.end('Not found'); }
    res.setHeader('Content-Type', mime(file));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    fs.createReadStream(file).pipe(res);
  });
}

if (require.main === module) {
  loadEnv();
  const port = Number(process.env.PORT) || 3000;
  const server = createServer();
  server.listen(port, '0.0.0.0', () => console.log(`IDEA PLOT running on port ${port}`));
}

module.exports = { createServer, loadEnv };
