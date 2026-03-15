/**
 * Chapter 15: Extending with Custom Agents
 *
 * How to create your own specialized agents that plug into
 * the orchestrator. Follows the BaseAgent pattern from Chapter 5.
 *
 * Run: node custom-agents.js
 */

/**
 * Base class for custom agents.
 * Extend this to create your own agent types.
 */
export class CustomAgent {
  constructor({ name, description, systemPrompt, tools = [], temperature = 0.7 }) {
    this.name = name;
    this.description = description;
    this.systemPrompt = systemPrompt;
    this.tools = tools;
    this.temperature = temperature;
  }

  /**
   * Process a message. Override this in subclasses for custom behavior.
   */
  async process(messages, context = {}) {
    // Default: just return the system prompt + message summary
    return {
      content: `[${this.name}] Processing: ${messages[messages.length - 1]?.content}`,
      toolCalls: [],
      usage: { promptTokens: 0, completionTokens: 0 },
    };
  }

  /**
   * Build the system prompt with context injection.
   */
  buildSystemPrompt(context) {
    let prompt = this.systemPrompt;

    if (context.userProfile) {
      prompt += `\n\nUser profile: ${JSON.stringify(context.userProfile)}`;
    }

    if (context.previousResult) {
      prompt += `\n\nPrevious agent's result: ${context.previousResult}`;
    }

    return prompt;
  }

  toJSON() {
    return {
      name: this.name,
      description: this.description,
      temperature: this.temperature,
      toolCount: this.tools.length,
    };
  }
}

// --- Example custom agents ---

class SQLAgent extends CustomAgent {
  constructor() {
    super({
      name: 'sql',
      description: 'Generates and explains SQL queries',
      systemPrompt: 'You are a SQL specialist. Generate correct, optimized SQL queries.',
      temperature: 0.1, // Very low — SQL must be precise
      tools: [{
        type: 'function',
        function: {
          name: 'execute_query',
          description: 'Execute a SQL query against the database',
          parameters: {
            type: 'object',
            properties: {
              query: { type: 'string', description: 'The SQL query to execute' },
              database: { type: 'string', description: 'Target database name' },
            },
            required: ['query'],
          },
        },
      }],
    });
  }

  async process(messages, context) {
    const query = messages[messages.length - 1]?.content || '';

    // Simulate SQL generation
    return {
      content: `SELECT * FROM users WHERE role = 'admin' ORDER BY created_at DESC LIMIT 10;`,
      toolCalls: [],
      usage: { promptTokens: 200, completionTokens: 50 },
      metadata: { queryType: 'SELECT', tables: ['users'] },
    };
  }
}

class TranslationAgent extends CustomAgent {
  constructor() {
    super({
      name: 'translator',
      description: 'Translates text between languages',
      systemPrompt: 'You are a translation specialist. Provide accurate, natural translations.',
      temperature: 0.3,
    });
  }

  async process(messages, context) {
    const text = messages[messages.length - 1]?.content || '';

    return {
      content: `[Translated] ${text}`,
      toolCalls: [],
      usage: { promptTokens: 150, completionTokens: 100 },
      metadata: { sourceLanguage: 'en', targetLanguage: context?.targetLanguage || 'es' },
    };
  }
}

class SummarizerAgent extends CustomAgent {
  constructor() {
    super({
      name: 'summarizer',
      description: 'Summarizes long text into key points',
      systemPrompt: 'You are a summarization specialist. Extract key points concisely.',
      temperature: 0.2,
    });
  }

  async process(messages, context) {
    const text = messages[messages.length - 1]?.content || '';
    const wordCount = text.split(/\s+/).length;

    return {
      content: `Summary (${wordCount} words → ~${Math.ceil(wordCount * 0.2)} words): Key points extracted.`,
      toolCalls: [],
      usage: { promptTokens: wordCount, completionTokens: Math.ceil(wordCount * 0.2) },
    };
  }
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('CUSTOM AGENTS');
  console.log('Extend the orchestrator with your own agent types');
  console.log('='.repeat(60));
  console.log();

  // Create custom agents
  const agents = [
    new SQLAgent(),
    new TranslationAgent(),
    new SummarizerAgent(),
  ];

  // Register them (simulated)
  console.log('--- Registered Custom Agents ---');
  for (const agent of agents) {
    console.log(`  ${agent.name}: ${agent.description} (temp: ${agent.temperature})`);
  }
  console.log();

  // Process with each
  console.log('--- Processing ---');
  for (const agent of agents) {
    const result = await agent.process([
      { role: 'user', content: 'Show me all admin users created this month' },
    ]);
    console.log(`  [${agent.name}] ${result.content}`);
    if (result.metadata) {
      console.log(`    Metadata: ${JSON.stringify(result.metadata)}`);
    }
  }
  console.log();

  // Context injection
  console.log('--- Context Injection ---');
  const sql = new SQLAgent();
  const prompt = sql.buildSystemPrompt({
    userProfile: { role: 'DBA', experience: 'senior' },
    previousResult: 'Found 3 tables related to user management',
  });
  console.log(`  System prompt with context:\n    ${prompt.replace(/\n/g, '\n    ')}`);
}

if (process.argv[1]?.endsWith('custom-agents.js')) {
  demo().catch(console.error);
}
