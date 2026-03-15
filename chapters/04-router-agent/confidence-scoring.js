/**
 * Chapter 4: Confidence Scoring
 *
 * A better router returns not just which agent to use, but HOW CONFIDENT
 * it is in that choice. This lets us handle ambiguous requests gracefully
 * instead of blindly routing them.
 *
 * Run: node confidence-scoring.js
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

// Confidence threshold — below this, we ask the user to clarify
const CONFIDENCE_THRESHOLD = 0.7;

function buildConfidenceRouterPrompt(agents) {
  const agentList = agents
    .map((a) => `- "${a.name}": ${a.description}`)
    .join('\n');

  return `You are a request router for a multi-agent system. Analyze the user's message and decide which specialist agent should handle it.

Available agents:
${agentList}

Respond with ONLY a JSON object in this exact format:
{"agent": "<agent_name>", "confidence": <0.0-1.0>, "reasoning": "<one sentence>"}

Confidence scoring guide:
- 0.9-1.0: Request clearly matches one agent's domain
- 0.7-0.9: Good match, minor ambiguity
- 0.5-0.7: Could go either way between two agents
- 0.0-0.5: Very unclear which agent should handle this`;
}

async function routeWithConfidence(userMessage) {
  const response = await openai.chat.completions.create({
    model: MODEL,
    max_tokens: 200,
    messages: [
      { role: 'system', content: buildConfidenceRouterPrompt(agents) },
      { role: 'user', content: userMessage },
    ],
  });

  const text = response.choices[0].message.content.trim();

  try {
    const cleaned = text.replace(/```json\n?|\n?```/g, '').trim();
    return JSON.parse(cleaned);
  } catch {
    return { agent: 'writing', confidence: 0.3, reasoning: 'Parse failure — defaulting' };
  }
}

// --- Demo ---

const testMessages = [
  // Clear-cut cases (should be high confidence)
  'Find and fix the bug in this code: for(let i=0; i<=arr.length; i++)',
  'Write a 500-word blog post about remote work productivity',

  // Ambiguous cases (should be lower confidence)
  'Help me with this project',
  'Tell me about JavaScript',
  'Can you make this better?',

  // Edge cases that could go to multiple agents
  'Write documentation for this API endpoint',       // writing or code?
  'Summarize the key metrics from our Q3 report',    // data or research?
];

console.log('='.repeat(60));
console.log('CONFIDENCE SCORING ROUTER');
console.log(`Threshold: ${CONFIDENCE_THRESHOLD} — below this, we ask for clarification`);
console.log('='.repeat(60));
console.log();

for (const message of testMessages) {
  const result = await routeWithConfidence(message);
  const conf = result.confidence;
  const bar = '█'.repeat(Math.round(conf * 20)) + '░'.repeat(20 - Math.round(conf * 20));

  console.log(`User: ${message}`);
  console.log(`  → Agent: ${result.agent} | Confidence: ${bar} ${(conf * 100).toFixed(0)}%`);
  console.log(`  → Reasoning: ${result.reasoning}`);

  if (conf < CONFIDENCE_THRESHOLD) {
    console.log(`  ⚠ Below threshold — would ask user to clarify`);
  }
  console.log();
}
