/**
 * Orchestrator — the central coordinator.
 * Receives requests, routes them, delegates to agents, manages sessions.
 */

import { EventEmitter } from 'events';
import { Router } from './router.js';

export class Orchestrator extends EventEmitter {
  constructor({ agents, model, confidenceThreshold = 0.7 }) {
    super();
    this.agents = new Map(agents.map((a) => [a.name, a]));
    this.router = new Router({ model, confidenceThreshold });
    this.confidenceThreshold = confidenceThreshold;
    this.sessions = new Map();
  }

  async process(userMessage, sessionId = 'default') {
    this.emit('request', { userMessage, sessionId });

    const agentDefs = Array.from(this.agents.values()).map((a) => a.getDefinition());
    const route = await this.router.route(userMessage, agentDefs);
    this.emit('route', route);

    const agent = this.agents.get(route.agent);
    if (!agent) {
      this.emit('error', { type: 'agent_not_found', agent: route.agent });
      return { agent: 'none', content: `Agent "${route.agent}" not found.`, confidence: 0, toolCalls: [], usage: { prompt: 0, completion: 0 } };
    }

    if (route.confidence < this.confidenceThreshold) {
      this.emit('low_confidence', route);
    }

    return this._execute(agent, userMessage, sessionId, route);
  }

  async processMultiStep(userMessage, sessionId = 'default') {
    this.emit('request', { userMessage, sessionId, multiStep: true });

    const agentDefs = Array.from(this.agents.values()).map((a) => a.getDefinition());
    const plan = await this.router.routeMultiStep(userMessage, agentDefs);
    this.emit('plan', plan);

    let previousResult = '';
    const results = [];

    for (let i = 0; i < plan.steps.length; i++) {
      const step = plan.steps[i];
      const agent = this.agents.get(step.agent);
      if (!agent) continue;

      this.emit('step_start', { step: i, agent: step.agent, task: step.task });

      const context = previousResult ? { previousResult } : {};
      const result = await agent.process([{ role: 'user', content: step.task }], context);
      previousResult = result.content;
      results.push({ agent: step.agent, ...result });

      this.emit('step_complete', { step: i, agent: step.agent });
    }

    return { steps: results, finalContent: previousResult };
  }

  async _execute(agent, userMessage, sessionId, route) {
    this.emit('agent_start', { agent: agent.name, sessionId });

    if (!this.sessions.has(sessionId)) this.sessions.set(sessionId, []);
    const history = this.sessions.get(sessionId);

    const messages = [...history, { role: 'user', content: userMessage }];
    const result = await agent.process(messages);

    history.push({ role: 'user', content: userMessage });
    history.push({ role: 'assistant', content: result.content });
    while (history.length > 20) history.shift();

    this.emit('agent_complete', { agent: agent.name, usage: result.usage });

    return { agent: agent.name, confidence: route.confidence, ...result };
  }

  getAgentNames() {
    return Array.from(this.agents.keys());
  }

  clearSession(sessionId) {
    this.sessions.delete(sessionId);
  }
}
