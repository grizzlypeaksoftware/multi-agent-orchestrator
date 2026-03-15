/**
 * Chapter 2: Streaming Basics
 *
 * Same agent loop, but with streaming output. Text arrives token by token
 * instead of all at once. Essential for real-time user experiences.
 *
 * Run: node streaming-basics.js
 */

import OpenAI from 'openai';
import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '..', '..', '.env') });

const openai = new OpenAI();
const MODEL = process.env.MODEL || 'gpt-4o';

const tools = [
  {
    type: 'function',
    function: {
      name: 'get_current_time',
      description: 'Get the current date and time.',
      parameters: { type: 'object', properties: {}, required: [] },
    },
  },
];

function handleToolCall(toolName) {
  if (toolName === 'get_current_time') {
    return new Date().toISOString();
  }
  return `Unknown tool: ${toolName}`;
}

/**
 * Stream a response, printing text tokens as they arrive.
 * Returns the fully assembled message and finish_reason.
 */
async function streamResponse(messages) {
  const stream = await openai.chat.completions.create({
    model: MODEL,
    max_tokens: 1024,
    tools,
    messages,
    stream: true,
  });

  let content = '';
  let toolCalls = [];
  let finishReason = null;

  for await (const chunk of stream) {
    const delta = chunk.choices[0]?.delta;
    finishReason = chunk.choices[0]?.finish_reason || finishReason;

    // Stream text tokens to stdout as they arrive
    if (delta?.content) {
      process.stdout.write(delta.content);
      content += delta.content;
    }

    // Accumulate tool call deltas
    if (delta?.tool_calls) {
      for (const tc of delta.tool_calls) {
        if (tc.index !== undefined) {
          if (!toolCalls[tc.index]) {
            toolCalls[tc.index] = {
              id: tc.id || '',
              type: 'function',
              function: { name: '', arguments: '' },
            };
          }
          if (tc.id) toolCalls[tc.index].id = tc.id;
          if (tc.function?.name) toolCalls[tc.index].function.name += tc.function.name;
          if (tc.function?.arguments) toolCalls[tc.index].function.arguments += tc.function.arguments;
        }
      }
    }
  }

  const message = { role: 'assistant', content: content || null };
  if (toolCalls.length > 0) {
    message.tool_calls = toolCalls;
  }

  return { message, finishReason };
}

/**
 * Agent loop with streaming — same pattern as agent-loop.js but
 * text appears in real time.
 */
async function streamingAgentLoop(userMessage) {
  console.log(`\nUser: ${userMessage}\n`);
  console.log('Agent: ');

  const messages = [
    { role: 'system', content: 'You are a helpful assistant. Use tools when needed.' },
    { role: 'user', content: userMessage },
  ];
  let iteration = 0;

  while (true) {
    iteration++;

    const { message, finishReason } = await streamResponse(messages);

    if (finishReason === 'stop') {
      console.log('\n');
      return;
    }

    // Tool use — process tool calls
    messages.push(message);

    for (const tc of message.tool_calls || []) {
      const args = JSON.parse(tc.function.arguments);
      console.log(`\n  [calling ${tc.function.name}...]`);
      const result = handleToolCall(tc.function.name, args);
      console.log(`  [result: ${result}]`);
      messages.push({
        role: 'tool',
        tool_call_id: tc.id,
        content: result,
      });
    }

    console.log('  ');

    if (iteration > 10) {
      console.log('\n[Safety limit reached]');
      return;
    }
  }
}

// --- Demo ---

console.log('='.repeat(60));
console.log('STREAMING AGENT LOOP');
console.log('Same agent loop — but text appears token by token');
console.log('='.repeat(60));

// Simple response — streams text directly
await streamingAgentLoop('Explain the agent loop in three sentences.');

console.log('-'.repeat(60));

// Response with tool use — you see the tool call, then the streamed answer
await streamingAgentLoop('What time is it right now? Tell me in a friendly way.');
