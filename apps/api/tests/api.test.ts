import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import { execSync } from 'node:child_process';
import { buildApp } from '../src/app.js';
import { prisma } from '../src/db.js';

const app = buildApp();
let projectId = '';
let chapterId = '';

beforeAll(async () => {
  execSync('npx prisma db push --skip-generate', { stdio: 'pipe' });
  await app.ready();
});

afterAll(async () => {
  await app.close();
  await prisma.$disconnect();
});

describe('clearink api', () => {
  it('creates project and chapter', async () => {
    const createProjectRes = await app.inject({
      method: 'POST',
      url: '/api/v1/projects',
      payload: {
        title: '测试项目',
        genre: '悬疑',
        language: 'zh-CN',
        user: { email: 'tester@example.com', displayName: 'tester' }
      }
    });

    expect(createProjectRes.statusCode).toBe(201);
    projectId = createProjectRes.json().data.projectId;

    const createChapterRes = await app.inject({
      method: 'POST',
      url: `/api/v1/projects/${projectId}/chapters`,
      payload: {
        chapterNo: 1,
        title: '第一章'
      }
    });

    expect(createChapterRes.statusCode).toBe(201);
    chapterId = createChapterRes.json().data.chapterId;
  });

  it('creates generation job and result', async () => {
    const idemKey = `test-idempotent-${Date.now()}`;
    const jobRes = await app.inject({
      method: 'POST',
      url: '/api/v1/generation/jobs',
      headers: {
        'idempotency-key': idemKey
      },
      payload: {
        projectId,
        chapterId,
        jobType: 'rewrite',
        instruction: '保持人设不崩'
      }
    });

    expect(jobRes.statusCode).toBe(201);
    const jobId = jobRes.json().data.jobId;

    const resultRes = await app.inject({
      method: 'GET',
      url: `/api/v1/generation/jobs/${jobId}/result`
    });

    expect(resultRes.statusCode).toBe(200);
    expect(resultRes.json().data.version.content).toContain('保持人物动机一致');

    const callsRes = await app.inject({
      method: 'GET',
      url: `/api/v1/generation/jobs/${jobId}/llm-calls`
    });

    expect(callsRes.statusCode).toBe(200);
    expect(callsRes.json().data.length).toBeGreaterThanOrEqual(1);
  });

  it('supports memory compression endpoint', async () => {
    const memRes = await app.inject({
      method: 'POST',
      url: `/api/v1/projects/${projectId}/memory`,
      payload: {
        layer: 'short',
        memoryType: 'fact',
        content: '主角不能杀人',
        confidence: 0.95,
        isPinned: true
      }
    });

    expect(memRes.statusCode).toBe(201);

    const compressRes = await app.inject({
      method: 'POST',
      url: `/api/v1/projects/${projectId}/memory:compress`,
      payload: { scope: 'project', keepPinned: true }
    });

    expect(compressRes.statusCode).toBe(200);
    expect(compressRes.json().data.keptPinned).toBeGreaterThanOrEqual(1);
  });
});
