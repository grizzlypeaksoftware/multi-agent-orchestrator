/**
 * Chapter 14: Human-in-the-Loop
 *
 * Escalation and approval workflows. The system pauses
 * and waits for human input when confidence is low or
 * the action requires authorization.
 *
 * Run: node human-in-the-loop.js
 */

import { EventEmitter } from 'events';

/**
 * Escalation manager: decides when to involve a human.
 */
export class EscalationManager extends EventEmitter {
  constructor({ autoApproveThreshold = 0.9 } = {}) {
    super();
    this.autoApproveThreshold = autoApproveThreshold;
    this.pendingApprovals = new Map();
    this.approvalLog = [];
  }

  /**
   * Check if an action needs human approval.
   */
  needsApproval(action) {
    // High-risk actions always need approval
    if (action.risk === 'high') return true;

    // Low confidence needs approval
    if (action.confidence < this.autoApproveThreshold) return true;

    // Destructive actions need approval
    if (action.type === 'delete' || action.type === 'deploy' || action.type === 'payment') return true;

    return false;
  }

  /**
   * Request approval (simulated — in production, this would notify a human).
   */
  async requestApproval(action) {
    const approvalId = `approval-${Date.now()}`;

    this.pendingApprovals.set(approvalId, {
      action,
      requestedAt: Date.now(),
      status: 'pending',
    });

    this.emit('approval_requested', { approvalId, action });

    return approvalId;
  }

  /**
   * Human approves or rejects an action.
   */
  resolve(approvalId, { approved, reason }) {
    const pending = this.pendingApprovals.get(approvalId);
    if (!pending) return null;

    pending.status = approved ? 'approved' : 'rejected';
    pending.resolvedAt = Date.now();
    pending.reason = reason;

    this.approvalLog.push({ ...pending, approvalId });
    this.pendingApprovals.delete(approvalId);

    this.emit('approval_resolved', { approvalId, approved, reason });

    return pending;
  }

  /**
   * Process an action through the escalation pipeline.
   */
  async process(action, { autoResolve } = {}) {
    if (!this.needsApproval(action)) {
      this.emit('auto_approved', action);
      return { approved: true, method: 'auto', action };
    }

    const approvalId = await this.requestApproval(action);

    // In this demo, simulate human response
    if (autoResolve) {
      const approved = autoResolve(action);
      this.resolve(approvalId, {
        approved,
        reason: approved ? 'Looks good' : 'Too risky',
      });
      return { approved, method: 'human', approvalId, action };
    }

    return { approved: null, method: 'pending', approvalId, action };
  }
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('HUMAN-IN-THE-LOOP');
  console.log('Escalation and approval workflows');
  console.log('='.repeat(60));
  console.log();

  const escalation = new EscalationManager({ autoApproveThreshold: 0.85 });

  // Listen for events
  escalation.on('auto_approved', (action) =>
    console.log(`  ✓ Auto-approved: ${action.description}`)
  );
  escalation.on('approval_requested', ({ approvalId, action }) =>
    console.log(`  ⏳ Needs approval: ${action.description} [${approvalId}]`)
  );
  escalation.on('approval_resolved', ({ approvalId, approved, reason }) =>
    console.log(`  ${approved ? '✓' : '✗'} Resolved: ${reason} [${approvalId}]`)
  );

  // Simulate various actions
  const actions = [
    { description: 'Answer a factual question', type: 'read', confidence: 0.95, risk: 'low' },
    { description: 'Generate code snippet', type: 'read', confidence: 0.88, risk: 'low' },
    { description: 'Modify user settings', type: 'write', confidence: 0.75, risk: 'medium' },
    { description: 'Delete user account', type: 'delete', confidence: 0.99, risk: 'high' },
    { description: 'Deploy to production', type: 'deploy', confidence: 0.92, risk: 'high' },
    { description: 'Process payment of $500', type: 'payment', confidence: 0.97, risk: 'high' },
    { description: 'Explain a concept', type: 'read', confidence: 0.60, risk: 'low' },
  ];

  console.log('--- Processing Actions ---');
  for (const action of actions) {
    const result = await escalation.process(action, {
      autoResolve: (a) => {
        // Simulate human decision: approve medium risk, reject high risk destructive
        if (a.type === 'delete') return false;
        if (a.type === 'payment' && a.confidence > 0.95) return true;
        if (a.risk === 'high') return false;
        return true;
      },
    });
  }

  console.log();
  console.log('--- Approval Log ---');
  for (const entry of escalation.approvalLog) {
    const icon = entry.status === 'approved' ? '✓' : '✗';
    const wait = entry.resolvedAt - entry.requestedAt;
    console.log(`  ${icon} ${entry.action.description} (${entry.status}, ${wait}ms)`);
  }

  console.log('\n--- Summary ---');
  const approved = escalation.approvalLog.filter((e) => e.status === 'approved').length;
  const rejected = escalation.approvalLog.filter((e) => e.status === 'rejected').length;
  console.log(`  Auto-approved: ${actions.length - escalation.approvalLog.length}`);
  console.log(`  Human-approved: ${approved}`);
  console.log(`  Human-rejected: ${rejected}`);
}

demo().catch(console.error);
