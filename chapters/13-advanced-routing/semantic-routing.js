/**
 * Chapter 13: Semantic Routing with Embeddings
 *
 * Instead of asking the LLM to classify, compute embeddings for the query
 * and each agent's description, then pick the closest match.
 * Faster and cheaper than LLM-based routing.
 *
 * This demo uses a simple keyword-based similarity as a stand-in
 * for real embeddings, so it runs without an API.
 *
 * Run: node semantic-routing.js
 */

/**
 * Simple TF-IDF-like vector for demonstration.
 * In production, replace with OpenAI embeddings or a local model.
 */
function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .split(/\s+/)
    .filter((w) => w.length > 2);
}

function buildVocab(documents) {
  const vocab = new Set();
  for (const doc of documents) {
    for (const token of tokenize(doc)) {
      vocab.add(token);
    }
  }
  return Array.from(vocab);
}

function vectorize(text, vocab) {
  const tokens = tokenize(text);
  const freq = {};
  for (const t of tokens) freq[t] = (freq[t] || 0) + 1;
  return vocab.map((word) => freq[word] || 0);
}

function cosineSimilarity(a, b) {
  let dot = 0, magA = 0, magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  const mag = Math.sqrt(magA) * Math.sqrt(magB);
  return mag === 0 ? 0 : dot / mag;
}

/**
 * Semantic router: matches queries to agents by vector similarity.
 */
export class SemanticRouter {
  constructor(agents) {
    this.agents = agents;

    // Build vocabulary from all agent descriptions + example queries
    const allText = agents.flatMap((a) => [a.description, ...(a.examples || [])]);
    this.vocab = buildVocab(allText);

    // Pre-compute agent vectors
    this.agentVectors = agents.map((a) => {
      const text = [a.description, ...(a.examples || [])].join(' ');
      return vectorize(text, this.vocab);
    });
  }

  /**
   * Route a query to the best-matching agent.
   */
  route(query) {
    const queryVec = vectorize(query, this.vocab);

    const scores = this.agentVectors.map((agentVec, i) => ({
      agent: this.agents[i].name,
      similarity: cosineSimilarity(queryVec, agentVec),
    }));

    scores.sort((a, b) => b.similarity - a.similarity);

    return {
      best: scores[0],
      all: scores,
    };
  }
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('SEMANTIC ROUTING');
  console.log('Match queries to agents by vector similarity');
  console.log('='.repeat(60));
  console.log();

  const router = new SemanticRouter([
    {
      name: 'research',
      description: 'Research and explain concepts, answer factual questions, provide information',
      examples: ['What is the observer pattern?', 'Explain how DNS works', 'History of computing'],
    },
    {
      name: 'code',
      description: 'Write code, debug programs, implement functions and algorithms',
      examples: ['Write a sorting function', 'Fix this bug in my code', 'Implement a linked list'],
    },
    {
      name: 'writing',
      description: 'Write prose, edit text, create blog posts and documentation',
      examples: ['Write a blog post about AI', 'Edit this paragraph', 'Create documentation'],
    },
    {
      name: 'data',
      description: 'Analyze data, create charts, calculate statistics and metrics',
      examples: ['Analyze this CSV data', 'Calculate the average', 'Create a bar chart'],
    },
  ]);

  const queries = [
    'How does TCP/IP work?',
    'Write a binary search function in JavaScript',
    'Help me write an introduction for my blog',
    'What is the average of these numbers: 10, 20, 30?',
    'Debug this Python code that crashes',
    'Explain quantum computing to a beginner',
    'Create a pie chart from sales data',
    'Edit this email to sound more professional',
  ];

  for (const query of queries) {
    const result = router.route(query);
    const top3 = result.all.slice(0, 3).map((s) =>
      `${s.agent}: ${(s.similarity * 100).toFixed(0)}%`
    ).join(', ');

    console.log(`  "${query}"`);
    console.log(`    → ${result.best.agent} (${(result.best.similarity * 100).toFixed(0)}%) | ${top3}`);
    console.log();
  }
}

demo().catch(console.error);
