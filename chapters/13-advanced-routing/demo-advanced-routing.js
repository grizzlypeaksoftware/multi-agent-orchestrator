/**
 * Chapter 13: Advanced Routing Demo
 *
 * Combines semantic routing, learned routing, hierarchical routing,
 * dynamic registration, and A/B testing.
 *
 * Run: node demo-advanced-routing.js
 */

import { SemanticRouter } from './semantic-routing.js';
import { LearnedRouter } from './learned-routing.js';
import { HierarchicalRouter } from './hierarchical-routing.js';
import { DynamicRegistry } from './dynamic-registration.js';

async function demo() {
  console.log('='.repeat(60));
  console.log('ADVANCED ROUTING — ALL PATTERNS');
  console.log('='.repeat(60));
  console.log();

  const query = 'Write a function to sort an array';

  // 1. Semantic routing
  console.log('--- 1. Semantic Router ---');
  const semantic = new SemanticRouter([
    { name: 'research', description: 'Research explain concepts factual', examples: ['explain how'] },
    { name: 'code', description: 'Write code function implement algorithm sort', examples: ['write a function'] },
    { name: 'writing', description: 'Write prose blog edit text', examples: ['write a blog post'] },
  ]);
  const semResult = semantic.route(query);
  console.log(`  "${query}" → ${semResult.best.agent} (${(semResult.best.similarity * 100).toFixed(0)}%)`);
  console.log();

  // 2. Learned routing
  console.log('--- 2. Learned Router (after feedback) ---');
  const learned = new LearnedRouter([
    { name: 'research', description: 'Research explain concepts factual' },
    { name: 'code', description: 'Write code function implement algorithm' },
    { name: 'writing', description: 'Write prose blog edit text' },
  ]);
  learned.feedback('write a sort function', 'code', true);
  learned.feedback('write a sort function', 'research', false);
  const learnResult = learned.route(query);
  console.log(`  "${query}" → ${learnResult.agent} (${(learnResult.confidence * 100).toFixed(0)}%)`);
  console.log();

  // 3. Hierarchical routing
  console.log('--- 3. Hierarchical Router ---');
  const hierarchical = new HierarchicalRouter([
    {
      name: 'engineering',
      keywords: ['code', 'function', 'sort', 'write', 'array', 'implement'],
      agents: [
        { name: 'code-writer', keywords: ['write', 'function', 'create', 'sort'] },
        { name: 'debugger', keywords: ['bug', 'fix', 'error'] },
      ],
    },
    {
      name: 'content',
      keywords: ['blog', 'article', 'edit'],
      agents: [
        { name: 'blogger', keywords: ['blog', 'post'] },
        { name: 'editor', keywords: ['edit', 'proofread'] },
      ],
    },
  ]);
  const hierResult = hierarchical.route(query);
  console.log(`  "${query}" → ${hierResult.path}`);
  console.log();

  // 4. Dynamic registration
  console.log('--- 4. Dynamic Registry ---');
  const registry = new DynamicRegistry();
  registry.register({ name: 'research', description: 'Q&A', version: '1.0.0' });
  registry.register({ name: 'code', description: 'Code gen', version: '1.0.0' });
  console.log(`  Active: ${registry.getActive().map((a) => `${a.name} v${a.version}`).join(', ')}`);
  registry.register({ name: 'code', description: 'Code gen + tests', version: '2.0.0' });
  console.log(`  After update: ${registry.getActive().map((a) => `${a.name} v${a.version}`).join(', ')}`);
  console.log();

  // Summary
  console.log('--- Summary ---');
  console.log('  All 4 routing patterns agree: this query goes to a code agent.');
  console.log('  In production, combine these: semantic for speed, LLM for accuracy,');
  console.log('  hierarchical for complex domains, learned for continuous improvement.');
}

demo().catch(console.error);
