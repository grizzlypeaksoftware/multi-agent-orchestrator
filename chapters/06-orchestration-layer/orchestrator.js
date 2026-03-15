/**
 * Chapter 6: The Orchestrator
 *
 * The central coordinator that ties router + agents together.
 * This is the heart of the multi-agent system.
 *
 * Lifecycle: receive → route → delegate → collect → respond
 */

import OpenAI from 'openai';
import { EventEmitter } from 'events';

export class Orchestrator extends EventEmitter {
  /**
   * @param {object} config
   * @param {Array} config.agents - Array of BaseAgent instances
   * @param {string} [config.model] - Model for the router
   * @param {number} [config.confidenceThreshold] - Min confidence to route (default: 0.7)
   */
  constructor({ agents, model, confidenceThreshold = 0.7 }) {
    super();
    this.agents = new Map(agents.map((a) => [a.name, a]));
    this.model = model || process.env.MODEL || 'gpt-4o';
    this.confidenceThreshold = confidenceThreshold;
    this._openai = null;
    this.conversationHistory = new Map(); // sessionId → messages[]
  }

  get openai() {
    if (!this._openai) this._openai = new OpenAI();
    return this._openai;
  }

  /**
   * Process a user message: route it to the right agent and return the result.
   *
   * @param {string} userMessage - The user's input
   * @param {string} [sessionId] - Session ID for conversation history
   * @returns {object} { agent, content, confidence, toolCalls, usage }
   */
  async process(userMessage, sessionId = 'default') {
    this.emit('request', { userMessage, sessionId });

    // Step 1: Route
    const route = await this._route(userMessage);
    this.emit('route', { agent: route.agent, confidence: route.confidence, reasoning: route.reasoning });

    // Step 2: Find the agent
    const agent = this.agents.get(route.agent);
    if (!agent) {
      const fallback = this._getFallbackAgent();
      if (fallback) {
        this.emit('fallback', { requested: route.agent, using: fallback.name });
        return this._executeAgent(fallback, userMessage, sessionId, route);
      }
      return {
        agent: 'none',
        content: `No agent found for "${route.agent}" and no fallback available.`,
        confidence: route.confidence,
        toolCalls: [],
        usage: { prompt: 0, completion: 0 },
      };
    }

    // Step 3: Check confidence
    if (route.confidence < this.confidenceThreshold) {
      this.emit('low_confidence', { agent: route.agent, confidence: route.confidence });
      // Still process, but flag it
    }

    // Step 4: Execute
    return this._executeAgent(agent, userMessage, sessionId, route);
  }

  /**
   * Process a message that requires multiple agents in sequence.
   */
  async processMultiStep(userMessage, sessionId = 'default') {
    this.emit('request', { userMessage, sessionId, multiStep: true });

    const plan = await this._routeMultiStep(userMessage);
    this.emit('plan', { steps: plan.steps });

    let previousResult = '';
    const results = [];

    for (let i = 0; i < plan.steps.length; i++) {
      const step = plan.steps[i];
      const agent = this.agents.get(step.agent);

      if (!agent) {
        this.emit('error', { step: i, agent: step.agent, error: 'Agent not found' });
        continue;
      }

      this.emit('step_start', { step: i, agent: step.agent, task: step.task });

      const context = previousResult ? { previousResult } : {};
      const result = await agent.process(
        [{ role: 'user', content: step.task }],
        context
      );

      previousResult = result.content;
      results.push({ agent: step.agent, task: step.task, ...result });

      this.emit('step_complete', { step: i, agent: step.agent, content: result.content });
    }

    return {
      steps: results,
      finalContent: previousResult,
    };
  }

  /**
   * Route a message to the best agent.
   */
  async _route(userMessage) {
    const agentList = Array.from(this.agents.values())
      .map((a) => `- "${a.name}": ${a.description}`)
      .join('\n');

    const response = await this.openai.chat.completions.create({
      model: this.model,
      max_tokens: 200,
      messages: [
        {
          role: 'system',
          content: `You are a request router. Pick the best agent for the user's message.

Available agents:
${agentList}

Respond with ONLY JSON: {"agent": "<name>", "confidence": <0.0-1.0>, "reasoning": "<why>"}`,
        },
        { role: 'user', content: userMessage },
      ],
    });

    try {
      const text = response.choices[0].message.content.trim();
      const cleaned = text.replace(/```json\n?|\n?```/g, '').trim();
      return JSON.parse(cleaned);
    } catch {
      return { agent: 'writing', confidence: 0.3, reasoning: 'Router parse failure' };
    }
  }

  /**
   * Create a multi-step execution plan.
   */
  async _routeMultiStep(userMessage) {
    const agentList = Array.from(this.agents.values())
      .map((a) => `- "${a.name}": ${a.description}`)
      .join('\n');

    const response = await this.openai.chat.completions.create({
      model: this.model,
      max_tokens: 400,
      messages: [
        {
          role: 'system',
          content: `You are a request router. Create an execution plan with one or more steps.

Available agents:
${agentList}

Respond with ONLY JSON: {"steps": [{"agent": "<name>", "task": "<specific task>"}]}`,
        },
        { role: 'user', content: userMessage },
      ],
    });

    try {
      const text = response.choices[0].message.content.trim();
      const cleaned = text.replace(/```json\n?|\n?```/g, '').trim();
      return JSON.parse(cleaned);
    } catch {
      return { steps: [{ agent: 'writing', task: userMessage }] };
    }
  }

  /**
   * Execute an agent and track history.
   */
  async _executeAgent(agent, userMessage, sessionId, route) {
    this.emit('agent_start', { agent: agent.name, sessionId });

    // Get or create conversation history for this session
    if (!this.conversationHistory.has(sessionId)) {
      this.conversationHistory.set(sessionId, []);
    }
    const history = this.conversationHistory.get(sessionId);

    // Build messages with history
    const messages = [...history, { role: 'user', content: userMessage }];

    const result = await agent.process(messages);

    // Update history
    history.push({ role: 'user', content: userMessage });
    history.push({ role: 'assistant', content: result.content });

    // Keep history manageable (last 20 messages)
    while (history.length > 20) {
      history.shift();
    }

    this.emit('agent_complete', {
      agent: agent.name,
      sessionId,
      usage: result.usage,
    });

    return {
      agent: agent.name,
      confidence: route.confidence,
      ...result,
    };
  }

  /**
   * Get the first agent as a fallback (or null).
   */
  _getFallbackAgent() {
    const first = this.agents.values().next();
    return first.done ? null : first.value;
  }

  /**
   * Get registered agent names.
   */
  getAgentNames() {
    return Array.from(this.agents.keys());
  }
}
