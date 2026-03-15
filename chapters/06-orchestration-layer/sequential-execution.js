/**
 * Chapter 6: Sequential Execution
 *
 * The simplest orchestration pattern: a request comes in, the router picks
 * an agent, the agent handles it, done.
 *
 * Run: node sequential-execution.js
 */

import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

import { Orchestrator } from './orchestrator.js';
import { createResearchAgent } from '../05-specialized-agents/research-agent.js';
import { createCodeAgent } from '../05-specialized-agents/code-agent.js';
import { createDataAgent } from '../05-specialized-agents/data-agent.js';
import { createWritingAgent } from '../05-specialized-agents/writing-agent.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '..', '..', '.env') });

// Wire up the orchestrator
const orchestrator = new Orchestrator({
  agents: [
    createResearchAgent(),
    createCodeAgent(),
    createDataAgent(),
    createWritingAgent(),
  ],
});

// Listen to events to see what's happening inside
orchestrator.on('route', ({ agent, confidence, reasoning }) => {
  console.log(`  [Router] → ${agent} (${(confidence * 100).toFixed(0)}%) — ${reasoning}`);
});

orchestrator.on('agent_start', ({ agent }) => {
  console.log(`  [${agent}] Processing...`);
});

orchestrator.on('agent_complete', ({ agent, usage }) => {
  console.log(`  [${agent}] Done. Tokens: ${usage.prompt + usage.completion}`);
});

// --- Demo ---

console.log('='.repeat(60));
console.log('SEQUENTIAL EXECUTION');
console.log('One request → one agent → one response');
console.log('='.repeat(60));
console.log();

const requests = [
  'Write a haiku about multi-agent systems',
  'What is 2^16 and what percentage of 1 million is it?',
  'Review this code: const x = [1,2,3]; x.map(i => i * 2).foreach(console.log)',
  'What are the latest developments in WebAssembly?',
];

for (const message of requests) {
  console.log(`\nUser: ${message}`);
  const result = await orchestrator.process(message);
  console.log(`\nAgent (${result.agent}):\n${result.content}\n`);
  console.log('-'.repeat(60));
}
