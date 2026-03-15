import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

/**
 * Load environment variables from .env file at the project root.
 * Exits with a helpful message if OPENAI_API_KEY is missing.
 */
export function loadEnv() {
  const __dirname = dirname(fileURLToPath(import.meta.url));
  config({ path: resolve(__dirname, '..', '.env') });

  if (!process.env.OPENAI_API_KEY) {
    console.error(
      'Missing OPENAI_API_KEY.\n' +
      'Copy .env.example to .env and add your API key.\n' +
      'Works with OpenAI, Azure, Ollama, LM Studio, Groq, Together AI, etc.\n' +
      'Set OPENAI_BASE_URL to point at a different provider.'
    );
    process.exit(1);
  }
}

/**
 * Get the configured model name. Defaults to gpt-4o.
 */
export function getModel() {
  return process.env.MODEL || 'gpt-4o';
}
