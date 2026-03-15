/**
 * Chapter 14: Full Collaboration Demo
 *
 * Combines all collaboration patterns in a single workflow:
 * Fan-out research → Chain through specialists → Critic review → Consensus check.
 *
 * Run: node demo-collaboration.js
 */

import { AgentChain } from './chain-of-thought.js';
import { producerCritic } from './critic-pattern.js';
import { consensus } from './consensus.js';
import { FanOutFanIn } from './fan-out-fan-in.js';

async function demo() {
  console.log('='.repeat(60));
  console.log('COLLABORATION PATTERNS — COMBINED');
  console.log('Fan-out → Chain → Critic → Consensus');
  console.log('='.repeat(60));
  console.log();

  const topic = 'Build a REST API with authentication';

  // Step 1: Fan-out research
  console.log('--- 1. Fan-Out: Parallel Research ---');
  const fanOut = new FanOutFanIn();
  const research = await fanOut.execute(
    [
      {
        name: 'architecture',
        fn: async () => {
          await new Promise((r) => setTimeout(r, 60));
          return 'Use Express.js with middleware layers: auth → validation → handler → response';
        },
      },
      {
        name: 'security',
        fn: async () => {
          await new Promise((r) => setTimeout(r, 80));
          return 'JWT tokens with refresh rotation. bcrypt for password hashing. CORS + rate limiting.';
        },
      },
      {
        name: 'best-practices',
        fn: async () => {
          await new Promise((r) => setTimeout(r, 50));
          return 'RESTful naming, proper HTTP status codes, input validation, structured error responses.';
        },
      },
    ],
    async (results) => results.map((r) => `${r.name}: ${r.result}`).join('\n')
  );
  console.log(`  Gathered ${research.successes.length} research perspectives`);
  console.log();

  // Step 2: Chain through specialists
  console.log('--- 2. Chain: Plan → Code → Review ---');
  const chain = new AgentChain();
  chain.on('step_complete', ({ step }) => console.log(`  ✓ ${step}`));

  const chainResult = await chain.execute([
    {
      name: 'Planner',
      fn: async (ctx) => {
        await new Promise((r) => setTimeout(r, 40));
        return { plan: '1. Setup Express 2. Add auth middleware 3. Create CRUD routes 4. Add validation' };
      },
    },
    {
      name: 'Coder',
      fn: async (ctx) => {
        await new Promise((r) => setTimeout(r, 80));
        return {
          code: `app.post('/api/login', async (req, res) => {\n  const { email, password } = req.body;\n  const user = await User.findByEmail(email);\n  const token = jwt.sign({ id: user.id }, SECRET);\n  res.json({ token });\n});`,
        };
      },
    },
  ]);
  console.log();

  // Step 3: Critic review with retry
  console.log('--- 3. Critic: Review Code Quality ---');
  let round = 0;
  const criticResult = await producerCritic({
    produce: async ({ feedback }) => {
      round++;
      await new Promise((r) => setTimeout(r, 40));
      if (round === 1) {
        return { code: chainResult.context.code, quality: 'basic' };
      }
      return {
        code: chainResult.context.code + '\n  // Added: input validation, error handling, password check',
        quality: 'improved',
      };
    },
    critique: async (output) => {
      await new Promise((r) => setTimeout(r, 30));
      const score = output.quality === 'improved' ? 0.9 : 0.5;
      return {
        score,
        feedback: score < 0.8 ? 'Add input validation and error handling' : 'Looks good!',
        issues: score < 0.8 ? ['Missing validation'] : [],
      };
    },
    maxRounds: 3,
    minScore: 0.8,
    onRound: ({ round, review }) => {
      console.log(`  Round ${round}: score=${(review.score * 100).toFixed(0)}% — ${review.feedback}`);
    },
  });
  console.log(`  Final: ${criticResult.status} after ${criticResult.rounds} rounds`);
  console.log();

  // Step 4: Consensus verification
  console.log('--- 4. Consensus: Multi-Agent Verification ---');
  const verification = await consensus({
    agents: [
      {
        name: 'security-reviewer',
        fn: async () => {
          await new Promise((r) => setTimeout(r, 40));
          return { verdict: 'pass', confidence: 0.85, note: 'Auth flow looks correct' };
        },
      },
      {
        name: 'code-reviewer',
        fn: async () => {
          await new Promise((r) => setTimeout(r, 50));
          return { verdict: 'pass', confidence: 0.9, note: 'Clean structure, good practices' };
        },
      },
      {
        name: 'qa-reviewer',
        fn: async () => {
          await new Promise((r) => setTimeout(r, 35));
          return { verdict: 'pass', confidence: 0.88, note: 'Testable design' };
        },
      },
    ],
    judge: async (query, responses) => {
      const allPass = responses.every((r) => r.result.verdict === 'pass');
      const avgConfidence = responses.reduce((s, r) => s + r.result.confidence, 0) / responses.length;
      return {
        approved: allPass,
        consensus: allPass ? 'unanimous' : 'disputed',
        avgConfidence: Math.round(avgConfidence * 100),
      };
    },
  });

  for (const r of verification.responses) {
    if (r.status === 'ok') {
      console.log(`  ✓ [${r.agent}] ${r.result.verdict} (${(r.result.confidence * 100).toFixed(0)}%): ${r.result.note}`);
    }
  }
  console.log(`  Consensus: ${verification.judgment.consensus} (${verification.judgment.avgConfidence}% confidence)`);
  console.log();

  // Summary
  console.log('--- Final Summary ---');
  console.log(`  Topic: ${topic}`);
  console.log(`  Research: ${research.successes.length} perspectives gathered`);
  console.log(`  Code: ${criticResult.status} after ${criticResult.rounds} review rounds`);
  console.log(`  Verification: ${verification.judgment.consensus} approval`);
  console.log(`  Ready to deploy: ${verification.judgment.approved ? 'Yes' : 'No'}`);
}

demo().catch(console.error);
