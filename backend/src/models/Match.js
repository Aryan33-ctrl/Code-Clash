import mongoose from 'mongoose';

const participantResultSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    displayName: { type: String, required: true },
    username: { type: String, required: true },
    score: { type: Number, default: 0 },
    problemsSolved: { type: Number, default: 0 },
    penaltySeconds: { type: Number, default: 0 },
    rank: { type: Number, default: null },
    completedAt: { type: Date, default: null },
    // Per-problem: first accept time (seconds from start) or null
    problemResults: [
      {
        problemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem' },
        status: {
          type: String,
          enum: ['unsolved', 'attempted', 'accepted'],
          default: 'unsolved',
        },
        attempts: { type: Number, default: 0 },
        acceptedAtSeconds: { type: Number, default: null },
        points: { type: Number, default: 0 },
      },
    ],
    ratingDelta: { type: Number, default: 0 },
    xpEarned: { type: Number, default: 0 },
  },
  { _id: false }
);

const matchSchema = new mongoose.Schema(
  {
    room: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true, index: true },
    contest: { type: mongoose.Schema.Types.ObjectId, ref: 'Contest', required: true },
    mode: { type: String, enum: ['duel', 'ffa'], default: 'duel' },
    status: {
      type: String,
      enum: ['countdown', 'running', 'finished', 'cancelled'],
      default: 'countdown',
      index: true,
    },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    finishedAt: { type: Date, default: null },
    durationMinutes: { type: Number, required: true },
    participants: { type: [participantResultSchema], default: [] },
    problemIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Problem' }],
    // Server clock authority
    serverNow: { type: Date },
  },
  { timestamps: true }
);

matchSchema.index({ status: 1, endsAt: 1 });
matchSchema.index({ 'participants.user': 1, status: 1, finishedAt: -1 });

matchSchema.methods.toPublic = function toPublic() {
  const now = Date.now();
  const ends = this.endsAt.getTime();
  const starts = this.startsAt.getTime();
  let remainingSeconds = 0;
  if (this.status === 'countdown') {
    remainingSeconds = Math.max(0, Math.ceil((starts - now) / 1000));
  } else if (this.status === 'running') {
    remainingSeconds = Math.max(0, Math.ceil((ends - now) / 1000));
  }

  return {
    id: this._id.toString(),
    roomId: this.room?.toString?.() || this.room,
    contestId: this.contest?.toString?.() || this.contest,
    mode: this.mode,
    status: this.status,
    startsAt: this.startsAt,
    endsAt: this.endsAt,
    finishedAt: this.finishedAt,
    durationMinutes: this.durationMinutes,
    remainingSeconds,
    serverTime: new Date().toISOString(),
    problemIds: this.problemIds.map((id) => id.toString()),
    participants: this.participants
      .map((p) => ({
        userId: p.user.toString(),
        displayName: p.displayName,
        username: p.username,
        score: p.score,
        problemsSolved: p.problemsSolved,
        penaltySeconds: p.penaltySeconds,
        rank: p.rank,
        completedAt: p.completedAt,
        problemResults: p.problemResults.map((pr) => ({
          problemId: pr.problemId.toString(),
          status: pr.status,
          attempts: pr.attempts,
          acceptedAtSeconds: pr.acceptedAtSeconds,
          points: pr.points,
        })),
        ratingDelta: p.ratingDelta,
        xpEarned: p.xpEarned,
      }))
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        if (a.penaltySeconds !== b.penaltySeconds) return a.penaltySeconds - b.penaltySeconds;
        return a.displayName.localeCompare(b.displayName);
      }),
  };
};

const Match = mongoose.model('Match', matchSchema);
export default Match;
