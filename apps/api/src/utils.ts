export function estimateWords(text: string): number {
  if (!text.trim()) {
    return 0;
  }
  return text.trim().split(/\s+/).length;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function createTraceId(): string {
  return `trc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
