/**
 * Chapter 7: Orchestrator with Memory
 *
 * The full orchestrator with shared memory: conversations persist across
 * agent switches, user profiles are maintained, and long histories
 * get summarized automatically.
 *
 * Run: node demo-with-memory.js
 */

import OpenAI from 'openai';
import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

import { InMemoryStore } from './in-memory-store.js';
import { Summarizer } from './summarizer.js';
import { ProfileManager } from './user-profiles.js';
import { TaskManager } from './task-state.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '..', '..', '.env') });

const openai = new OpenAI();
const MODEL = process.env.MODEL || 'gpt-4o';

// --- Memory-Aware Agent ---

async function processWithMemory(store, summarizer, profiles, userMessage, sessionId, agentName) {
  // Get conversation history
  let history = await store.getHistory(sessionId);

  // Auto-summarize if history is too long
  if (history.length > 12) {
    console.log('  [Memory] Summarizing old messages...');
    const messages = history.map((m) => ({ role: m.role, content: m.content }));
    const compressed = await summarizer.compress(messages, 6);
    await store.setHistory(sessionId, compressed.map((m) => ({ ...m, timestamp: Date.now() })));
    history = await store.getHistory(sessionId);
    console.log(`  [Memory] Compressed to ${history.length} messages`);
  }

  // Build messages with history + user profile
  const profile = await profiles.getProfile(sessionId);
  const profileStr = profiles.formatForPrompt(profile);

  let systemPrompt = `You are a helpful ${agentName} agent. Be concise and specific.`;
  if (profileStr) {
    systemPrompt += `\n\nUser profile:\n${profileStr}`;
  }

  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.map((m) => ({ role: m.role, content: m.content })),
    { role: 'user', content: userMessage },
  ];

  const response = await openai.chat.completions.create({
    model: MODEL,
    max_tokens: 1024,
    messages,
  });

  const reply = response.choices[0].message.content;

  // Store the exchange
  await store.append(sessionId, { role: 'user', content: userMessage });
  await store.append(sessionId, { role: 'assistant', content: reply });

  // Extract and update profile hints
  const hints = profiles.extractProfileHints(userMessage);
  if (Object.keys(hints).length > 0) {
    await profiles.updateProfile(sessionId, hints);
    console.log(`  [Profile] Updated: ${JSON.stringify(hints)}`);
  }

  return reply;
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('ORCHESTRATOR WITH SHARED MEMORY');
  console.log('Conversation persists across agent switches');
  console.log('='.repeat(60));
  console.log();

  const store = new InMemoryStore();
  const summarizer = new Summarizer();
  const profiles = new ProfileManager(store);
  const tasks = new TaskManager(store);
  const sessionId = 'session-1';

  // Simulate a multi-turn conversation that switches agents
  const exchanges = [
    { agent: 'research', message: "I'm a senior Node.js developer. What are the current best practices for API rate limiting?" },
    { agent: 'code', message: 'Show me a simple rate limiter implementation based on what we just discussed.' },
    { agent: 'writing', message: 'Now write a brief README section explaining how to use the rate limiter.' },
    { agent: 'data', message: 'If our API handles 10,000 requests per minute and we set a rate limit of 100 req/min per user, how many concurrent users can we support?' },
  ];

  for (const { agent, message } of exchanges) {
    console.log(`\nUser → [${agent}]: ${message}`);
    console.log();

    const reply = await processWithMemory(store, summarizer, profiles, message, sessionId, agent);
    console.log(`[${agent}]: ${reply.substring(0, 300)}${reply.length > 300 ? '...' : ''}`);
    console.log();

    // Show memory state
    const count = await store.getMessageCount(sessionId);
    console.log(`  [Memory] ${count} messages in session`);
    console.log('-'.repeat(60));
  }

  // Show final profile
  const profile = await profiles.getProfile(sessionId);
  console.log('\n--- Final User Profile ---');
  console.log(JSON.stringify(profile, null, 2));
}

demo().catch(console.error);
