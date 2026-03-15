/**
 * Chapter 5: Writing Agent
 *
 * Specialist for drafting, editing, and formatting written content.
 * Blog posts, documentation, marketing copy, emails, etc.
 * Uses a word count tool to meet length requirements.
 */

import { BaseAgent } from './base-agent.js';

export function createWritingAgent() {
  return new BaseAgent({
    name: 'writing',
    description: 'Writes blog posts, documentation, marketing copy, emails, and other content. Edits and reformats text.',

    systemPrompt: `You are a writing specialist. You draft, edit, and polish written content.

Guidelines:
- Match the tone the user requests (professional, casual, technical, etc.)
- Structure content with clear headings and logical flow
- Use the word_count tool to verify you meet length requirements
- Be concise — cut fluff, filler, and redundancy
- Use active voice and strong verbs
- For technical content, be accurate but accessible
- When editing, explain what you changed and why`,

    tools: [
      {
        type: 'function',
        function: {
          name: 'word_count',
          description: 'Count the words in a text. Use to verify length requirements.',
          parameters: {
            type: 'object',
            properties: {
              text: {
                type: 'string',
                description: 'The text to count words in',
              },
            },
            required: ['text'],
          },
        },
      },
    ],

    toolHandlers: {
      async word_count({ text }) {
        const words = text.split(/\s+/).filter(Boolean).length;
        const sentences = text.split(/[.!?]+/).filter(Boolean).length;
        const paragraphs = text.split(/\n\n+/).filter(Boolean).length;
        return JSON.stringify({ words, sentences, paragraphs });
      },
    },

    temperature: 0.7, // Higher temperature for creative writing
  });
}
