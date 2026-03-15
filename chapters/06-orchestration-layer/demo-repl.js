/**
 * Chapter 6: Interactive REPL
 *
 * Type messages and watch the orchestrator route them to the right agent.
 * Maintains conversation history per session.
 *
 * Run: node demo-repl.js
 */

import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { createInterface } from 'readline';

import { Orchestrator } from './orchestrator.js';
import { createResearchAgent } from '../05-specialized-agents/research-agent.js';
import { createCodeAgent } from '../05-specialized-agents/code-agent.js';
import { createDataAgent } from '../05-specialized-agents/data-agent.js';
import { createWritingAgent } from '../05-specialized-agents/writing-agent.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '..', '..', '.env') });

const orchestrator = new Orchestrator({
  agents: [
    createResearchAgent(),
    createCodeAgent(),
    createDataAgent(),
    createWritingAgent(),
  ],
});

// Event logging
orchestrator.on('route', ({ agent, confidence }) => {
  const bar = '█'.repeat(Math.round(confidence * 10)) + '░'.repeat(10 - Math.round(confidence * 10));
  console.log(`  [Router] → ${agent} ${bar} ${(confidence * 100).toFixed(0)}%`);
});

orchestrator.on('agent_complete', ({ agent, usage }) => {
  console.log(`  [${agent}] ${usage.prompt + usage.completion} tokens`);
});

// REPL
const rl = createInterface({
  input: process.stdin,
  output: process.stdout,
});

console.log('='.repeat(60));
console.log('MULTI-AGENT ORCHESTRATOR REPL');
console.log('Type a message and watch it get routed to the right agent.');
console.log('Commands: /agents, /multi <msg>, /quit');
console.log('='.repeat(60));
console.log();

const prompt = () => {
  rl.question('You: ', async (input) => {
    const trimmed = input.trim();
    if (!trimmed) return prompt();

    if (trimmed === '/quit') {
      console.log('Goodbye!');
      rl.close();
      return;
    }

    if (trimmed === '/agents') {
      console.log(`  Available agents: ${orchestrator.getAgentNames().join(', ')}`);
      return prompt();
    }

    if (trimmed.startsWith('/multi ')) {
      const message = trimmed.slice(7);
      try {
        const result = await orchestrator.processMultiStep(message);
        console.log(`\n${result.finalContent}\n`);
      } catch (err) {
        console.log(`  Error: ${err.message}`);
      }
      return prompt();
    }

    try {
      const result = await orchestrator.process(trimmed);
      console.log(`\n${result.content}\n`);
    } catch (err) {
      console.log(`  Error: ${err.message}`);
    }

    prompt();
  });
};

prompt();
