/**
 * Chapter 6: Parallel Execution
 *
 * Sometimes you want multiple agents to work on the same request simultaneously.
 * This demo sends the same question to multiple agents and compares their outputs.
 * Also demonstrates multi-step plans where agents work in sequence.
 *
 * Run: node parallel-execution.js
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

const orchestrator = new Orchestrator({
  agents: [
    createResearchAgent(),
    createCodeAgent(),
    createDataAgent(),
    createWritingAgent(),
  ],
});

// --- Parallel: Fan out to multiple agents ---

async function fanOut(userMessage, agentNames) {
  console.log(`\nUser: ${userMessage}`);
  console.log(`  Sending to ${agentNames.length} agents in parallel...`);

  const agents = agentNames
    .map((name) => orchestrator.agents.get(name))
    .filter(Boolean);

  const start = Date.now();
  const results = await Promise.all(
    agents.map((agent) =>
      agent.process([{ role: 'user', content: userMessage }])
    )
  );
  const elapsed = Date.now() - start;

  for (let i = 0; i < agents.length; i++) {
    console.log(`\n  [${agents[i].name}] (${results[i].usage.prompt + results[i].usage.completion} tokens)`);
    console.log(`  ${results[i].content.substring(0, 200)}${results[i].content.length > 200 ? '...' : ''}`);
  }
  console.log(`\n  Total time: ${elapsed}ms (parallel)`);
}

// --- Multi-step: Agents in sequence ---

console.log('='.repeat(60));
console.log('PARALLEL & MULTI-STEP EXECUTION');
console.log('='.repeat(60));

// Fan out: same question to two agents
console.log('\n--- Fan Out: Same question to multiple agents ---');
await fanOut(
  'What are the key considerations for building production APIs?',
  ['research', 'code']
);

// Multi-step: research → writing
console.log('\n\n--- Multi-Step: Research → Writing ---');
orchestrator.on('step_start', ({ step, agent, task }) => {
  console.log(`  Step ${step + 1}: [${agent}] ${task.substring(0, 80)}...`);
});
orchestrator.on('step_complete', ({ step, agent }) => {
  console.log(`  Step ${step + 1}: [${agent}] Complete`);
});

const multiResult = await orchestrator.processMultiStep(
  'Research the top 3 Node.js frameworks for building APIs, then write a short comparison blog post'
);

console.log(`\n  Final output (${multiResult.steps.length} steps):`);
console.log(multiResult.finalContent);
