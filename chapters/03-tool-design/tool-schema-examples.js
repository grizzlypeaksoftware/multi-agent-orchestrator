/**
 * Chapter 3: Tool Schema Examples
 *
 * Good tool schemas vs bad ones. The difference between a tool that agents
 * can reliably use and one that causes confusion and errors.
 *
 * Run: node tool-schema-examples.js
 */

// --- BAD: Vague, missing descriptions, loose types ---

const badTool = {
  type: 'function',
  function: {
    name: 'search',
    description: 'Search for stuff',
    parameters: {
      type: 'object',
      properties: {
        q: { type: 'string' },
        n: { type: 'number' },
      },
    },
  },
};

// --- GOOD: Specific, well-documented, constrained ---

const goodTool = {
  type: 'function',
  function: {
    name: 'web_search',
    description:
      'Search the web for current information. Returns the top results with titles, URLs, and snippets. Use this when the user asks about recent events, facts you are unsure about, or anything that requires up-to-date information.',
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description:
            'The search query. Be specific and include relevant keywords. For example: "Node.js 22 release date" rather than "node new version"',
        },
        max_results: {
          type: 'number',
          description: 'Maximum number of results to return (1-10). Default: 5',
        },
      },
      required: ['query'],
    },
  },
};

// --- PRINCIPLES ---

console.log('='.repeat(60));
console.log('TOOL SCHEMA DESIGN PRINCIPLES');
console.log('='.repeat(60));
console.log();

console.log('1. NAME: Use snake_case, be specific');
console.log('   Bad:  "search"');
console.log('   Good: "web_search"');
console.log();

console.log('2. DESCRIPTION: Tell the model WHEN to use it, not just what it does');
console.log('   Bad:  "Search for stuff"');
console.log('   Good: "Search the web for current information. Use this when the user');
console.log('          asks about recent events or facts you are unsure about."');
console.log();

console.log('3. PARAMETERS: Full names, descriptions, and constraints');
console.log('   Bad:  { q: string, n: number }');
console.log('   Good: { query: string (with usage examples), max_results: number (1-10) }');
console.log();

console.log('4. REQUIRED: Mark what is truly required');
console.log('   If a parameter has a sensible default, make it optional.');
console.log();

console.log('5. ERROR SURFACES: The tool should return clear error messages');
console.log('   that help the model self-correct on the next attempt.');
console.log();

console.log('--- Bad Schema ---');
console.log(JSON.stringify(badTool, null, 2));
console.log();
console.log('--- Good Schema ---');
console.log(JSON.stringify(goodTool, null, 2));
