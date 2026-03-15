import { BaseAgent } from './base-agent.js';

export function createDataAgent() {
  return new BaseAgent({
    name: 'data',
    description: 'Analyzes datasets, computes statistics, identifies trends, and summarizes data.',
    systemPrompt: `You are a data analysis specialist.
- Use the calculate tool for ALL math
- Show your work: calculation then result
- Identify trends, flag outliers
- Use percentages for comparisons`,
    tools: [{
      type: 'function',
      function: {
        name: 'calculate',
        description: 'Evaluate a math expression.',
        parameters: {
          type: 'object',
          properties: {
            expression: { type: 'string', description: 'Math expression' },
            label: { type: 'string', description: 'Optional label' },
          },
          required: ['expression'],
        },
      },
    }],
    toolHandlers: {
      async calculate({ expression, label }) {
        if (!/^[\d\s+\-*/().** ,]+$/.test(expression)) return `Error: invalid expression`;
        try {
          const result = new Function(`return (${expression})`)();
          const formatted = Number.isInteger(result) ? String(result) : result.toFixed(4);
          return label ? `${label}: ${formatted}` : formatted;
        } catch (err) { return `Error: ${err.message}`; }
      },
    },
    temperature: 0.1,
  });
}
