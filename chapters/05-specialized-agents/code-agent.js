/**
 * Chapter 5: Code Agent
 *
 * Specialist for code generation, review, debugging, and explanation.
 * Uses a sandboxed code execution tool for verification.
 */

import { BaseAgent } from './base-agent.js';
import { createContext, runInContext } from 'vm';

export function createCodeAgent() {
  return new BaseAgent({
    name: 'code',
    description: 'Reviews code for bugs and performance. Generates, explains, and debugs code.',

    systemPrompt: `You are a code specialist. You review, generate, debug, and explain code.

Guidelines:
- When reviewing code, be specific: cite line numbers and explain the issue
- When generating code, write clean, readable, well-commented code
- Use the run_code tool to verify your code works before presenting it
- Prefer simple, idiomatic solutions over clever ones
- Always consider edge cases and error handling
- If asked to fix a bug, explain what was wrong and why your fix works`,

    tools: [
      {
        type: 'function',
        function: {
          name: 'run_code',
          description: 'Execute JavaScript code in a sandboxed environment and return the result. Use this to test code before presenting it.',
          parameters: {
            type: 'object',
            properties: {
              code: {
                type: 'string',
                description: 'JavaScript code to execute',
              },
            },
            required: ['code'],
          },
        },
      },
    ],

    toolHandlers: {
      async run_code({ code }) {
        try {
          // Create a sandboxed context with limited globals
          const sandbox = {
            console: {
              log: (...args) => { output.push(args.map(String).join(' ')); },
              error: (...args) => { output.push('[ERROR] ' + args.map(String).join(' ')); },
            },
            JSON,
            Math,
            Date,
            Array,
            Object,
            String,
            Number,
            Boolean,
            Map,
            Set,
            RegExp,
            parseInt,
            parseFloat,
            isNaN,
            isFinite,
          };

          const output = [];
          const context = createContext(sandbox);

          // Run with a timeout to prevent infinite loops
          const result = runInContext(code, context, { timeout: 5000 });

          if (output.length > 0) {
            return `Output:\n${output.join('\n')}${result !== undefined ? `\nReturn value: ${JSON.stringify(result)}` : ''}`;
          }
          return result !== undefined ? `Return value: ${JSON.stringify(result)}` : 'Code executed successfully (no output)';
        } catch (err) {
          return `Error: ${err.message}`;
        }
      },
    },

    temperature: 0.2, // Low temperature for precise code generation
  });
}
