/**
 * Stub research agent — just enough to test routing.
 * The real implementation comes in Chapter 5.
 */

export const researchAgent = {
  name: 'research',
  description: 'Searches the web for information, summarizes findings, and provides citations.',
  async process(userMessage) {
    return `[Research Agent] I would research: "${userMessage.substring(0, 80)}..."`;
  },
};
