/**
 * Chapter 13: Dynamic Agent Registration
 *
 * Add, remove, and update agents at runtime without restarting.
 * Useful for: A/B testing, gradual rollouts, plugin systems.
 *
 * Run: node dynamic-registration.js
 */

import { EventEmitter } from 'events';

/**
 * A registry that supports runtime agent management.
 */
export class DynamicRegistry extends EventEmitter {
  constructor() {
    super();
    this.agents = new Map();
    this.versions = new Map(); // agent → version history
  }

  /**
   * Register a new agent or update an existing one.
   */
  register(agent) {
    const { name, description, version = '1.0.0' } = agent;

    const existing = this.agents.get(name);
    if (existing) {
      // Track version history
      if (!this.versions.has(name)) this.versions.set(name, []);
      this.versions.get(name).push({ ...existing, replacedAt: Date.now() });
      this.emit('agent_updated', { name, oldVersion: existing.version, newVersion: version });
    } else {
      this.emit('agent_registered', { name, version });
    }

    this.agents.set(name, {
      ...agent,
      registeredAt: Date.now(),
      version,
      enabled: agent.enabled !== false,
    });
  }

  /**
   * Remove an agent.
   */
  unregister(name) {
    if (this.agents.has(name)) {
      this.agents.delete(name);
      this.emit('agent_unregistered', { name });
    }
  }

  /**
   * Enable or disable an agent without removing it.
   */
  setEnabled(name, enabled) {
    const agent = this.agents.get(name);
    if (agent) {
      agent.enabled = enabled;
      this.emit('agent_toggled', { name, enabled });
    }
  }

  /**
   * Get all active (enabled) agents.
   */
  getActive() {
    return Array.from(this.agents.values()).filter((a) => a.enabled);
  }

  /**
   * Get an agent by name.
   */
  get(name) {
    return this.agents.get(name);
  }

  /**
   * Get version history for an agent.
   */
  getVersionHistory(name) {
    return this.versions.get(name) || [];
  }

  /**
   * List all agents with their status.
   */
  list() {
    return Array.from(this.agents.values()).map((a) => ({
      name: a.name,
      version: a.version,
      enabled: a.enabled,
      description: a.description,
    }));
  }
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('DYNAMIC AGENT REGISTRATION');
  console.log('Add, remove, and update agents at runtime');
  console.log('='.repeat(60));
  console.log();

  const registry = new DynamicRegistry();

  // Listen for events
  registry.on('agent_registered', ({ name, version }) =>
    console.log(`  [event] Registered: ${name} v${version}`)
  );
  registry.on('agent_updated', ({ name, oldVersion, newVersion }) =>
    console.log(`  [event] Updated: ${name} v${oldVersion} → v${newVersion}`)
  );
  registry.on('agent_unregistered', ({ name }) =>
    console.log(`  [event] Unregistered: ${name}`)
  );
  registry.on('agent_toggled', ({ name, enabled }) =>
    console.log(`  [event] ${name}: ${enabled ? 'enabled' : 'disabled'}`)
  );

  // Register initial agents
  console.log('--- Register Initial Agents ---');
  registry.register({ name: 'research', description: 'Factual Q&A', version: '1.0.0' });
  registry.register({ name: 'code', description: 'Code generation', version: '1.0.0' });
  registry.register({ name: 'writing', description: 'Prose and editing', version: '1.0.0' });
  console.log();

  console.log('Active agents:', registry.getActive().map((a) => a.name).join(', '));
  console.log();

  // Add a new agent at runtime
  console.log('--- Add New Agent at Runtime ---');
  registry.register({ name: 'data', description: 'Data analysis and charts', version: '1.0.0' });
  console.log('Active agents:', registry.getActive().map((a) => a.name).join(', '));
  console.log();

  // Update an agent (new version)
  console.log('--- Update Agent Version ---');
  registry.register({ name: 'code', description: 'Code generation with testing', version: '2.0.0' });
  console.log('Code version:', registry.get('code').version);
  console.log('Version history:', registry.getVersionHistory('code').map((v) => v.version));
  console.log();

  // Disable an agent (without removing)
  console.log('--- Disable Agent ---');
  registry.setEnabled('writing', false);
  console.log('Active agents:', registry.getActive().map((a) => a.name).join(', '));
  console.log();

  // Re-enable
  console.log('--- Re-enable Agent ---');
  registry.setEnabled('writing', true);
  console.log('Active agents:', registry.getActive().map((a) => a.name).join(', '));
  console.log();

  // Remove an agent
  console.log('--- Remove Agent ---');
  registry.unregister('data');
  console.log('Active agents:', registry.getActive().map((a) => a.name).join(', '));
  console.log();

  // Full registry state
  console.log('--- Registry State ---');
  for (const agent of registry.list()) {
    console.log(`  ${agent.enabled ? '✓' : '✗'} ${agent.name} v${agent.version} — ${agent.description}`);
  }
}

demo().catch(console.error);
