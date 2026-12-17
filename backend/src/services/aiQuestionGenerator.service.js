import { z } from 'zod';
import config from '../config/index.js';
import logger from '../utils/logger.js';
import AppError from '../utils/AppError.js';
import Problem from '../models/Problem.js';
import { DSA_CATEGORIES, DIFFICULTIES, normalizeTopic } from '../data/topicsCatalog.js';
import { generateStarterCode } from './driverWrapper.service.js';
import { validateProblemTestCases } from '../utils/testCaseValidator.js';
import { judgeSubmission } from './judge.service.js';

const CANONICAL_TYPES = [
  'int', 'long', 'double', 'bool', 'string',
  'int[]', 'long[]', 'double[]', 'bool[]', 'string[]',
  'int[][]', 'string[][]', 'ListNode', 'TreeNode', 'void',
];

const generatedSchema = z.object({
  title: z.string().min(4).max(160),
  statement: z.string().min(40),
  inputFormat: z.string().min(5),
  outputFormat: z.string().min(5),
  constraints: z.string().min(3),
  timeComplexity: z.string().min(2).max(80),
  spaceComplexity: z.string().min(2).max(80),
  difficulty: z.enum(['beginner', 'easy', 'medium', 'hard', 'advanced']),
  topics: z.array(z.string()).min(1).max(10),
  subtopics: z.array(z.string()).min(1).max(10).optional(),
  executionMode: z.enum(['function', 'stdio']).default('function'),
  functionSignature: z
    .object({
      name: z.string().regex(/^[a-zA-Z_][a-zA-Z0-9_]*$/),
      params: z
        .array(
          z.object({
            name: z.string().regex(/^[a-zA-Z_][a-zA-Z0-9_]*$/),
            type: z.enum(CANONICAL_TYPES),
          })
        )
        .min(1)
        .max(6),
      returnType: z.enum(CANONICAL_TYPES),
      compareMode: z
        .enum(['exact', 'unordered_array', 'unordered_2d_array', 'float_1e5', 'boolean'])
        .default('exact'),
    })
    .optional(),
  sampleTests: z
    .array(
      z.object({
        input: z.string(),
        expectedOutput: z.string(),
        explanation: z.string().optional().nullable(),
        allowEmptyInput: z.boolean().optional(),
        allowEmptyOutput: z.boolean().optional(),
      })
    )
    .min(2)
    .max(5),
  hiddenTests: z
    .array(
      z.object({
        input: z.string(),
        expectedOutput: z.string(),
        allowEmptyInput: z.boolean().optional(),
        allowEmptyOutput: z.boolean().optional(),
      })
    )
    .min(3)
    .max(12),
  referenceSolution: z.object({
    language: z.enum(['python', 'javascript']),
    code: z.string().min(10),
  }),
  timeLimitMs: z.number().int().min(500).max(10000).default(2000),
  memoryLimitMb: z.number().int().min(64).max(512).default(256),
});

function slugify(title) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function tokenize(text) {
  return new Set(
    String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2)
  );
}

export function jaccardSimilarity(textA, textB) {
  const a = tokenize(textA);
  const b = tokenize(textB);
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const w of a) if (b.has(w)) inter += 1;
  return inter / (a.size + b.size - inter);
}

/**
 * Detect duplicates against existing problems in DB using title & statement similarity.
 */
export async function detectDuplicateProblem(title, statement, excludeId = null) {
  const existing = await Problem.find(excludeId ? { _id: { $ne: excludeId } } : {})
    .select('title slug statement')
    .lean();

  const normTitle = title.trim().toLowerCase();
  const slug = slugify(title);
  let maxSim = 0;
  let duplicateOf = null;

  for (const doc of existing) {
    if (doc.title?.trim().toLowerCase() === normTitle || doc.slug === slug) {
      return { isDuplicate: true, similarityScore: 1, duplicateOf: doc._id };
    }
    const sim = jaccardSimilarity(`${title} ${statement}`, `${doc.title} ${doc.statement}`);
    if (sim > maxSim) {
      maxSim = sim;
      if (sim >= 0.72) duplicateOf = doc._id;
    }
  }

  return {
    isDuplicate: Boolean(duplicateOf),
    similarityScore: Number(maxSim.toFixed(3)),
    duplicateOf,
  };
}

/**
 * Validate a problem's test cases AND execute its reference solution via judgeSubmission.
 */
export async function validateGeneratedProblem(problemObj, { hasExecutionEngine = true } = {}) {
  const tcCheck = validateProblemTestCases(problemObj, { minSamples: 2, minHidden: 3 });
  const errors = [...tcCheck.errors];

  const totalTests = (problemObj.sampleTests?.length || 0) + (problemObj.hiddenTests?.length || 0);
  let passedTests = 0;

  if (!problemObj.referenceSolution?.code || !problemObj.referenceSolution?.language) {
    errors.push('Reference solution code and language are required');
  } else if (tcCheck.valid && hasExecutionEngine) {
    try {
      const judgeRes = await judgeSubmission({
        sourceCode: problemObj.referenceSolution.code,
        language: problemObj.referenceSolution.language,
        problem: problemObj,
        requireFullSuite: true,
      });
      passedTests = judgeRes.passedCount;
      if (judgeRes.status !== 'accepted') {
        const failed = (judgeRes.testResults || [])
          .filter((t) => t.status !== 'passed')
          .map((t) => `#${t.index + 1}:${t.status}${t.diagnostic ? ` (${t.diagnostic.slice(0, 120)})` : ''}`);
        errors.push(`Reference solution failed validation (${judgeRes.passedCount}/${judgeRes.totalCount}): ${failed.join(', ')}`);
      }
    } catch (err) {
      errors.push(`Reference execution check error: ${err.message}`);
    }
  }

  return {
    isValid: errors.length === 0,
    checkedAt: new Date(),
    passedTests,
    totalTests,
    errors,
  };
}

function buildStructuredPrompt({ category, subtopic, difficulty, executionMode, avoidTitles = [] }) {
  const normalizedCategory = normalizeTopic(category);
  const catMeta = DSA_CATEGORIES.find((c) => c.id === normalizedCategory) || DSA_CATEGORIES[1];
  const normalizedSubtopic = normalizeTopic(subtopic);
  const chosenSubtopic = catMeta.subtopics.includes(normalizedSubtopic)
    ? normalizedSubtopic
    : catMeta.subtopics[0];
  const diffLabel = DIFFICULTIES.find((d) => d.id === difficulty)?.id || 'medium';

  return `You are a senior competitive programming problem author designing an original DSA problem for CodeClash.

TARGET SPECIFICATION:
- Category: ${catMeta.label} (${normalizedCategory})
- Subtopic: ${chosenSubtopic}
- Difficulty: ${diffLabel}
- Execution Mode: ${executionMode}
${avoidTitles.length ? `- Do NOT duplicate or closely resemble these existing titles: ${avoidTitles.slice(0, 25).join(', ')}` : ''}

REQUIREMENTS:
1. Original problem statement with clear story/specification and algorithmic depth appropriate for "${diffLabel}" difficulty on "${chosenSubtopic}".
2. Must include: inputFormat, outputFormat, constraints, timeComplexity, spaceComplexity.
3. Must include at least 2 meaningful sampleTests with step-by-step explanations.
4. Must include at least 4 edge/boundary hiddenTests (minimum size, boundary values, duplicates, tricky edge cases).
5. Must include a deterministic, working referenceSolution in JavaScript ("javascript") or Python ("python").
6. ${
    executionMode === 'function'
      ? `For "function" mode: provide "functionSignature" with canonical types ONLY from: ${CANONICAL_TYPES.join(', ')}. Each test case "input" MUST contain one JSON value per parameter separated by newlines (matching params order), and "expectedOutput" MUST match compact JSON (e.g. "[0,1]", "true", "42", or plain string for string return). The referenceSolution MUST define \`var <name> = function(...) { ... };\` (for javascript) or \`class Solution:\\n    def <name>(self, ...):\` (for python).`
      : 'For "stdio" mode: referenceSolution reads stdin and prints stdout.'
  }

Return ONLY valid JSON matching this schema (no markdown fences):
{
  "title": string,
  "statement": string,
  "inputFormat": string,
  "outputFormat": string,
  "constraints": string,
  "timeComplexity": string,
  "spaceComplexity": string,
  "difficulty": "${diffLabel}",
  "topics": string[],
  "subtopics": string[],
  "executionMode": "${executionMode}",
  "functionSignature": {
    "name": string,
    "params": [{"name": string, "type": string}],
    "returnType": string,
    "compareMode": "exact" | "unordered_array" | "unordered_2d_array" | "float_1e5" | "boolean"
  },
  "sampleTests": [{"input": string, "expectedOutput": string, "explanation": string}],
  "hiddenTests": [{"input": string, "expectedOutput": string}],
  "referenceSolution": {"language": "javascript" | "python", "code": string},
  "timeLimitMs": 2000,
  "memoryLimitMb": 256
}`;
}

async function callGeminiStructured(prompt) {
  if (!config.gemini.apiKey) {
    throw new AppError('GEMINI_API_KEY is not configured on the server', 503, 'GEMINI_NOT_CONFIGURED');
  }
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${config.gemini.model}:generateContent?key=${config.gemini.apiKey}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.65,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    logger.error({ status: res.status, errText: errText.slice(0, 300) }, 'Gemini API error');
    throw new AppError(`Gemini API request failed (HTTP ${res.status})`, 502, 'GEMINI_ERROR');
  }

  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new AppError('Gemini returned empty candidate response', 502, 'GEMINI_EMPTY');
  }

  const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
  return JSON.parse(cleaned);
}

/**
 * Structured batch generator for Admin Review Queue.
 * Validates schema, test cases, duplicate similarity, and executes reference solution
 * against the configured execution API before storing as `pending_review`.
 */
export async function generateQuestionBatch({
  category = 'arrays-and-strings',
  subtopic = null,
  difficulty = 'medium',
  count = 1,
  executionMode = 'function',
  createdBy = null,
} = {}) {
  const safeCount = Math.min(Math.max(Number(count) || 1, 1), 5);
  const normalizedCategory = normalizeTopic(category);
  const hasExecutionEngine = Boolean(config.onlineCompiler?.apiKey || config.judge0?.apiKey);

  const existingTitles = (await Problem.find().select('title').lean()).map((p) => p.title);
  const results = [];

  for (let i = 0; i < safeCount; i += 1) {
    const prompt = buildStructuredPrompt({
      category: normalizedCategory,
      subtopic,
      difficulty,
      executionMode,
      avoidTitles: [...existingTitles, ...results.map((r) => r.title).filter(Boolean)],
    });

    try {
      // eslint-disable-next-line no-await-in-loop
      const rawJson = await callGeminiStructured(prompt);
      const parsed = generatedSchema.parse(rawJson);

      // eslint-disable-next-line no-await-in-loop
      const dup = await detectDuplicateProblem(parsed.title, parsed.statement);

      const sig = parsed.executionMode === 'function' ? parsed.functionSignature : null;
      const starterCode = generateStarterCode(sig);

      const candidate = {
        title: parsed.title,
        slug: `${slugify(parsed.title)}-${Date.now().toString(36).slice(-4)}`,
        category: normalizedCategory,
        difficulty: parsed.difficulty,
        topics: Array.from(new Set([normalizedCategory, ...(parsed.topics || []), ...(parsed.subtopics || [])])).map((t) =>
          t.toLowerCase()
        ),
        subtopics: (parsed.subtopics || [subtopic].filter(Boolean)).map((t) => t.toLowerCase()),
        statement: parsed.statement,
        inputFormat: parsed.inputFormat,
        outputFormat: parsed.outputFormat,
        constraints: parsed.constraints,
        timeComplexity: parsed.timeComplexity,
        spaceComplexity: parsed.spaceComplexity,
        executionMode: parsed.executionMode,
        functionSignature: sig || undefined,
        starterCode,
        sampleTests: parsed.sampleTests.map((t) => ({
          input: t.input,
          expectedOutput: t.expectedOutput,
          explanation: t.explanation ?? null,
          allowEmptyInput: Boolean(t.allowEmptyInput),
          allowEmptyOutput: Boolean(t.allowEmptyOutput),
          isHidden: false,
        })),
        hiddenTests: parsed.hiddenTests.map((t) => ({
          input: t.input,
          expectedOutput: t.expectedOutput,
          allowEmptyInput: Boolean(t.allowEmptyInput),
          allowEmptyOutput: Boolean(t.allowEmptyOutput),
          isHidden: true,
        })),
        referenceSolution: parsed.referenceSolution,
        timeLimitMs: parsed.timeLimitMs,
        memoryLimitMb: parsed.memoryLimitMb,
        source: 'ai',
        createdBy,
      };

      // eslint-disable-next-line no-await-in-loop
      const validation = await validateGeneratedProblem(candidate, { hasExecutionEngine });
      if (dup.isDuplicate) {
        validation.isValid = false;
        validation.errors.push(`Duplicate or highly similar problem detected (score ${dup.similarityScore})`);
      }

      const reviewStatus = validation.isValid ? 'pending_review' : 'rejected';

      // Store in DB for admin inspection/regeneration, NEVER active until approved
      // eslint-disable-next-line no-await-in-loop
      const saved = await Problem.create({
        ...candidate,
        reviewStatus,
        isActive: false,
        validationResult: {
          ...validation,
          duplicateOf: dup.duplicateOf,
          similarityScore: dup.similarityScore,
        },
      });

      const full = await Problem.findById(saved._id).select('+hiddenTests +referenceSolution.code');
      results.push({
        status: reviewStatus,
        problem: full.toAdminDetail(),
      });
    } catch (err) {
      results.push({
        status: 'error',
        error: err.message || 'Generation failed',
        problem: null,
      });
    }
  }

  return results;
}
