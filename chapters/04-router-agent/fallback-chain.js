/**
 * Chapter 4: Fallback Chain
 *
 * What happens when the router isn't confident? Instead of failing,
 * we use a fallback chain:
 *
 *   1. Try the primary route
 *   2. If confidence is low, ask the user to clarify
 *   3. If routing fails entirely, use a general-purpose fallback
 *
 * Run: node fallback-chain.js
 */

import OpenAI from 'openai';
import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

import { codeAgent } from './agents/stub-code-agent.js';
import { researchAgent } from './agents/stub-research-agent.js';
import { writingAgent } from './agents/stub-writing-agent.js';
import { dataAgent } from './agents/stub-data-agent.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '..', '..', '.env') });

const openai = new OpenAI();
const MODEL = process.env.MODEL || 'gpt-4o';

const agents = [codeAgent, researchAgent, writingAgent, dataAgent];

const CONFIDENCE_THRESHOLD = 0.7;

// Fallback agent — handles anything no specialist can
const fallbackAgent = {
  name: 'general',
  description: 'General-purpose assistant for requests that do not match any specialist.',
  async process(userMessage) {
    const response = await openai.chat.completions.create({
      model: MODEL,
      max_tokens: 1024,
      messages: [
        { role: 'system', content: 'You are a helpful general-purpose assistant. Be concise.' },
        { role: 'user', content: userMessage },
      ],
    });
    return response.choices[0].message.content;
  },
};

async function routeWithConfidence(userMessage) {
  const agentList = agents
    .map((a) => `- "${a.name}": ${a.description}`)
    .join('\n');

  const response = await openai.chat.completions.create({
    model: MODEL,
    max_tokens: 200,
    messages: [
      {
        role: 'system',
        content: `You are a request router. Analyze the message and pick the best agent.

Available agents:
${agentList}

Respond with ONLY JSON: {"agent": "<name>", "confidence": <0.0-1.0>, "reasoning": "<why>"}`,
      },
      { role: 'user', content: userMessage },
    ],
  });

  try {
    const text = response.choices[0].message.content.trim();
    const cleaned = text.replace(/```json\n?|\n?```/g, '').trim();
    return JSON.parse(cleaned);
  } catch {
    return { agent: null, confidence: 0, reasoning: 'Router failed to respond' };
  }
}

/**
 * The fallback chain: route → check confidence → clarify or fallback
 */
async function routeWithFallback(userMessage) {
  console.log(`User: ${userMessage}`);

  // Step 1: Try the primary route
  const result = await routeWithConfidence(userMessage);
  const agent = agents.find((a) => a.name === result.agent);

  console.log(`  [Router] agent=${result.agent}, confidence=${result.confidence}`);
  console.log(`  [Router] ${result.reasoning}`);

  // Step 2: Check confidence
  if (agent && result.confidence >= CONFIDENCE_THRESHOLD) {
    // High confidence — route to the specialist
    console.log(`  → Routing to ${agent.name} (confidence: ${(result.confidence * 100).toFixed(0)}%)`);
    const response = await agent.process(userMessage);
    console.log(`  ${response}`);
    return;
  }

  if (agent && result.confidence >= 0.4) {
    // Medium confidence — would normally ask user to clarify
    // For this demo, we'll route but flag the uncertainty
    console.log(`  ⚠ Low confidence (${(result.confidence * 100).toFixed(0)}%) — would ask user to clarify`);
    console.log(`  → Routing to ${agent.name} anyway for demo purposes`);
    const response = await agent.process(userMessage);
    console.log(`  ${response}`);
    return;
  }

  // Step 3: Very low confidence or routing failed — use fallback
  console.log(`  ✗ Confidence too low or routing failed — using general fallback`);
  const response = await fallbackAgent.process(userMessage);
  console.log(`  [General Agent] ${response.substring(0, 200)}...`);
}

// --- Demo ---

console.log('='.repeat(60));
console.log('FALLBACK CHAIN');
console.log('route → check confidence → clarify or fallback');
console.log('='.repeat(60));
console.log();

// High confidence — should route cleanly
await routeWithFallback('Review this JavaScript function for performance issues: function sort(arr) { return arr.sort(); }');
console.log();

// Medium confidence — ambiguous
await routeWithFallback('Help me with this');
console.log();

// Should hit fallback — not clearly any agent's domain
await routeWithFallback('What is the meaning of life?');
console.log();

// Clear routing
await routeWithFallback('Analyze the revenue trend: Jan $10k, Feb $15k, Mar $12k, Apr $18k');
console.log();
