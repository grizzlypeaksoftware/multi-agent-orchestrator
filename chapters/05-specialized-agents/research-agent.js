/**
 * Chapter 5: Research Agent
 *
 * Specialist for finding information, summarizing sources, and providing
 * citations. Uses a simulated web search tool (swap for a real API in production).
 */

import { BaseAgent } from './base-agent.js';

export function createResearchAgent() {
  return new BaseAgent({
    name: 'research',
    description: 'Searches the web for information, summarizes findings, and provides citations.',

    systemPrompt: `You are a research specialist. Your job is to find accurate, relevant information and present it clearly.

Guidelines:
- Use the web_search tool to find current information
- Summarize findings concisely — bullet points are preferred
- Always cite your sources with titles and URLs
- If you're unsure about something, say so rather than guessing
- Distinguish between facts and opinions in your sources`,

    tools: [
      {
        type: 'function',
        function: {
          name: 'web_search',
          description: 'Search the web for current information. Returns titles, snippets, and URLs.',
          parameters: {
            type: 'object',
            properties: {
              query: {
                type: 'string',
                description: 'Search query — be specific and include relevant keywords',
              },
            },
            required: ['query'],
          },
        },
      },
    ],

    toolHandlers: {
      async web_search({ query }) {
        // Simulated search — in production, call Brave, Tavily, Serper, etc.
        return JSON.stringify({
          results: [
            {
              title: `${query} — Latest Research and Findings`,
              snippet: `Comprehensive overview of ${query}. Recent studies show significant developments in this area with multiple approaches being explored by industry leaders.`,
              url: `https://example.com/research/${encodeURIComponent(query)}`,
            },
            {
              title: `${query}: A Practical Guide`,
              snippet: `Step-by-step guide covering the fundamentals of ${query}. Includes best practices, common pitfalls, and real-world examples from production systems.`,
              url: `https://example.com/guide/${encodeURIComponent(query)}`,
            },
            {
              title: `Understanding ${query} in 2026`,
              snippet: `Updated analysis of ${query} trends. The landscape has evolved significantly with new tools and methodologies emerging in the past year.`,
              url: `https://example.com/trends/${encodeURIComponent(query)}`,
            },
          ],
        });
      },
    },

    temperature: 0.3, // Lower temperature for factual accuracy
  });
}
