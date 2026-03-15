/**
 * Chapter 9: WebSocket Alternative
 *
 * SSE is great for server→client, but WebSockets allow bidirectional
 * communication. Useful for: cancel buttons, user interrupts,
 * and real-time back-and-forth conversations.
 *
 * Uses Node's built-in http + a minimal WebSocket implementation
 * (no external WebSocket library needed for the concepts).
 *
 * This demo simulates the WebSocket pattern with EventEmitter
 * to show the concepts without requiring a WS library.
 *
 * Run: node websocket-alt.js
 */

import { EventEmitter } from 'events';

/**
 * Simulates a WebSocket connection using EventEmitter.
 * In production, you'd use `ws` or `socket.io`.
 */
class SimulatedSocket extends EventEmitter {
  constructor(name) {
    super();
    this.name = name;
    this.connected = true;
  }

  send(data) {
    if (!this.connected) return;
    const message = typeof data === 'string' ? data : JSON.stringify(data);
    // Simulate network delivery
    setTimeout(() => this.emit('message', message), 5);
  }

  close() {
    this.connected = false;
    this.emit('close');
  }
}

/**
 * Create a linked pair of sockets (client ↔ server).
 */
function createSocketPair() {
  const client = new SimulatedSocket('client');
  const server = new SimulatedSocket('server');

  // Wire them together
  const origClientSend = client.send.bind(client);
  const origServerSend = server.send.bind(server);

  client.send = (data) => {
    if (!client.connected) return;
    const msg = typeof data === 'string' ? data : JSON.stringify(data);
    setTimeout(() => server.emit('message', msg), 5);
  };

  server.send = (data) => {
    if (!server.connected) return;
    const msg = typeof data === 'string' ? data : JSON.stringify(data);
    setTimeout(() => client.emit('message', msg), 5);
  };

  client.on('close', () => { if (server.connected) { server.connected = false; server.emit('close'); } });
  server.on('close', () => { if (client.connected) { client.connected = false; client.emit('close'); } });

  return { client, server };
}

/**
 * Server-side handler: processes messages and streams responses.
 */
function setupServer(socket) {
  let currentAbort = null;

  socket.on('message', async (raw) => {
    const msg = JSON.parse(raw);

    switch (msg.type) {
      case 'chat': {
        // Cancel any in-flight generation
        if (currentAbort) currentAbort.abort();
        const abort = new AbortController();
        currentAbort = abort;

        socket.send({ type: 'status', status: 'thinking' });

        // Simulate streaming response
        const words = `Here is my response to "${msg.content}". I'll break this down into several key points for clarity.`.split(' ');

        socket.send({ type: 'stream_start', id: msg.id });

        for (const word of words) {
          if (abort.signal.aborted) {
            socket.send({ type: 'stream_cancelled', id: msg.id });
            return;
          }
          await new Promise((r) => setTimeout(r, 40));
          socket.send({ type: 'token', id: msg.id, content: word + ' ' });
        }

        socket.send({ type: 'stream_end', id: msg.id });
        if (currentAbort === abort) currentAbort = null;
        break;
      }

      case 'cancel': {
        if (currentAbort) {
          currentAbort.abort();
          currentAbort = null;
          socket.send({ type: 'cancelled', id: msg.id });
        }
        break;
      }

      case 'ping': {
        socket.send({ type: 'pong' });
        break;
      }
    }
  });
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('WEBSOCKET ALTERNATIVE');
  console.log('Bidirectional streaming with cancel support');
  console.log('='.repeat(60));
  console.log();

  const { client, server } = createSocketPair();
  setupServer(server);

  // --- Scenario 1: Normal chat ---
  console.log('--- Normal Chat ---');
  await new Promise((resolve) => {
    let response = '';
    const handler = (raw) => {
      const msg = JSON.parse(raw);
      if (msg.type === 'token') {
        response += msg.content;
      }
      if (msg.type === 'stream_end') {
        console.log(`  Response: ${response}`);
        client.removeListener('message', handler);
        resolve();
      }
    };
    client.on('message', handler);
    client.send({ type: 'chat', id: '1', content: 'Hello' });
  });
  console.log();

  // --- Scenario 2: Cancel mid-stream ---
  console.log('--- Cancel Mid-Stream ---');
  await new Promise((resolve) => {
    let response = '';
    let tokenCount = 0;

    const handler = (raw) => {
      const msg = JSON.parse(raw);
      if (msg.type === 'token') {
        response += msg.content;
        tokenCount++;
        // Cancel after 5 tokens
        if (tokenCount === 5) {
          console.log(`  [Cancelling after ${tokenCount} tokens]`);
          client.send({ type: 'cancel', id: '2' });
        }
      }
      if (msg.type === 'stream_cancelled' || msg.type === 'cancelled') {
        console.log(`  Partial: ${response.trim()}`);
        client.removeListener('message', handler);
        resolve();
      }
    };
    client.on('message', handler);
    client.send({ type: 'chat', id: '2', content: 'Tell me about agents' });
  });
  console.log();

  // --- Scenario 3: Interrupt with new message ---
  console.log('--- Interrupt with New Message ---');
  await new Promise((resolve) => {
    let currentId = null;
    let responses = {};

    const handler = (raw) => {
      const msg = JSON.parse(raw);
      if (msg.type === 'stream_start') {
        currentId = msg.id;
        responses[msg.id] = '';
      }
      if (msg.type === 'token' && msg.id) {
        responses[msg.id] = (responses[msg.id] || '') + msg.content;
      }
      if (msg.type === 'stream_cancelled') {
        console.log(`  Message ${msg.id} interrupted: "${(responses[msg.id] || '').trim()}"`);
      }
      if (msg.type === 'stream_end') {
        console.log(`  Message ${msg.id} complete: "${(responses[msg.id] || '').trim()}"`);
        if (msg.id === '4') {
          client.removeListener('message', handler);
          resolve();
        }
      }
    };
    client.on('message', handler);

    // Send first message, then interrupt with second
    client.send({ type: 'chat', id: '3', content: 'First question' });
    setTimeout(() => {
      client.send({ type: 'chat', id: '4', content: 'Actually, new question' });
    }, 200);
  });
  console.log();

  // Cleanup
  client.close();
  console.log('WebSocket patterns demonstrated.');
}

demo().catch(console.error);
