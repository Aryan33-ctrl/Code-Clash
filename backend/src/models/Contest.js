import mongoose from 'mongoose';
import crypto from 'crypto';

/**
 * Contest model.
 * Used both by lobby-bound multiplayer rooms (room !== null) and
 * standalone scheduled/public/private Host Panel contests (room === null).
 */
const contestProblemSchema = new mongoose.Schema(
  {
    problem: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', required: true },
    order: { type: Number, required: true },
    points: { type: Number, default: 100, min: 1 },
    negativeMarks: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const contestSchema = new mongoose.Schema(
  {
    room: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', default: null, index: true },
    host: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 140, default: 'CodeClash Contest' },
    description: { type: String, default: '', maxlength: 4000 },
    status: {
      type: String,
      enum: ['draft', 'published', 'ready', 'active', 'completed', 'cancelled'],
      default: 'draft',
      index: true,
    },
    visibility: {
      type: String,
      enum: ['public', 'private'],
      default: 'private',
      index: true,
    },
    inviteCode: {
      type: String,
      unique: true,
      sparse: true,
      uppercase: true,
      trim: true,
    },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    durationMinutes: { type: Number, default: 60, min: 5, max: 360 },
    maxParticipants: { type: Number, default: 200, min: 2, max: 5000 },
    scoringConfig: {
      mode: { type: String, enum: ['points', 'icpc'], default: 'points' },
      wrongSubmissionPenalty: { type: Number, default: 0, min: 0 },
      wrongPenaltySeconds: { type: Number, default: 20, min: 0 },
    },
    problems: {
      type: [contestProblemSchema],
      default: [],
      validate: {
        validator(items) {
          const ids = items.map((i) => i.problem?.toString?.()).filter(Boolean);
          return new Set(ids).size === ids.length;
        },
        message: 'Contest cannot contain duplicate problems',
      },
    },
    topics: [{ type: String }],
    difficulty: {
      type: String,
      enum: ['beginner', 'easy', 'medium', 'hard', 'advanced', 'mixed'],
      default: 'mixed',
    },
    generationSource: {
      type: String,
      enum: ['curated', 'ai', 'mixed', 'custom'],
      default: 'curated',
    },
    hostApproved: { type: Boolean, default: false },
    publishedAt: { type: Date, default: null },
    isDeleted: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

contestSchema.index({ visibility: 1, status: 1, isDeleted: 1, room: 1 });
contestSchema.index({ host: 1, isDeleted: 1, room: 1 });

contestSchema.statics.generateInviteCode = function generateInviteCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  const bytes = crypto.randomBytes(6);
  for (let i = 0; i < 6; i += 1) {
    code += alphabet[bytes[i] % alphabet.length];
  }
  return code;
};

contestSchema.methods.toPublic = function toPublic(includeProblemBodies = false) {
  return {
    id: this._id.toString(),
    roomId: this.room ? this.room.toString() : null,
    hostId: this.host?.toString?.() || this.host,
    title: this.title,
    description: this.description || '',
    status: this.status,
    visibility: this.visibility || 'private',
    inviteCode: this.inviteCode || null,
    startDate: this.startDate,
    endDate: this.endDate,
    durationMinutes: this.durationMinutes,
    maxParticipants: this.maxParticipants,
    scoringConfig: this.scoringConfig || {
      mode: 'points',
      wrongSubmissionPenalty: 0,
      wrongPenaltySeconds: 20,
    },
    topics: this.topics || [],
    difficulty: this.difficulty,
    generationSource: this.generationSource,
    hostApproved: this.hostApproved,
    publishedAt: this.publishedAt,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
    problemCount: this.problems.length,
    problems: [...this.problems]
      .sort((a, b) => a.order - b.order)
      .map((p) => ({
        problemId: p.problem?._id?.toString?.() || p.problem?.toString?.() || p.problem,
        order: p.order,
        points: p.points,
        negativeMarks: p.negativeMarks || 0,
        ...(includeProblemBodies && p.problem?.toPublic
          ? { problem: p.problem.toPublic() }
          : {}),
      })),
  };
};

const Contest = mongoose.model('Contest', contestSchema);
export default Contest;
