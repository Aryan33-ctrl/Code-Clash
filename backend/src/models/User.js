import mongoose from 'mongoose';
import argon2 from 'argon2';

/**
 * Normalize legacy role names ('player' -> 'student').
 * @param {string} role
 */
export function normalizeRole(role) {
  if (!role || role === 'player') return 'student';
  return role;
}

/**
 * Player/User account model.
 * Holds identity, credentials, role permissions (student, host, admin), and progression fields.
 */
const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      minlength: 3,
      maxlength: 24,
      match: [/^[a-z0-9_]+$/, 'Username may only contain lowercase letters, numbers, and underscores'],
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: 255,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    displayName: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 40,
    },
    avatarUrl: {
      type: String,
      default: null,
    },
    // Player progression
    xp: {
      type: Number,
      default: 0,
      min: 0,
    },
    level: {
      type: Number,
      default: 1,
      min: 1,
    },
    // Competitive progression
    rating: {
      type: Number,
      default: 1000,
    },
    // Streak tracking
    currentStreak: {
      type: Number,
      default: 0,
      min: 0,
    },
    bestStreak: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastActivityDate: {
      type: Date,
      default: null,
    },
    // Practice solved problems
    solvedProblems: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Problem' }],
    // Account status & security
    isActive: {
      type: Boolean,
      default: true,
    },
    emailVerified: {
      type: Boolean,
      default: true,
    },
    role: {
      type: String,
      enum: ['student', 'host', 'admin', 'player'],
      default: 'student',
    },
    tokenVersion: {
      type: Number,
      default: 0,
    },
    failedLoginAttempts: {
      type: Number,
      default: 0,
      select: false,
    },
    lockUntil: {
      type: Date,
      default: null,
      select: false,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(_doc, ret) {
        delete ret.passwordHash;
        delete ret.failedLoginAttempts;
        delete ret.lockUntil;
        delete ret.__v;
        ret.role = normalizeRole(ret.role);
        return ret;
      },
    },
  }
);

// Indexes (unique already on username/email via schema)
userSchema.index({ rating: -1 });
userSchema.index({ xp: -1 });
userSchema.index({ isActive: 1, rating: -1 });
userSchema.index({ isActive: 1, xp: -1 });

/**
 * Hash a plain-text password with argon2.
 * @param {string} plain
 * @returns {Promise<string>}
 */
userSchema.statics.hashPassword = async function hashPassword(plain) {
  return argon2.hash(plain, {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });
};

/**
 * Verify a plain-text password against this user's hash.
 * @param {string} plain
 * @returns {Promise<boolean>}
 */
userSchema.methods.verifyPassword = async function verifyPassword(plain) {
  if (!this.passwordHash) return false;
  return argon2.verify(this.passwordHash, plain);
};

/**
 * Public profile shape (safe to send to clients).
 */
userSchema.methods.toPublicProfile = function toPublicProfile() {
  return {
    id: this._id.toString(),
    username: this.username,
    displayName: this.displayName,
    avatarUrl: this.avatarUrl,
    role: normalizeRole(this.role),
    xp: this.xp,
    level: this.level,
    rating: this.rating,
    currentStreak: this.currentStreak,
    bestStreak: this.bestStreak,
    solvedCount: Array.isArray(this.solvedProblems) ? this.solvedProblems.length : 0,
    createdAt: this.createdAt,
  };
};

/**
 * Authenticated profile shape (includes email & solvedProblems for the owner).
 */
userSchema.methods.toAuthProfile = function toAuthProfile() {
  return {
    ...this.toPublicProfile(),
    email: this.email,
    isActive: this.isActive,
    emailVerified: this.emailVerified,
    solvedProblems: (this.solvedProblems || []).map((id) => id.toString()),
    lastLoginAt: this.lastLoginAt,
  };
};

const User = mongoose.model('User', userSchema);

export default User;
