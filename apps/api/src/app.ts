import Fastify from 'fastify';
import cors from '@fastify/cors';
import { prisma } from './db.js';
import {
  bindSkillSchema,
  createChapterSchema,
  createChapterVersionSchema,
  createMemorySchema,
  createProjectSchema,
  createSkillSchema,
  createSkillVersionSchema,
  generationJobSchema,
  updateChapterVersionSchema,
  updateChapterSchema,
  updateMemorySchema,
  updateSkillSchema,
  updateProjectSchema
} from './schemas.js';
import { checkConsistency } from './engine.js';
import { generateNovelContent } from './llm.js';
import { createTraceId, estimateWords } from './utils.js';

export function buildApp() {
  const app = Fastify({ logger: false });

  app.register(cors, {
    origin: (origin, callback) => {
      if (!origin) {
        callback(null, true);
        return;
      }

      const allowed = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin);
      callback(null, allowed);
    },
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Idempotency-Key', 'Authorization', 'X-Request-Id']
  });

  app.addHook('onSend', async (_req, reply, payload) => {
    reply.header('x-trace-id', createTraceId());
    return payload;
  });

  app.get('/health', async () => ({ ok: true }));

  app.post('/api/v1/projects', async (request, reply) => {
    const parsed = createProjectSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: parsed.error.format() });
    }

    let user = await prisma.user.findUnique({ where: { email: parsed.data.user.email } });
    if (!user) {
      user = await prisma.user.create({
        data: {
          email: parsed.data.user.email,
          displayName: parsed.data.user.displayName
        }
      });
    }

    const project = await prisma.project.create({
      data: {
        title: parsed.data.title,
        genre: parsed.data.genre,
        language: parsed.data.language,
        storyBible: parsed.data.storyBible,
        createdById: user.id
      }
    });

    return reply.code(201).send({ data: { projectId: project.id } });
  });

  app.get('/api/v1/projects', async (request, reply) => {
    const { limit } = request.query as { limit?: string };
    const take = limit ? Math.max(1, Math.min(100, Number(limit) || 20)) : 20;
    const projects = await prisma.project.findMany({
      take,
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        title: true,
        genre: true,
        language: true,
        updatedAt: true
      }
    });
    return reply.send({ data: projects });
  });

  app.get('/api/v1/projects/:projectId', async (request, reply) => {
    const { projectId } = request.params as { projectId: string };
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        chapters: true,
        skills: true
      }
    });
    if (!project) {
      return reply.code(404).send({ error: { code: 'RESOURCE_NOT_FOUND', message: 'project not found' } });
    }
    return { data: project };
  });

  app.patch('/api/v1/projects/:projectId', async (request, reply) => {
    const { projectId } = request.params as { projectId: string };
    const parsed = updateProjectSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: parsed.error.format() });
    }

    const existing = await prisma.project.findUnique({ where: { id: projectId } });
    if (!existing) {
      return reply.code(404).send({ error: { code: 'RESOURCE_NOT_FOUND', message: 'project not found' } });
    }

    const updated = await prisma.project.update({
      where: { id: projectId },
      data: parsed.data
    });
    return reply.send({ data: updated });
  });

  app.delete('/api/v1/projects/:projectId', async (request, reply) => {
    const { projectId } = request.params as { projectId: string };
    const existing = await prisma.project.findUnique({ where: { id: projectId } });
    if (!existing) {
      return reply.code(404).send({ error: { code: 'RESOURCE_NOT_FOUND', message: 'project not found' } });
    }

    await prisma.$transaction(async (tx) => {
      await tx.llmCall.deleteMany({
        where: {
          generationJob: {
            projectId
          }
        }
      });
      await tx.generationJob.deleteMany({ where: { projectId } });
      await tx.chapterVersion.deleteMany({
        where: {
          chapter: {
            projectId
          }
        }
      });
      await tx.chapter.deleteMany({ where: { projectId } });
      await tx.projectSkillBinding.deleteMany({ where: { projectId } });
      await tx.memoryItem.deleteMany({ where: { projectId } });
      await tx.promptSnapshot.deleteMany({ where: { projectId } });
      await tx.project.delete({ where: { id: projectId } });
    });

    return reply.send({ data: { projectId, deleted: true } });
  });

  app.post('/api/v1/projects/:projectId/chapters', async (request, reply) => {
    const { projectId } = request.params as { projectId: string };
    const parsed = createChapterSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: parsed.error.format() });
    }

    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project) {
      return reply.code(404).send({ error: { code: 'RESOURCE_NOT_FOUND', message: 'project not found' } });
    }

    const chapter = await prisma.chapter.create({
      data: {
        projectId,
        chapterNo: parsed.data.chapterNo,
        title: parsed.data.title
      }
    });

    return reply.code(201).send({ data: { chapterId: chapter.id } });
  });

  app.get('/api/v1/projects/:projectId/chapters', async (request, reply) => {
    const { projectId } = request.params as { projectId: string };
    const chapters = await prisma.chapter.findMany({
      where: { projectId },
      orderBy: { chapterNo: 'asc' }
    });
    return reply.send({ data: chapters });
  });

  app.get('/api/v1/chapters/:chapterId', async (request, reply) => {
    const { chapterId } = request.params as { chapterId: string };
    const chapter = await prisma.chapter.findUnique({
      where: { id: chapterId },
      include: {
        versions: {
          orderBy: { versionNo: 'desc' },
          take: 1
        }
      }
    });
    if (!chapter) {
      return reply.code(404).send({ error: { code: 'RESOURCE_NOT_FOUND', message: 'chapter not found' } });
    }
    return reply.send({ data: chapter });
  });

  app.patch('/api/v1/chapters/:chapterId', async (request, reply) => {
    const { chapterId } = request.params as { chapterId: string };
    const parsed = updateChapterSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: parsed.error.format() });
    }

    const chapter = await prisma.chapter.findUnique({ where: { id: chapterId } });
    if (!chapter) {
      return reply.code(404).send({ error: { code: 'RESOURCE_NOT_FOUND', message: 'chapter not found' } });
    }

    if (parsed.data.chapterNo && parsed.data.chapterNo !== chapter.chapterNo) {
      const duplicate = await prisma.chapter.findFirst({
        where: {
          projectId: chapter.projectId,
          chapterNo: parsed.data.chapterNo,
          id: { not: chapterId }
        }
      });
      if (duplicate) {
        return reply
          .code(409)
          .send({ error: { code: 'CONFLICT', message: 'chapterNo already exists in this project' } });
      }
    }

    const updated = await prisma.chapter.update({
      where: { id: chapterId },
      data: {
        chapterNo: parsed.data.chapterNo,
        title: parsed.data.title
      }
    });
    return reply.send({ data: updated });
  });

  app.get('/api/v1/chapters/:chapterId/versions', async (request, reply) => {
    const { chapterId } = request.params as { chapterId: string };
    const versions = await prisma.chapterVersion.findMany({
      where: { chapterId },
      orderBy: { versionNo: 'desc' }
    });
    return reply.send({ data: versions });
  });

  app.post('/api/v1/chapters/:chapterId/versions', async (request, reply) => {
    const { chapterId } = request.params as { chapterId: string };
    const parsed = createChapterVersionSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: parsed.error.format() });
    }

    const chapter = await prisma.chapter.findUnique({ where: { id: chapterId } });
    if (!chapter) {
      return reply.code(404).send({ error: { code: 'RESOURCE_NOT_FOUND', message: 'chapter not found' } });
    }

    const maxVersion = await prisma.chapterVersion.aggregate({
      where: { chapterId },
      _max: { versionNo: true }
    });
    const nextVersionNo = (maxVersion._max.versionNo ?? 0) + 1;

    const created = await prisma.chapterVersion.create({
      data: {
        chapterId,
        parentVersionId: chapter.latestVersionId,
        versionNo: nextVersionNo,
        content: parsed.data.content,
        wordCount: estimateWords(parsed.data.content),
        generationMode: 'manual',
        changeNote: parsed.data.changeNote ?? 'manual edit'
      }
    });

    await prisma.chapter.update({ where: { id: chapterId }, data: { latestVersionId: created.id } });

    return reply.code(201).send({ data: { versionId: created.id, chapterId } });
  });

  app.delete('/api/v1/chapters/:chapterId', async (request, reply) => {
    const { chapterId } = request.params as { chapterId: string };
    const chapter = await prisma.chapter.findUnique({ where: { id: chapterId } });
    if (!chapter) {
      return reply.code(404).send({ error: { code: 'RESOURCE_NOT_FOUND', message: 'chapter not found' } });
    }

    await prisma.$transaction(async (tx) => {
      await tx.chapterVersion.deleteMany({ where: { chapterId } });
      await tx.llmCall.deleteMany({
        where: {
          generationJob: {
            chapterId
          }
        }
      });
      await tx.generationJob.deleteMany({ where: { chapterId } });
      await tx.chapter.delete({ where: { id: chapterId } });
    });

    return reply.send({ data: { chapterId, deleted: true } });
  });

  app.get('/api/v1/versions/:versionId', async (request, reply) => {
    const { versionId } = request.params as { versionId: string };
    const version = await prisma.chapterVersion.findUnique({ where: { id: versionId } });
    if (!version) {
      return reply.code(404).send({ error: { code: 'RESOURCE_NOT_FOUND', message: 'version not found' } });
    }
    return reply.send({ data: version });
  });

  app.patch('/api/v1/versions/:versionId', async (request, reply) => {
    const { versionId } = request.params as { versionId: string };
    const parsed = updateChapterVersionSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: parsed.error.format() });
    }

    const existing = await prisma.chapterVersion.findUnique({ where: { id: versionId } });
    if (!existing) {
      return reply.code(404).send({ error: { code: 'RESOURCE_NOT_FOUND', message: 'version not found' } });
    }

    const updated = await prisma.chapterVersion.update({
      where: { id: versionId },
      data: {
        content: parsed.data.content,
        wordCount: estimateWords(parsed.data.content),
        changeNote: parsed.data.changeNote ?? existing.changeNote ?? 'manual edit'
      }
    });

    return reply.send({ data: updated });
  });

  app.get('/api/v1/versions/:versionId/diff', async (request, reply) => {
    const { versionId } = request.params as { versionId: string };
    const { baseVersionId } = request.query as { baseVersionId?: string };

    const target = await prisma.chapterVersion.findUnique({ where: { id: versionId } });
    if (!target) {
      return reply.code(404).send({ error: { code: 'RESOURCE_NOT_FOUND', message: 'target version not found' } });
    }

    let base: typeof target | null = null;
    if (baseVersionId) {
      base = await prisma.chapterVersion.findUnique({ where: { id: baseVersionId } });
    } else if (target.parentVersionId) {
      base = await prisma.chapterVersion.findUnique({ where: { id: target.parentVersionId } });
    }

    const oldText = base?.content ?? '';
    const newText = target.content;
    return reply.send({
      data: {
        baseVersionId: base?.id ?? null,
        versionId: target.id,
        oldLength: oldText.length,
        newLength: newText.length,
        delta: newText.length - oldText.length,
        preview: newText.slice(0, 240)
      }
    });
  });

  app.post('/api/v1/chapters/:chapterId/rollback', async (request, reply) => {
    const { chapterId } = request.params as { chapterId: string };
    const body = request.body as { toVersionId: string; reason?: string };
    if (!body?.toVersionId) {
      return reply.code(400).send({ error: { code: 'BAD_REQUEST', message: 'toVersionId is required' } });
    }

    const chapter = await prisma.chapter.findUnique({ where: { id: chapterId } });
    if (!chapter) {
      return reply.code(404).send({ error: { code: 'RESOURCE_NOT_FOUND', message: 'chapter not found' } });
    }

    const toVersion = await prisma.chapterVersion.findUnique({ where: { id: body.toVersionId } });
    if (!toVersion || toVersion.chapterId !== chapterId) {
      return reply.code(404).send({ error: { code: 'RESOURCE_NOT_FOUND', message: 'target version not found' } });
    }

    const maxVersion = await prisma.chapterVersion.aggregate({
      where: { chapterId },
      _max: { versionNo: true }
    });
    const newVersionNo = (maxVersion._max.versionNo ?? 0) + 1;

    const rollbackVersion = await prisma.chapterVersion.create({
      data: {
        chapterId,
        parentVersionId: toVersion.id,
        versionNo: newVersionNo,
        content: toVersion.content,
        wordCount: toVersion.wordCount,
        generationMode: 'rollback',
        changeNote: body.reason ?? 'rollback'
      }
    });

    await prisma.chapter.update({ where: { id: chapterId }, data: { latestVersionId: rollbackVersion.id } });

    return reply.code(201).send({ data: { versionId: rollbackVersion.id } });
  });

  app.post('/api/v1/skills', async (request, reply) => {
    const parsed = createSkillSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: parsed.error.format() });
    }
    const skill = await prisma.skill.create({ data: parsed.data });
    return reply.code(201).send({ data: { skillId: skill.id } });
  });

  app.post('/api/v1/skills/:skillId/versions', async (request, reply) => {
    const { skillId } = request.params as { skillId: string };
    const parsed = createSkillVersionSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: parsed.error.format() });
    }

    const skill = await prisma.skill.findUnique({ where: { id: skillId } });
    if (!skill) {
      return reply.code(404).send({ error: { code: 'RESOURCE_NOT_FOUND', message: 'skill not found' } });
    }

    const version = await prisma.skillVersion.create({
      data: {
        skillId,
        versionNo: parsed.data.versionNo,
        triggerRules: parsed.data.triggerRules,
        writingRules: parsed.data.writingRules,
        compatibility: parsed.data.compatibility
      }
    });

    return reply.code(201).send({ data: { skillVersionId: version.id } });
  });

  app.get('/api/v1/skills', async (request, reply) => {
    const { scope } = request.query as { scope?: string };
    const skills = await prisma.skill.findMany({
      where: scope ? { scope } : undefined,
      include: { versions: true }
    });
    return reply.send({ data: skills });
  });

  app.patch('/api/v1/skills/:skillId', async (request, reply) => {
    const { skillId } = request.params as { skillId: string };
    const parsed = updateSkillSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: parsed.error.format() });
    }

    const existing = await prisma.skill.findUnique({ where: { id: skillId } });
    if (!existing) {
      return reply.code(404).send({ error: { code: 'RESOURCE_NOT_FOUND', message: 'skill not found' } });
    }

    const updated = await prisma.skill.update({
      where: { id: skillId },
      data: parsed.data
    });

    return reply.send({ data: updated });
  });

  app.delete('/api/v1/skills/:skillId', async (request, reply) => {
    const { skillId } = request.params as { skillId: string };
    const existing = await prisma.skill.findUnique({ where: { id: skillId } });
    if (!existing) {
      return reply.code(404).send({ error: { code: 'RESOURCE_NOT_FOUND', message: 'skill not found' } });
    }

    await prisma.$transaction(async (tx) => {
      await tx.projectSkillBinding.deleteMany({ where: { skillId } });
      await tx.skillVersion.deleteMany({ where: { skillId } });
      await tx.skill.delete({ where: { id: skillId } });
    });

    return reply.send({ data: { skillId, deleted: true } });
  });

  app.post('/api/v1/projects/:projectId/skills:bind', async (request, reply) => {
    const { projectId } = request.params as { projectId: string };
    const parsed = bindSkillSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: parsed.error.format() });
    }

    const binding = await prisma.projectSkillBinding.upsert({
      where: {
        projectId_skillId: {
          projectId,
          skillId: parsed.data.skillId
        }
      },
      create: {
        projectId,
        skillId: parsed.data.skillId,
        skillVersionId: parsed.data.skillVersionId,
        priority: parsed.data.priority,
        enabled: parsed.data.enabled
      },
      update: {
        skillVersionId: parsed.data.skillVersionId,
        priority: parsed.data.priority,
        enabled: parsed.data.enabled
      }
    });

    return reply.send({ data: binding });
  });

  app.get('/api/v1/projects/:projectId/skills/debug-prompt', async (request, reply) => {
    const { projectId } = request.params as { projectId: string };
    const bindings = await prisma.projectSkillBinding.findMany({
      where: { projectId, enabled: true },
      orderBy: { priority: 'asc' }
    });

    const skillIds = bindings.map((b) => b.skillVersionId);
    const versions = await prisma.skillVersion.findMany({ where: { id: { in: skillIds } } });
    const ordered = bindings
      .map((b) => versions.find((v) => v.id === b.skillVersionId))
      .filter((v): v is NonNullable<typeof v> => Boolean(v))
      .map((v) => ({ id: v.id, versionNo: v.versionNo, writingRules: v.writingRules }));

    return reply.send({
      data: {
        orderedSkillRules: ordered,
        promptPreview: ordered.map((o) => o.writingRules).join('\n---\n')
      }
    });
  });

  app.get('/api/v1/projects/:projectId/memory', async (request, reply) => {
    const { projectId } = request.params as { projectId: string };
    const items = await prisma.memoryItem.findMany({
      where: {
        projectId
      },
      orderBy: { updatedAt: 'desc' }
    });
    return reply.send({ data: items });
  });

  app.post('/api/v1/projects/:projectId/memory', async (request, reply) => {
    const { projectId } = request.params as { projectId: string };
    const parsed = createMemorySchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: parsed.error.format() });
    }

    const item = await prisma.memoryItem.create({
      data: {
        projectId,
        name: parsed.data.name,
        layer: 'short',
        memoryType: 'fact',
        content: parsed.data.content,
        confidence: 0.9,
        isPinned: false
      }
    });

    return reply.code(201).send({ data: item });
  });

  app.patch('/api/v1/projects/:projectId/memory/:memoryId', async (request, reply) => {
    const { projectId, memoryId } = request.params as { projectId: string; memoryId: string };
    const parsed = updateMemorySchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: parsed.error.format() });
    }

    const existing = await prisma.memoryItem.findUnique({ where: { id: memoryId } });
    if (!existing || existing.projectId !== projectId) {
      return reply.code(404).send({ error: { code: 'RESOURCE_NOT_FOUND', message: 'memory item not found' } });
    }

    const updated = await prisma.memoryItem.update({
      where: { id: memoryId },
      data: {
        name: parsed.data.name,
        content: parsed.data.content
      }
    });
    return reply.send({ data: updated });
  });

  app.delete('/api/v1/projects/:projectId/memory/:memoryId', async (request, reply) => {
    const { projectId, memoryId } = request.params as { projectId: string; memoryId: string };
    const existing = await prisma.memoryItem.findUnique({ where: { id: memoryId } });
    if (!existing || existing.projectId !== projectId) {
      return reply.code(404).send({ error: { code: 'RESOURCE_NOT_FOUND', message: 'memory item not found' } });
    }

    await prisma.memoryItem.delete({ where: { id: memoryId } });
    return reply.send({ data: { memoryId, deleted: true } });
  });

  app.delete('/api/v1/projects/:projectId/memory', async (request, reply) => {
    const { projectId } = request.params as { projectId: string };
    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project) {
      return reply.code(404).send({ error: { code: 'RESOURCE_NOT_FOUND', message: 'project not found' } });
    }

    const deleted = await prisma.memoryItem.deleteMany({ where: { projectId } });
    return reply.send({ data: { projectId, deletedCount: deleted.count } });
  });

  app.post('/api/v1/generation/jobs', async (request, reply) => {
    const parsed = generationJobSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: parsed.error.format() });
    }

    const idempotencyKey = request.headers['idempotency-key'];
    if (!idempotencyKey || typeof idempotencyKey !== 'string') {
      return reply.code(400).send({ error: { code: 'BAD_REQUEST', message: 'Idempotency-Key header is required' } });
    }

    const existing = await prisma.generationJob.findUnique({ where: { idempotencyKey } });
    if (existing) {
      return reply.send({ data: { jobId: existing.id, status: existing.status, reused: true } });
    }

    const project = await prisma.project.findUnique({ where: { id: parsed.data.projectId } });
    if (!project) {
      return reply.code(404).send({ error: { code: 'RESOURCE_NOT_FOUND', message: 'project not found' } });
    }

    const firstUser = await prisma.user.findUnique({ where: { id: project.createdById } });
    if (!firstUser) {
      return reply.code(500).send({ error: { code: 'INTERNAL_ERROR', message: 'creator missing' } });
    }

    const job = await prisma.generationJob.create({
      data: {
        projectId: parsed.data.projectId,
        chapterId: parsed.data.chapterId,
        createdById: firstUser.id,
        jobType: parsed.data.jobType,
        status: 'running',
        instruction: parsed.data.instruction,
        constraints: JSON.stringify(parsed.data.constraints ?? {}),
        idempotencyKey
      }
    });

    let chapterId = parsed.data.chapterId;
    if (!chapterId) {
      const maxNo = await prisma.chapter.aggregate({ where: { projectId: project.id }, _max: { chapterNo: true } });
      const chapter = await prisma.chapter.create({
        data: {
          projectId: project.id,
          chapterNo: (maxNo._max.chapterNo ?? 0) + 1,
          title: `${project.title} 自动章节`
        }
      });
      chapterId = chapter.id;
    }

    const chapter = await prisma.chapter.findUnique({ where: { id: chapterId } });
    if (!chapter) {
      await prisma.generationJob.update({
        where: { id: job.id },
        data: { status: 'failed', errorMessage: 'chapter not found' }
      });
      return reply.code(404).send({ error: { code: 'RESOURCE_NOT_FOUND', message: 'chapter not found' } });
    }
    if (chapter.projectId !== project.id) {
      await prisma.generationJob.update({
        where: { id: job.id },
        data: { status: 'failed', errorMessage: 'chapter does not belong to project' }
      });
      return reply
        .code(409)
        .send({ error: { code: 'CONFLICT', message: 'chapter does not belong to project' } });
    }

    const traceId = createTraceId();
    const startedAt = Date.now();

    try {
      const promptPreview = await buildSkillPromptPreview(parsed.data.projectId, parsed.data.enabledSkillIds);

      const generated = await generateNovelContent({
        projectTitle: project.title,
        chapterTitle: chapter.title,
        instruction: parsed.data.instruction,
        jobType: parsed.data.jobType,
        constraints: parsed.data.constraints,
        promptPreview
      });

      const maxVersion = await prisma.chapterVersion.aggregate({
        where: { chapterId: chapter.id },
        _max: { versionNo: true }
      });
      const nextVersionNo = (maxVersion._max.versionNo ?? 0) + 1;

      const snapshot = await prisma.promptSnapshot.create({
        data: {
          projectId: project.id,
          templateVersion: 'v1',
          mergedPromptText: generated.prompt,
          materialJson: JSON.stringify({
            projectId: project.id,
            chapterId: chapter.id,
            jobType: parsed.data.jobType,
            promptPreview
          }),
          redacted: true
        }
      });

      const version = await prisma.chapterVersion.create({
        data: {
          chapterId: chapter.id,
          parentVersionId: chapter.latestVersionId,
          versionNo: nextVersionNo,
          content: generated.content,
          wordCount: estimateWords(generated.content),
          generationMode: parsed.data.jobType,
          modelName: generated.modelName
        }
      });

      await prisma.chapter.update({ where: { id: chapter.id }, data: { latestVersionId: version.id } });

      await prisma.generationJob.update({
        where: { id: job.id },
        data: {
          status: 'succeeded',
          outputVersionId: version.id,
          promptSnapshotId: snapshot.id,
          constraints: JSON.stringify({
            ...parsed.data.constraints,
            provider: generated.provider,
            promptPreview,
            promptSnapshotId: snapshot.id
          })
        }
      });

      const promptTokens = estimateTokenCount(generated.prompt);
      const completionTokens = estimateTokenCount(generated.content);

      await prisma.llmCall.create({
        data: {
          generationJobId: job.id,
          provider: generated.provider,
          modelName: generated.modelName,
          promptTokens,
          completionTokens,
          totalTokens: promptTokens + completionTokens,
          latencyMs: Date.now() - startedAt,
          estimatedCost: 0,
          requestTraceId: traceId
        }
      });

      return reply.code(201).send({ data: { jobId: job.id, status: 'succeeded' } });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'generation failed';
      await prisma.generationJob.update({
        where: { id: job.id },
        data: { status: 'failed', errorMessage: message }
      });
      return reply.code(502).send({ error: { code: 'GENERATION_FAILED', message } });
    }
  });

  app.get('/api/v1/generation/jobs/:jobId', async (request, reply) => {
    const { jobId } = request.params as { jobId: string };
    const job = await prisma.generationJob.findUnique({ where: { id: jobId } });
    if (!job) {
      return reply.code(404).send({ error: { code: 'RESOURCE_NOT_FOUND', message: 'job not found' } });
    }
    return reply.send({
      data: {
        jobId: job.id,
        status: job.status,
        outputVersionId: job.outputVersionId,
        diagnostics: {
          jobType: job.jobType,
          updatedAt: job.updatedAt
        }
      }
    });
  });

  app.get('/api/v1/generation/jobs/:jobId/result', async (request, reply) => {
    const { jobId } = request.params as { jobId: string };
    const job = await prisma.generationJob.findUnique({ where: { id: jobId } });
    if (!job) {
      return reply.code(404).send({ error: { code: 'RESOURCE_NOT_FOUND', message: 'job not found' } });
    }
    if (!job.outputVersionId) {
      return reply.code(409).send({ error: { code: 'JOB_NOT_READY', message: 'result not ready' } });
    }

    const version = await prisma.chapterVersion.findUnique({ where: { id: job.outputVersionId } });
    if (!version) {
      return reply.code(404).send({ error: { code: 'RESOURCE_NOT_FOUND', message: 'version not found' } });
    }

    const consistency = checkConsistency(version.content);
    return reply.send({
      data: {
        version,
        consistency,
        costSummary: {
          estimatedTokens: Math.ceil(version.content.length / 2),
          estimatedCost: 0.0
        }
      }
    });
  });

  app.get('/api/v1/generation/jobs/:jobId/llm-calls', async (request, reply) => {
    const { jobId } = request.params as { jobId: string };
    const job = await prisma.generationJob.findUnique({ where: { id: jobId } });
    if (!job) {
      return reply.code(404).send({ error: { code: 'RESOURCE_NOT_FOUND', message: 'job not found' } });
    }

    const calls = await prisma.llmCall.findMany({
      where: { generationJobId: jobId },
      orderBy: { createdAt: 'asc' }
    });
    return reply.send({ data: calls });
  });

  app.post('/api/v1/generation/jobs/:jobId/cancel', async (request, reply) => {
    const { jobId } = request.params as { jobId: string };
    const job = await prisma.generationJob.findUnique({ where: { id: jobId } });
    if (!job) {
      return reply.code(404).send({ error: { code: 'RESOURCE_NOT_FOUND', message: 'job not found' } });
    }
    if (job.status === 'succeeded') {
      return reply.code(409).send({ error: { code: 'JOB_ALREADY_COMPLETED', message: 'cannot cancel finished job' } });
    }

    await prisma.generationJob.update({ where: { id: jobId }, data: { status: 'canceled' } });
    return reply.send({ data: { jobId, status: 'canceled' } });
  });

  app.post('/api/v1/projects/:projectId/consistency:check', async (request, reply) => {
    const { projectId } = request.params as { projectId: string };
    const chapter = await prisma.chapter.findFirst({
      where: { projectId },
      orderBy: { updatedAt: 'desc' },
      include: {
        versions: {
          orderBy: { versionNo: 'desc' },
          take: 1
        }
      }
    });

    const content = chapter?.versions[0]?.content ?? '';
    const result = checkConsistency(content);
    return reply.send({ data: result });
  });

  app.post('/api/v1/projects/:projectId/compliance:check', async (_request, reply) => {
    return reply.send({
      data: {
        riskLevel: 'low',
        flags: []
      }
    });
  });

  app.get('/api/v1/projects/:projectId/metrics/cost', async (request, reply) => {
    const { projectId } = request.params as { projectId: string };
    const jobs = await prisma.generationJob.findMany({ where: { projectId, status: 'succeeded' } });
    const versions = await prisma.chapterVersion.findMany({
      where: {
        chapter: {
          projectId
        }
      }
    });

    const totalTokens = versions.reduce((sum, v) => sum + Math.ceil(v.content.length / 2), 0);
    return reply.send({
      data: {
        succeededJobs: jobs.length,
        estimatedTokens: totalTokens,
        estimatedCost: 0
      }
    });
  });

  return app;
}

function estimateTokenCount(text: string): number {
  if (!text.trim()) {
    return 0;
  }
  return Math.ceil(text.length / 2);
}

async function buildSkillPromptPreview(projectId: string, selectedSkillIds?: string[]): Promise<string> {
  if (selectedSkillIds) {
    if (selectedSkillIds.length === 0) {
      return '';
    }

    const versions = await prisma.skillVersion.findMany({
      where: { skillId: { in: selectedSkillIds } },
      orderBy: [{ skillId: 'asc' }, { versionNo: 'desc' }]
    });

    const latestBySkill = new Map<string, (typeof versions)[number]>();
    for (const version of versions) {
      if (!latestBySkill.has(version.skillId)) {
        latestBySkill.set(version.skillId, version);
      }
    }

    return selectedSkillIds
      .map((skillId) => latestBySkill.get(skillId))
      .filter((version): version is NonNullable<typeof version> => Boolean(version))
      .map((version) => version.writingRules)
      .join('\n---\n');
  }

  const bindings = await prisma.projectSkillBinding.findMany({
    where: { projectId, enabled: true },
    orderBy: { priority: 'asc' }
  });

  const skillIds = bindings.map((b) => b.skillVersionId);
  if (skillIds.length === 0) {
    return '';
  }

  const versions = await prisma.skillVersion.findMany({ where: { id: { in: skillIds } } });
  return bindings
    .map((binding) => versions.find((version) => version.id === binding.skillVersionId))
    .filter((version): version is NonNullable<typeof version> => Boolean(version))
    .map((version) => version.writingRules)
    .join('\n---\n');
}
