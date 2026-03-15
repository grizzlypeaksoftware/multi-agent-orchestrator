/**
 * Chapter 7: Context Window Management
 *
 * Strategies for managing the context window as conversations grow:
 * - Sliding window: keep the last N messages
 * - Summarize + recent: compress old messages, keep recent ones
 * - Token-aware: estimate tokens and trim to fit
 *
 * Run: node context-window.js
 */

import { InMemoryStore } from './in-memory-store.js';

// --- Strategy 1: Sliding Window ---

function slidingWindow(messages, windowSize = 10) {
  if (messages.length <= windowSize) return messages;
  return messages.slice(-windowSize);
}

// --- Strategy 2: Token-Aware Trimming ---

// Rough token estimation: ~4 chars per token for English text
function estimateTokens(text) {
  return Math.ceil(text.length / 4);
}

function tokenAwareTrim(messages, maxTokens = 4000) {
  let totalTokens = 0;
  const result = [];

  // Work backwards from most recent
  for (let i = messages.length - 1; i >= 0; i--) {
    const msgTokens = estimateTokens(messages[i].content);
    if (totalTokens + msgTokens > maxTokens) break;
    totalTokens += msgTokens;
    result.unshift(messages[i]);
  }

  return { messages: result, estimatedTokens: totalTokens };
}

// --- Strategy 3: Priority-Based ---

function priorityTrim(messages, maxMessages = 10) {
  if (messages.length <= maxMessages) return messages;

  // Always keep: first message (sets context) and last N messages
  const first = messages[0];
  const recent = messages.slice(-(maxMessages - 1));

  return [first, ...recent];
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('CONTEXT WINDOW STRATEGIES');
  console.log('='.repeat(60));
  console.log();

  // Build a fake conversation
  const store = new InMemoryStore();
  const sessionId = 'demo';

  const exchanges = [
    ['Tell me about Node.js streams', 'Node.js streams are objects that let you read or write data continuously...'],
    ['What are the four types?', 'Readable, Writable, Duplex, and Transform streams...'],
    ['Show me a readable stream example', 'const { Readable } = require("stream"); const readable = new Readable({...})...'],
    ['How about writable?', 'const { Writable } = require("stream"); const writable = new Writable({...})...'],
    ['What about backpressure?', 'Backpressure happens when the writable stream cannot handle data as fast as...'],
    ['How do I pipe streams?', 'Use readable.pipe(writable). It handles backpressure automatically...'],
    ['Can I use async iterators?', 'Yes! for await (const chunk of readable) { ... } works great in Node 10+...'],
    ['What about error handling?', 'Always add error handlers: stream.on("error", (err) => { ... })...'],
    ['Show me pipeline()', 'const { pipeline } = require("stream/promises"); await pipeline(source, transform, dest)...'],
    ['Summarize everything', 'We covered all 4 stream types, backpressure, piping, async iteration, and pipeline()...'],
  ];

  for (const [q, a] of exchanges) {
    await store.append(sessionId, { role: 'user', content: q });
    await store.append(sessionId, { role: 'assistant', content: a });
  }

  const history = await store.getHistory(sessionId);
  console.log(`Full history: ${history.length} messages\n`);

  // Strategy 1: Sliding Window
  console.log('--- Sliding Window (last 6 messages) ---');
  const windowed = slidingWindow(history, 6);
  console.log(`Kept ${windowed.length} of ${history.length} messages`);
  windowed.forEach((m) => console.log(`  [${m.role}] ${m.content.substring(0, 60)}...`));
  console.log();

  // Strategy 2: Token-Aware
  console.log('--- Token-Aware (max 500 tokens) ---');
  const { messages: trimmed, estimatedTokens } = tokenAwareTrim(history, 500);
  console.log(`Kept ${trimmed.length} messages (~${estimatedTokens} tokens)`);
  trimmed.forEach((m) => console.log(`  [${m.role}] ${m.content.substring(0, 60)}...`));
  console.log();

  // Strategy 3: Priority (first + recent)
  console.log('--- Priority (first + last 5) ---');
  const prioritized = priorityTrim(history, 6);
  console.log(`Kept ${prioritized.length} messages`);
  prioritized.forEach((m) => console.log(`  [${m.role}] ${m.content.substring(0, 60)}...`));
}

demo().catch(console.error);
