#!/usr/bin/env node
// TRILORA TV — laptop sync server for the 2013 Samsung Smart TV.
//
// What it does:
//   * Serves widgetlist.xml, the widget zip and the app files from this laptop
//     at http://<laptop-ip>/  (this is the address you enter in the TV's
//     "IP Setting" menu).
//   * Prints the exact laptop IP address and the URLs to check.
//
// The TV "IP Setting" menu takes an IP address only, with no port field. The TV
// always reads http://<ip>/widgetlist.xml on port 80. So this server uses port
// 80 by default. Port 80 needs admin/root rights (see the notes at the bottom).
//
// It does NOT talk to Supabase. The TV app itself connects to the TRILORA
// gateway over HTTPS (see js/config.js).
//
// Usage:
//   node tools/sync-server.mjs                     (port 80, automatic IP)
//   node tools/sync-server.mjs --ip 192.168.1.50
//   node tools/sync-server.mjs --port 8080         (browser preview only, not for the TV)
//
// Zero dependencies. Node 18 or newer. Stop with Ctrl+C.

import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WIDGET_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(WIDGET_DIR, 'dist');
const ZIP_NAME = 'TRILORA_1.0.0.zip';
const WIDGET_ID = 'TRILORA';
const WIDGET_TITLE = 'TRILORA';
const WIDGET_VERSION = '1.0.0';

function arg(name, fallback) {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}

function lanAddresses() {
  const out = [];
  const ifaces = os.networkInterfaces();
  for (const list of Object.values(ifaces)) {
    for (const item of list || []) {
      if (item.family === 'IPv4' && !item.internal) out.push(item.address);
    }
  }
  return out;
}

function pickIp(requested) {
  if (requested) return requested;
  const all = lanAddresses();
  const preferred = all.find((ip) => /^192\.168\./.test(ip)) || all.find((ip) => /^10\./.test(ip)) || all[0];
  return preferred || '127.0.0.1';
}

const PORT = Number(arg('port', '80'));
const HOST = arg('host', '0.0.0.0');
const IP = pickIp(arg('ip', ''));
const ZIP_PATH = path.join(DIST_DIR, ZIP_NAME);
// Port 80 is the default web port, so it is left out of the URL.
const HOST_PORT = PORT === 80 ? IP : IP + ':' + PORT;

function widgetListXml() {
  let size = 0;
  try { size = fs.statSync(ZIP_PATH).size; } catch { size = 0; }
  return `<?xml version="1.0" encoding="UTF-8"?>
<rsp stat="ok">
  <list>
    <widget id="${WIDGET_ID}" version="${WIDGET_VERSION}">
      <title>${WIDGET_TITLE}</title>
      <compression type="zip" size="${size}"/>
      <description>TRILORA video, muzica si imagini pentru Samsung Smart TV 2013</description>
      <download>http://${HOST_PORT}/widgets/${ZIP_NAME}</download>
    </widget>
  </list>
</rsp>
`;
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.info': 'text/plain; charset=utf-8',
  '.zip': 'application/zip',
  '.md': 'text/plain; charset=utf-8',
};

const server = http.createServer((request, response) => {
  const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(url.pathname);

  if (pathname === '/widgetlist.xml') {
    const xml = widgetListXml();
    response.writeHead(200, { 'Content-Type': MIME['.xml'], 'Content-Length': Buffer.byteLength(xml), 'Cache-Control': 'no-store' });
    response.end(xml);
    return;
  }

  if (pathname === '/widgets/' + ZIP_NAME) {
    if (!fs.existsSync(ZIP_PATH)) {
      response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      response.end('The widget zip is missing. Run tools/build-widget.sh first.');
      return;
    }
    const stat = fs.statSync(ZIP_PATH);
    response.writeHead(200, { 'Content-Type': 'application/zip', 'Content-Length': stat.size, 'Cache-Control': 'no-store' });
    fs.createReadStream(ZIP_PATH).pipe(response);
    return;
  }

  // Static widget files (useful to preview the app in a desktop browser).
  const rel = pathname === '/' ? '/index.html' : pathname;
  const target = path.resolve(WIDGET_DIR, '.' + rel);
  if (!target.startsWith(WIDGET_DIR + path.sep) && target !== WIDGET_DIR) {
    response.writeHead(403); response.end('Forbidden'); return;
  }
  const blocked = ['gateway', 'tools', 'docs', 'dist', 'README.md'];
  if (blocked.some((name) => target === path.join(WIDGET_DIR, name) || target.startsWith(path.join(WIDGET_DIR, name) + path.sep))) {
    response.writeHead(404); response.end('Not found'); return;
  }
  fs.readFile(target, (error, data) => {
    if (error) { response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); response.end('Not found'); return; }
    response.writeHead(200, { 'Content-Type': MIME[path.extname(target).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    response.end(data);
  });
});

server.on('error', (error) => {
  console.error('');
  console.error('The sync server could not start: ' + error.message);
  console.error('');
  if (error.code === 'EACCES') {
    console.error('Port ' + PORT + ' needs administrator rights.');
    console.error('  Windows: open Command Prompt or PowerShell as Administrator, then run the command again.');
    console.error('  macOS / Linux: run it with sudo:  sudo node tools/sync-server.mjs');
  } else if (error.code === 'EADDRINUSE') {
    console.error('Port ' + PORT + ' is used by another program.');
    console.error('  Windows: stop IIS or another web server (World Wide Web Publishing Service).');
    console.error('  macOS: turn off Internet Sharing. Linux: stop Apache or nginx.');
  } else {
    console.error('Check the network connection and try again.');
  }
  console.error('');
  console.error('The TV reads port 80 only. Do not use --port for the TV.');
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  const zipExists = fs.existsSync(ZIP_PATH);
  console.log('');
  console.log('TRILORA TV sync server is running.');
  console.log('');
  console.log('  Laptop IP address (enter this in the TV IP Setting menu): ' + IP);
  console.log('  Port: ' + PORT);
  console.log('');
  console.log('  Test from another device on the same Wi-Fi:');
  console.log('    http://' + HOST_PORT + '/widgetlist.xml');
  console.log('    http://' + HOST_PORT + '/widgets/' + ZIP_NAME);
  console.log('');
  if (PORT !== 80) {
    console.log('  NOTE: the TV IP Setting has no port field and reads port 80 only.');
    console.log('  Use this port for the desktop browser preview. For the TV, start the server without --port.');
    console.log('');
  }
  if (!zipExists) {
    console.log('  WARNING: ' + ZIP_PATH + ' does not exist yet.');
    console.log('  Run tools/build-widget.sh, then start this server again.');
  } else {
    console.log('  Widget zip: ' + ZIP_PATH + ' (' + fs.statSync(ZIP_PATH).size + ' bytes)');
  }
  console.log('  If the TV cannot connect, allow Node.js and port ' + PORT + ' in the laptop firewall (private networks).');
  console.log('  Stop the server with Ctrl+C.');
  console.log('');
});
