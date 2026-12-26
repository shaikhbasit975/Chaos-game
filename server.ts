import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import { PROTOCOL_VERSION } from './src/engine/deckConfig';
import { RoomHub, type Conn } from './src/network/roomHub';
import type { ClientToServerMsg } from './src/network/protocol';

const PORT = Number(process.env.PORT) || 3000;
const hub = new RoomHub(5);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: hub.roomCount, protocolVersion: PROTOCOL_VERSION });
  });
  app.get('/api/rooms', (_req, res) => {
    res.json({ rooms: hub.listings() });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 32768 });

  wss.on('connection', (ws: WebSocket) => {
    const conn: Conn = {
      send: (msg) => {
        if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
      },
    };
    ws.on('message', (raw) => {
      try {
        hub.handle(conn, JSON.parse(raw.toString()) as ClientToServerMsg);
      } catch {
        conn.send({ type: 'error', message: 'Invalid message' });
      }
    });
    ws.on('close', () => hub.drop(conn));
    ws.on('error', () => hub.drop(conn));
  });

  setInterval(() => hub.sweepIdle(), 5 * 60 * 1000).unref();

  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(process.cwd(), 'dist');

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Chaos Cards server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Chaos Cards server:', err);
  process.exit(1);
});
