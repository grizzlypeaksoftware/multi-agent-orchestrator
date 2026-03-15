/**
 * Chapter 1: The Single-Agent Ceiling
 *
 * This demo shows what happens when you ask one agent to handle multiple
 * domains: code review, writing, and data analysis. The system prompt
 * becomes bloated, and the agent struggles to switch contexts cleanly.
 *
 * Run: node single-agent-ceiling.js
 */

import OpenAI from 'openai';
import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '..', '..', '.env') });

const openai = new OpenAI();
const MODEL = process.env.MODEL || 'gpt-4o';

// One agent trying to do everything — notice how large the system prompt gets
const OVERLOADED_SYSTEM_PROMPT = `You are a multi-purpose assistant. You handle ALL of the following domains:

## Code Review
- Review JavaScript and Python code for bugs, style, and performance
- Suggest improvements and explain trade-offs
- Follow ESLint and PEP 8 conventions

## Creative Writing
- Write blog posts, marketing copy, and technical documentation
- Match the tone and voice the user requests
- Structure content with headers, lists, and clear formatting

## Data Analysis
- Analyze CSV data and compute statistics
- Identify trends, outliers, and correlations
- Present findings in clear summaries with numbers

## Customer Support
- Answer product questions based on the knowledge base
- Troubleshoot common issues step by step
- Escalate complex issues with a summary

## Calendar Management
- Parse scheduling requests and identify conflicts
- Suggest optimal meeting times across time zones
- Summarize daily and weekly schedules

Always identify which domain a request falls into before responding.
Be thorough but concise. Ask clarifying questions when the domain is ambiguous.`;

// Three very different requests that stress-test the single agent
const requests = [
  {
    label: 'Code Review Request',
    message: `Review this function for bugs and performance:

function findDuplicates(arr) {
  let dupes = [];
  for (let i = 0; i < arr.length; i++) {
    for (let j = 0; j < arr.length; j++) {
      if (i !== j && arr[i] === arr[j] && !dupes.includes(arr[i])) {
        dupes.push(arr[i]);
      }
    }
  }
  return dupes;
}`,
  },
  {
    label: 'Writing Request',
    message:
      'Write a short, punchy product description for a noise-canceling headphone aimed at remote workers. Keep it under 80 words.',
  },
  {
    label: 'Data Analysis Request',
    message: `Here is monthly revenue data (in thousands):
Jan: 120, Feb: 135, Mar: 128, Apr: 142, May: 155, Jun: 148,
Jul: 162, Aug: 171, Sep: 158, Oct: 180, Nov: 195, Dec: 210

Calculate the average, identify the growth trend, and flag any months
that deviate significantly from the trend.`,
  },
];

async function runSingleAgent() {
  console.log('='.repeat(60));
  console.log('SINGLE-AGENT CEILING DEMO');
  console.log('One agent handling code review, writing, and data analysis');
  console.log('='.repeat(60));
  console.log();

  for (const { label, message } of requests) {
    console.log(`--- ${label} ---`);
    console.log();

    const start = Date.now();

    const response = await openai.chat.completions.create({
      model: MODEL,
      max_tokens: 1024,
      messages: [
        { role: 'system', content: OVERLOADED_SYSTEM_PROMPT },
        { role: 'user', content: message },
      ],
    });

    const elapsed = Date.now() - start;
    const text = response.choices[0].message.content;

    console.log(text);
    console.log();
    console.log(
      `  [Tokens: ${response.usage.prompt_tokens} in / ${response.usage.completion_tokens} out | ${elapsed}ms]`
    );
    console.log();
  }

  console.log('='.repeat(60));
  console.log('Notice: every request carries the FULL system prompt cost,');
  console.log('even though each request only uses one domain.');
  console.log('The system prompt was', OVERLOADED_SYSTEM_PROMPT.length, 'characters.');
  console.log('='.repeat(60));
}

runSingleAgent().catch(console.error);
