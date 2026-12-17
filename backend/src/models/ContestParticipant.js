import mongoose from 'mongoose';

/**
 * Tracks participants enrolled in a standalone Host Contest.
 * Compound unique index { contest: 1, user: 1 } guarantees no duplicate participants.
 */
const problemAttemptSchema = new mongoose.Schema(
  {
    problemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', required: true },
    status: {
      type: String,
      enum: ['unsolved', 'attempted', 'accepted'],
      default: 'unsolved',
    },
    attempts: { type: Number, default: 0, min: 0 },
    wrongAttempts: { type: Number, default: 0, min: 0 },
    acceptedAtSeconds: { type: Number, default: null },
    pointsAwarded: { type: Number, default: 0 },
    negativeMarksApplied: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const contestParticipantSchema = new mongoose.Schema(
  {
    contest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Contest',
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    displayName: { type: String, required: true },
    username: { type: String, required: true },
    score: { type: Number, default: 0 },
    problemsSolved: { type: Number, default: 0, min: 0 },
    penaltySeconds: { type: Number, default: 0, min: 0 },
    negativeMarksTotal: { type: Number, default: 0, min: 0 },
    rank: { type: Number, default: null },
    joinedAt: { type: Date, default: Date.now },
    startedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    problemResults: { type: [problemAttemptSchema], default: [] },
  },
  { timestamps: true }
);

contestParticipantSchema.index({ contest: 1, user: 1 }, { unique: true });
contestParticipantSchema.index({ contest: 1, score: -1, penaltySeconds: 1 });

contestParticipantSchema.methods.toPublic = function toPublic() {
  return {
    id: this._id.toString(),
    contestId: this.contest.toString(),
    userId: this.user.toString(),
    displayName: this.displayName,
    username: this.username,
    score: this.score,
    problemsSolved: this.problemsSolved,
    penaltySeconds: this.penaltySeconds,
    negativeMarksTotal: this.negativeMarksTotal,
    rank: this.rank,
    joinedAt: this.joinedAt,
    startedAt: this.startedAt,
    completedAt: this.completedAt,
    problemResults: (this.problemResults || []).map((pr) => ({
      problemId: pr.problemId.toString(),
      status: pr.status,
      attempts: pr.attempts,
      wrongAttempts: pr.wrongAttempts,
      acceptedAtSeconds: pr.acceptedAtSeconds,
      pointsAwarded: pr.pointsAwarded,
      negativeMarksApplied: pr.negativeMarksApplied,
    })),
  };
};

const ContestParticipant = mongoose.model('ContestParticipant', contestParticipantSchema);
export default ContestParticipant;
