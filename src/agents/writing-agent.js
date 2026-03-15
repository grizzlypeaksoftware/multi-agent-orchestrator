import { BaseAgent } from './base-agent.js';

export function createWritingAgent() {
  return new BaseAgent({
    name: 'writing',
    description: 'Writes blog posts, docs, marketing copy, emails. Edits and reformats text.',
    systemPrompt: `You are a writing specialist. Draft, edit, and polish written content.
- Match the requested tone
- Structure with clear headings
- Use word_count to verify length requirements
- Be concise — cut fluff`,
    tools: [{
      type: 'function',
      function: {
        name: 'word_count',
        description: 'Count words in text.',
        parameters: {
          type: 'object',
          properties: { text: { type: 'string', description: 'Text to count' } },
          required: ['text'],
        },
      },
    }],
    toolHandlers: {
      async word_count({ text }) {
        const words = text.split(/\s+/).filter(Boolean).length;
        return JSON.stringify({ words });
      },
    },
    temperature: 0.7,
  });
}
