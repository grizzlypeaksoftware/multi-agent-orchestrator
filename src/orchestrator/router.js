/**
 * Router — the most important component in the system.
 * Classifies requests, scores confidence, and creates execution plans.
 */

import OpenAI from 'openai';

export class Router {
  constructor({ model, confidenceThreshold = 0.7 } = {}) {
    this.model = model || process.env.MODEL || 'gpt-4o';
    this.confidenceThreshold = confidenceThreshold;
    this._openai = null;
  }

  get openai() {
    if (!this._openai) this._openai = new OpenAI();
    return this._openai;
  }

  /**
   * Route a message to the best agent.
   * @param {string} message
   * @param {Array} agents - Array of { name, description }
   * @returns {{ agent: string, confidence: number, reasoning: string }}
   */
  async route(message, agents) {
    const agentList = agents
      .map((a) => `- "${a.name}": ${a.description}`)
      .join('\n');

    const response = await this.openai.chat.completions.create({
      model: this.model,
      max_tokens: 200,
      temperature: 0.1,
      messages: [
        {
          role: 'system',
          content: `You are a request router. Pick the best agent.

Available agents:
${agentList}

Respond with ONLY JSON: {"agent": "<name>", "confidence": <0.0-1.0>, "reasoning": "<why>"}`,
        },
        { role: 'user', content: message },
      ],
    });

    try {
      const text = response.choices[0].message.content.trim();
      return JSON.parse(text.replace(/```json\n?|\n?```/g, '').trim());
    } catch {
      return { agent: agents[0]?.name || 'unknown', confidence: 0.3, reasoning: 'Parse failure' };
    }
  }

  /**
   * Create a multi-step plan for complex requests.
   */
  async routeMultiStep(message, agents) {
    const agentList = agents
      .map((a) => `- "${a.name}": ${a.description}`)
      .join('\n');

    const response = await this.openai.chat.completions.create({
      model: this.model,
      max_tokens: 400,
      temperature: 0.1,
      messages: [
        {
          role: 'system',
          content: `You are a request router. Create an execution plan.

Available agents:
${agentList}

Respond with ONLY JSON: {"steps": [{"agent": "<name>", "task": "<task>"}]}`,
        },
        { role: 'user', content: message },
      ],
    });

    try {
      const text = response.choices[0].message.content.trim();
      return JSON.parse(text.replace(/```json\n?|\n?```/g, '').trim());
    } catch {
      return { steps: [{ agent: agents[0]?.name || 'unknown', task: message }] };
    }
  }
}
