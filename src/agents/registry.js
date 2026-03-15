/**
 * Agent Registry — creates and registers all specialist agents.
 */

import { createResearchAgent } from './research-agent.js';
import { createCodeAgent } from './code-agent.js';
import { createDataAgent } from './data-agent.js';
import { createWritingAgent } from './writing-agent.js';

export function createAllAgents() {
  return [
    createResearchAgent(),
    createCodeAgent(),
    createDataAgent(),
    createWritingAgent(),
  ];
}
