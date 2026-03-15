/**
 * Configuration management for the orchestrator.
 */

export const defaultConfig = {
  model: process.env.MODEL || 'gpt-4o',
  confidenceThreshold: 0.7,
  maxIterations: 10,
  maxTokens: 2048,
  sessionHistoryLimit: 20,
};

export function loadConfig(overrides = {}) {
  return { ...defaultConfig, ...overrides };
}
