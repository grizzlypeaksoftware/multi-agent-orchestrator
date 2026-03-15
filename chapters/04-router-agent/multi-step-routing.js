/**
 * Chapter 4: Multi-Step Routing
 *
 * Some requests need more than one agent. "Research the latest Node.js
 * security best practices and write a blog post about them" needs the
 * research agent AND the writing agent, in sequence.
 *
 * The multi-step router identifies these cases and creates an execution plan.
 *
 * Run: node multi-step-routing.js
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

/**
 * Multi-step router — can return a plan with multiple agents.
 */
async function routeMultiStep(userMessage) {
  const agentList = agents
    .map((a) => `- "${a.name}": ${a.description}`)
    .join('\n');

  const response = await openai.chat.completions.create({
    model: MODEL,
    max_tokens: 400,
    messages: [
      {
        role: 'system',
        content: `You are a request router for a multi-agent system. Analyze the user's message and create an execution plan.

Available agents:
${agentList}

If the request needs only ONE agent, respond with:
{"steps": [{"agent": "<name>", "task": "<what this agent should do>"}]}

If the request needs MULTIPLE agents in sequence, respond with multiple steps:
{"steps": [
  {"agent": "<name>", "task": "<what this agent should do first>"},
  {"agent": "<name>", "task": "<what this agent should do with the previous result>"}
]}

Respond with ONLY the JSON object. Keep tasks concise.`,
      },
      { role: 'user', content: userMessage },
    ],
  });

  try {
    const text = response.choices[0].message.content.trim();
    const cleaned = text.replace(/```json\n?|\n?```/g, '').trim();
    return JSON.parse(cleaned);
  } catch {
    return { steps: [{ agent: 'writing', task: userMessage }] };
  }
}

/**
 * Execute a multi-step plan, passing each agent's output to the next.
 */
async function executeMultiStepPlan(userMessage) {
  console.log(`User: ${userMessage}\n`);

  const plan = await routeMultiStep(userMessage);

  console.log(`  Plan: ${plan.steps.length} step(s)`);
  for (let i = 0; i < plan.steps.length; i++) {
    console.log(`    ${i + 1}. [${plan.steps[i].agent}] ${plan.steps[i].task}`);
  }
  console.log();

  // Execute each step, passing the result forward
  let previousResult = '';
  for (let i = 0; i < plan.steps.length; i++) {
    const step = plan.steps[i];
    const agent = agents.find((a) => a.name === step.agent);

    if (!agent) {
      console.log(`  Step ${i + 1}: Unknown agent "${step.agent}" — skipping`);
      continue;
    }

    // Build the task with context from previous steps
    const taskWithContext = previousResult
      ? `${step.task}\n\nContext from previous step:\n${previousResult}`
      : step.task;

    console.log(`  Step ${i + 1}: [${agent.name}] executing...`);
    const result = await agent.process(taskWithContext);
    previousResult = result;
    console.log(`    → ${result}`);
    console.log();
  }

  return previousResult;
}

// --- Demo ---

console.log('='.repeat(60));
console.log('MULTI-STEP ROUTING');
console.log('Some requests need more than one agent');
console.log('='.repeat(60));
console.log();

// Single-agent request
await executeMultiStepPlan('Fix the bug in this code: if (x = 5) { ... }');
console.log('-'.repeat(60));
console.log();

// Multi-agent request: research → writing
await executeMultiStepPlan(
  'Research the latest Node.js security best practices and write a blog post about them'
);
console.log('-'.repeat(60));
console.log();

// Multi-agent request: data → writing
await executeMultiStepPlan(
  'Analyze our quarterly revenue (Q1: $50k, Q2: $65k, Q3: $58k, Q4: $72k) and write an executive summary'
);
console.log('-'.repeat(60));
console.log();

// Multi-agent request: research → code
await executeMultiStepPlan(
  'Research how to implement rate limiting in Express.js and then write the implementation'
);
