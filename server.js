import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { WebSocketServer } from 'ws';
import { randomBytes } from 'node:crypto';

const ROOT = path.resolve('public');
const PORT = Number(process.env.PORT || 8080);
const rooms = new Map();
const mime = {
  '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8', '.glb':'model/gltf-binary',
  '.png':'image/png', '.mp3':'audio/mpeg', '.json':'application/json'
};
const server = http.createServer((req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (req.url === '/health') {
    res.writeHead(200, {'Content-Type':'application/json; charset=utf-8'});
    return res.end(JSON.stringify({ok:true, service:'THE HOLLOW', rooms:rooms.size}));
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, {'Allow':'GET, HEAD'}); return res.end('Method not allowed');
  }
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch { res.writeHead(400); return res.end('Bad request'); }
  if (pathname === '/') pathname = '/index.html';
  const file = path.resolve(ROOT, '.' + pathname);
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) {
    res.writeHead(403); return res.end('Forbidden');
  }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(err.code === 'ENOENT' ? 404 : 500); return res.end(err.code === 'ENOENT' ? 'Not found' : 'Server error'); }
    res.writeHead(200, {
      'Content-Type': mime[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': path.extname(file) === '.html' ? 'no-cache' : 'public, max-age=3600'
    });
    res.end(req.method === 'HEAD' ? undefined : data);
  });
});

const wss = new WebSocketServer({server, maxPayload: 16 * 1024});
function send(ws, obj) { if (ws.readyState === 1) ws.send(JSON.stringify(obj)); }
function broadcast(room, obj) { for (const p of room.players.values()) send(p.ws, obj); }
function snapshot(room) {
  return {type:'room', code:room.code, players:[...room.players.values()].map(p => ({
    id:p.id, name:p.name, character:p.character, ready:p.ready, x:p.x, z:p.z, yaw:p.yaw
  }))};
}
function cleanRoom(room) { if (room.players.size === 0) rooms.delete(room.code); }

wss.on('connection', ws => {
  let player = null, room = null;
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw.toString()); } catch { return send(ws, {type:'error', message:'Invalid message.'}); }
    if (!m || typeof m.type !== 'string') return;
    if (m.type === 'create' || m.type === 'join') {
      if (player) return;
      let code = String(m.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
      if (m.type === 'create') {
        do { code = randomBytes(3).toString('hex').toUpperCase(); } while (rooms.has(code));
        rooms.set(code, {code, players:new Map(), started:false, created:Date.now()});
      }
      room = rooms.get(code);
      if (!room) return send(ws, {type:'error', message:'Room not found. Check the code.'});
      if (room.started || room.players.size >= 3) { room = null; return send(ws, {type:'error', message:'This room is full or already started.'}); }
      player = {id:randomBytes(8).toString('hex'), ws, name:String(m.name || 'Player').trim().slice(0,18) || 'Player', character:null, ready:false, x:0, z:0, yaw:0};
      room.players.set(player.id, player);
      send(ws, {type:'joined', id:player.id, code}); broadcast(room, snapshot(room)); return;
    }
    if (!player || !room) return;
    if (m.type === 'select') {
      if (!['Arsam','Arian','Karen'].includes(m.character)) return;
      if ([...room.players.values()].some(p => p.id !== player.id && p.character === m.character))
        return send(ws, {type:'error', message:'That character is already taken.'});
      player.character = m.character; player.ready = false; broadcast(room, snapshot(room));
    } else if (m.type === 'ready') {
      player.ready = !!m.value; broadcast(room, snapshot(room));
    } else if (m.type === 'start') {
      if ([...room.players.values()][0]?.id !== player.id) return;
      if (room.players.size !== 3 || ![...room.players.values()].every(p => p.ready && p.character))
        return send(ws, {type:'error', message:'All three players must choose a character and ready up.'});
      room.started = true; room.startedAt = Date.now(); broadcast(room, {type:'start', startedAt:room.startedAt});
    } else if (m.type === 'state') {
      if (!room.started) return;
      player.x = Number.isFinite(m.x) ? Math.max(-100, Math.min(100, m.x)) : player.x;
      player.z = Number.isFinite(m.z) ? Math.max(-150, Math.min(20, m.z)) : player.z;
      player.yaw = Number.isFinite(m.yaw) ? m.yaw : player.yaw;
      broadcast(room, {type:'state', id:player.id, x:player.x, z:player.z, yaw:player.yaw});
    } else if (m.type === 'objective') {
      if (!room.started) return;
      const index = Math.max(0, Math.min(5, Math.floor(Number(m.index) || 0)));
      broadcast(room, {type:'objective', index, by:player.name});
    } else if (m.type === 'ping') send(ws, {type:'pong', time:Date.now()});
  });
  ws.on('close', () => {
    if (player && room) { room.players.delete(player.id); broadcast(room, snapshot(room)); cleanRoom(room); }
  });
  ws.on('error', () => {});
});

server.listen(PORT, '0.0.0.0', () => console.log(`THE HOLLOW listening on ${PORT}`));
