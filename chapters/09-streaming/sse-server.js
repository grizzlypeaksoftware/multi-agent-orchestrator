/**
 * Chapter 9: Server-Sent Events (SSE) Streaming
 *
 * Streams LLM responses to the browser in real time using SSE.
 * SSE is simpler than WebSockets for server→client streaming.
 *
 * Run: node sse-server.js
 * Then open http://localhost:3000 in your browser.
 */

import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import OpenAI from 'openai';
import { config } from 'dotenv';
import { resolve } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '..', '..', '.env') });

const app = express();
app.use(express.json());
app.use(express.static(join(__dirname, 'public')));

const MODEL = process.env.MODEL || 'gpt-4o';

/**
 * SSE endpoint: streams agent responses token by token.
 *
 * Protocol:
 *   - Content-Type: text/event-stream
 *   - Each event: `data: {"token": "..."}\n\n`
 *   - Final event: `data: {"done": true, "usage": {...}}\n\n`
 */
app.post('/api/chat', async (req, res) => {
  const { message, agent = 'general' } = req.body;

  // Set SSE headers
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });

  const systemPrompts = {
    general: 'You are a helpful assistant. Be concise.',
    research: 'You are a research specialist. Provide well-sourced answers.',
    code: 'You are a code specialist. Provide clean, working code examples.',
    writing: 'You are a writing specialist. Help with clear, engaging prose.',
  };

  try {
    const openai = new OpenAI();
    const stream = await openai.chat.completions.create({
      model: MODEL,
      messages: [
        { role: 'system', content: systemPrompts[agent] || systemPrompts.general },
        { role: 'user', content: message },
      ],
      stream: true,
    });

    let totalTokens = 0;
    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta;
      if (delta?.content) {
        totalTokens++;
        res.write(`data: ${JSON.stringify({ token: delta.content })}\n\n`);
      }

      // Check for finish
      if (chunk.choices[0]?.finish_reason === 'stop') {
        res.write(
          `data: ${JSON.stringify({
            done: true,
            usage: chunk.usage || { estimated_tokens: totalTokens },
          })}\n\n`
        );
      }
    }
  } catch (err) {
    res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
  }

  res.end();
});

/**
 * SSE endpoint: streams from multiple agents in parallel.
 * Each event includes the agent name so the client can route to the right panel.
 */
app.post('/api/multi-chat', async (req, res) => {
  const { message, agents = ['research', 'code'] } = req.body;

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });

  const systemPrompts = {
    research: 'You are a research specialist. Be concise and factual.',
    code: 'You are a code specialist. Provide working code.',
    writing: 'You are a writing specialist. Be clear and engaging.',
  };

  // Stream all agents in parallel
  const streamPromises = agents.map(async (agent) => {
    try {
      const openai = new OpenAI();
      const stream = await openai.chat.completions.create({
        model: MODEL,
        messages: [
          { role: 'system', content: systemPrompts[agent] || 'You are a helpful assistant.' },
          { role: 'user', content: message },
        ],
        stream: true,
      });

      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta;
        if (delta?.content) {
          res.write(`data: ${JSON.stringify({ agent, token: delta.content })}\n\n`);
        }
        if (chunk.choices[0]?.finish_reason === 'stop') {
          res.write(`data: ${JSON.stringify({ agent, done: true })}\n\n`);
        }
      }
    } catch (err) {
      res.write(`data: ${JSON.stringify({ agent, error: err.message })}\n\n`);
    }
  });

  await Promise.all(streamPromises);
  res.write(`data: ${JSON.stringify({ allDone: true })}\n\n`);
  res.end();
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`SSE streaming server running at http://localhost:${PORT}`);
  console.log('Open in browser to see the streaming client.');
});
