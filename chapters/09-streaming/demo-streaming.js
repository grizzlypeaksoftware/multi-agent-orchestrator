/**
 * Chapter 9: Full Streaming Orchestrator Demo
 *
 * Combines routing + streaming + progress + cancellation
 * into one pipeline. Uses simulated agents (no API needed).
 *
 * Run: node demo-streaming.js
 */

import { EventEmitter } from 'events';

/**
 * StreamingOrchestrator: routes, streams, and tracks progress.
 */
class StreamingOrchestrator extends EventEmitter {
  constructor() {
    super();
    this.agents = {
      research: {
        name: 'research',
        description: 'Answers factual questions',
        responses: {
          default: 'Based on my research, multi-agent systems coordinate multiple specialized AI models to handle complex tasks. Key benefits include separation of concerns, specialized optimization, and better scalability compared to monolithic approaches.',
        },
      },
      code: {
        name: 'code',
        description: 'Writes and debugs code',
        responses: {
          default: 'Here is a clean implementation:\n\nfunction orchestrate(agents, task) {\n  const router = selectAgent(agents, task);\n  return router.process(task);\n}\n\nThis follows the single-responsibility principle.',
        },
      },
      writing: {
        name: 'writing',
        description: 'Helps with prose and content',
        responses: {
          default: 'Here is a polished version of your text with improved clarity, better flow, and more engaging language that will resonate with your target audience.',
        },
      },
    };
  }

  /**
   * Route a message (simulated).
   */
  route(message) {
    const lower = message.toLowerCase();
    if (lower.includes('code') || lower.includes('function') || lower.includes('implement')) {
      return { agent: 'code', confidence: 0.9 };
    }
    if (lower.includes('write') || lower.includes('edit') || lower.includes('prose')) {
      return { agent: 'writing', confidence: 0.85 };
    }
    return { agent: 'research', confidence: 0.8 };
  }

  /**
   * Stream a response token by token.
   */
  async *streamResponse(agentName, message, { signal } = {}) {
    const agent = this.agents[agentName];
    const text = agent?.responses?.default || 'I can help with that.';
    const words = text.split(' ');

    this.emit('stream_start', { agent: agentName });

    for (let i = 0; i < words.length; i++) {
      if (signal?.aborted) {
        this.emit('stream_cancelled', { agent: agentName, tokensGenerated: i });
        return;
      }

      await new Promise((r) => setTimeout(r, 30));
      yield { token: words[i] + ' ', index: i, total: words.length };

      this.emit('token', { agent: agentName, token: words[i], index: i });
    }

    this.emit('stream_end', { agent: agentName, totalTokens: words.length });
  }

  /**
   * Full pipeline: route → stream with progress.
   */
  async process(message, { signal } = {}) {
    this.emit('request', { message });

    // Route
    const routing = this.route(message);
    this.emit('route', routing);

    // Stream response
    let fullResponse = '';

    for await (const chunk of this.streamResponse(routing.agent, message, { signal })) {
      fullResponse += chunk.token;
    }

    this.emit('complete', {
      agent: routing.agent,
      response: fullResponse.trim(),
      tokens: fullResponse.split(' ').length,
    });

    return { agent: routing.agent, response: fullResponse.trim() };
  }

  /**
   * Fan-out: stream from multiple agents in parallel.
   */
  async processParallel(message, agentNames, { signal } = {}) {
    this.emit('parallel_start', { agents: agentNames });

    const results = await Promise.all(
      agentNames.map(async (name) => {
        let response = '';
        for await (const chunk of this.streamResponse(name, message, { signal })) {
          response += chunk.token;
        }
        return { agent: name, response: response.trim() };
      })
    );

    this.emit('parallel_complete', { results });
    return results;
  }
}

// --- Pretty helpers ---

function progressBar(current, total, width = 25) {
  const pct = Math.round((current / total) * 100);
  const filled = Math.round((current / total) * width);
  return `[${'█'.repeat(filled)}${'░'.repeat(width - filled)}] ${pct}%`;
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('STREAMING ORCHESTRATOR');
  console.log('Route → Stream → Progress → Cancel — all together');
  console.log('='.repeat(60));
  console.log();

  const orch = new StreamingOrchestrator();

  // --- 1. Single agent streaming ---
  console.log('--- 1. Route and Stream ---');
  orch.on('route', ({ agent, confidence }) => {
    console.log(`  Routed to [${agent}] (confidence: ${confidence})`);
  });

  const tokenCounts = {};
  orch.on('token', ({ agent, index }) => {
    tokenCounts[agent] = (tokenCounts[agent] || 0) + 1;
  });

  orch.on('stream_end', ({ agent, totalTokens }) => {
    console.log(`  [${agent}] streamed ${totalTokens} tokens`);
  });

  const result1 = await orch.process('What are multi-agent systems?');
  console.log(`  Response: ${result1.response.substring(0, 80)}...`);
  console.log();

  // --- 2. Streaming with cancellation ---
  console.log('--- 2. Stream with Cancellation ---');
  const controller = new AbortController();
  setTimeout(() => controller.abort(), 200);

  let partialResponse = '';
  try {
    for await (const chunk of orch.streamResponse('code', 'Write a function', {
      signal: controller.signal,
    })) {
      partialResponse += chunk.token;
    }
  } catch {}

  orch.removeAllListeners('stream_cancelled');
  console.log(`  Partial (before cancel): ${partialResponse.trim().substring(0, 60)}...`);
  console.log();

  // --- 3. Parallel streaming ---
  console.log('--- 3. Parallel Agent Streaming ---');
  orch.on('parallel_complete', ({ results }) => {
    for (const r of results) {
      console.log(`  [${r.agent}] ${r.response.substring(0, 50)}...`);
    }
  });

  await orch.processParallel('Explain AI agents', ['research', 'code', 'writing']);
  console.log();

  // --- 4. Progress tracking ---
  console.log('--- 4. Token-Level Progress ---');
  let lastProgress = '';
  for await (const chunk of orch.streamResponse('research', 'Tell me about routing')) {
    const bar = progressBar(chunk.index + 1, chunk.total);
    process.stdout.write(`\r  ${bar}`);
  }
  console.log(' Done');
  console.log();

  // --- Summary ---
  console.log('--- Summary ---');
  console.log('  Patterns demonstrated:');
  console.log('    1. Route then stream (non-streaming route, streaming response)');
  console.log('    2. Cancellation via AbortController');
  console.log('    3. Parallel fan-out streaming');
  console.log('    4. Token-level progress tracking');
  console.log();
  console.log('  For the browser-based SSE demo:');
  console.log('    npm install && node sse-server.js');
  console.log('    Then open http://localhost:3000');
}

demo().catch(console.error);
