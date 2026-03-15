/**
 * Stub writing agent — just enough to test routing.
 * The real implementation comes in Chapter 5.
 */

export const writingAgent = {
  name: 'writing',
  description: 'Writes blog posts, documentation, marketing copy, and other content. Edits and reformats text.',
  async process(userMessage) {
    return `[Writing Agent] I would write/edit: "${userMessage.substring(0, 80)}..."`;
  },
};
