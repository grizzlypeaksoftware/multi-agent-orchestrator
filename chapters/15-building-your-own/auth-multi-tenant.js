/**
 * Chapter 15: Authentication and Multi-Tenancy
 *
 * Add API keys, per-tenant isolation, and usage tracking.
 * Each tenant gets their own session space and usage limits.
 *
 * Run: node auth-multi-tenant.js
 */

import { randomUUID } from 'crypto';

/**
 * API key manager with tenant isolation.
 */
export class TenantManager {
  constructor() {
    this.tenants = new Map();
    this.apiKeys = new Map(); // apiKey → tenantId
  }

  /**
   * Create a new tenant.
   */
  createTenant({ name, plan = 'free' }) {
    const tenantId = `tenant-${randomUUID().slice(0, 8)}`;
    const apiKey = `sk-${randomUUID().replace(/-/g, '')}`;

    const tenant = {
      tenantId,
      name,
      plan,
      apiKey,
      createdAt: Date.now(),
      usage: { requests: 0, tokens: 0 },
      limits: this._planLimits(plan),
    };

    this.tenants.set(tenantId, tenant);
    this.apiKeys.set(apiKey, tenantId);

    return { tenantId, apiKey };
  }

  /**
   * Authenticate a request by API key.
   */
  authenticate(apiKey) {
    const tenantId = this.apiKeys.get(apiKey);
    if (!tenantId) return null;

    const tenant = this.tenants.get(tenantId);
    if (!tenant) return null;

    return {
      tenantId: tenant.tenantId,
      name: tenant.name,
      plan: tenant.plan,
      limits: tenant.limits,
    };
  }

  /**
   * Check if a tenant is within their usage limits.
   */
  checkLimits(tenantId) {
    const tenant = this.tenants.get(tenantId);
    if (!tenant) return { allowed: false, reason: 'Unknown tenant' };

    if (tenant.usage.requests >= tenant.limits.maxRequestsPerDay) {
      return { allowed: false, reason: 'Daily request limit exceeded' };
    }

    if (tenant.usage.tokens >= tenant.limits.maxTokensPerDay) {
      return { allowed: false, reason: 'Daily token limit exceeded' };
    }

    return { allowed: true };
  }

  /**
   * Record usage for a tenant.
   */
  recordUsage(tenantId, { tokens }) {
    const tenant = this.tenants.get(tenantId);
    if (!tenant) return;

    tenant.usage.requests++;
    tenant.usage.tokens += tokens;
  }

  /**
   * Get usage report for a tenant.
   */
  getUsage(tenantId) {
    const tenant = this.tenants.get(tenantId);
    if (!tenant) return null;

    return {
      tenantId,
      name: tenant.name,
      plan: tenant.plan,
      usage: tenant.usage,
      limits: tenant.limits,
      requestsRemaining: tenant.limits.maxRequestsPerDay - tenant.usage.requests,
      tokensRemaining: tenant.limits.maxTokensPerDay - tenant.usage.tokens,
    };
  }

  _planLimits(plan) {
    const plans = {
      free: { maxRequestsPerDay: 100, maxTokensPerDay: 50000, maxAgents: 2 },
      pro: { maxRequestsPerDay: 1000, maxTokensPerDay: 500000, maxAgents: 10 },
      enterprise: { maxRequestsPerDay: 10000, maxTokensPerDay: 5000000, maxAgents: 50 },
    };
    return plans[plan] || plans.free;
  }
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('AUTHENTICATION & MULTI-TENANCY');
  console.log('API keys, tenant isolation, and usage limits');
  console.log('='.repeat(60));
  console.log();

  const manager = new TenantManager();

  // Create tenants
  console.log('--- Create Tenants ---');
  const free = manager.createTenant({ name: 'Startup Inc', plan: 'free' });
  const pro = manager.createTenant({ name: 'Growing Corp', plan: 'pro' });
  const enterprise = manager.createTenant({ name: 'BigCo Ltd', plan: 'enterprise' });

  console.log(`  Free:       ${free.tenantId} (key: ${free.apiKey.slice(0, 10)}...)`);
  console.log(`  Pro:        ${pro.tenantId} (key: ${pro.apiKey.slice(0, 10)}...)`);
  console.log(`  Enterprise: ${enterprise.tenantId} (key: ${enterprise.apiKey.slice(0, 10)}...)`);
  console.log();

  // Authenticate
  console.log('--- Authenticate ---');
  const auth = manager.authenticate(free.apiKey);
  console.log(`  Valid key: ${auth ? `✓ ${auth.name} (${auth.plan})` : '✗'}`);
  console.log(`  Invalid key: ${manager.authenticate('fake-key') ? '✓' : '✗ rejected'}`);
  console.log();

  // Simulate usage
  console.log('--- Simulate Usage ---');
  for (let i = 0; i < 5; i++) {
    manager.recordUsage(free.tenantId, { tokens: 500 + Math.floor(Math.random() * 300) });
  }

  const usage = manager.getUsage(free.tenantId);
  console.log(`  ${usage.name}: ${usage.usage.requests} requests, ${usage.usage.tokens} tokens`);
  console.log(`  Remaining: ${usage.requestsRemaining} requests, ${usage.tokensRemaining} tokens`);
  console.log();

  // Check limits
  console.log('--- Plan Limits ---');
  for (const plan of ['free', 'pro', 'enterprise']) {
    const limits = manager._planLimits(plan);
    console.log(`  ${plan}: ${limits.maxRequestsPerDay} req/day, ${limits.maxTokensPerDay} tokens/day, ${limits.maxAgents} agents`);
  }
}

if (process.argv[1]?.endsWith('auth-multi-tenant.js')) {
  demo().catch(console.error);
}
