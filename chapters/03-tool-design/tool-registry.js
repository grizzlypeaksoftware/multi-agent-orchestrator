/**
 * Chapter 3: Tool Registry
 *
 * A reusable tool registry that manages tool definitions and their handlers.
 * Register tools with schemas and handler functions, then use the registry
 * to get schemas for the API and execute tool calls.
 *
 * This is the first real abstraction in the book — and one of the most
 * important. Every agent in the orchestrator will use a tool registry.
 *
 * The registry stores tools in a provider-agnostic format (name, description,
 * parameters) and converts to OpenAI format when you call getSchemas().
 *
 * Run: node tool-registry.js
 */

export class ToolRegistry {
  constructor() {
    this._tools = new Map();
  }

  /**
   * Register a tool with its definition and handler function.
   *
   * @param {object} definition - { name, description, parameters }
   * @param {function} handler - Async function that takes (input) and returns a string
   */
  register(definition, handler) {
    if (!definition.name) throw new Error('Tool definition must have a name');
    if (!handler || typeof handler !== 'function') {
      throw new Error(`Tool "${definition.name}" must have a handler function`);
    }
    if (this._tools.has(definition.name)) {
      throw new Error(`Tool "${definition.name}" is already registered`);
    }

    this._tools.set(definition.name, { definition, handler });
  }

  /**
   * Get all tool schemas in OpenAI function-calling format.
   */
  getSchemas() {
    return Array.from(this._tools.values()).map((t) => ({
      type: 'function',
      function: {
        name: t.definition.name,
        description: t.definition.description,
        parameters: t.definition.parameters,
      },
    }));
  }

  /**
   * Check if a tool is registered.
   */
  has(name) {
    return this._tools.has(name);
  }

  /**
   * Execute a tool by name with the given input.
   * Returns the result as a string. Catches errors and returns them as strings
   * so the model can see what went wrong and try again.
   */
  async execute(name, input) {
    const tool = this._tools.get(name);
    if (!tool) {
      return `Error: unknown tool "${name}". Available tools: ${this.listNames().join(', ')}`;
    }

    try {
      const result = await tool.handler(input);
      return typeof result === 'string' ? result : JSON.stringify(result);
    } catch (err) {
      return `Error executing "${name}": ${err.message}`;
    }
  }

  /**
   * List registered tool names.
   */
  listNames() {
    return Array.from(this._tools.keys());
  }

  /**
   * Number of registered tools.
   */
  get size() {
    return this._tools.size;
  }
}

// --- Demo: register and use tools ---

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
    description: 'Evaluate a math expression. Supports +, -, *, /, ** (power).',
    parameters: {
      type: 'object',
      properties: {
        expression: {
          type: 'string',
          description: 'Math expression to evaluate, e.g. "2 + 3 * 4"',
        },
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
    name: 'string_length',
    description: 'Count the number of characters in a string.',
    parameters: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'The text to measure' },
      },
      required: ['text'],
    },
  },
  async ({ text }) => String(text.length)
);

// Demo the registry
console.log('='.repeat(60));
console.log('TOOL REGISTRY DEMO');
console.log('='.repeat(60));
console.log();

console.log(`Registered tools: ${registry.listNames().join(', ')}`);
console.log(`Count: ${registry.size}`);
console.log();

// Execute tools
console.log('Executing tools:');
console.log(`  get_current_time → ${await registry.execute('get_current_time', {})}`);
console.log(`  calculate(2**10) → ${await registry.execute('calculate', { expression: '2**10' })}`);
console.log(`  string_length    → ${await registry.execute('string_length', { text: 'hello world' })}`);
console.log(`  unknown_tool     → ${await registry.execute('unknown_tool', {})}`);
console.log(`  bad expression   → ${await registry.execute('calculate', { expression: 'DROP TABLE' })}`);
console.log();

// Show schemas (what you'd pass to the OpenAI API)
console.log('Schemas for API (OpenAI format):');
console.log(JSON.stringify(registry.getSchemas(), null, 2));
