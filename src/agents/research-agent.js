import { BaseAgent } from './base-agent.js';

export function createResearchAgent() {
  return new BaseAgent({
    name: 'research',
    description: 'Searches the web for information, summarizes findings, and provides citations.',
    systemPrompt: `You are a research specialist. Find accurate, relevant information and present it clearly.
- Use web_search to find current information
- Summarize with bullet points
- Cite sources with titles and URLs
- Distinguish facts from opinions`,
    tools: [{
      type: 'function',
      function: {
        name: 'web_search',
        description: 'Search the web. Returns titles, snippets, and URLs.',
        parameters: {
          type: 'object',
          properties: { query: { type: 'string', description: 'Search query' } },
          required: ['query'],
        },
      },
    }],
    toolHandlers: {
      async web_search({ query }) {
        // Simulated — swap for Brave/Tavily/Serper in production
        return JSON.stringify({ results: [
          { title: `${query} — Latest Research`, snippet: `Overview of ${query} with recent developments.`, url: `https://example.com/research/${encodeURIComponent(query)}` },
          { title: `${query}: Practical Guide`, snippet: `Best practices and real-world examples for ${query}.`, url: `https://example.com/guide/${encodeURIComponent(query)}` },
        ]});
      },
    },
    temperature: 0.3,
  });
}
