import mongoose from 'mongoose';
import crypto from 'crypto';

const participantSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    displayName: { type: String, required: true },
    username: { type: String, required: true },
    role: { type: String, enum: ['host', 'player'], default: 'player' },
    ready: { type: Boolean, default: false },
    joinedAt: { type: Date, default: Date.now },
    // Live presence is primarily in Redis/Socket; this is last-known
    connected: { type: Boolean, default: true },
  },
  { _id: false }
);

const roomSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      minlength: 6,
      maxlength: 8,
      index: true,
    },
    name: { type: String, trim: true, maxlength: 80, default: 'CodeClash Room' },
    host: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    activeHost: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    mode: {
      type: String,
      enum: ['duel', 'ffa'],
      default: 'duel',
    },
    maxPlayers: { type: Number, default: 2, min: 2, max: 50 },
    status: {
      type: String,
      enum: ['lobby', 'starting', 'in_match', 'finished', 'expired'],
      default: 'lobby',
      index: true,
    },
    participants: { type: [participantSchema], default: [] },
    // Contest configuration chosen in lobby
    contestConfig: {
      topics: [{ type: String }],
      difficulty: {
        type: String,
        enum: ['beginner', 'easy', 'medium', 'hard', 'advanced', 'mixed'],
        default: 'mixed',
      },
      problemCount: { type: Number, default: 1, min: 1, max: 10 },
      selectedProblemIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Problem' }],
      durationMinutes: { type: Number, default: 30, min: 5, max: 360 },
      languages: {
        type: [String],
        default: ['python', 'javascript', 'cpp', 'java'],
      },
    },
    // Active contest / match reference
    contest: { type: mongoose.Schema.Types.ObjectId, ref: 'Contest', default: null },
    match: { type: mongoose.Schema.Types.ObjectId, ref: 'Match', default: null },
    expiresAt: { type: Date, required: true },
    isPrivate: { type: Boolean, default: true },
  },
  { timestamps: true }
);

roomSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
roomSchema.index({ activeHost: 1 }, { unique: true, sparse: true });

/**
 * Generate a short invite code (6 chars, unambiguous alphabet).
 */
roomSchema.statics.generateCode = function generateCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  const bytes = crypto.randomBytes(6);
  for (let i = 0; i < 6; i += 1) {
    code += alphabet[bytes[i] % alphabet.length];
  }
  return code;
};

roomSchema.methods.toLobbyState = function toLobbyState() {
  return {
    id: this._id.toString(),
    code: this.code,
    name: this.name,
    mode: this.mode,
    maxPlayers: this.maxPlayers,
    status: this.status,
    host: this.host?.toString?.() || this.host,
    participants: this.participants.map((p) => ({
      userId: p.user.toString(),
      displayName: p.displayName,
      username: p.username,
      role: p.role,
      ready: p.ready,
      connected: p.connected,
      joinedAt: p.joinedAt,
    })),
    contestConfig: this.contestConfig,
    contestId: this.contest?.toString?.() || this.contest,
    matchId: this.match?.toString?.() || this.match,
    expiresAt: this.expiresAt,
    createdAt: this.createdAt,
  };
};

const Room = mongoose.model('Room', roomSchema);
export default Room;
