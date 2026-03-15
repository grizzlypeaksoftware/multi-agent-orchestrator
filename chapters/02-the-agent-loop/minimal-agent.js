/**
 * Chapter 2: Minimal Agent
 *
 * The simplest possible agent: send a message, get a response.
 * No tools, no loop, no memory. Just a system prompt and a user message.
 *
 * Run: node minimal-agent.js
 */

import OpenAI from 'openai';
import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '..', '..', '.env') });

const openai = new OpenAI();
const MODEL = process.env.MODEL || 'gpt-4o';

async function minimalAgent(userMessage) {
  const response = await openai.chat.completions.create({
    model: MODEL,
    max_tokens: 1024,
    messages: [
      { role: 'system', content: 'You are a helpful assistant. Be concise.' },
      { role: 'user', content: userMessage },
    ],
  });

  return response.choices[0].message.content;
}

// Run it
const answer = await minimalAgent('What are three benefits of multi-agent systems over single-agent systems?');
console.log(answer);
