/**
 * Chapter 15: API Integration
 *
 * Expose your orchestrator as an API that existing applications
 * can call. Shows the Express wrapper + client SDK pattern.
 *
 * Run: node api-integration.js
 */

/**
 * A lightweight orchestrator client for consuming the API.
 * This is what users of your orchestrator would import.
 */
export class OrchestratorClient {
  constructor({ baseUrl = 'http://localhost:3000', apiKey }) {
    this.baseUrl = baseUrl;
    this.apiKey = apiKey;
  }

  /**
   * Send a chat message to the orchestrator.
   */
  async chat(message, { sessionId = 'default', agent } = {}) {
    // In production, this would be a real HTTP call:
    // const res = await fetch(`${this.baseUrl}/api/chat`, {
    //   method: 'POST',
    //   headers: { 'Authorization': `Bearer ${this.apiKey}`, 'Content-Type': 'application/json' },
    //   body: JSON.stringify({ message, sessionId, agent }),
    // });
    // return res.json();

    // Simulated response for demo
    return {
      agent: agent || 'research',
      response: `Response to: ${message}`,
      usage: { promptTokens: 200, completionTokens: 100 },
      sessionId,
    };
  }

  /**
   * Stream a chat response.
   */
  async *chatStream(message, { sessionId = 'default' } = {}) {
    // In production, use SSE or fetch with streaming
    const words = `Streaming response to "${message}". Each word arrives as a separate event.`.split(' ');
    for (const word of words) {
      await new Promise((r) => setTimeout(r, 30));
      yield { token: word + ' ' };
    }
    yield { done: true };
  }

  /**
   * List available agents.
   */
  async listAgents() {
    return [
      { name: 'research', description: 'Factual Q&A' },
      { name: 'code', description: 'Code generation' },
      { name: 'writing', description: 'Prose and editing' },
      { name: 'data', description: 'Data analysis' },
    ];
  }

  /**
   * Health check.
   */
  async health() {
    return { status: 'ok', version: '1.0.0' };
  }
}

/**
 * Express route handlers for the orchestrator API.
 * Shows how to wrap the orchestrator in HTTP endpoints.
 */
export function createAPIRoutes(orchestrator) {
  return {
    'POST /api/chat': async (req) => {
      const { message, sessionId, agent } = req.body;
      return orchestrator.process(message, { sessionId, agent });
    },

    'GET /api/agents': async () => {
      return orchestrator.listAgents();
    },

    'GET /healthz': async () => {
      return { status: 'ok' };
    },
  };
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('API INTEGRATION');
  console.log('Client SDK for consuming the orchestrator API');
  console.log('='.repeat(60));
  console.log();

  const client = new OrchestratorClient({
    baseUrl: 'http://localhost:3000',
    apiKey: 'test-key',
  });

  // Health check
  console.log('--- Health Check ---');
  const health = await client.health();
  console.log(`  Status: ${health.status} (v${health.version})`);
  console.log();

  // List agents
  console.log('--- Available Agents ---');
  const agents = await client.listAgents();
  for (const agent of agents) {
    console.log(`  ${agent.name}: ${agent.description}`);
  }
  console.log();

  // Chat
  console.log('--- Chat ---');
  const response = await client.chat('What is binary search?', { sessionId: 'demo-session' });
  console.log(`  Agent: ${response.agent}`);
  console.log(`  Response: ${response.response}`);
  console.log(`  Tokens: ${response.usage.promptTokens + response.usage.completionTokens}`);
  console.log();

  // Streaming
  console.log('--- Streaming ---');
  process.stdout.write('  ');
  for await (const chunk of client.chatStream('Tell me about sorting')) {
    if (chunk.token) process.stdout.write(chunk.token);
    if (chunk.done) console.log('\n  [Stream complete]');
  }
  console.log();

  // Show API route structure
  console.log('--- API Routes ---');
  const routes = createAPIRoutes({
    process: async () => ({}),
    listAgents: async () => [],
  });
  for (const route of Object.keys(routes)) {
    console.log(`  ${route}`);
  }
}

demo().catch(console.error);
