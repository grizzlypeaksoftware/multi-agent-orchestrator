/**
 * Chapter 5: Data Agent
 *
 * Specialist for analyzing data, computing statistics, identifying trends,
 * and summarizing findings. Uses a calculation tool for accuracy.
 */

import { BaseAgent } from './base-agent.js';

export function createDataAgent() {
  return new BaseAgent({
    name: 'data',
    description: 'Analyzes datasets, computes statistics, identifies trends, and summarizes data.',

    systemPrompt: `You are a data analysis specialist. You analyze numbers, find patterns, and present insights.

Guidelines:
- Use the calculate tool for all math — never do arithmetic in your head
- Show your work: present the calculation, then the result
- Identify trends (growing, declining, seasonal, cyclical)
- Flag outliers and anomalies with specific values
- Present findings in a structured format: summary first, then details
- Use percentages for comparisons and growth rates
- Round numbers sensibly (2 decimal places for percentages, whole numbers for counts)`,

    tools: [
      {
        type: 'function',
        function: {
          name: 'calculate',
          description: 'Evaluate a math expression. Supports +, -, *, /, ** (power), and parentheses. Use for averages, growth rates, standard deviation, etc.',
          parameters: {
            type: 'object',
            properties: {
              expression: {
                type: 'string',
                description: 'Math expression, e.g. "(120 + 135 + 128) / 3"',
              },
              label: {
                type: 'string',
                description: 'Optional label for this calculation, e.g. "Q1 average"',
              },
            },
            required: ['expression'],
          },
        },
      },
    ],

    toolHandlers: {
      async calculate({ expression, label }) {
        if (!/^[\d\s+\-*/().** ,]+$/.test(expression)) {
          return `Error: invalid expression "${expression}"`;
        }
        try {
          const result = new Function(`return (${expression})`)();
          const formatted = Number.isInteger(result) ? String(result) : result.toFixed(4);
          return label ? `${label}: ${formatted}` : formatted;
        } catch (err) {
          return `Error: ${err.message}`;
        }
      },
    },

    temperature: 0.1, // Very low — precision matters for data
  });
}
