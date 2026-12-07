import http from 'http';
import mongoose from 'mongoose';
import client from './discord.js';
import log from './logger.js';

const port = Number(process.env.HEALTH_PORT) || 3000;
let server: http.Server | undefined;

function getStatus() {
  const discord = client.isReady();
  const database = mongoose.connection.readyState === mongoose.ConnectionStates.connected;
  return { ok: discord && database, discord, database };
}

export function start(): void {
  if (server) return;
  server = http.createServer((req, res) => {
    if (req.method === 'GET' && req.url === '/health') {
      const status = getStatus();
      res.writeHead(status.ok ? 200 : 503, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(status));
      return;
    }
    res.writeHead(404).end();
  });
  server.on('error', (err) => {
    log.error(`Health server error: ${err.message}`);
  });
  server.listen(port, () => {
    log.info(`Health check listening on port ${port}`);
  });
}

export async function stop(): Promise<void> {
  if (!server) return;
  await new Promise<void>((resolve) => server?.close(() => resolve()));
  server = undefined;
}
