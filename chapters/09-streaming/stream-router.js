/**
 * Chapter 9: Stream Router
 *
 * Routes a request to the right agent AND streams the response.
 * The router decision happens first (non-streaming), then the
 * chosen agent's response streams token by token.
 *
 * Run: node stream-router.js
 */

import OpenAI from 'openai';
import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '..', '..', '.env') });

const MODEL = process.env.MODEL || 'gpt-4o';

const agents = {
  research: {
    name: 'research',
    description: 'Answers factual questions, explains concepts',
    systemPrompt: 'You are a research specialist. Provide accurate, well-structured answers.',
  },
  code: {
    name: 'code',
    description: 'Writes, debugs, and explains code',
    systemPrompt: 'You are a code specialist. Provide clean, working code with brief explanations.',
  },
  writing: {
    name: 'writing',
    description: 'Helps with writing, editing, and prose',
    systemPrompt: 'You are a writing specialist. Help create clear, engaging text.',
  },
};

/**
 * Route a message to an agent (non-streaming — we need the full JSON).
 */
async function routeMessage(openai, message) {
  const agentList = Object.values(agents)
    .map((a) => `- ${a.name}: ${a.description}`)
    .join('\n');

  const response = await openai.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: 'system',
        content: `You are a router. Given a user message, choose the best agent.
Available agents:
${agentList}

Respond with JSON: { "agent": "<name>", "confidence": <0.0-1.0> }
Only output JSON, nothing else.`,
      },
      { role: 'user', content: message },
    ],
    response_format: { type: 'json_object' },
    temperature: 0,
  });

  try {
    return JSON.parse(response.choices[0].message.content);
  } catch {
    return { agent: 'research', confidence: 0.5 };
  }
}

/**
 * Stream a response from the selected agent.
 * Yields tokens as they arrive.
 */
async function* streamAgentResponse(openai, agentName, message) {
  const agent = agents[agentName] || agents.research;

  const stream = await openai.chat.completions.create({
    model: MODEL,
    messages: [
      { role: 'system', content: agent.systemPrompt },
      { role: 'user', content: message },
    ],
    stream: true,
  });

  for await (const chunk of stream) {
    const delta = chunk.choices[0]?.delta;
    if (delta?.content) {
      yield { type: 'token', content: delta.content };
    }
    if (chunk.choices[0]?.finish_reason === 'stop') {
      yield { type: 'done', usage: chunk.usage };
    }
  }
}

/**
 * Full pipeline: route → stream response.
 */
async function routeAndStream(message) {
  const openai = new OpenAI();

  // Step 1: Route (non-streaming)
  console.log('Routing...');
  const route = await routeMessage(openai, message);
  console.log(`  → Agent: ${route.agent} (confidence: ${route.confidence})`);
  console.log();

  // Step 2: Stream response
  process.stdout.write(`[${route.agent}] `);
  for await (const event of streamAgentResponse(openai, route.agent, message)) {
    if (event.type === 'token') {
      process.stdout.write(event.content);
    }
    if (event.type === 'done') {
      console.log('\n');
      if (event.usage) {
        console.log(`Usage: ${JSON.stringify(event.usage)}`);
      }
    }
  }
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('STREAM ROUTER');
  console.log('Route first, then stream the agent response');
  console.log('='.repeat(60));
  console.log();

  const queries = [
    'What is the observer pattern?',
    'Write a debounce function in JavaScript',
    'Help me write an introduction for a blog post about AI agents',
  ];

  for (const query of queries) {
    console.log(`--- Query: "${query}" ---`);
    await routeAndStream(query);
    console.log();
  }
}

demo().catch(console.error);
