/**
 * Chapter 12: Deployable Server
 *
 * A production-ready Express server wrapping the orchestrator.
 * Includes health checks, graceful shutdown, and request logging.
 *
 * Run: node server.js
 */

import express from 'express';
import { Config } from './env-config.js';
import { HealthChecker } from './health-checks.js';
import { Metrics } from './monitoring.js';
import { AgentPool } from './scaling-strategies.js';

const config = new Config();
const app = express();
app.use(express.json());

// Infrastructure
const health = new HealthChecker();
const metrics = new Metrics();
const pool = new AgentPool({ maxConcurrent: config.get('maxConcurrentRequests') });

// Health checks
health.register('memory', async () => ({ heapUsedMB: Math.round(process.memoryUsage().heapUsed / 1024 / 1024) }));
health.register('pool', async () => pool.getStatus());

// --- Routes ---

app.get('/healthz', (req, res) => {
  res.json(health.liveness());
});

app.get('/readyz', async (req, res) => {
  const status = await health.check();
  res.status(status.status === 'ok' ? 200 : 503).json(status);
});

app.get('/metrics', (req, res) => {
  res.json(metrics.export());
});

app.post('/api/chat', async (req, res) => {
  const start = Date.now();
  const { message, sessionId = 'default' } = req.body;

  if (!message) {
    return res.status(400).json({ error: 'message is required' });
  }

  metrics.increment('requests_total');

  try {
    const result = await pool.submit(async () => {
      // In production, this would call the real orchestrator
      await new Promise((r) => setTimeout(r, 100 + Math.random() * 200));
      return {
        agent: 'research',
        response: `Processed: ${message}`,
        usage: { promptTokens: 100, completionTokens: 50 },
      };
    });

    const latency = Date.now() - start;
    metrics.observe('request_latency_ms', latency);
    metrics.increment('requests_total', { status: 'ok' });

    res.json({
      ...result,
      latencyMs: latency,
    });
  } catch (err) {
    metrics.increment('requests_total', { status: 'error' });
    res.status(500).json({ error: err.message });
  }
});

// --- Graceful Shutdown ---

let server;

function gracefulShutdown(signal) {
  console.log(`\n${signal} received. Starting graceful shutdown...`);

  // Stop accepting new connections
  server.close(() => {
    console.log('HTTP server closed.');
    // In production: drain queues, close DB connections, flush metrics
    console.log('Cleanup complete. Exiting.');
    process.exit(0);
  });

  // Force exit after timeout
  setTimeout(() => {
    console.error('Forced shutdown after timeout.');
    process.exit(1);
  }, 10000);
}

// --- Start ---

const PORT = config.get('port');
server = app.listen(PORT, () => {
  console.log(`Orchestrator server running on port ${PORT}`);
  console.log(`Environment: ${config.get('nodeEnv')}`);
  console.log(`Endpoints:`);
  console.log(`  POST /api/chat     — send a message`);
  console.log(`  GET  /healthz      — liveness probe`);
  console.log(`  GET  /readyz       — readiness probe`);
  console.log(`  GET  /metrics      — metrics export`);
});

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
