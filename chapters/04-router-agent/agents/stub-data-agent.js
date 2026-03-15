/**
 * Stub data agent — just enough to test routing.
 * The real implementation comes in Chapter 5.
 */

export const dataAgent = {
  name: 'data',
  description: 'Analyzes datasets, computes statistics, identifies trends, and creates visualizations.',
  async process(userMessage) {
    return `[Data Agent] I would analyze: "${userMessage.substring(0, 80)}..."`;
  },
};
