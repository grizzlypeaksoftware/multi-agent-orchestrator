/**
 * Chapter 4: Basic Router
 *
 * The router is the most important component in a multi-agent system.
 * It classifies incoming requests and picks the right specialist agent.
 *
 * This is the simplest router: a structured output call that returns
 * which agent should handle the request.
 *
 * Run: node basic-router.js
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

// The agent registry — the router needs to know what's available
const agents = [codeAgent, researchAgent, writingAgent, dataAgent];

/**
 * Build the router's system prompt dynamically from the registered agents.
 * This scales automatically as you add or remove agents.
 */
function buildRouterPrompt(agents) {
  const agentList = agents
    .map((a) => `- "${a.name}": ${a.description}`)
    .join('\n');

  return `You are a request router for a multi-agent system. Your job is to analyze the user's message and decide which specialist agent should handle it.

Available agents:
${agentList}

Respond with ONLY a JSON object in this exact format:
{"agent": "<agent_name>", "reasoning": "<one sentence explaining why>"}

Choose the single best agent for the request. If the request is ambiguous, pick the most likely match.`;
}

/**
 * Route a user message to the best agent.
 */
async function route(userMessage) {
  const response = await openai.chat.completions.create({
    model: MODEL,
    max_tokens: 150,
    messages: [
      { role: 'system', content: buildRouterPrompt(agents) },
      { role: 'user', content: userMessage },
    ],
  });

  const text = response.choices[0].message.content.trim();

  try {
    // Parse the JSON response — strip markdown code fences if present
    const cleaned = text.replace(/```json\n?|\n?```/g, '').trim();
    const result = JSON.parse(cleaned);
    return result;
  } catch {
    // If JSON parsing fails, try to extract the agent name
    const match = text.match(/"agent"\s*:\s*"(\w+)"/);
    return {
      agent: match ? match[1] : 'writing',
      reasoning: 'Fallback: could not parse router response',
    };
  }
}

// --- Demo ---

const testMessages = [
  'Review this Python function for bugs: def add(a, b): return a - b',
  'What are the latest trends in renewable energy?',
  'Write a product description for a new smart water bottle',
  'Analyze this sales data: Q1: $50k, Q2: $65k, Q3: $58k, Q4: $72k',
  'How do I fix a memory leak in my Node.js application?',
  'Draft an email to the team about the upcoming hackathon',
];

console.log('='.repeat(60));
console.log('BASIC ROUTER');
console.log('Classifying requests → picking the right agent');
console.log('='.repeat(60));
console.log();

for (const message of testMessages) {
  const result = await route(message);
  const agent = agents.find((a) => a.name === result.agent);
  const agentResponse = agent
    ? await agent.process(message)
    : `[Unknown agent: ${result.agent}]`;

  console.log(`User: ${message}`);
  console.log(`  → Routed to: ${result.agent}`);
  console.log(`  → Reasoning: ${result.reasoning}`);
  console.log(`  → Response: ${agentResponse}`);
  console.log();
}
