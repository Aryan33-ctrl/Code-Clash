import { describe, it, expect } from 'vitest';
import config from '../config/index.js';
import { judgeSubmission, mapOnlineCompilerResult } from './judge.service.js';

describe('OnlineCompiler.io result mapping', () => {
  it('maps matching stdout to passed', () => {
    const res = mapOnlineCompilerResult(
      { output: '0 1\n', error: '', status: 'success', exit_code: 0, time: '0.032', memory: '14092' },
      { language: 'python', expectedOutput: '0 1', timeLimitMs: 2000 }
    );
    expect(res.status).toBe('passed');
    expect(res.timeMs).toBe(32);
    expect(res.memoryKb).toBe(14092);
  });

  it('maps mismatched stdout to failed', () => {
    const res = mapOnlineCompilerResult(
      { output: '1 2\n', error: '', status: 'success', exit_code: 0, time: '0.025', memory: '14000' },
      { language: 'python', expectedOutput: '0 1', timeLimitMs: 2000 }
    );
    expect(res.status).toBe('failed');
  });

  it('maps C++/Java zero-usage error to compilation_error', () => {
    const res = mapOnlineCompilerResult(
      { output: '', error: 'code.cc:1:14: error', status: 'error', exit_code: 1, time: '0.0000', memory: '0' },
      { language: 'cpp', expectedOutput: '42', timeLimitMs: 2000 }
    );
    expect(res.status).toBe('compilation_error');
  });

  it('maps Python runtime error to runtime_error', () => {
    const res = mapOnlineCompilerResult(
      { output: '', error: 'ZeroDivisionError', status: 'error', exit_code: 1, time: '0.051', memory: '17240' },
      { language: 'python', expectedOutput: '42', timeLimitMs: 2000 }
    );
    expect(res.status).toBe('runtime_error');
  });

  it('keeps runtime diagnostics for failed hidden tests without exposing test data', async () => {
    const originalApiKey = config.onlineCompiler.apiKey;
    const originalFetch = globalThis.fetch;
    config.onlineCompiler.apiKey = 'test-key';
    globalThis.fetch = async () => ({
      ok: true,
      json: async () => ({
        output: '',
        error: 'ZeroDivisionError: division by zero',
        status: 'error',
        exit_code: 1,
        time: '0.051',
        memory: '17240',
      }),
    });

    try {
      const result = await judgeSubmission({
        sourceCode: 'print(1 / 0)',
        language: 'python',
        problem: {
          sampleTests: [],
          hiddenTests: [{ input: 'private input', expectedOutput: 'private output' }],
          timeLimitMs: 2000,
          memoryLimitMb: 256,
        },
      });

      expect(result.testResults[0]).toMatchObject({
        status: 'runtime_error',
        isHidden: true,
        diagnostic: 'ZeroDivisionError: division by zero',
      });
      expect(result.testResults[0]).not.toHaveProperty('input');
      expect(result.testResults[0]).not.toHaveProperty('expectedOutput');
    } finally {
      config.onlineCompiler.apiKey = originalApiKey;
      globalThis.fetch = originalFetch;
    }
  });

  it('enforces problem timeLimitMs as tle', () => {
    const res = mapOnlineCompilerResult(
      { output: '42', error: '', status: 'success', exit_code: 0, time: '2.500', memory: '14000' },
      { language: 'python', expectedOutput: '42', timeLimitMs: 2000 }
    );
    expect(res.status).toBe('tle');
  });

  it('short-circuits remaining tests on compilation_error', async () => {
    const originalApiKey = config.onlineCompiler.apiKey;
    const originalFetch = globalThis.fetch;
    let callCount = 0;
    config.onlineCompiler.apiKey = 'test-key';
    globalThis.fetch = async () => {
      callCount += 1;
      return {
        ok: true,
        json: async () => ({
          output: '',
          error: 'Main.java:1: error: class expected',
          status: 'error',
          exit_code: 1,
          time: '0',
          memory: '0',
        }),
      };
    };

    try {
      const result = await judgeSubmission({
        sourceCode: 'broken java',
        language: 'java',
        problem: {
          sampleTests: [{ input: '1', expectedOutput: '1' }],
          hiddenTests: [
            { input: '2', expectedOutput: '2' },
            { input: '3', expectedOutput: '3' },
          ],
          timeLimitMs: 2000,
          memoryLimitMb: 256,
        },
      });

      expect(result.status).toBe('compilation_error');
      expect(callCount).toBe(1);
    } finally {
      config.onlineCompiler.apiKey = originalApiKey;
      globalThis.fetch = originalFetch;
    }
  });
});
