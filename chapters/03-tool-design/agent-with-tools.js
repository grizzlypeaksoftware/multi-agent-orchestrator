/**
 * Chapter 3: Agent With Tools
 *
 * Putting it all together: an agent that uses the ToolRegistry from this
 * chapter, with multiple tools across categories.
 *
 * Run: node agent-with-tools.js
 */

import OpenAI from 'openai';
import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { ToolRegistry } from './tool-registry.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '..', '..', '.env') });

const openai = new OpenAI();
const MODEL = process.env.MODEL || 'gpt-4o';

// Build a registry with several tools
const registry = new ToolRegistry();

registry.register(
  {
    name: 'get_current_time',
    description: 'Get the current date and time in ISO format.',
    parameters: { type: 'object', properties: {}, required: [] },
  },
  async () => new Date().toISOString()
);

registry.register(
  {
    name: 'calculate',
    description: 'Evaluate a math expression. Supports +, -, *, /, ** (power), and parentheses.',
    parameters: {
      type: 'object',
      properties: {
        expression: {
          type: 'string',
          description: 'Math expression, e.g. "(2 + 3) * 4"',
        },
      },
      required: ['expression'],
    },
  },
  async ({ expression }) => {
    if (!/^[\d\s+\-*/().** ]+$/.test(expression)) {
      throw new Error(`Invalid expression: "${expression}"`);
    }
    return String(new Function(`return (${expression})`)());
  }
);

registry.register(
  {
    name: 'word_count',
    description: 'Count words, sentences, and paragraphs in a text.',
    parameters: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'The text to analyze' },
      },
      required: ['text'],
    },
  },
  async ({ text }) => {
    const words = text.split(/\s+/).filter(Boolean).length;
    const sentences = text.split(/[.!?]+/).filter(Boolean).length;
    const paragraphs = text.split(/\n\n+/).filter(Boolean).length;
    return JSON.stringify({ words, sentences, paragraphs });
  }
);

registry.register(
  {
    name: 'reverse_string',
    description: 'Reverse a string. Useful for puzzles and transformations.',
    parameters: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'The string to reverse' },
      },
      required: ['text'],
    },
  },
  async ({ text }) => text.split('').reverse().join('')
);

// --- Agent loop using the registry ---

async function agentWithRegistry(userMessage) {
  console.log(`\nUser: ${userMessage}\n`);

  const messages = [
    { role: 'system', content: 'You are a helpful assistant with access to tools. Use them whenever they can help you give a more accurate answer.' },
    { role: 'user', content: userMessage },
  ];
  let iteration = 0;

  while (true) {
    iteration++;

    const response = await openai.chat.completions.create({
      model: MODEL,
      max_tokens: 1024,
      tools: registry.getSchemas(),
      messages,
    });

    const choice = response.choices[0];

    if (choice.finish_reason === 'stop') {
      console.log(`Agent: ${choice.message.content}\n`);
      return choice.message.content;
    }

    messages.push(choice.message);

    for (const tc of choice.message.tool_calls || []) {
      const args = JSON.parse(tc.function.arguments);
      console.log(`  → ${tc.function.name}(${JSON.stringify(args)})`);
      const result = await registry.execute(tc.function.name, args);
      console.log(`  ← ${result}`);
      messages.push({ role: 'tool', tool_call_id: tc.id, content: result });
    }

    if (iteration > 10) return 'Error: max iterations';
  }
}

// --- Demo ---

console.log('='.repeat(60));
console.log('AGENT WITH TOOL REGISTRY');
console.log(`Tools available: ${registry.listNames().join(', ')}`);
console.log('='.repeat(60));

await agentWithRegistry('What time is it, and what is 365 * 24?');
await agentWithRegistry('How many words are in: "To be or not to be, that is the question."');
await agentWithRegistry('Reverse the string "orchestrator" for me.');
