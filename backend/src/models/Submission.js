import mongoose from 'mongoose';

const testResultSchema = new mongoose.Schema(
  {
    index: { type: Number, required: true },
    status: {
      type: String,
      enum: ['passed', 'failed', 'tle', 'mle', 'runtime_error', 'compilation_error', 'skipped'],
      required: true,
    },
    timeMs: { type: Number, default: null },
    memoryKb: { type: Number, default: null },
    diagnostic: { type: String, maxlength: 4000 },
    // Never expose expected output for hidden tests
    isHidden: { type: Boolean, default: true },
  },
  { _id: false }
);

const submissionSchema = new mongoose.Schema(
  {
    mode: {
      type: String,
      enum: ['match', 'contest', 'practice'],
      default: 'match',
      index: true,
    },
    match: { type: mongoose.Schema.Types.ObjectId, ref: 'Match', default: null, index: true },
    contest: { type: mongoose.Schema.Types.ObjectId, ref: 'Contest', default: null, index: true },
    problem: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    language: {
      type: String,
      enum: ['python', 'javascript', 'cpp', 'java'],
      required: true,
    },
    sourceCode: { type: String, required: true, maxlength: 100_000 },
    status: {
      type: String,
      enum: [
        'queued',
        'running',
        'accepted',
        'wrong_answer',
        'time_limit',
        'memory_limit',
        'runtime_error',
        'compilation_error',
        'internal_error',
      ],
      default: 'queued',
      index: true,
    },
    // Aggregate judge result
    passedCount: { type: Number, default: 0 },
    totalCount: { type: Number, default: 0 },
    testResults: { type: [testResultSchema], default: [] },
    // External judge job id
    judgeToken: { type: String, default: null },
    // Scoring bookkeeping
    scored: { type: Boolean, default: false },
    pointsAwarded: { type: Number, default: 0 },
    submittedAt: { type: Date, default: Date.now },
    judgedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

submissionSchema.index({ match: 1, user: 1, problem: 1 });
submissionSchema.index({ contest: 1, user: 1, problem: 1 });
submissionSchema.index({ user: 1, problem: 1, mode: 1 });

/** Client-safe summary — no source code dump of others, no hidden expected outputs */
submissionSchema.methods.toPublic = function toPublic({
  includeSource = false,
  includeDiagnostics = false,
} = {}) {
  return {
    id: this._id.toString(),
    mode: this.mode || 'match',
    matchId: this.match ? this.match.toString() : null,
    contestId: this.contest ? this.contest.toString() : null,
    problemId: this.problem.toString(),
    userId: this.user.toString(),
    language: this.language,
    status: this.status,
    passedCount: this.passedCount,
    totalCount: this.totalCount,
    testResults: (this.testResults || []).map((t) => ({
      index: t.index,
      status: t.status,
      timeMs: t.timeMs,
      memoryKb: t.memoryKb,
      isHidden: t.isHidden,
      ...(includeDiagnostics && t.diagnostic ? { diagnostic: t.diagnostic } : {}),
    })),
    pointsAwarded: this.pointsAwarded,
    submittedAt: this.submittedAt,
    judgedAt: this.judgedAt,
    ...(includeSource ? { sourceCode: this.sourceCode } : {}),
  };
};

const Submission = mongoose.model('Submission', submissionSchema);
export default Submission;
