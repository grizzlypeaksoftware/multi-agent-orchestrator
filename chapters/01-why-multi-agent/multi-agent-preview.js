/**
 * Chapter 1: Multi-Agent Preview
 *
 * A taste of what multi-agent looks like: a simple router picks the right
 * specialist agent, and each specialist has a focused system prompt and
 * only the tools it needs.
 *
 * This is intentionally simple — no abstractions, no classes, just raw
 * API calls to show the concept. We'll build the real thing in later chapters.
 *
 * Run: node multi-agent-preview.js
 */

import OpenAI from 'openai';
import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '..', '..', '.env') });

const openai = new OpenAI();
const MODEL = process.env.MODEL || 'gpt-4o';

// --- Specialist system prompts: small, focused, effective ---

const agents = {
  code: {
    name: 'Code Reviewer',
    systemPrompt:
      'You are a code review specialist. Review code for bugs, performance issues, and style. Be specific and actionable. Suggest improved code when relevant.',
  },
  writer: {
    name: 'Writer',
    systemPrompt:
      'You are a professional copywriter. Write concise, compelling content. Match the requested tone and format. No fluff.',
  },
  analyst: {
    name: 'Data Analyst',
    systemPrompt:
      'You are a data analyst. Analyze numbers, find trends, compute statistics, and flag anomalies. Show your work with specific numbers.',
  },
};

// --- The router: a simple classification call ---

async function routeRequest(userMessage) {
  const response = await openai.chat.completions.create({
    model: MODEL,
    max_tokens: 50,
    messages: [
      {
        role: 'system',
        content: `You are a request router. Classify the user's message into exactly one category.
Reply with ONLY one of these words: code, writer, analyst`,
      },
      { role: 'user', content: userMessage },
    ],
  });

  const classification = response.choices[0].message.content.trim().toLowerCase();
  return agents[classification] || agents.writer; // fallback to writer
}

// --- Process with the chosen specialist ---

async function processWithAgent(agent, userMessage) {
  const response = await openai.chat.completions.create({
    model: MODEL,
    max_tokens: 1024,
    messages: [
      { role: 'system', content: agent.systemPrompt },
      { role: 'user', content: userMessage },
    ],
  });

  return response.choices[0].message.content;
}

// --- Demo ---

const requests = [
  `Review this function for bugs and performance:

function findDuplicates(arr) {
  let dupes = [];
  for (let i = 0; i < arr.length; i++) {
    for (let j = 0; j < arr.length; j++) {
      if (i !== j && arr[i] === arr[j] && !dupes.includes(arr[i])) {
        dupes.push(arr[i]);
      }
    }
  }
  return dupes;
}`,

  'Write a short, punchy product description for noise-canceling headphones aimed at remote workers. Under 80 words.',

  `Monthly revenue (thousands): Jan: 120, Feb: 135, Mar: 128, Apr: 142, May: 155, Jun: 148, Jul: 162, Aug: 171, Sep: 158, Oct: 180, Nov: 195, Dec: 210. Calculate the average, growth trend, and flag outliers.`,
];

async function runMultiAgent() {
  console.log('='.repeat(60));
  console.log('MULTI-AGENT PREVIEW');
  console.log('Router picks the right specialist for each request');
  console.log('='.repeat(60));
  console.log();

  for (const message of requests) {
    // Step 1: Route
    const agent = await routeRequest(message);
    console.log(`--- Routed to: ${agent.name} ---`);
    console.log();

    // Step 2: Process with specialist
    const start = Date.now();
    const result = await processWithAgent(agent, message);
    const elapsed = Date.now() - start;

    console.log(result);
    console.log();
    console.log(
      `  [Agent: ${agent.name} | System prompt: ${agent.systemPrompt.length} chars | ${elapsed}ms]`
    );
    console.log();
  }

  console.log('='.repeat(60));
  console.log('Each agent got a focused system prompt — no wasted tokens on');
  console.log('irrelevant instructions. The router adds a small overhead but');
  console.log('the specialist responses are more precise.');
  console.log('='.repeat(60));
}

runMultiAgent().catch(console.error);
