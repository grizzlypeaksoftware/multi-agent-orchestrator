/**
 * Chapter 3: Tool Categories
 *
 * Tools fall into four categories. Understanding these helps you design
 * tools that agents can use reliably and safely.
 *
 * - Retrieval: read-only, fetches information
 * - Mutation: changes state (files, databases, APIs)
 * - Computation: processes data, returns derived results
 * - External: calls third-party APIs
 *
 * Run: node tool-categories.js
 */

import OpenAI from 'openai';
import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { readFileSync, writeFileSync, existsSync } from 'fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '..', '..', '.env') });

const openai = new OpenAI();
const MODEL = process.env.MODEL || 'gpt-4o';

// --- Tools in OpenAI format ---

const tools = [
  // RETRIEVAL: Read-only, safe to call repeatedly
  {
    type: 'function',
    function: {
      name: 'read_file',
      description: 'Read the contents of a file. This is a read-only operation.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Path to the file to read' },
        },
        required: ['path'],
      },
    },
  },
  // MUTATION: Changes state — needs more caution
  {
    type: 'function',
    function: {
      name: 'write_file',
      description: 'Write content to a file. WARNING: This will overwrite existing content.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Path to the file to write' },
          content: { type: 'string', description: 'Content to write to the file' },
        },
        required: ['path', 'content'],
      },
    },
  },
  // COMPUTATION: Pure function, deterministic
  {
    type: 'function',
    function: {
      name: 'word_count',
      description: 'Count the number of words, sentences, and paragraphs in a text.',
      parameters: {
        type: 'object',
        properties: {
          text: { type: 'string', description: 'The text to analyze' },
        },
        required: ['text'],
      },
    },
  },
  // EXTERNAL: Calls a third-party service
  {
    type: 'function',
    function: {
      name: 'web_search',
      description: 'Search the web for current information. Returns titles and snippets.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Search query' },
          max_results: { type: 'number', description: 'Max results (1-5). Default: 3' },
        },
        required: ['query'],
      },
    },
  },
];

// --- Handlers ---

const handlers = {
  read_file({ path }) {
    try {
      if (path.includes('..')) return 'Error: path traversal not allowed';
      if (!existsSync(path)) return `Error: file "${path}" not found`;
      return readFileSync(path, 'utf-8');
    } catch (err) {
      return `Error reading file: ${err.message}`;
    }
  },

  write_file({ path, content }) {
    try {
      if (path.includes('..')) return 'Error: path traversal not allowed';
      writeFileSync(path, content, 'utf-8');
      return `Successfully wrote ${content.length} characters to ${path}`;
    } catch (err) {
      return `Error writing file: ${err.message}`;
    }
  },

  word_count({ text }) {
    const words = text.split(/\s+/).filter(Boolean).length;
    const sentences = text.split(/[.!?]+/).filter(Boolean).length;
    const paragraphs = text.split(/\n\n+/).filter(Boolean).length;
    return JSON.stringify({ words, sentences, paragraphs });
  },

  web_search({ query }) {
    // Simulated — in production, call Brave/Tavily/etc.
    return JSON.stringify({
      query,
      results: [
        {
          title: `Result about "${query}"`,
          snippet: `Simulated search result for "${query}". See Chapter 5 for real web search.`,
          url: 'https://example.com',
        },
      ],
    });
  },
};

function handleToolCall(name, input) {
  const handler = handlers[name];
  if (!handler) return `Error: unknown tool "${name}"`;
  return handler(input);
}

// --- Agent with categorized tools ---

async function agentWithCategorizedTools(userMessage) {
  console.log(`\nUser: ${userMessage}\n`);

  const messages = [
    { role: 'system', content: 'You are a helpful assistant with access to file, search, and analysis tools. Use them to help the user.' },
    { role: 'user', content: userMessage },
  ];
  let iteration = 0;

  while (true) {
    iteration++;
    const response = await openai.chat.completions.create({
      model: MODEL,
      max_tokens: 1024,
      tools,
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
      console.log(`  → [${tc.function.name}] ${JSON.stringify(args)}`);
      const result = handleToolCall(tc.function.name, args);
      console.log(`  ← ${result.substring(0, 100)}${result.length > 100 ? '...' : ''}`);
      messages.push({ role: 'tool', tool_call_id: tc.id, content: result });
    }

    if (iteration > 10) return 'Error: max iterations';
  }
}

// --- Demo ---

console.log('='.repeat(60));
console.log('TOOL CATEGORIES');
console.log('retrieval • mutation • computation • external');
console.log('='.repeat(60));

await agentWithCategorizedTools(
  'Count the words in this text: "The quick brown fox jumps over the lazy dog. It was a beautiful day in the neighborhood."'
);

await agentWithCategorizedTools('Search the web for "multi-agent orchestration patterns"');
