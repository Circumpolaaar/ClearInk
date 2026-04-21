import { z } from 'zod';

export const createProjectSchema = z.object({
  title: z.string().min(1),
  genre: z.string().optional(),
  language: z.string().default('zh-CN'),
  storyBible: z.string().optional(),
  user: z.object({
    email: z.string().email(),
    displayName: z.string().optional()
  })
});

export const updateProjectSchema = z
  .object({
    title: z.string().min(1).optional(),
    genre: z.string().optional(),
    language: z.string().optional(),
    storyBible: z.string().optional()
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'at least one field is required' });

export const createChapterSchema = z.object({
  chapterNo: z.number().int().positive(),
  title: z.string().optional()
});

export const updateChapterSchema = z
  .object({
    chapterNo: z.number().int().positive().optional(),
    title: z.string().optional()
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'at least one field is required' });

export const updateChapterVersionSchema = z
  .object({
    content: z.string().min(1),
    changeNote: z.string().optional()
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'at least one field is required' });

export const createChapterVersionSchema = z.object({
  content: z.string().min(1),
  changeNote: z.string().optional()
});

export const createSkillSchema = z.object({
  name: z.string().min(1),
  scope: z.enum(['personal', 'project', 'global']),
  description: z.string().optional()
});

export const updateSkillSchema = z
  .object({
    name: z.string().min(1).optional(),
    description: z.string().optional()
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'at least one field is required' });

export const createSkillVersionSchema = z.object({
  versionNo: z.number().int().positive(),
  triggerRules: z.string().min(1),
  writingRules: z.string().min(1),
  compatibility: z.string().optional()
});

export const bindSkillSchema = z.object({
  skillId: z.string().min(1),
  skillVersionId: z.string().min(1),
  priority: z.number().int().min(1),
  enabled: z.boolean().default(true)
});

export const createMemorySchema = z.object({
  name: z.string().min(1),
  content: z.string().min(1)
});

export const updateMemorySchema = z
  .object({
    name: z.string().min(1).optional(),
    content: z.string().min(1).optional()
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'at least one field is required' });

export const generationJobSchema = z.object({
  projectId: z.string().min(1),
  chapterId: z.string().optional(),
  jobType: z.enum(['outline', 'chapter', 'rewrite', 'polish']),
  instruction: z.string().optional(),
  constraints: z.record(z.any()).optional(),
  enabledSkillIds: z.array(z.string()).optional(),
  memoryPolicy: z
    .object({
      allowCompression: z.boolean().default(true),
      maxContextTokens: z.number().int().positive().default(16000)
    })
    .optional()
});
