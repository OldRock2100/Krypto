const http = require('http');
const fs = require('fs');
const path = require('path');

const port = process.env.PORT || 3000;

const publicRoot = path.join(__dirname, '..', 'public');

const mime = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

const server = http.createServer((req, res) => {
  try {
    // Basic rate limiter (in-memory)
    const ip = req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const windowMs = 60 * 1000; // 1 minute
    const maxRequests = 240; // per minute per IP
    server._rateLimit = server._rateLimit || new Map();
    const entry = server._rateLimit.get(ip) || { count: 0, start: now };
    if (now - entry.start > windowMs) {
      entry.count = 0;
      entry.start = now;
    }
    entry.count++;
    server._rateLimit.set(ip, entry);
    if (entry.count > maxRequests) {
      res.writeHead(429, { 'Content-Type': 'text/plain' });
      res.end('Too many requests');
      return;
    }

    let reqPath = decodeURIComponent(req.url.split('?')[0] || '/');
    reqPath = reqPath.replace(/\0/g, '');
    if (reqPath.endsWith('/')) reqPath += 'index.html';
    if (reqPath === '/') reqPath = '/index.html';
    const safePath = path.normalize(reqPath).replace(/^\.+(\/|\\)/, '');
    const filePath = path.join(publicRoot, safePath);
    if (!filePath.startsWith(publicRoot)) {
      res.writeHead(400, { 'Content-Type': 'text/plain' });
      res.end('Bad request');
      return;
    }

    fs.stat(filePath, (err, stats) => {
      if (err || !stats.isFile()) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('404 Not Found');
        return;
      }

      const ext = path.extname(filePath).toLowerCase();
      const type = mime[ext] || 'application/octet-stream';

      const headers = {
        'Content-Type': type,
        'Cache-Control': 'no-cache',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'no-referrer-when-downgrade',
        'Permissions-Policy': 'geolocation=(), microphone=()',
        'Content-Security-Policy': "default-src 'self'; script-src 'self' https://cdn.jsdelivr.net; connect-src 'self' https://api.binance.com https://api.coingecko.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:;",
      };

      if (req.socket.encrypted) headers['Strict-Transport-Security'] = 'max-age=63072000; includeSubDomains; preload';

      res.writeHead(200, headers);
      const stream = fs.createReadStream(filePath);
      stream.pipe(res);
      stream.on('error', () => {
        res.writeHead(500);
        res.end('Server error');
      });
    });
  } catch (e) {
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end('Server error');
  }
});

server.listen(port, () => console.log(`Static server running: http://localhost:${port}`));

module.exports = server;
