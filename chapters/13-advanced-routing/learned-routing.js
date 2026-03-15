/**
 * Chapter 13: Learned Routing
 *
 * Use past routing decisions (with feedback) to improve future routing.
 * Records which agent was chosen, whether the response was good,
 * and adjusts routing weights over time.
 *
 * Run: node learned-routing.js
 */

/**
 * A router that learns from feedback.
 */
export class LearnedRouter {
  constructor(agents) {
    this.agents = agents;

    // Per-agent stats: track success rates by keyword
    this.stats = {};
    for (const agent of agents) {
      this.stats[agent.name] = {
        totalRouted: 0,
        positiveRate: 0.5, // Start neutral
        keywordBoosts: {},  // keyword → boost score
      };
    }
  }

  /**
   * Route based on keyword matching + learned weights.
   */
  route(query) {
    const words = query.toLowerCase().split(/\s+/);

    const scores = this.agents.map((agent) => {
      const stat = this.stats[agent.name];
      let score = 0;

      // Base score: keyword overlap with agent description
      const descWords = agent.description.toLowerCase().split(/\s+/);
      for (const word of words) {
        if (descWords.includes(word)) score += 1;
      }

      // Learned boost from keyword history
      for (const word of words) {
        score += stat.keywordBoosts[word] || 0;
      }

      // Positive feedback boost
      score *= (0.5 + stat.positiveRate);

      return { agent: agent.name, score, positiveRate: stat.positiveRate };
    });

    scores.sort((a, b) => b.score - a.score);

    return {
      agent: scores[0].agent,
      confidence: scores[0].score > 0 ? Math.min(scores[0].score / 3, 1) : 0.1,
      scores,
    };
  }

  /**
   * Record feedback for a routing decision.
   */
  feedback(query, agentName, positive) {
    const stat = this.stats[agentName];
    if (!stat) return;

    stat.totalRouted++;

    // Update positive rate (exponential moving average)
    const alpha = 0.3;
    stat.positiveRate = stat.positiveRate * (1 - alpha) + (positive ? 1 : 0) * alpha;

    // Boost/penalize keywords for this agent
    const words = query.toLowerCase().split(/\s+/);
    for (const word of words) {
      if (!stat.keywordBoosts[word]) stat.keywordBoosts[word] = 0;
      stat.keywordBoosts[word] += positive ? 0.2 : -0.1;
    }
  }

  /**
   * Get routing stats.
   */
  getStats() {
    return Object.entries(this.stats).map(([name, stat]) => ({
      agent: name,
      totalRouted: stat.totalRouted,
      positiveRate: Math.round(stat.positiveRate * 100) + '%',
      topKeywords: Object.entries(stat.keywordBoosts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([k, v]) => `${k}:${v.toFixed(1)}`),
    }));
  }
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('LEARNED ROUTING');
  console.log('Improve routing from past feedback');
  console.log('='.repeat(60));
  console.log();

  const router = new LearnedRouter([
    { name: 'research', description: 'Research explain concepts factual questions information' },
    { name: 'code', description: 'Write code debug programs implement functions algorithms' },
    { name: 'writing', description: 'Write prose edit text blog posts documentation' },
  ]);

  // Simulate routing history with feedback
  const history = [
    { query: 'explain how sorting works', agent: 'research', positive: true },
    { query: 'write a sorting function', agent: 'code', positive: true },
    { query: 'write a blog post', agent: 'writing', positive: true },
    { query: 'explain this code', agent: 'research', positive: false }, // Should've been code
    { query: 'explain this code', agent: 'code', positive: true },      // Correct!
    { query: 'debug my function', agent: 'code', positive: true },
    { query: 'write documentation', agent: 'writing', positive: true },
    { query: 'write documentation', agent: 'code', positive: false },   // Wrong agent
    { query: 'explain algorithms', agent: 'research', positive: true },
    { query: 'fix this bug', agent: 'code', positive: true },
  ];

  console.log('--- Training with feedback ---');
  for (const h of history) {
    router.feedback(h.query, h.agent, h.positive);
    console.log(`  ${h.positive ? '✓' : '✗'} [${h.agent}] "${h.query}"`);
  }

  console.log('\n--- Learned Stats ---');
  for (const stat of router.getStats()) {
    console.log(`  ${stat.agent}: ${stat.totalRouted} routed, ${stat.positiveRate} positive`);
    if (stat.topKeywords.length) {
      console.log(`    Top keywords: ${stat.topKeywords.join(', ')}`);
    }
  }

  // Now route new queries with learned weights
  console.log('\n--- Routing with Learned Weights ---');
  const testQueries = [
    'explain this code to me',
    'write a function to sort data',
    'write a blog post about testing',
    'debug my algorithm',
    'create documentation for the API',
  ];

  for (const query of testQueries) {
    const result = router.route(query);
    console.log(`  "${query}" → ${result.agent} (${(result.confidence * 100).toFixed(0)}%)`);
  }
}

demo().catch(console.error);
