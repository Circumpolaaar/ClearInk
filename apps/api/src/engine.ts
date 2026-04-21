type GenerateInput = {
  projectTitle: string;
  chapterTitle?: string | null;
  instruction?: string;
  mode: string;
  constraints?: Record<string, unknown>;
};

export function generateDraft(input: GenerateInput): { content: string; modelName: string } {
  const style = typeof input.constraints?.style === 'string' ? input.constraints.style : '叙事';
  const targetWords =
    typeof input.constraints?.targetWords === 'number' ? Math.max(100, input.constraints.targetWords) : 800;
  const paragraphCount = Math.min(8, Math.max(3, Math.floor(targetWords / 220)));

  const lines: string[] = [];
  lines.push(`【项目】${input.projectTitle}`);
  if (input.chapterTitle) {
    lines.push(`【章节】${input.chapterTitle}`);
  }
  lines.push(`【模式】${input.mode}`);
  if (input.instruction) {
    lines.push(`【指令】${input.instruction}`);
  }
  lines.push('');

  for (let i = 1; i <= paragraphCount; i += 1) {
    lines.push(`第${i}段：以${style}风格推进冲突，保持人物动机一致，并留下下一段悬念。`);
  }

  return {
    content: lines.join('\n'),
    modelName: 'mock-llm-v1'
  };
}

export function compressMemory(items: Array<{ content: string; isPinned: boolean }>): { summary: string; keptPinned: number } {
  const pinned = items.filter((item) => item.isPinned);
  const merged = items
    .slice(0, 20)
    .map((item, idx) => `${idx + 1}. ${item.content}`)
    .join('；');
  return {
    summary: merged || '无可压缩记忆',
    keptPinned: pinned.length
  };
}

export function checkConsistency(content: string): { score: number; issues: string[] } {
  const issues: string[] = [];
  if (!content.includes('冲突')) {
    issues.push('文本缺少明显冲突推进。');
  }
  if (!content.includes('悬念')) {
    issues.push('文本缺少章节悬念。');
  }
  const score = Math.max(0, 100 - issues.length * 20);
  return { score, issues };
}
