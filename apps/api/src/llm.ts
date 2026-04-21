import { config } from './config.js';
import { generateDraft } from './engine.js';

export type LlmTaskType = 'outline' | 'chapter' | 'rewrite' | 'polish';

export type NovelGenerationInput = {
  projectTitle: string;
  chapterTitle?: string | null;
  jobType: LlmTaskType;
  instruction?: string;
  constraints?: Record<string, unknown>;
  promptPreview?: string;
};

export type NovelGenerationOutput = {
  content: string;
  modelName: string;
  provider: string;
  prompt: string;
};

function buildPrompt(input: NovelGenerationInput): string {
  const sections = [
    `项目：${input.projectTitle}`,
    input.chapterTitle ? `章节：${input.chapterTitle}` : null,
    `任务：${input.jobType}`,
    input.instruction ? `指令：${input.instruction}` : null,
    input.promptPreview ? `Skill 注入：\n${input.promptPreview}` : null,
    input.constraints ? `约束：${JSON.stringify(input.constraints)}` : null
  ].filter(Boolean);

  return [
    '你是一个小说生成器，请严格遵守设定并保持人物一致性。',
    ...sections,
    '输出要求：只输出小说正文，必要时保留冲突推进与悬念。'
  ].join('\n\n');
}

async function callOpenAI(prompt: string): Promise<string> {
  if (!config.openaiApiKey) {
    throw new Error('OPENAI_API_KEY is required for openai provider');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.llmRequestTimeoutMs);

  const response = await fetch(
    `${config.openaiBaseUrl}/chat/completions`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.openaiApiKey}`
      },
      body: JSON.stringify({
        model: config.llmModel,
        messages: [
          { role: 'system', content: 'You are a professional fiction writer.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.8
      }),
      signal: controller.signal
    }
  ).finally(() => clearTimeout(timer));

  if (!response.ok) {
    throw new Error(`OpenAI request failed with status ${response.status}`);
  }

  const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new Error('OpenAI response missing content');
  }
  return content;
}

async function callAzureOpenAI(prompt: string): Promise<string> {
  if (!config.azureOpenAIApiKey || !config.azureOpenAIEndpoint || !config.azureOpenAIDeployment) {
    throw new Error('AZURE_OPENAI_API_KEY, AZURE_OPENAI_ENDPOINT and AZURE_OPENAI_DEPLOYMENT are required');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.llmRequestTimeoutMs);

  const url = `${config.azureOpenAIEndpoint.replace(/\/$/, '')}/openai/deployments/${config.azureOpenAIDeployment}/chat/completions?api-version=${config.azureOpenAIApiVersion}`;
  const response = await fetch(
    url,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': config.azureOpenAIApiKey
      },
      body: JSON.stringify({
        messages: [
          { role: 'system', content: 'You are a professional fiction writer.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.8
      }),
      signal: controller.signal
    }
  ).finally(() => clearTimeout(timer));

  if (!response.ok) {
    throw new Error(`Azure OpenAI request failed with status ${response.status}`);
  }

  const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new Error('Azure OpenAI response missing content');
  }
  return content;
}

export async function generateNovelContent(input: NovelGenerationInput): Promise<NovelGenerationOutput> {
  const prompt = buildPrompt(input);

  try {
    if (config.llmProvider === 'openai') {
      const content = await callOpenAI(prompt);
      return { content, modelName: config.llmModel, provider: 'openai', prompt };
    }

    if (config.llmProvider === 'azure-openai') {
      const content = await callAzureOpenAI(prompt);
      return { content, modelName: config.llmModel, provider: 'azure-openai', prompt };
    }
  } catch (error) {
    if (config.llmStrictProvider) {
      throw error;
    }
  }

  const fallback = generateDraft({
    projectTitle: input.projectTitle,
    chapterTitle: input.chapterTitle,
    instruction: input.instruction,
    mode: input.jobType,
    constraints: input.constraints
  });

  return {
    content: fallback.content,
    modelName: fallback.modelName,
    provider: 'mock',
    prompt
  };
}
