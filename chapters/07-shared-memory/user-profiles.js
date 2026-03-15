/**
 * Chapter 7: User Profiles
 *
 * Persisting user preferences across sessions so agents can personalize
 * responses. The profile is stored in the context and injected into
 * the system prompt.
 *
 * Run: node user-profiles.js
 */

import { InMemoryStore } from './in-memory-store.js';

// --- Profile Manager ---

export class ProfileManager {
  constructor(store) {
    this.store = store;
  }

  async getProfile(sessionId) {
    const ctx = await this.store.getContext(sessionId);
    return ctx.userProfile || {};
  }

  async updateProfile(sessionId, updates) {
    const current = await this.getProfile(sessionId);
    await this.store.updateContext(sessionId, {
      userProfile: { ...current, ...updates },
    });
  }

  /**
   * Extract profile hints from a message.
   * Look for patterns like "I'm a backend developer" or "I prefer Python".
   */
  extractProfileHints(message) {
    const hints = {};
    const lower = message.toLowerCase();

    // Role detection
    const rolePatterns = [
      { pattern: /i('m| am) a\s+(\w+\s*\w*\s*(developer|engineer|designer|manager|student))/i, field: 'role' },
      { pattern: /i work (as|in)\s+(.+?)(?:\.|,|$)/i, field: 'role' },
    ];
    for (const { pattern, field } of rolePatterns) {
      const match = message.match(pattern);
      if (match) hints[field] = match[2] || match[0];
    }

    // Language/framework preferences
    if (lower.includes('typescript')) hints.preferredLanguage = 'TypeScript';
    if (lower.includes('python')) hints.preferredLanguage = 'Python';
    if (lower.includes('javascript') || lower.includes('node')) hints.preferredLanguage = 'JavaScript';

    // Experience level
    if (lower.includes('beginner') || lower.includes('learning') || lower.includes('new to')) {
      hints.experienceLevel = 'beginner';
    } else if (lower.includes('senior') || lower.includes('experienced') || lower.includes('years of')) {
      hints.experienceLevel = 'senior';
    }

    return hints;
  }

  /**
   * Build a profile string for injection into system prompts.
   */
  formatForPrompt(profile) {
    const parts = [];
    if (profile.role) parts.push(`Role: ${profile.role}`);
    if (profile.preferredLanguage) parts.push(`Preferred language: ${profile.preferredLanguage}`);
    if (profile.experienceLevel) parts.push(`Experience: ${profile.experienceLevel}`);
    if (profile.preferences) parts.push(`Preferences: ${profile.preferences}`);
    return parts.length > 0 ? parts.join('\n') : null;
  }
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('USER PROFILES');
  console.log('Persistent preferences that agents can use');
  console.log('='.repeat(60));
  console.log();

  const store = new InMemoryStore();
  const profiles = new ProfileManager(store);

  // Simulate user messages and extract profiles
  const messages = [
    "I'm a backend developer working with Node.js",
    "I've been coding for 10 years, very experienced with distributed systems",
    "Can you help me with a Python script?",
    "I prefer detailed explanations with code examples",
  ];

  const sessionId = 'user-123';

  for (const msg of messages) {
    console.log(`User: "${msg}"`);

    const hints = profiles.extractProfileHints(msg);
    if (Object.keys(hints).length > 0) {
      await profiles.updateProfile(sessionId, hints);
      console.log(`  Extracted: ${JSON.stringify(hints)}`);
    } else {
      console.log('  No profile hints detected');
    }
    console.log();
  }

  // Show the accumulated profile
  const profile = await profiles.getProfile(sessionId);
  console.log('--- Accumulated Profile ---');
  console.log(JSON.stringify(profile, null, 2));
  console.log();

  // Show what would be injected into a system prompt
  const promptSection = profiles.formatForPrompt(profile);
  console.log('--- For System Prompt ---');
  console.log(promptSection);
}

demo().catch(console.error);
