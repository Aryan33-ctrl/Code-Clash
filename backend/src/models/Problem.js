import mongoose from 'mongoose';

/**
 * Coding problem schema.
 * Supports both LeetCode-style function-based execution and standard stdio execution.
 * Hidden tests and reference solutions stay server-side only (`select: false`).
 */
const testCaseSchema = new mongoose.Schema(
  {
    input: { type: String, default: '' },
    expectedOutput: { type: String, default: '' },
    isHidden: { type: Boolean, default: true },
    explanation: { type: String, default: null },
    allowEmptyInput: { type: Boolean, default: false },
    allowEmptyOutput: { type: Boolean, default: false },
  },
  { _id: false }
);

const paramSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    type: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const problemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    slug: { type: String, unique: true, sparse: true, trim: true, lowercase: true },
    statement: { type: String, required: true },
    constraints: { type: String, default: '' },
    inputFormat: { type: String, default: '' },
    outputFormat: { type: String, default: '' },
    difficulty: {
      type: String,
      enum: ['beginner', 'easy', 'medium', 'hard', 'advanced'],
      required: true,
      index: true,
    },
    category: {
      type: String,
      trim: true,
      lowercase: true,
      default: 'arrays-and-strings',
      index: true,
    },
    topics: [{ type: String, trim: true, lowercase: true }],
    subtopics: [{ type: String, trim: true, lowercase: true }],
    timeComplexity: { type: String, default: '' },
    spaceComplexity: { type: String, default: '' },

    // LeetCode-style function execution or traditional stdio
    executionMode: {
      type: String,
      enum: ['function', 'stdio'],
      default: 'stdio',
    },
    functionSignature: {
      name: { type: String, default: null },
      params: { type: [paramSchema], default: [] },
      returnType: { type: String, default: null },
      className: { type: String, default: 'Solution' },
      compareMode: {
        type: String,
        enum: ['exact', 'unordered_array', 'unordered_2d_array', 'float_1e5', 'boolean'],
        default: 'exact',
      },
    },
    starterCode: {
      python: { type: String, default: '' },
      javascript: { type: String, default: '' },
      cpp: { type: String, default: '' },
      java: { type: String, default: '' },
    },

    // Public sample tests only; hidden tests never leave the server
    sampleTests: {
      type: [testCaseSchema],
      default: [],
      validate: {
        validator(v) {
          return Array.isArray(v) && v.every((t) => t.isHidden === false || t.isHidden === undefined);
        },
        message: 'sampleTests must not be hidden',
      },
    },
    hiddenTests: {
      type: [testCaseSchema],
      default: [],
      select: false,
    },
    // Optional reference solution (server-only)
    referenceSolution: {
      language: { type: String, default: null },
      code: { type: String, default: null, select: false },
    },
    timeLimitMs: { type: Number, default: 2000 },
    memoryLimitMb: { type: Number, default: 256 },
    source: {
      type: String,
      enum: ['curated', 'ai', 'user', 'host'],
      default: 'curated',
    },
    attribution: {
      sourceName: { type: String, default: null },
      sourceUrl: { type: String, default: null },
    },
    reviewStatus: {
      type: String,
      enum: ['pending_review', 'approved', 'rejected', 'needs_review'],
      default: 'approved',
      index: true,
    },
    reviewNotes: { type: String, default: '' },
    validationResult: {
      isValid: { type: Boolean, default: true },
      checkedAt: { type: Date, default: null },
      passedTests: { type: Number, default: 0 },
      totalTests: { type: Number, default: 0 },
      errors: { type: [String], default: [] },
      duplicateOf: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', default: null },
      similarityScore: { type: Number, default: 0 },
    },
    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

problemSchema.index({ topics: 1, difficulty: 1 });
problemSchema.index({ category: 1, difficulty: 1 });
problemSchema.index({ isActive: 1, reviewStatus: 1 });

/** Safe public shape — no hidden tests or reference solutions */
problemSchema.methods.toPublic = function toPublic() {
  return {
    id: this._id.toString(),
    title: this.title,
    slug: this.slug || null,
    statement: this.statement,
    constraints: this.constraints,
    inputFormat: this.inputFormat,
    outputFormat: this.outputFormat,
    difficulty: this.difficulty,
    category: this.category,
    topics: this.topics,
    subtopics: this.subtopics || [],
    timeComplexity: this.timeComplexity || '',
    spaceComplexity: this.spaceComplexity || '',
    executionMode: this.executionMode || 'stdio',
    functionSignature: this.functionSignature?.name ? this.functionSignature : null,
    starterCode: this.starterCode || {},
    sampleTests: (this.sampleTests || []).map((t) => ({
      input: t.input,
      expectedOutput: t.expectedOutput,
      explanation: t.explanation,
      allowEmptyInput: Boolean(t.allowEmptyInput),
      allowEmptyOutput: Boolean(t.allowEmptyOutput),
    })),
    timeLimitMs: this.timeLimitMs,
    memoryLimitMb: this.memoryLimitMb,
    source: this.source,
    attribution: this.attribution?.sourceName ? this.attribution : null,
  };
};

/** Full admin/host editing view — includes hidden tests and validation metadata */
problemSchema.methods.toAdminDetail = function toAdminDetail() {
  return {
    ...this.toPublic(),
    hiddenTests: (this.hiddenTests || []).map((t) => ({
      input: t.input,
      expectedOutput: t.expectedOutput,
      allowEmptyInput: Boolean(t.allowEmptyInput),
      allowEmptyOutput: Boolean(t.allowEmptyOutput),
    })),
    referenceSolution: this.referenceSolution || { language: null, code: null },
    reviewStatus: this.reviewStatus,
    reviewNotes: this.reviewNotes,
    validationResult: this.validationResult,
    isActive: this.isActive,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

const Problem = mongoose.model('Problem', problemSchema);
export default Problem;
