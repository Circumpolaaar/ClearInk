import 'dotenv/config';
import { z } from 'zod';

const configSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  LLM_PROVIDER: z.enum(['mock', 'openai', 'azure-openai']).default('mock'),
  LLM_MODEL: z.string().default('gpt-4.1-mini'),
  LLM_STRICT_PROVIDER: z
    .string()
    .optional()
    .transform((value) => value === 'true'),
  LLM_REQUEST_TIMEOUT_MS: z.coerce.number().int().positive().default(45000),
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_BASE_URL: z.string().default('https://api.openai.com/v1'),
  AZURE_OPENAI_API_KEY: z.string().optional(),
  AZURE_OPENAI_ENDPOINT: z.string().optional(),
  AZURE_OPENAI_DEPLOYMENT: z.string().optional(),
  AZURE_OPENAI_API_VERSION: z.string().default('2025-01-01-preview')
});

const parsed = configSchema.parse(process.env);

export const config = {
  port: parsed.PORT,
  llmProvider: parsed.LLM_PROVIDER,
  llmModel: parsed.LLM_MODEL,
  llmStrictProvider: parsed.LLM_STRICT_PROVIDER,
  llmRequestTimeoutMs: parsed.LLM_REQUEST_TIMEOUT_MS,
  openaiApiKey: parsed.OPENAI_API_KEY,
  openaiBaseUrl: parsed.OPENAI_BASE_URL,
  azureOpenAIApiKey: parsed.AZURE_OPENAI_API_KEY,
  azureOpenAIEndpoint: parsed.AZURE_OPENAI_ENDPOINT,
  azureOpenAIDeployment: parsed.AZURE_OPENAI_DEPLOYMENT,
  azureOpenAIApiVersion: parsed.AZURE_OPENAI_API_VERSION
};
