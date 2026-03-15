import OpenAI from 'openai';
import { loadEnv } from './env.js';

/**
 * Create a configured OpenAI client.
 * Reads OPENAI_API_KEY and optionally OPENAI_BASE_URL from environment.
 * Works with any OpenAI-compatible API provider.
 */
export function createClient() {
  loadEnv();
  return new OpenAI();
}
