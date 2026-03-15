/**
 * Chapter 5: Specialized Agents Demo
 *
 * Interactive demo: pick an agent, ask a question, see the full agent loop
 * in action with tool calls and results.
 *
 * Run: node demo.js
 */

import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { createInterface } from 'readline';

import { createResearchAgent } from './research-agent.js';
import { createCodeAgent } from './code-agent.js';
import { createDataAgent } from './data-agent.js';
import { createWritingAgent } from './writing-agent.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '..', '..', '.env') });

// Create all four specialist agents
const agents = {
  research: createResearchAgent(),
  code: createCodeAgent(),
  data: createDataAgent(),
  writing: createWritingAgent(),
};

// --- Run each agent with a sample task ---

async function runDemo() {
  console.log('='.repeat(60));
  console.log('SPECIALIZED AGENTS DEMO');
  console.log('Each agent has a focused prompt, specific tools, and tuned temperature');
  console.log('='.repeat(60));
  console.log();

  // Research Agent
  console.log('--- Research Agent (temperature: 0.3) ---');
  const researchResult = await agents.research.process([
    { role: 'user', content: 'What are the current best practices for Node.js API security?' },
  ]);
  console.log(researchResult.content);
  console.log(`  [Tools used: ${researchResult.toolCalls.map((t) => t.name).join(', ') || 'none'}]`);
  console.log(`  [Tokens: ${researchResult.usage.prompt} in / ${researchResult.usage.completion} out]`);
  console.log();

  // Code Agent
  console.log('--- Code Agent (temperature: 0.2) ---');
  const codeResult = await agents.code.process([
    {
      role: 'user',
      content: `Fix this bug and verify the fix works:

function fibonacci(n) {
  if (n <= 0) return 0;
  if (n === 1) return 1;
  return fibonacci(n) + fibonacci(n - 1);  // bug here
}`,
    },
  ]);
  console.log(codeResult.content);
  console.log(`  [Tools used: ${codeResult.toolCalls.map((t) => t.name).join(', ') || 'none'}]`);
  console.log(`  [Tokens: ${codeResult.usage.prompt} in / ${codeResult.usage.completion} out]`);
  console.log();

  // Data Agent
  console.log('--- Data Agent (temperature: 0.1) ---');
  const dataResult = await agents.data.process([
    {
      role: 'user',
      content:
        'Analyze this monthly revenue data (in thousands): Jan: 120, Feb: 135, Mar: 128, Apr: 142, May: 155, Jun: 148, Jul: 162, Aug: 171, Sep: 158, Oct: 180, Nov: 195, Dec: 210. Give me average, growth rate, and flag outliers.',
    },
  ]);
  console.log(dataResult.content);
  console.log(`  [Tools used: ${dataResult.toolCalls.map((t) => t.name).join(', ') || 'none'}]`);
  console.log(`  [Tokens: ${dataResult.usage.prompt} in / ${dataResult.usage.completion} out]`);
  console.log();

  // Writing Agent
  console.log('--- Writing Agent (temperature: 0.7) ---');
  const writeResult = await agents.writing.process([
    {
      role: 'user',
      content: 'Write a 60-word product description for a developer productivity tool that uses AI to automate code reviews. Professional tone.',
    },
  ]);
  console.log(writeResult.content);
  console.log(`  [Tools used: ${writeResult.toolCalls.map((t) => t.name).join(', ') || 'none'}]`);
  console.log(`  [Tokens: ${writeResult.usage.prompt} in / ${writeResult.usage.completion} out]`);
}

// --- Interactive Mode ---

async function interactiveMode() {
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const prompt = (q) => new Promise((resolve) => rl.question(q, resolve));

  console.log('\n='.repeat(60));
  console.log('INTERACTIVE MODE');
  console.log('Pick an agent and ask it anything. Type "quit" to exit.');
  console.log('Agents: research, code, data, writing');
  console.log('='.repeat(60));

  while (true) {
    const agentName = await prompt('\nAgent (research/code/data/writing): ');
    if (agentName === 'quit') break;

    const agent = agents[agentName];
    if (!agent) {
      console.log(`Unknown agent "${agentName}". Options: research, code, data, writing`);
      continue;
    }

    const message = await prompt('Message: ');
    if (message === 'quit') break;

    console.log(`\n[${agent.name}] Processing...\n`);
    const result = await agent.process([{ role: 'user', content: message }]);
    console.log(result.content);
    console.log(`\n  [Tools: ${result.toolCalls.map((t) => t.name).join(', ') || 'none'} | Tokens: ${result.usage.prompt + result.usage.completion}]`);
  }

  rl.close();
}

// Check for --interactive flag
if (process.argv.includes('--interactive') || process.argv.includes('-i')) {
  await interactiveMode();
} else {
  await runDemo();
}
