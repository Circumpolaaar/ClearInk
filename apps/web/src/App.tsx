import { useEffect, useMemo, useState } from 'react';

type ApiResponse<T> = {
  data: T;
  error?: { code: string; message: string };
};

type Project = { id: string; title: string; language: string };
type Chapter = { id: string; chapterNo: number; title?: string | null };
type ChapterDetail = {
  id: string;
  chapterNo: number;
  title?: string | null;
  versions?: Array<{ id: string; content: string }>;
};

type JobResult = {
  version: { id: string; content: string; modelName?: string | null };
  consistency: { score: number; issues: string[] };
  costSummary: { estimatedTokens: number; estimatedCost: number };
};

type ChapterVersion = {
  id: string;
  content: string;
  wordCount?: number;
  changeNote?: string | null;
  modelName?: string | null;
};

type MemoryItem = {
  id: string;
  name: string;
  content: string;
};

const API_BASE = 'http://localhost:3000/api/v1';

async function api<T>(path: string, init?: RequestInit): Promise<ApiResponse<T>> {
  const headers = new Headers(init?.headers ?? undefined);
  if (init?.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers
  });
  const payload = (await response.json()) as ApiResponse<T>;
  if (!response.ok) {
    const message = payload?.error?.message ?? `request failed: ${response.status}`;
    throw new Error(message);
  }
  return payload;
}

export function App() {
  const [activePage, setActivePage] = useState<'project' | 'memory' | 'skill'>('project');
  const [projects, setProjects] = useState<Project[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [skills, setSkills] = useState<Array<{ id: string; name: string }>>([]);
  const [selectedSkillId, setSelectedSkillId] = useState('');
  const [skillNameInput, setSkillNameInput] = useState('');
  const [skillNameEdit, setSkillNameEdit] = useState('');
  const [selectedGenerationSkillIds, setSelectedGenerationSkillIds] = useState<string[]>([]);
  const [projectId, setProjectId] = useState('');
  const [projectTitle, setProjectTitle] = useState('');
  const [projectRename, setProjectRename] = useState('');
  const [chapterId, setChapterId] = useState('');
  const [chapterNo, setChapterNo] = useState(1);
  const [chapterNoEdit, setChapterNoEdit] = useState(1);
  const [chapterTitleEdit, setChapterTitleEdit] = useState('');
  const [chapterContentEdit, setChapterContentEdit] = useState('');
  const [chapterVersionId, setChapterVersionId] = useState('');
  const [instruction, setInstruction] = useState('');
  const [jobId, setJobId] = useState('');
  const [result, setResult] = useState<JobResult | null>(null);
  const [savingArticle, setSavingArticle] = useState(false);
  const [memoryName, setMemoryName] = useState('');
  const [memoryContent, setMemoryContent] = useState('');
  const [memoryItems, setMemoryItems] = useState<MemoryItem[]>([]);
  const [selectedMemoryId, setSelectedMemoryId] = useState('');
  const [skillRules, setSkillRules] = useState('');
  const [statusText, setStatusText] = useState('就绪');

  const ready = useMemo(() => projectId.length > 0, [projectId]);
  const currentProject = useMemo(
    () => projects.find((project) => project.id === projectId) ?? null,
    [projectId, projects]
  );
  const currentChapter = useMemo(
    () => chapters.find((chapter) => chapter.id === chapterId) ?? null,
    [chapterId, chapters]
  );
  const currentSkill = useMemo(
    () => skills.find((skill) => skill.id === selectedSkillId) ?? null,
    [selectedSkillId, skills]
  );
  const selectedSkillNames = useMemo(
    () => skills.filter((skill) => selectedGenerationSkillIds.includes(skill.id)).map((skill) => skill.name),
    [selectedGenerationSkillIds, skills]
  );

  const sanitizeFileName = (value: string) => value.replace(/[\\/:*?"<>|]/g, '_').trim();

  const loadProjects = async () => {
    const res = await api<Project[]>('/projects');
    const list = res.data ?? [];
    setProjects(list);
    if (!projectId && list.length > 0) {
      const firstProject = list[0];
      setProjectId(firstProject.id);
      setProjectRename(firstProject.title);
      await loadChapters(firstProject.id);
    }
  };

  const loadChapterDetail = async (targetChapterId: string) => {
    const res = await api<ChapterDetail>(`/chapters/${targetChapterId}`);
    const detail = res.data;
    const latest = detail.versions?.[0];
    setChapterContentEdit(latest?.content ?? '');
    setChapterVersionId(latest?.id ?? '');
  };

  const loadChapters = async (targetProjectId?: string, preferredChapterId?: string) => {
    const pid = targetProjectId ?? projectId;
    if (!pid) {
      setChapters([]);
      setChapterId('');
      setChapterNoEdit(1);
      setChapterTitleEdit('');
      setChapterContentEdit('');
      setChapterVersionId('');
      return;
    }

    const res = await api<Chapter[]>(`/projects/${pid}/chapters`);
    const list = res.data ?? [];
    setChapters(list);

    const selected =
      list.find((item) => item.id === preferredChapterId) ??
      list.find((item) => item.id === chapterId) ??
      list[0];
    if (selected) {
      setChapterId(selected.id);
      setChapterNoEdit(selected.chapterNo);
      setChapterTitleEdit(selected.title ?? '');
      await loadChapterDetail(selected.id);
    } else {
      setChapterId('');
      setChapterNoEdit(1);
      setChapterTitleEdit('');
      setChapterContentEdit('');
      setChapterVersionId('');
    }
  };

  const loadSkills = async () => {
    const res = await api<Array<{ id: string; name: string }>>('/skills');
    const list = (res.data ?? []).map((item) => ({ id: item.id, name: item.name }));
    setSkills(list);
    setSelectedGenerationSkillIds((current) => current.filter((id) => list.some((item) => item.id === id)));
    const nextSelectedId =
      (selectedSkillId && list.some((item) => item.id === selectedSkillId) ? selectedSkillId : list[0]?.id) ?? '';
    setSelectedSkillId(nextSelectedId);
    const selected = list.find((item) => item.id === nextSelectedId);
    setSkillNameEdit(selected?.name ?? '');
  };

  const onSelectSkill = (skillId: string) => {
    setSelectedSkillId(skillId);
    const selected = skills.find((item) => item.id === skillId);
    setSkillNameEdit(selected?.name ?? '');
  };

  const toggleGenerationSkill = (skillId: string) => {
    setSelectedGenerationSkillIds((current) =>
      current.includes(skillId) ? current.filter((id) => id !== skillId) : [...current, skillId]
    );
  };

  const selectAllGenerationSkills = () => {
    setSelectedGenerationSkillIds(skills.map((skill) => skill.id));
  };

  const clearGenerationSkills = () => {
    setSelectedGenerationSkillIds([]);
  };

  const loadMemoryItems = async (targetProjectId?: string) => {
    const pid = targetProjectId ?? projectId;
    if (!pid) {
      setMemoryItems([]);
      setSelectedMemoryId('');
      return;
    }

    const res = await api<MemoryItem[]>(`/projects/${pid}/memory`);
    const list = res.data ?? [];
    setMemoryItems(list);

    const selected = list.find((item) => item.id === selectedMemoryId) ?? list[0];
    if (selected) {
      setSelectedMemoryId(selected.id);
      setMemoryName(selected.name);
      setMemoryContent(selected.content);
    } else {
      setSelectedMemoryId('');
      setMemoryName('');
      setMemoryContent('');
    }
  };

  useEffect(() => {
    loadProjects().catch(() => {
      setStatusText('加载项目列表失败');
    });
    loadSkills().catch(() => {
      setStatusText('加载技能列表失败');
    });
  }, []);

  useEffect(() => {
    if (!projectId) {
      setMemoryItems([]);
      setSelectedMemoryId('');
      return;
    }

    loadMemoryItems(projectId).catch(() => {
      setStatusText('加载记忆列表失败');
    });
  }, [projectId]);

  const onSelectProject = (nextProjectId: string) => {
    setProjectId(nextProjectId);
    setChapterId('');
    setChapters([]);
    setChapterNoEdit(1);
    setChapterTitleEdit('');
    setChapterContentEdit('');
    setChapterVersionId('');
    setResult(null);
    setJobId('');
    setMemoryItems([]);
    setSelectedMemoryId('');
    setMemoryName('核心记忆');
    const selected = projects.find((p) => p.id === nextProjectId);
    setProjectRename(selected?.title ?? '');
    loadChapters(nextProjectId).catch(() => {
      setStatusText('加载章节列表失败');
    });
    loadMemoryItems(nextProjectId).catch(() => {
      setStatusText('加载记忆列表失败');
    });
    setStatusText(`已切换项目: ${nextProjectId}`);
  };

  const onSelectChapter = (nextChapterId: string) => {
    setChapterId(nextChapterId);
    const selected = chapters.find((item) => item.id === nextChapterId);
    setChapterNoEdit(selected?.chapterNo ?? 1);
    setChapterTitleEdit(selected?.title ?? '');
    loadChapterDetail(nextChapterId).catch(() => {
      setStatusText('加载章节正文失败');
    });
    setStatusText(`已切换章节: ${nextChapterId}`);
  };

  const createProject = async () => {
    setStatusText('创建项目中...');
    const res = await api<{ projectId: string }>('/projects', {
      method: 'POST',
      body: JSON.stringify({
        title: projectTitle,
        genre: '悬疑',
        language: 'zh-CN',
        user: { email: 'demo@clearink.ai', displayName: 'demo' }
      })
    });
    setProjectId(res.data.projectId);
    setProjectRename(projectTitle);
    await loadProjects();
    await loadChapters(res.data.projectId);
    setStatusText(`项目已创建: ${res.data.projectId}`);
  };

  const renameProject = async () => {
    if (!projectId || !projectRename.trim()) return;
    setStatusText('更新项目名称中...');
    await api(`/projects/${projectId}`, {
      method: 'PATCH',
      body: JSON.stringify({ title: projectRename.trim() })
    });
    await loadProjects();
    setStatusText('项目名称已更新');
  };

  const deleteProject = async () => {
    if (!projectId) return;
    const confirmed = window.confirm('删除项目会同时删除章节、记忆、生成任务等数据，确认继续吗？');
    if (!confirmed) return;

    try {
      setStatusText('删除项目中...');
      const deletingId = projectId;
      await api(`/projects/${deletingId}`, {
        method: 'DELETE'
      });

      const projectRes = await api<Project[]>('/projects');
      const list = projectRes.data ?? [];
      setProjects(list);

      if (list.length > 0) {
        const next = list[0];
        setProjectId(next.id);
        setProjectRename(next.title);
        await loadChapters(next.id);
      } else {
        setProjectId('');
        setProjectRename('');
        setChapters([]);
        setChapterId('');
      }

      setResult(null);
      setJobId('');
      setStatusText(`项目已删除: ${deletingId}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : '删除项目失败';
      setStatusText(`删除项目失败: ${message}`);
    }
  };

  const createChapter = async () => {
    if (!projectId) return;
    setStatusText('创建章节中...');
    const res = await api<{ chapterId: string }>(`/projects/${projectId}/chapters`, {
      method: 'POST',
      body: JSON.stringify({ chapterNo, title: `第${chapterNo}章` })
    });
    setChapterId(res.data.chapterId);
    setChapterNo((n) => n + 1);
    await loadChapters(projectId, res.data.chapterId);
    setStatusText(`章节已创建: ${res.data.chapterId}`);
  };

  const updateChapter = async () => {
    if (!chapterId) return;
    setStatusText('更新章节中...');
    await api(`/chapters/${chapterId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        chapterNo: chapterNoEdit,
        title: chapterTitleEdit
      })
    });
    await loadChapters(projectId);
    setStatusText('章节信息已更新');
  };

  const deleteChapter = async () => {
    if (!chapterId) return;
    const confirmed = window.confirm('确认删除当前章节及其版本与相关生成任务吗？');
    if (!confirmed) return;

    const deletingId = chapterId;
    setStatusText('删除章节中...');
    await api(`/chapters/${deletingId}`, {
      method: 'DELETE'
    });
    setChapterId('');
    setChapterContentEdit('');
    setChapterVersionId('');
    await loadChapters(projectId);
    setResult(null);
    setJobId('');
    setStatusText(`章节已删除: ${deletingId}`);
  };

  const createMemory = async () => {
    if (!projectId) return;
    setStatusText('写入记忆中...');
    await api(`/projects/${projectId}/memory`, {
      method: 'POST',
      body: JSON.stringify({
        name: memoryName,
        content: memoryContent
      })
    });
    await loadMemoryItems(projectId);
    setStatusText('记忆已写入');
  };

  const onSelectMemory = (memoryId: string) => {
    setSelectedMemoryId(memoryId);
    const selected = memoryItems.find((item) => item.id === memoryId);
    if (!selected) return;
    setMemoryName(selected.name);
    setMemoryContent(selected.content);
  };

  const updateMemory = async () => {
    if (!projectId || !selectedMemoryId) return;
    setStatusText('更新记忆中...');
    await api(`/projects/${projectId}/memory/${selectedMemoryId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        name: memoryName,
        content: memoryContent
      })
    });
    await loadMemoryItems(projectId);
    setStatusText('记忆已更新');
  };

  const deleteMemory = async () => {
    if (!projectId || !selectedMemoryId) return;
    const confirmed = window.confirm('确认删除当前记忆项吗？');
    if (!confirmed) return;
    setStatusText('删除记忆中...');
    await api(`/projects/${projectId}/memory/${selectedMemoryId}`, {
      method: 'DELETE'
    });
    await loadMemoryItems(projectId);
    setStatusText('记忆已删除');
  };

  const createSkill = async () => {
    if (!skillNameInput.trim()) {
      setStatusText('Skill 名称不能为空');
      return;
    }

    const skill = await api<{ skillId: string }>('/skills', {
      method: 'POST',
      body: JSON.stringify({
        name: skillNameInput.trim(),
        scope: 'project',
        description: '以短句推进冲突'
      })
    });

    const version = await api<{ skillVersionId: string }>(`/skills/${skill.data.skillId}/versions`, {
      method: 'POST',
      body: JSON.stringify({
        versionNo: 1,
        triggerRules: 'rewrite or chapter generation',
        writingRules: skillRules,
        compatibility: 'priority first'
      })
    });

    await loadSkills();
    setSkillNameInput('');
    setStatusText(`Skill 已全局创建: ${skill.data.skillId}`);
  };

  const updateSkill = async () => {
    if (!selectedSkillId || !skillNameEdit.trim()) return;
    setStatusText('更新 Skill 名称中...');
    await api(`/skills/${selectedSkillId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        name: skillNameEdit.trim()
      })
    });
    await loadSkills();
    setStatusText('Skill 名称已更新');
  };

  const deleteSkill = async () => {
    if (!selectedSkillId) return;
    const selected = skills.find((item) => item.id === selectedSkillId);
    const confirmed = window.confirm(`确认删除 Skill「${selected?.name ?? selectedSkillId}」吗？`);
    if (!confirmed) return;

    setStatusText('删除 Skill 中...');
    await api(`/skills/${selectedSkillId}`, {
      method: 'DELETE'
    });
    setSelectedSkillId('');
    await loadSkills();
    setStatusText('Skill 已删除');
  };

  const runGeneration = async () => {
    if (!projectId) return;
    try {
      setResult(null);
      setStatusText('生成任务执行中...');
      const create = await api<{ jobId: string; status: string }>('/generation/jobs', {
        method: 'POST',
        headers: { 'Idempotency-Key': `job-${Date.now()}` },
        body: JSON.stringify({
          projectId,
          chapterId: chapterId || undefined,
          jobType: 'rewrite',
          instruction,
          constraints: { targetWords: 1200, style: '冷峻悬疑' },
          enabledSkillIds: selectedGenerationSkillIds
        })
      });
      setJobId(create.data.jobId);

      // Some providers may finish with slight delay, so retry result fetch briefly.
      let lastError = '';
      for (let i = 0; i < 20; i += 1) {
        try {
          const resultRes = await api<JobResult>(`/generation/jobs/${create.data.jobId}/result`);
          setResult(resultRes.data);
          setChapterContentEdit(resultRes.data.version.content);
          setChapterVersionId(resultRes.data.version.id);
          setStatusText('生成完成');
          return;
        } catch (error) {
          const message = error instanceof Error ? error.message : 'result fetch failed';
          lastError = message;
          if (!message.includes('result not ready')) {
            throw error;
          }
          await new Promise((resolve) => setTimeout(resolve, 500));
        }
      }

      setStatusText(`生成任务未完成: ${lastError || 'result not ready'}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : '生成失败';
      setStatusText(`生成失败: ${message}`);
    }
  };

  const exportCurrentChapter = async () => {
    if (!projectId || !chapterId) {
      setStatusText('请先选择项目和章节再导出');
      return;
    }

    try {
      let content = chapterContentEdit;
      if (!content.trim()) {
        const res = await api<ChapterDetail>(`/chapters/${chapterId}`);
        content = res.data.versions?.[0]?.content ?? '';
      }

      if (!content.trim()) {
        setStatusText('当前章节暂无可导出的正文');
        return;
      }

      const chapter = chapters.find((item) => item.id === chapterId);
      const chapterNoText = chapter?.chapterNo ?? chapterNoEdit;
      const chapterTitleText = chapter?.title?.trim() || '未命名章节';
      const projectTitleText = currentProject?.title?.trim() || '未命名项目';
      const fileName = sanitizeFileName(`${projectTitleText}-第${chapterNoText}章-${chapterTitleText}.txt`);

      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setStatusText(`已导出: ${fileName}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : '导出失败';
      setStatusText(`导出失败: ${message}`);
    }
  };

  const saveArticle = async () => {
    if (!chapterId) {
      setStatusText('请先选择章节');
      return;
    }
    if (!chapterContentEdit.trim()) {
      setStatusText('正文不能为空');
      return;
    }

    try {
      setSavingArticle(true);
      setStatusText('保存正文中...');

      if (chapterVersionId) {
        const response = await api<ChapterVersion>(`/versions/${chapterVersionId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            content: chapterContentEdit,
            changeNote: 'chapter manual edit'
          })
        });
        setChapterContentEdit(response.data.content);
        setResult((current) =>
          current && current.version.id === response.data.id
            ? {
                ...current,
                version: {
                  ...current.version,
                  content: response.data.content,
                  modelName: response.data.modelName ?? current.version.modelName
                }
              }
            : current
        );
      } else {
        const created = await api<{ versionId: string }>(`/chapters/${chapterId}/versions`, {
          method: 'POST',
          body: JSON.stringify({
            content: chapterContentEdit,
            changeNote: 'chapter first manual content'
          })
        });
        setChapterVersionId(created.data.versionId);
      }

      await loadChapters(projectId, chapterId);
      setStatusText('正文已保存');
    } catch (error) {
      const message = error instanceof Error ? error.message : '保存失败';
      setStatusText(`保存失败: ${message}`);
    } finally {
      setSavingArticle(false);
    }
  };

  const clearMemory = async () => {
    if (!projectId) return;
    const confirmed = window.confirm('确认清空当前项目的全部记忆吗？');
    if (!confirmed) return;
    setStatusText('清空记忆中...');
    await api(`/projects/${projectId}/memory`, {
      method: 'DELETE'
    });
    await loadMemoryItems(projectId);
    setStatusText('项目记忆已清空');
  };

  const refreshCurrentProjectContext = async () => {
    setStatusText('刷新中...');
    try {
      await loadProjects();
      if (projectId) {
        await loadChapters(projectId);
        await loadMemoryItems(projectId);
      }
      setStatusText('已同步最新项目数据');
    } catch {
      setStatusText('刷新失败');
    }
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand-block">
            <div className="brand-mark">C</div>
            <div>
              <div className="brand-name">ClearInk</div>
              <div className="brand-subtitle">叙事生产工作台</div>
            </div>
          </div>
          <nav className="topbar-meta" aria-label="workbench summary">
            <div className="topbar-project-picker">
              <span className="topbar-project-label">当前项目</span>
              <select className="topbar-project-select" value={projectId} onChange={(e) => onSelectProject(e.target.value)} disabled={projects.length === 0}>
                <option value="">请选择项目</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>{project.title}</option>
                ))}
              </select>
              <button className="pill pill-light" onClick={refreshCurrentProjectContext}>同步刷新</button>
            </div>
            <button className={`pill ${activePage === 'project' ? 'pill-success' : 'pill-light'}`} onClick={() => setActivePage('project')}>
              工作流
            </button>
            <button className={`pill ${activePage === 'memory' ? 'pill-success' : 'pill-light'}`} onClick={() => setActivePage('memory')}>
              记忆库
            </button>
            <button className={`pill ${activePage === 'skill' ? 'pill-success' : 'pill-light'}`} onClick={() => setActivePage('skill')}>
              技能策略
            </button>
            <button className="pill pill-success" onClick={exportCurrentChapter}>
              导出
            </button>
            <span className={`pill ${statusText.includes('失败') ? 'pill-danger' : 'pill-light'}`}>{statusText}</span>
          </nav>
        </div>
      </header>

      <main className="workspace-main">
        {activePage === 'project' ? (
          <>
            <section className="scene scene-dark hero">
              <div className="scene-inner hero-layout">
                <div className="hero-copy">
                  <p className="eyebrow">Creative Pipeline</p>
                  <h1>Vibe Writing——  叙事创作新范式。</h1>
                  <p className="hero-text">
                    以情绪与节奏引导叙事创作，在沉浸中建立结构，在流动中完成表达。
                  </p>
                  <div className="hero-actions">
                    <button className="button primary" onClick={runGeneration} disabled={!ready}>
                      立即生成
                    </button>
                    <button className="button outline outline-dark" onClick={saveArticle} disabled={savingArticle || !chapterId}>
                      {savingArticle ? '保存中...' : '保存正文'}
                    </button>
                    <button className="button ghost ghost-dark" onClick={exportCurrentChapter} disabled={!chapterId}>
                      导出章节
                    </button>
                  </div>
                </div>
                <div className="hero-panel">
                  <div className="hero-panel-row">
                    <span className="hero-panel-label">当前项目</span>
                    <strong>{currentProject?.title || '未选择项目'}</strong>
                  </div>
                  <div className="hero-panel-row">
                    <span className="hero-panel-label">当前章节</span>
                    <strong>{currentChapter ? `第${currentChapter.chapterNo}章` : '未选择章节'}</strong>
                  </div>
                  <div className="hero-panel-row">
                    <span className="hero-panel-label">启用 Skill</span>
                    <strong>{selectedGenerationSkillIds.length} 个</strong>
                  </div>
                  <div className="hero-panel-row">
                    <span className="hero-panel-label">最近任务</span>
                    <strong>{jobId || '尚未发起'}</strong>
                  </div>
                </div>
              </div>
            </section>

            <section className="scene scene-light">
            <div className="scene-inner vertical-flow">
              <div className="section-heading">
                <p className="eyebrow eyebrow-light">Workspace</p>
                <h2>创作工作区</h2>
                <p>这里是你的叙事领地——没有干扰，只有从你指尖流淌出的、正在生长的世界。</p>
              </div>

              <div className="panel-grid panel-stack">
                <article className="panel-card">
                  <div className="panel-card-head">
                    <h3>1. 项目设置</h3>
                    <span className="chip">{projects.length} 个项目</span>
                  </div>
                  <div className="button-row actions-top">
                    <button className="button primary" onClick={createProject}>创建项目</button>
                    <button className="button ghost" onClick={loadProjects}>刷新列表</button>
                    <button className="button danger" onClick={deleteProject} disabled={!ready}>删除项目</button>
                  </div>
                  <div className="field-row">
                    <div className="field-stack">
                      <label className="field-label">新项目名称</label>
                      <input className="control" value={projectTitle} onChange={(e) => setProjectTitle(e.target.value)} placeholder="例如：极昼疑案" />
                    </div>
                    <div className="field-stack">
                      <label className="field-label">已创建项目</label>
                      <select className="control" value={projectId} onChange={(e) => onSelectProject(e.target.value)} disabled={projects.length === 0}>
                        <option value="">请选择项目</option>
                        {projects.map((project) => (
                          <option key={project.id} value={project.id}>{project.title}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="field-row">
                    <div className="field-stack">
                      <label className="field-label">项目名称重命名</label>
                      <input className="control" value={projectRename} onChange={(e) => setProjectRename(e.target.value)} disabled={!ready} />
                    </div>
                  </div>
                  <div className="button-row">
                    <button className="button outline" onClick={renameProject} disabled={!ready || !projectRename.trim()}>保存项目名称</button>
                  </div>
                </article>

                <article className="panel-card panel-card-dark">
                  <div className="panel-card-head">
                    <h3>2. 章节设置</h3>
                    <span className="chip chip-dark">{chapters.length} 个章节</span>
                  </div>
                  <div className="button-row actions-top">
                    <button className="button primary" onClick={createChapter} disabled={!ready}>创建章节</button>
                    <button className="button ghost ghost-dark" onClick={() => loadChapters().catch(() => setStatusText('加载章节列表失败'))} disabled={!ready}>刷新章节</button>
                    <button className="button danger" onClick={deleteChapter} disabled={!chapterId}>删除章节</button>
                  </div>
                  <div className="field-row">
                    <div className="field-stack">
                      <label className="field-label field-label-dark">章节选择</label>
                      <select className="control control-dark" value={chapterId} onChange={(e) => onSelectChapter(e.target.value)} disabled={!ready || chapters.length === 0}>
                        <option value="">请选择章节</option>
                        {chapters.map((chapter) => (
                          <option key={chapter.id} value={chapter.id}>第{chapter.chapterNo}章 {chapter.title ?? ''}</option>
                        ))}
                      </select>
                    </div>
                    <div className="field-stack">
                      <label className="field-label field-label-dark">章节标题</label>
                      <input className="control control-dark" value={chapterTitleEdit} onChange={(e) => setChapterTitleEdit(e.target.value)} disabled={!chapterId} />
                    </div>
                  </div>
                  <div className="field-row">
                    <div className="field-stack">
                      <label className="field-label field-label-dark">章节号</label>
                      <input className="control control-dark" type="number" min={1} value={chapterNoEdit} onChange={(e) => setChapterNoEdit(Math.max(1, Number(e.target.value || 1)))} disabled={!chapterId} />
                    </div>
                  </div>
                  <div className="button-row">
                    <button className="button outline outline-dark" onClick={updateChapter} disabled={!chapterId}>保存章节信息</button>
                    <button className="button ghost ghost-dark" onClick={exportCurrentChapter} disabled={!chapterId}>导出当前章节</button>
                  </div>
                </article>
              </div>

              <div className="panel-grid panel-stack">
                <article className="panel-card">
                  <div className="panel-card-head">
                    <h3>3. 生成配置</h3>
                    <span className="chip">jobId: {jobId || '-'}</span>
                  </div>
                  <div className="button-row actions-top">
                    <button className="button primary" onClick={runGeneration} disabled={!ready}>发起生成</button>
                    <button className="button ghost" onClick={selectAllGenerationSkills} disabled={skills.length === 0}>
                      全选 Skill
                    </button>
                    <button className="button outline" onClick={clearGenerationSkills} disabled={selectedGenerationSkillIds.length === 0}>
                      清空 Skill
                    </button>
                  </div>
                  <div className="field-stack">
                    <label className="field-label">Skill 选择（可选 0/1/多个）</label>
                    <div className="skill-multi-select">
                      {skills.length === 0 ? (
                        <div className="meta-item">暂无 Skill，可直接无 Skill 生成。</div>
                      ) : (
                        skills.map((skill) => (
                          <label key={skill.id} className="skill-check-item">
                            <input
                              type="checkbox"
                              checked={selectedGenerationSkillIds.includes(skill.id)}
                              onChange={() => toggleGenerationSkill(skill.id)}
                            />
                            <span>{skill.name}</span>
                          </label>
                        ))
                      )}
                    </div>
                    <div className="meta-item">
                      <span>已选 Skill</span>
                      <strong>{selectedGenerationSkillIds.length} 个</strong>
                      <span>{selectedSkillNames.join(' / ') || '未选择'}</span>
                    </div>
                  </div>
                  <div className="field-stack">
                    <label className="field-label">生成指令</label>
                    <textarea className="control control-textarea" value={instruction} onChange={(e) => setInstruction(e.target.value)} rows={5} />
                  </div>
                </article>

                <article className="panel-card panel-card-result panel-card-dark single-editor-card">
                  <div className="panel-card-head">
                    <h3>4. 正文编辑器</h3>
                    <span className="chip chip-dark">versionId: {chapterVersionId || '-'}</span>
                  </div>
                  <div className="result-editor-wrap single-editor-wrap">
                    <textarea
                      className="control control-dark control-textarea result-editor single-editor"
                      value={chapterContentEdit}
                      onChange={(e) => setChapterContentEdit(e.target.value)}
                      rows={22}
                      placeholder={chapterId ? '在这里编辑当前章节正文，建议每段保留冲突与推进。' : '请先选择章节'}
                      disabled={!chapterId}
                    />
                  </div>
                  <div className="button-row result-actions">
                    <button className="button primary" onClick={saveArticle} disabled={savingArticle || !chapterId}>
                      {savingArticle ? '保存中...' : '保存正文'}
                    </button>
                    <button className="button outline outline-dark" onClick={exportCurrentChapter} disabled={!chapterId}>导出章节</button>
                  </div>
                  {result ? (
                    <div className="meta-list meta-list-dark">
                      <div>
                        <span>一致性得分</span>
                        <strong>{result.consistency.score}</strong>
                      </div>
                      <div>
                        <span>估算 Tokens</span>
                        <strong>{result.costSummary.estimatedTokens}</strong>
                      </div>
                    </div>
                  ) : null}
                </article>
              </div>
            </div>
            </section>
          </>
        ) : null}

        {activePage === 'memory' ? (
          <section className="scene scene-dark">
            <div className="scene-inner">
              <div className="section-heading section-heading-dark">
                <p className="eyebrow">Memory</p>
                <h2>长期记忆管理</h2>
                <p>记忆是故事的底色——在这里，你为角色保管他们自己都尚未想起的过往。</p>
              </div>
              <div className="meta-grid meta-grid-dark memory-overview">
                <div className="meta-item meta-item-dark">
                  <span>记忆总数</span>
                  <strong>{memoryItems.length}</strong>
                </div>
                <div className="meta-item meta-item-dark">
                  <span>当前项目</span>
                  <strong>{currentProject?.title || '未选择项目'}</strong>
                </div>
              </div>
              <div className="panel-grid panel-stack">
                <article className="panel-card panel-card-dark">
                  <div className="field-stack">
                    <label className="field-label field-label-dark">记忆列表</label>
                    <select
                      className="control control-dark"
                      value={selectedMemoryId}
                      onChange={(e) => onSelectMemory(e.target.value)}
                      disabled={!ready || memoryItems.length === 0}
                    >
                      <option value="">请选择记忆项</option>
                      {memoryItems.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="button-row">
                    <button className="button ghost ghost-dark" onClick={() => loadMemoryItems().catch(() => setStatusText('加载记忆列表失败'))} disabled={!ready}>
                      刷新列表
                    </button>
                    <button className="button danger" onClick={deleteMemory} disabled={!ready || !selectedMemoryId}>
                      删除当前
                    </button>
                    <button className="button outline outline-dark" onClick={clearMemory} disabled={!ready}>
                      清空全部
                    </button>
                  </div>
                </article>

                <article className="panel-card panel-card-dark">
                  <div className="field-stack">
                    <label className="field-label field-label-dark">记忆名称</label>
                    <input className="control control-dark" value={memoryName} onChange={(e) => setMemoryName(e.target.value)} placeholder="例如：主角誓言" />
                  </div>
                  <div className="field-stack">
                    <label className="field-label field-label-dark">记忆内容</label>
                    <textarea className="control control-dark control-textarea" value={memoryContent} onChange={(e) => setMemoryContent(e.target.value)} rows={8} />
                  </div>
                  <div className="button-row">
                    <button className="button primary" onClick={createMemory} disabled={!ready || !memoryName.trim() || !memoryContent.trim()}>新增记忆</button>
                    <button className="button outline outline-dark" onClick={updateMemory} disabled={!ready || !selectedMemoryId || !memoryName.trim() || !memoryContent.trim()}>
                      更新当前
                    </button>
                  </div>
                </article>
              </div>
            </div>
          </section>
        ) : null}

        {activePage === 'skill' ? (
          <section className="scene scene-light">
            <div className="scene-inner">
              <div className="section-heading">
                <p className="eyebrow eyebrow-light">Skill</p>
                <h2>Skill 策略管理</h2>
                <p>Skill 为全局资产，不绑定单一项目。创建后可在任意项目生成时勾选启用。</p>
              </div>
              <div className="meta-grid skill-overview">
                <div className="meta-item">
                  <span>Skill 总数</span>
                  <strong>{skills.length}</strong>
                </div>
                <div className="meta-item">
                  <span>当前 Skill</span>
                  <strong>{currentSkill?.name || '未选择 Skill'}</strong>
                </div>
              </div>
              <div className="panel-grid panel-stack">
                <article className="panel-card panel-card-soft">
                  <div className="field-stack">
                    <label className="field-label">选择 Skill</label>
                    <select className="control" value={selectedSkillId} onChange={(e) => onSelectSkill(e.target.value)} disabled={skills.length === 0}>
                      <option value="">请选择 Skill</option>
                      {skills.map((skill) => (
                        <option key={skill.id} value={skill.id}>{skill.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="field-stack">
                    <label className="field-label">Skill 名称</label>
                    <input className="control" value={skillNameEdit} onChange={(e) => setSkillNameEdit(e.target.value)} placeholder="Skill 名称" disabled={!selectedSkillId} />
                  </div>
                  <div className="button-row">
                    <button className="button outline" onClick={updateSkill} disabled={!selectedSkillId || !skillNameEdit.trim()}>修改名称</button>
                    <button className="button ghost" onClick={loadSkills}>刷新列表</button>
                    <button className="button danger" onClick={deleteSkill} disabled={!selectedSkillId}>删除 Skill</button>
                  </div>
                </article>

                <article className="panel-card">
                  <div className="field-stack">
                    <label className="field-label">新 Skill 名称</label>
                    <input className="control" value={skillNameInput} onChange={(e) => setSkillNameInput(e.target.value)} placeholder="例如：冷峻悬疑推进" />
                  </div>
                  <div className="field-stack">
                    <label className="field-label">Skill 规则</label>
                    <textarea className="control control-textarea" value={skillRules} onChange={(e) => setSkillRules(e.target.value)} rows={8} />
                  </div>
                  <div className="button-row">
                    <button className="button primary" onClick={createSkill} disabled={!skillNameInput.trim()}>创建全局 Skill</button>
                  </div>
                </article>
              </div>
            </div>
          </section>
        ) : null}
      </main>
    </div>
  );
}
