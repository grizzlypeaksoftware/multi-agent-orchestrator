import { BaseAgent } from './base-agent.js';
import { createContext, runInContext } from 'vm';

export function createCodeAgent() {
  return new BaseAgent({
    name: 'code',
    description: 'Reviews code for bugs and performance. Generates, explains, and debugs code.',
    systemPrompt: `You are a code specialist. Review, generate, debug, and explain code.
- Be specific: cite line numbers
- Use run_code to verify your code works
- Prefer simple, idiomatic solutions
- Consider edge cases and error handling`,
    tools: [{
      type: 'function',
      function: {
        name: 'run_code',
        description: 'Execute JavaScript in a sandbox. Use to test code.',
        parameters: {
          type: 'object',
          properties: { code: { type: 'string', description: 'JavaScript code' } },
          required: ['code'],
        },
      },
    }],
    toolHandlers: {
      async run_code({ code }) {
        try {
          const output = [];
          const sandbox = {
            console: { log: (...a) => output.push(a.map(String).join(' ')), error: (...a) => output.push('[ERROR] ' + a.map(String).join(' ')) },
            JSON, Math, Date, Array, Object, String, Number, Boolean, Map, Set, RegExp, parseInt, parseFloat, isNaN, isFinite,
          };
          const result = runInContext(code, createContext(sandbox), { timeout: 5000 });
          if (output.length > 0) return `Output:\n${output.join('\n')}${result !== undefined ? `\nReturn: ${JSON.stringify(result)}` : ''}`;
          return result !== undefined ? `Return: ${JSON.stringify(result)}` : 'Executed (no output)';
        } catch (err) { return `Error: ${err.message}`; }
      },
    },
    temperature: 0.2,
  });
}
