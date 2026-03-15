/**
 * Chapter 3: Test Tools
 *
 * Always test your tools independently before giving them to an agent.
 * If a tool fails, the agent can't recover gracefully — you'll waste
 * tokens on confused retries.
 *
 * This file tests every tool in isolation, without making any API calls.
 *
 * Run: node test-tools.js
 */

import { ToolRegistry } from './tool-registry.js';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✓ ${message}`);
    passed++;
  } else {
    console.log(`  ✗ ${message}`);
    failed++;
  }
}

// Build the same registry as agent-with-tools.js
const registry = new ToolRegistry();

registry.register(
  {
    name: 'get_current_time',
    description: 'Get the current date and time in ISO format.',
    parameters: { type: 'object', properties: {}, required: [] },
  },
  async () => new Date().toISOString()
);

registry.register(
  {
    name: 'calculate',
    description: 'Evaluate a math expression.',
    parameters: {
      type: 'object',
      properties: {
        expression: { type: 'string', description: 'Math expression' },
      },
      required: ['expression'],
    },
  },
  async ({ expression }) => {
    if (!/^[\d\s+\-*/().** ]+$/.test(expression)) {
      throw new Error(`Invalid expression: "${expression}"`);
    }
    return String(new Function(`return (${expression})`)());
  }
);

registry.register(
  {
    name: 'word_count',
    description: 'Count words in text.',
    parameters: {
      type: 'object',
      properties: { text: { type: 'string' } },
      required: ['text'],
    },
  },
  async ({ text }) => {
    const words = text.split(/\s+/).filter(Boolean).length;
    return JSON.stringify({ words });
  }
);

// --- Tests ---

console.log('='.repeat(60));
console.log('TOOL TESTS');
console.log('Testing tools in isolation — no API calls');
console.log('='.repeat(60));
console.log();

// Registry tests
console.log('Registry:');
assert(registry.size === 3, 'Registry has 3 tools');
assert(registry.has('calculate'), 'Has "calculate" tool');
assert(!registry.has('nonexistent'), 'Does not have "nonexistent"');
console.log();

// Verify schemas are in OpenAI format
console.log('Schema format:');
const schemas = registry.getSchemas();
assert(schemas[0].type === 'function', 'Schema has type: "function"');
assert(schemas[0].function.name === 'get_current_time', 'Schema has function.name');
assert(schemas[0].function.parameters !== undefined, 'Schema has function.parameters');
console.log();

// get_current_time
console.log('get_current_time:');
const timeResult = await registry.execute('get_current_time', {});
assert(timeResult.includes('T'), 'Returns ISO date string');
assert(!timeResult.startsWith('Error'), 'No error');
console.log();

// calculate
console.log('calculate:');
assert((await registry.execute('calculate', { expression: '2 + 3' })) === '5', '2 + 3 = 5');
assert((await registry.execute('calculate', { expression: '2 ** 10' })) === '1024', '2^10 = 1024');
assert((await registry.execute('calculate', { expression: '(4 + 6) * 2' })) === '20', '(4+6)*2 = 20');

const badExpr = await registry.execute('calculate', { expression: 'process.exit(1)' });
assert(badExpr.startsWith('Error'), 'Rejects dangerous expressions');
console.log();

// word_count
console.log('word_count:');
const wcResult = JSON.parse(await registry.execute('word_count', { text: 'hello world' }));
assert(wcResult.words === 2, 'Counts 2 words in "hello world"');

const wcEmpty = JSON.parse(await registry.execute('word_count', { text: '' }));
assert(wcEmpty.words === 0, 'Counts 0 words in empty string');
console.log();

// Unknown tool
console.log('Error handling:');
const unknownResult = await registry.execute('does_not_exist', {});
assert(unknownResult.startsWith('Error'), 'Unknown tool returns error string');
console.log();

// Duplicate registration
console.log('Duplicate registration:');
try {
  registry.register(
    { name: 'calculate', description: 'dupe', parameters: { type: 'object', properties: {} } },
    async () => 'dupe'
  );
  assert(false, 'Should throw on duplicate registration');
} catch (err) {
  assert(err.message.includes('already registered'), 'Throws on duplicate registration');
}
console.log();

// Summary
console.log('='.repeat(60));
console.log(`Results: ${passed} passed, ${failed} failed`);
console.log('='.repeat(60));
process.exit(failed > 0 ? 1 : 0);
