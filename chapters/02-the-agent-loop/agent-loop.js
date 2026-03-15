/**
 * Chapter 2: The Agent Loop
 *
 * THIS IS THE FOUNDATIONAL PATTERN OF THE ENTIRE BOOK.
 *
 * An agent is a loop: send a message, check if the model wants to use tools,
 * execute the tools, feed the results back, and repeat until the model is done.
 *
 * The loop: observe → decide → act → repeat
 *
 * Run: node agent-loop.js
 */

import OpenAI from 'openai';
import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '..', '..', '.env') });

const openai = new OpenAI();
const MODEL = process.env.MODEL || 'gpt-4o';

// --- Define tools ---
// OpenAI format: { type: 'function', function: { name, description, parameters } }

const tools = [
  {
    type: 'function',
    function: {
      name: 'get_current_time',
      description: 'Get the current date and time in ISO format.',
      parameters: {
        type: 'object',
        properties: {},
        required: [],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'calculate',
      description: 'Perform a basic math calculation. Supports +, -, *, /, and ** (power).',
      parameters: {
        type: 'object',
        properties: {
          expression: {
            type: 'string',
            description: 'A math expression to evaluate, e.g. "2 + 3 * 4"',
          },
        },
        required: ['expression'],
      },
    },
  },
];

// --- Tool handlers ---
// Each tool has a function that takes the input and returns a string result

function handleToolCall(toolName, toolInput) {
  switch (toolName) {
    case 'get_current_time':
      return new Date().toISOString();

    case 'calculate': {
      const expr = toolInput.expression;
      if (!/^[\d\s+\-*/().** ]+$/.test(expr)) {
        return `Error: invalid expression "${expr}"`;
      }
      try {
        const result = new Function(`return (${expr})`)();
        return String(result);
      } catch (err) {
        return `Error: ${err.message}`;
      }
    }

    default:
      return `Error: unknown tool "${toolName}"`;
  }
}

// --- The Agent Loop ---

async function agentLoop(userMessage) {
  console.log(`\nUser: ${userMessage}\n`);

  const messages = [
    { role: 'system', content: 'You are a helpful assistant with access to tools. Use them when needed to answer accurately.' },
    { role: 'user', content: userMessage },
  ];
  let iteration = 0;

  while (true) {
    iteration++;
    console.log(`  [Loop iteration ${iteration}]`);

    // OBSERVE: Send messages to the model
    const response = await openai.chat.completions.create({
      model: MODEL,
      max_tokens: 1024,
      tools,
      messages,
    });

    const choice = response.choices[0];

    // DECIDE: Check the finish reason
    if (choice.finish_reason === 'stop') {
      // Model is done — return the final text
      console.log(`\nAgent: ${choice.message.content}`);
      return choice.message.content;
    }

    // ACT: The model wants to use tools — process each tool call
    // First, add the assistant's response (with tool_calls) to messages
    messages.push(choice.message);

    // Process each tool call and feed results back
    for (const toolCall of choice.message.tool_calls) {
      const args = JSON.parse(toolCall.function.arguments);
      console.log(`  → Tool call: ${toolCall.function.name}(${JSON.stringify(args)})`);
      const result = handleToolCall(toolCall.function.name, args);
      console.log(`  ← Result: ${result}`);

      // Feed the tool result back as a "tool" message
      messages.push({
        role: 'tool',
        tool_call_id: toolCall.id,
        content: result,
      });
    }

    // Safety valve: prevent infinite loops
    if (iteration > 10) {
      console.log('  [Safety limit reached — stopping loop]');
      return 'Error: agent exceeded maximum iterations';
    }
  }
}

// --- Run the demo ---

console.log('='.repeat(60));
console.log('THE AGENT LOOP');
console.log('observe → decide → act → repeat');
console.log('='.repeat(60));

// Request that requires a tool call
await agentLoop('What time is it right now?');

console.log('\n' + '-'.repeat(60) + '\n');

// Request that requires multiple tool calls
await agentLoop('What is 2 to the power of 10, and what time is it?');

console.log('\n' + '-'.repeat(60) + '\n');

// Request that needs no tools — the loop exits immediately
await agentLoop('Explain the agent loop pattern in one sentence.');
