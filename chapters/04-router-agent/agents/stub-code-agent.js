/**
 * Stub code agent — just enough to test routing.
 * The real implementation comes in Chapter 5.
 */

export const codeAgent = {
  name: 'code',
  description: 'Reviews code for bugs, performance, and style. Generates and explains code.',
  async process(userMessage) {
    return `[Code Agent] I would review/generate code for: "${userMessage.substring(0, 80)}..."`;
  },
};
