/**
 * Chapter 12: Environment Configuration
 *
 * Manage configuration across environments (dev, staging, prod).
 * Validates required settings and provides sensible defaults.
 *
 * Run: node env-config.js
 */

/**
 * Configuration schema with validation and defaults.
 */
export class Config {
  constructor(env = process.env) {
    this.values = this._load(env);
    this._validate();
  }

  _load(env) {
    return {
      // Service
      nodeEnv: env.NODE_ENV || 'development',
      port: parseInt(env.PORT || '3000', 10),
      host: env.HOST || '0.0.0.0',

      // LLM
      openaiApiKey: env.OPENAI_API_KEY || '',
      openaiBaseUrl: env.OPENAI_BASE_URL || undefined,
      model: env.MODEL || 'gpt-4o',
      maxTokens: parseInt(env.MAX_TOKENS || '2048', 10),

      // Rate Limits
      rateLimitPerMinute: parseInt(env.RATE_LIMIT_PER_MINUTE || '60', 10),
      maxConcurrentRequests: parseInt(env.MAX_CONCURRENT_REQUESTS || '10', 10),

      // Session
      sessionTtlMs: parseInt(env.SESSION_TTL_MS || '3600000', 10),
      maxHistoryMessages: parseInt(env.MAX_HISTORY_MESSAGES || '20', 10),

      // Cost Controls
      maxTokensPerSession: parseInt(env.MAX_TOKENS_PER_SESSION || '50000', 10),
      maxTokensPerRequest: parseInt(env.MAX_TOKENS_PER_REQUEST || '10000', 10),

      // Observability
      logLevel: env.LOG_LEVEL || 'info',
      enableTracing: env.ENABLE_TRACING === 'true',

      // Storage
      storageBackend: env.STORAGE_BACKEND || 'memory', // memory | sqlite
      sqlitePath: env.SQLITE_PATH || 'data/memory.db',
    };
  }

  _validate() {
    const errors = [];

    if (this.values.nodeEnv === 'production' && !this.values.openaiApiKey) {
      errors.push('OPENAI_API_KEY is required in production');
    }

    if (this.values.port < 1 || this.values.port > 65535) {
      errors.push(`Invalid PORT: ${this.values.port}`);
    }

    if (this.values.maxTokens < 1 || this.values.maxTokens > 128000) {
      errors.push(`Invalid MAX_TOKENS: ${this.values.maxTokens}`);
    }

    if (errors.length > 0) {
      this.errors = errors;
    }
  }

  get(key) {
    return this.values[key];
  }

  isProduction() {
    return this.values.nodeEnv === 'production';
  }

  isDevelopment() {
    return this.values.nodeEnv === 'development';
  }

  /**
   * Print config summary (masking secrets).
   */
  print() {
    const masked = { ...this.values };
    if (masked.openaiApiKey) {
      masked.openaiApiKey = masked.openaiApiKey.slice(0, 7) + '...' + masked.openaiApiKey.slice(-4);
    }
    return masked;
  }
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('ENVIRONMENT CONFIGURATION');
  console.log('Validate and manage settings across environments');
  console.log('='.repeat(60));
  console.log();

  // Default config (development)
  console.log('--- Development Config ---');
  const devConfig = new Config({});
  console.log(JSON.stringify(devConfig.print(), null, 2));

  // Production config
  console.log('\n--- Production Config (simulated) ---');
  const prodConfig = new Config({
    NODE_ENV: 'production',
    PORT: '8080',
    OPENAI_API_KEY: 'sk-prod-key-1234567890abcdef',
    MODEL: 'gpt-4o',
    RATE_LIMIT_PER_MINUTE: '30',
    MAX_CONCURRENT_REQUESTS: '20',
    LOG_LEVEL: 'warn',
    ENABLE_TRACING: 'true',
    STORAGE_BACKEND: 'sqlite',
    SQLITE_PATH: '/data/prod.db',
  });
  console.log(JSON.stringify(prodConfig.print(), null, 2));

  // Invalid config
  console.log('\n--- Invalid Config ---');
  const badConfig = new Config({
    NODE_ENV: 'production',
    PORT: '999999',
    // Missing API key in production
  });
  if (badConfig.errors) {
    for (const err of badConfig.errors) {
      console.log(`  ✗ ${err}`);
    }
  }
}

demo().catch(console.error);
