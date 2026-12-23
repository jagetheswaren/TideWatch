import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { v4 as uuidv4 } from 'uuid';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Resolve public/ identically from src/index.ts (tsx) and dist/index.js (node)
const publicDir = fs.existsSync(path.resolve(__dirname, 'public'))
  ? path.resolve(__dirname, 'public')
  : path.resolve(__dirname, '../public');

const PORT = Number(process.env.PORT || 5000);
const RAW_CORS = process.env.CORS_ORIGIN || 'http://localhost:5173';
const CORS_ORIGINS = RAW_CORS.split(',').map((s) => s.trim()).filter(Boolean);
const HARDWARE_ENABLED = process.env.HARDWARE_ENABLED === 'true';

const ALLOWED_SOURCES = new Set(['keyboard', 'webcam', 'mobile', 'hardware']);

const app = express();
app.use(cors({ origin: CORS_ORIGINS.length === 1 ? CORS_ORIGINS[0] : CORS_ORIGINS, credentials: true }));
app.use(express.json());
app.use(express.static(publicDir));

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'tidewatch-backend',
    port: PORT,
    hardwareEnabled: HARDWARE_ENABLED,
    activeSessions: sessions.size
  });
});

app.get('/api/session', (_req, res) => {
  res.json({ ok: true, socketUrl: process.env.VITE_SOCKET_URL || `http://localhost:${PORT}` });
});

app.get('/controller', (_req, res) => {
  res.sendFile(path.join(publicDir, 'controller.html'));
});

const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: CORS_ORIGINS.length === 1 ? CORS_ORIGINS[0] : CORS_ORIGINS,
    methods: ['GET', 'POST']
  },
  path: '/socket.io'
});

interface SessionRecord {
  id: string;
  pairingToken: string;
  createdAt: number;
  hostSocketId: string;
  players: Map<string, any>;
  npcs: any[];
  worldState: Record<string, any>;
  mission: any;
  hardwareConnected: boolean;
}

// In-memory sessions (optional MongoDB persistence planned for a later phase)
const sessions = new Map<string, SessionRecord>();

function createSession(hostSocketId: string, playerName = 'Rescuer'): SessionRecord {
  const id = 'sess_' + uuidv4().slice(0, 8);
  const pairingToken = uuidv4().replace(/-/g, '').slice(0, 6).toUpperCase();
  const safeName = typeof playerName === 'string' ? playerName.slice(0, 32) : 'Rescuer';
  const session: SessionRecord = {
    id,
    pairingToken,
    createdAt: Date.now(),
    hostSocketId,
    players: new Map([
      [
        'player-1',
        { id: 'player-1', name: safeName, x: 0, y: 1, z: 2, health: 1, stamina: 1, score: 0, mode: 'rescue', connectedDevices: [] }
      ]
    ]),
    npcs: [],
    worldState: {
      timeOfDay: 12,
      weather: { type: 'clear', intensity: 0, windSpeed: 0 },
      ocean: { waveHeight: 0.6, waveFrequency: 1, currentStrength: 0.3, rippleCurrentZones: [] },
      environment: { visibility: 1, temperature: 28 },
      time: { timeOfDay: 12, dayNightCycleSpeed: 0.3 },
      godMode: false,
      version: 0
    },
    mission: null,
    hardwareConnected: false
  };
  sessions.set(id, session);
  return session;
}

io.on('connection', (socket) => {
  console.log('[socket] connected', socket.id);

  socket.on('session:create', (data, cb) => {
    const session = createSession(socket.id, data?.playerName);
    socket.data.sessionId = session.id;
    socket.join(session.id);
    cb?.({ sessionId: session.id, pairingToken: session.pairingToken });
    io.to(session.id).emit('session:joined', { sessionId: session.id, pairingToken: session.pairingToken });
  });

  socket.on('session:join', (rawToken, cb) => {
    const token = typeof rawToken === 'string' ? rawToken.trim().toUpperCase() : '';
    if (!token || token.length > 12) {
      return cb?.({ ok: false, error: 'invalid token' });
    }
    let target: SessionRecord | null = null;
    for (const [id, s] of sessions) {
      if (s.pairingToken === token) {
        target = s;
        socket.data.sessionId = id;
        break;
      }
    }
    if (!target) return cb?.({ ok: false, error: 'session not found for token' });
    socket.join(target.id);
    cb?.({ ok: true, sessionId: target.id });
    socket.emit('state:sync', {
      worldState: target.worldState,
      npcs: target.npcs,
      mission: target.mission
    });
  });

  socket.on('input:game', (input) => {
    const sessionId = socket.data.sessionId as string | undefined;
    if (!sessionId || !input || typeof input !== 'object') return;
    if (!ALLOWED_SOURCES.has(input.source) || typeof input.action !== 'string' || input.action.length > 48) return;
    const value = typeof input.value === 'number' && Number.isFinite(input.value) ? input.value : 1;
    socket.to(sessionId).emit('input:game', {
      source: input.source,
      action: input.action,
      value,
      timestamp: Date.now(),
      playerId: socket.id
    });
  });

  socket.on('god:command', (cmd) => {
    const sessionId = socket.data.sessionId as string | undefined;
    if (!sessionId || !cmd || typeof cmd !== 'object' || typeof cmd.type !== 'string') return;
    const session = sessions.get(sessionId);
    if (!session) return;
    socket.to(sessionId).emit('god:command', cmd);
  });

  socket.on('hardware:status', (data) => {
    const sessionId = socket.data.sessionId as string | undefined;
    if (!sessionId) return;
    const session = sessions.get(sessionId);
    if (session) session.hardwareConnected = Boolean(data?.connected);
    io.to(sessionId).emit('hardware:status', { connected: Boolean(data?.connected) });
  });

  socket.on('disconnect', () => {
    const sessionId = socket.data.sessionId as string | undefined;
    if (sessionId) {
      const session = sessions.get(sessionId);
      if (session && session.hostSocketId === socket.id) {
        sessions.delete(sessionId);
      }
    }
    console.log('[socket] disconnected', socket.id);
  });
});

server.listen(PORT, () => {
  console.log(`[TideWatch backend] listening on http://localhost:${PORT}`);
  console.log(`[TideWatch backend] CORS origins: ${CORS_ORIGINS.join(', ')}`);
  console.log(`[TideWatch backend] public dir: ${publicDir}`);
  console.log(`[TideWatch backend] hardware enabled: ${HARDWARE_ENABLED}`);
});

export { app, server, io };
