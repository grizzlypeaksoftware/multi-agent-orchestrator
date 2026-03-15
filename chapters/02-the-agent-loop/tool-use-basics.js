/**
 * Chapter 2: Tool Use Basics
 *
 * A focused look at tool use with a single tool (get_weather).
 * Shows the complete lifecycle: define → call → process result.
 *
 * Run: node tool-use-basics.js
 */

import OpenAI from 'openai';
import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '..', '..', '.env') });

const openai = new OpenAI();
const MODEL = process.env.MODEL || 'gpt-4o';

// Step 1: Define the tool schema (OpenAI format)
const tools = [
  {
    type: 'function',
    function: {
      name: 'get_weather',
      description: 'Get the current weather for a city. Returns temperature in Fahrenheit and conditions.',
      parameters: {
        type: 'object',
        properties: {
          city: {
            type: 'string',
            description: 'The city name, e.g. "San Francisco"',
          },
        },
        required: ['city'],
      },
    },
  },
];

// Step 2: Implement the tool handler
// In production, this would call a real weather API
function getWeather(city) {
  const mockWeather = {
    'san francisco': { temp: 62, conditions: 'Foggy' },
    'new york': { temp: 78, conditions: 'Sunny' },
    london: { temp: 55, conditions: 'Rainy' },
    tokyo: { temp: 72, conditions: 'Partly cloudy' },
  };

  const data = mockWeather[city.toLowerCase()];
  if (data) {
    return `${city}: ${data.temp}°F, ${data.conditions}`;
  }
  return `Weather data not available for ${city}`;
}

// Step 3: Send a message that will trigger tool use
async function demo() {
  console.log('='.repeat(60));
  console.log('TOOL USE LIFECYCLE');
  console.log('define → call → process result');
  console.log('='.repeat(60));
  console.log();

  const userMessage = "What's the weather like in San Francisco and Tokyo?";
  console.log(`User: ${userMessage}\n`);

  // First API call — model will decide to use the tool
  const response = await openai.chat.completions.create({
    model: MODEL,
    max_tokens: 1024,
    tools,
    messages: [{ role: 'user', content: userMessage }],
  });

  const choice = response.choices[0];
  console.log('Model response:');
  if (choice.message.content) {
    console.log(`  [text] ${choice.message.content}`);
  }
  if (choice.message.tool_calls) {
    for (const tc of choice.message.tool_calls) {
      console.log(`  [tool_call] ${tc.function.name}(${tc.function.arguments}) — id: ${tc.id}`);
    }
  }
  console.log(`Finish reason: ${choice.finish_reason}`);
  console.log();

  // Step 4: Execute the tool calls and build tool result messages
  const toolMessages = [];
  for (const tc of choice.message.tool_calls || []) {
    const args = JSON.parse(tc.function.arguments);
    const result = getWeather(args.city);
    console.log(`Executing tool: ${tc.function.name}("${args.city}") → ${result}`);
    toolMessages.push({
      role: 'tool',
      tool_call_id: tc.id,
      content: result,
    });
  }
  console.log();

  // Step 5: Send tool results back to get the final response
  const finalResponse = await openai.chat.completions.create({
    model: MODEL,
    max_tokens: 1024,
    tools,
    messages: [
      { role: 'user', content: userMessage },
      choice.message,         // assistant message with tool_calls
      ...toolMessages,        // tool results
    ],
  });

  console.log(`Agent: ${finalResponse.choices[0].message.content}`);
  console.log();
  console.log(`Finish reason: ${finalResponse.choices[0].finish_reason}`);
}

demo().catch(console.error);
