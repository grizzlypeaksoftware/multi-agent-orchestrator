/**
 * Multi-Agent Orchestrator — Entry Point
 *
 * Interactive REPL for the complete orchestrator.
 * Routes requests to specialist agents automatically.
 *
 * Run: node src/index.js
 */

import { config } from 'dotenv';
import { createInterface } from 'readline';
import { Orchestrator } from './orchestrator/orchestrator.js';
import { createAllAgents } from './agents/registry.js';

config();

const orchestrator = new Orchestrator({
  agents: createAllAgents(),
});

// Event logging
orchestrator.on('route', ({ agent, confidence, reasoning }) => {
  const bar = '█'.repeat(Math.round(confidence * 10)) + '░'.repeat(10 - Math.round(confidence * 10));
  console.log(`  [Router] → ${agent} ${bar} ${(confidence * 100).toFixed(0)}% — ${reasoning}`);
});

orchestrator.on('agent_complete', ({ agent, usage }) => {
  console.log(`  [${agent}] ${usage.prompt + usage.completion} tokens\n`);
});

// REPL
const rl = createInterface({ input: process.stdin, output: process.stdout });

console.log('='.repeat(60));
console.log('MULTI-AGENT ORCHESTRATOR');
console.log(`Agents: ${orchestrator.getAgentNames().join(', ')}`);
console.log('Commands: /multi <msg>, /agents, /quit');
console.log('='.repeat(60));
console.log();

const prompt = () => {
  rl.question('You: ', async (input) => {
    const trimmed = input.trim();
    if (!trimmed) return prompt();
    if (trimmed === '/quit') { rl.close(); return; }
    if (trimmed === '/agents') {
      console.log(`  ${orchestrator.getAgentNames().join(', ')}\n`);
      return prompt();
    }

    try {
      if (trimmed.startsWith('/multi ')) {
        const result = await orchestrator.processMultiStep(trimmed.slice(7));
        console.log(`\n${result.finalContent}\n`);
      } else {
        const result = await orchestrator.process(trimmed);
        console.log(`\n${result.content}\n`);
      }
    } catch (err) {
      console.log(`  Error: ${err.message}\n`);
    }

    prompt();
  });
};

prompt();
