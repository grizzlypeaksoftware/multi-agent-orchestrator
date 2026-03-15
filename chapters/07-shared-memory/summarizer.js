/**
 * Chapter 7: Conversation Summarizer
 *
 * When conversations get long, we summarize older messages to keep the
 * context window manageable. The LLM compresses the history into a
 * concise summary, preserving key facts and decisions.
 *
 * Run: node summarizer.js
 */

import OpenAI from 'openai';
import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '..', '..', '.env') });

const MODEL = process.env.MODEL || 'gpt-4o';

export class Summarizer {
  constructor({ model } = {}) {
    this.model = model || MODEL;
    this._openai = null;
  }

  get openai() {
    if (!this._openai) this._openai = new OpenAI();
    return this._openai;
  }

  /**
   * Summarize a list of messages into a concise recap.
   *
   * @param {Array} messages - Messages to summarize [{ role, content }]
   * @returns {string} A summary of the conversation
   */
  async summarize(messages) {
    const transcript = messages
      .map((m) => `${m.role}: ${m.content}`)
      .join('\n');

    const response = await this.openai.chat.completions.create({
      model: this.model,
      max_tokens: 500,
      temperature: 0.2,
      messages: [
        {
          role: 'system',
          content: `Summarize this conversation in 3-5 bullet points. Focus on:
- Key questions asked and answers given
- Decisions made
- Important facts or data mentioned
- Any unresolved items or follow-ups

Be concise but preserve specific details (names, numbers, decisions).`,
        },
        { role: 'user', content: transcript },
      ],
    });

    return response.choices[0].message.content;
  }

  /**
   * Compress a conversation history: summarize old messages and keep recent ones.
   *
   * @param {Array} messages - Full message history
   * @param {number} keepRecent - Number of recent messages to keep as-is
   * @returns {Array} Compressed messages: [summary, ...recent]
   */
  async compress(messages, keepRecent = 6) {
    if (messages.length <= keepRecent) return messages;

    const toSummarize = messages.slice(0, -keepRecent);
    const toKeep = messages.slice(-keepRecent);

    const summary = await this.summarize(toSummarize);

    return [
      {
        role: 'system',
        content: `Previous conversation summary:\n${summary}`,
      },
      ...toKeep,
    ];
  }
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('CONVERSATION SUMMARIZER');
  console.log('Compress long histories while preserving key details');
  console.log('='.repeat(60));
  console.log();

  // Simulate a long conversation
  const longConversation = [
    { role: 'user', content: 'I need help building a REST API for a todo app.' },
    { role: 'assistant', content: 'I can help with that. What tech stack? Node.js with Express is a good starting point. Do you need a database?' },
    { role: 'user', content: 'Yes, Node.js with Express. Use SQLite for simplicity.' },
    { role: 'assistant', content: 'Great choices. I\'ll set up Express with better-sqlite3. We\'ll need routes for CRUD: GET /todos, POST /todos, PUT /todos/:id, DELETE /todos/:id. Each todo will have id, title, completed, and created_at fields.' },
    { role: 'user', content: 'Perfect. Also add a priority field with values low, medium, high.' },
    { role: 'assistant', content: 'Added priority as an enum field. Here\'s the schema: CREATE TABLE todos (id INTEGER PRIMARY KEY, title TEXT NOT NULL, completed BOOLEAN DEFAULT 0, priority TEXT DEFAULT \'medium\', created_at DATETIME DEFAULT CURRENT_TIMESTAMP). The priority field accepts low, medium, or high.' },
    { role: 'user', content: 'Now add filtering by priority in the GET endpoint.' },
    { role: 'assistant', content: 'Done. GET /todos now accepts ?priority=high to filter. Also added ?completed=true|false filtering. Both can be combined: GET /todos?priority=high&completed=false returns incomplete high-priority items.' },
    { role: 'user', content: 'What about pagination?' },
    { role: 'assistant', content: 'Added pagination with ?page=1&limit=20 (defaults). Response includes: { data: [...], total: 47, page: 1, limit: 20, pages: 3 }. Also added sorting with ?sort=created_at&order=desc.' },
    { role: 'user', content: 'This is great. Now I want to add authentication.' },
    { role: 'assistant', content: 'For a simple API, JWT tokens work well. I\'ll add: POST /auth/register, POST /auth/login (returns JWT), and middleware that protects all /todos routes. Each user sees only their own todos.' },
  ];

  console.log(`Original conversation: ${longConversation.length} messages`);
  console.log();

  const summarizer = new Summarizer();

  // Summarize the full conversation
  console.log('--- Full Summary ---');
  const summary = await summarizer.summarize(longConversation);
  console.log(summary);
  console.log();

  // Compress: summarize old, keep last 4 messages
  console.log('--- Compressed (keep last 4 messages) ---');
  const compressed = await summarizer.compress(longConversation, 4);
  console.log(`Compressed to ${compressed.length} messages:`);
  for (const msg of compressed) {
    const preview = msg.content.substring(0, 80);
    console.log(`  [${msg.role}] ${preview}${msg.content.length > 80 ? '...' : ''}`);
  }
}

// Only run demo if executed directly
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('summarizer.js')) {
  demo().catch(console.error);
}
