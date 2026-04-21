# 小说自动生成器需求文档（PRD 草案）

## 1. 项目背景
构建一个面向创作者的小说自动生成平台。用户输入人设、情节、世界观与语言风格等要求，系统调用大模型生成章节内容，并支持多轮改稿。系统需支持可复用的写作技能文档（skill）与长流程记忆管理（含压缩机制），以提升生成一致性、可控性与可编辑性。

## 2. 目标与非目标
### 2.1 目标
1. 用户可通过结构化输入快速生成小说大纲、分章与正文。
2. 用户可保存并复用特定写法（skill），如叙事视角、句式偏好、节奏模板。
3. 支持章节级反复修改，并保持人物设定与剧情连续性。
4. 通过记忆压缩机制，在长对话/长篇创作中控制成本与上下文长度。
5. 提供可观测、可追踪的生成与改稿流程。

### 2.2 非目标（首版）
1. 不做完整出版排版系统（仅导出基础格式）。
2. 不做完整社交社区（仅保留基础分享能力可选）。
3. 不承诺替代人工编辑，只提供高效草稿与改稿辅助。

## 3. 典型用户与场景
### 3.1 用户角色
1. 网文作者：快速出稿、追更、按读者反馈改稿。
2. 编剧/内容策划：批量尝试题材与人物组合。
3. 个人创作爱好者：探索风格与故事灵感。

### 3.2 核心场景
1. 从一句创意生成完整大纲。
2. 从角色卡 + 世界观生成首章。
3. 指定“保持人设不崩”的前提下重写某章节。
4. 将某位作者风格模板应用到新故事。
5. 生成后按“更紧凑/更抒情/更口语化”进行二次改写。

## 4. 功能需求
### 4.1 输入与创作配置
1. 支持基础输入：题材、时代、世界观、主角/配角设定、冲突核心、结局倾向。
2. 支持高级输入：叙事视角（第一/第三人称）、时态、文风标签、禁用词/禁写方向。
3. 支持约束条件：章节字数、节奏目标、敏感内容策略、语言（简中/繁中/英文）。
4. 提供输入模板：恋爱、悬疑、科幻、历史、奇幻等。

### 4.2 生成能力
1. 多阶段生成：创意 -> 大纲 -> 分章 -> 正文 -> 润色。
2. 提供可选策略：一次成文、分段续写、先提纲后展开。
3. 支持“仅改局部”模式：固定上下文，仅重写选中段落。
4. 支持“剧情校验”模式：输出改动说明与一致性风险提示。

### 4.3 Skill 文档系统（你提到的重点）
1. Skill 作为可复用写法资产，至少包含：
   - skill 名称与用途描述
   - 触发条件（何时应用）
   - 写作规则（语气、节奏、句法、叙事限制）
   - 示例片段（正例/反例）
   - 兼容性与冲突规则（和其他 skill 的优先级）
2. 支持 skill 的启用/禁用/排序（决定 prompt 注入顺序）。
3. 支持“项目级 skill”与“个人级 skill”。
4. 支持 skill 版本管理（v1, v2...）与回滚。
5. 提供 skill 调试视图：展示最终注入模型的规则摘要。

### 4.4 记忆系统与压缩机制（你提到的重点）
1. 记忆分层：
   - 短期记忆：当前对话上下文、当前章改稿指令
   - 中期记忆：角色状态、近期剧情事件、伏笔列表
   - 长期记忆：世界观设定集、已确认文风偏好、术语表
2. 记忆存储类型：
   - 结构化记忆（JSON）：角色卡、关系图、时间线
   - 语义记忆（向量检索）：历史章节片段、设定说明
   - 摘要记忆：阶段性自动总结
3. 压缩策略：
   - 触发条件：token 超阈值、对话轮次超阈值、章节切换
   - 压缩方式：抽取式总结 + 关键事实保留 + 可追溯引用
   - 质量保障：压缩前后关键事实一致性校验
4. 记忆治理：
   - 冲突检测（同一角色设定冲突）
   - 冗余清理（低价值记忆衰减）
   - 人工锁定（关键设定不可被自动覆盖）

### 4.5 改稿与版本管理
1. 每次生成/改稿自动形成版本快照。
2. 支持章节级 diff（新增/删除/改写高亮）。
3. 支持回退到任意版本并继续分叉创作。
4. 改稿指令支持：扩写、缩写、改口吻、改节奏、改逻辑。
5. 提供“改稿理由”字段，便于复盘与训练偏好。

### 4.6 审核与合规
1. 违规内容检测：暴力、仇恨、色情等策略化拦截。
2. 版权风险控制：
   - 禁止要求模型直接复刻特定在世作者原文风格
   - 输出相似度告警（与外部语料比对，作为可选企业能力）
3. 敏感主题分级输出策略（重写、打码、拒绝）。

### 4.7 导出与集成
1. 导出格式：Markdown、TXT、DOCX（首版至少 Markdown/TXT）。
2. API 能力：生成、改稿、版本查询、skill 管理、记忆管理。
3. 预留插件接口：编辑器（VS Code/网页编辑器）与第三方创作平台。

## 5. 非功能需求
### 5.1 性能
1. 首字返回时间（TTFT）目标：<= 4 秒（P50）。
2. 2000 字章节生成完成时间：<= 25 秒（P50，视模型而定）。
3. 改稿请求平均耗时低于全量重写 40%。

### 5.2 可用性
1. 可用性目标：99.9%（月度）。
2. 失败自动重试：模型超时、网络抖动、限流。
3. 降级机制：主模型不可用时切换备用模型。

### 5.3 安全与隐私
1. 用户内容默认私有，传输与存储加密。
2. 支持数据保留策略与一键删除。
3. 记录操作审计日志（谁在何时改了什么）。

### 5.4 成本控制
1. 按请求记录 token 消耗与费用估算。
2. 提供预算阈值与超额告警。
3. 对长篇创作启用自动压缩和分段生成以控费。

## 6. 建议补充的关键需求（你还没提但很重要）
1. 一致性引擎：自动检测人设崩坏、时间线矛盾、设定冲突。
2. 评测体系：建立“可读性、连贯性、设定一致性、风格匹配度”自动评分。
3. Prompt 可观测性：保留每次请求的 prompt 组装快照，便于排查。
4. A/B 实验：不同模型、不同 skill 组合的效果对比。
5. 多模型路由：按任务类型选择模型（大纲/正文/润色可分模型）。
6. 人在回路（HITL）：关键章节发布前要求人工确认。
7. 灾备与备份：版本库和记忆库需定期备份，可恢复。
8. 权限系统：个人项目、团队项目、只读协作者等角色权限。
9. 多租户隔离（若 ToB）：租户数据、配额与审计分离。
10. 国际化：后续支持多语言创作与翻译改写。

## 7. 技术方案建议（高层）
### 7.1 服务分层
1. 前端：创作工作台（输入配置、编辑器、版本对比、skill 面板）。
2. 编排层：Prompt Builder、Skill Injector、Memory Manager、Model Router。
3. 模型层：LLM Provider 抽象（主备模型、任务路由）。
4. 数据层：
   - 关系库：项目、章节、版本、用户配置
   - 对象存储：长文本内容
   - 向量库：语义检索
   - 缓存：热上下文与会话状态

### 7.2 核心流程
1. 用户提交请求。
2. 系统检索相关记忆并执行压缩策略。
3. 按启用 skill 组装 prompt。
4. 模型生成并进行一致性/合规后处理。
5. 保存版本快照、记忆更新、返回结果。

## 8. 数据结构（建议）
1. CharacterProfile：姓名、身份、性格、动机、禁忌、关系。
2. StoryBible：世界观设定、术语、规则、时间线。
3. ChapterDraft：章节文本、状态、关联事件、版本链。
4. SkillSpec：规则、示例、优先级、版本、作用域。
5. MemoryItem：类型、来源、置信度、过期策略、锁定标记。

## 9. 验收标准（MVP）
1. 能从结构化输入生成可读大纲和至少 3 章正文。
2. 支持至少 10 个可配置 skill，并可组合应用。
3. 长会话下触发记忆压缩后，关键设定一致性准确率 >= 95%。
4. 章节改稿支持版本对比与回滚。
5. 有基础安全策略与审计日志。

## 10. 里程碑建议
1. M1（2-3 周）：MVP 流程打通（输入、生成、改稿、版本）。
2. M2（2 周）：skill 系统 + 基础记忆层（短期/中期）。
3. M3（2 周）：记忆压缩 + 一致性校验 + 成本看板。
4. M4（2 周）：合规、监控、A/B 实验与 API 完善。

## 11. 风险与应对
1. 风险：长篇一致性下降。
   - 应对：事件时间线强约束 + 压缩后事实校验。
2. 风险：成本不可控。
   - 应对：模型路由、分段生成、预算上限。
3. 风险：输出质量波动。
   - 应对：自动评测 + 规则后处理 + 人工审核。

## 12. 待你确认的问题
1. 目标用户优先级：网文作者、编剧团队、还是泛创作者？
2. 首版是否需要团队协作与权限管理？
3. 对外 API 是否首版开放，还是先做纯应用内闭环？
4. 模型供应商是否有既定选择（如 OpenAI/Azure OpenAI/其他）？
5. 是否需要“学习用户历史文风”的个性化功能（涉及隐私和合规）？

## 13. 系统架构图
### 13.1 总体架构图（Mermaid）
```mermaid
flowchart LR
    U[用户 Web/编辑器插件] --> G[API Gateway]
    G --> A1[Auth & RBAC]
    G --> A2[Project & Chapter API]
    G --> O[Orchestrator 编排服务]

    O --> P[Prompt Builder]
    O --> S[Skill Engine]
    O --> M[Memory Manager]
    O --> R[Model Router]
    O --> C[Consistency Checker]
    O --> X[Compliance Guard]
    O --> V[Versioning Service]

    M --> DB1[(Memory Store\n结构化库)]
    M --> VS[(Vector DB\n语义检索)]
    M --> CA[(Cache\n会话热数据)]

    P --> DB2[(Template/Prompt 配置库)]
    S --> DB3[(Skill Registry)]
    V --> DB4[(Version Metadata DB)]
    V --> OB[(Object Storage\n正文快照)]

    R --> L1[LLM Provider A]
    R --> L2[LLM Provider B]

    C --> E[(Timeline/Entity Graph)]
    X --> Pol[(Policy Rules)]

    O --> MQ[(Event Bus)]
    MQ --> Obs[Observability\n日志/指标/Trace]
    MQ --> Eval[自动评测服务]
    MQ --> Cost[成本统计服务]
```

### 13.2 生成与改稿时序图（Mermaid）
```mermaid
sequenceDiagram
    participant User as 用户
    participant API as API Gateway
    participant Orc as Orchestrator
    participant Mem as Memory Manager
    participant Skill as Skill Engine
    participant PB as Prompt Builder
    participant Router as Model Router
    participant LLM as LLM
    participant Check as Consistency/Compliance
    participant Ver as Versioning

    User->>API: 提交生成或改稿请求
    API->>Orc: 鉴权后转发
    Orc->>Mem: 拉取相关记忆并判断是否压缩
    Mem-->>Orc: 返回上下文包
    Orc->>Skill: 解析启用 skill 与优先级
    Skill-->>Orc: 返回规则片段
    Orc->>PB: 组装最终 prompt
    PB-->>Orc: prompt
    Orc->>Router: 选择模型并执行
    Router->>LLM: 调用生成
    LLM-->>Router: 生成结果
    Router-->>Orc: 文本输出
    Orc->>Check: 一致性与合规校验
    Check-->>Orc: 校验结果/修订建议
    Orc->>Ver: 保存版本快照和元数据
    Ver-->>API: 返回可回溯版本ID
    API-->>User: 返回正文与变更说明
```

### 13.3 记忆压缩子系统图（Mermaid）
```mermaid
flowchart TB
    I[新一轮请求] --> T{是否触发压缩}
    T -->|否| K[直接检索记忆]
    T -->|是| E1[事实抽取\n角色/事件/设定]
    E1 --> E2[冲突检测\n时间线/人设]
    E2 --> E3[摘要生成\n可追溯引用]
    E3 --> E4[关键事实校验]
    E4 --> S1[写回中长期记忆]
    K --> C[输出上下文包]
    S1 --> C
```

## 14. 模块边界定义
### 14.1 接入层模块
1. API Gateway
   - 职责：统一入口、鉴权、限流、路由。
   - 输入：HTTP/gRPC 请求。
   - 输出：标准化业务请求到编排层。
   - 边界：不承担业务编排与模型调用逻辑。
2. Auth & RBAC
   - 职责：身份认证、权限校验、租户隔离。
   - 边界：不直接读写章节正文。

### 14.2 编排层模块（核心）
1. Orchestrator
   - 职责：驱动全流程，协调记忆、skill、prompt、模型、后处理、落库。
   - 输入：创作请求（生成/改稿/续写）。
   - 输出：结果文本、版本信息、诊断信息。
   - 边界：不实现具体存储细节，不绑定单一模型厂商。
2. Prompt Builder
   - 职责：按模板拼接系统指令、用户需求、记忆片段、skill 规则。
   - 边界：只负责构造 prompt，不负责模型选择。
3. Skill Engine
   - 职责：加载 skill、冲突解决、优先级排序、规则裁剪。
   - 边界：不直接调用 LLM，只输出规则片段和解析结果。
4. Memory Manager
   - 职责：检索、压缩、写回、冲突检测、锁定管理。
   - 边界：不负责章节版本管理。
5. Model Router
   - 职责：按任务类型、成本策略、可用性选择模型。
   - 边界：不处理业务语义，不做最终合规判定。
6. Consistency Checker
   - 职责：人物一致性、时间线一致性、术语一致性检查。
   - 边界：只产出检查结果与建议，不直接改写正文（可配置自动修订）。
7. Compliance Guard
   - 职责：内容安全、版权风险、敏感策略执行。
   - 边界：不参与业务版本落库。
8. Versioning Service
   - 职责：快照保存、diff 计算、回滚与分叉。
   - 边界：不做语义检索。

### 14.3 数据层模块
1. Version Metadata DB（关系库）
   - 存储：项目、章节、版本索引、操作日志。
2. Object Storage
   - 存储：大文本正文、导出文件、历史快照。
3. Memory Store（结构化）
   - 存储：角色卡、关系网、世界观规则、时间线。
4. Vector DB
   - 存储：语义向量、检索索引、相关性分数。
5. Cache
   - 存储：会话热上下文、短期状态、限时锁。

### 14.4 横切模块
1. Observability
   - 职责：日志、指标、链路追踪、告警。
   - 关键指标：TTFT、生成成功率、压缩触发率、设定一致性得分、单请求成本。
2. Cost Service
   - 职责：token 与费用统计、预算阈值告警。
3. Eval Service
   - 职责：离线/在线质量评测与 A/B 结果归档。

### 14.5 模块间契约（建议）
1. Orchestrator <-> Memory Manager
   - 契约：输入 StoryContextQuery，输出 ContextPackage（含来源与置信度）。
2. Orchestrator <-> Skill Engine
   - 契约：输入 EnabledSkillSet，输出 OrderedSkillRules（含冲突决议）。
3. Orchestrator <-> Prompt Builder
   - 契约：输入 PromptMaterial，输出 FinalPrompt（含可观测快照ID）。
4. Orchestrator <-> Model Router
   - 契约：输入 GenerationTask，输出 ModelResult（含模型ID与耗时/token）。
5. Orchestrator <-> Versioning Service
   - 契约：输入 DraftPayload，输出 VersionId 与 DiffSummary。

### 14.6 边界原则（落地约束）
1. 单一职责：每个模块只做一类决策，避免超大服务。
2. 可替换性：模型、向量库、对象存储需通过抽象接口接入。
3. 可追溯性：所有关键决策要有 traceId 和快照。
4. 幂等性：生成与改稿接口支持请求去重与重放保护。
5. 降级优先：任一子系统异常时，优先保证核心生成链路可用。

## 15. 数据库结构设计（建议）
### 15.1 存储选型与分层
1. 关系数据库（推荐 PostgreSQL）
   - 存储强一致业务数据：用户、项目、章节、版本、技能元数据、审计日志。
2. 对象存储（S3/Azure Blob）
   - 存储大文本正文快照、导出文件，数据库仅保存 URI 和哈希。
3. 向量数据库（可选 pgvector / Milvus / Pinecone）
   - 存储记忆片段 embedding，支持语义检索。
4. 缓存（Redis）
   - 存储会话上下文、幂等键、限流计数器、短期锁。

### 15.2 核心 ER 模型（逻辑）
1. 用户与权限：users -> workspaces -> workspace_members
2. 创作资产：projects -> chapters -> chapter_versions
3. 技能体系：skills -> skill_versions -> project_skill_bindings
4. 记忆体系：memory_items -> memory_links（章节/角色关联）
5. 一致性资产：entities（角色/地点/组织）-> timeline_events
6. 可观测与审计：generation_jobs、llm_calls、audit_logs

### 15.3 关系库表结构（字段建议）
1. users
   - id (uuid, pk)
   - email (varchar, unique, not null)
   - display_name (varchar)
   - status (varchar, default 'active')
   - created_at, updated_at (timestamptz)

2. workspaces
   - id (uuid, pk)
   - name (varchar, not null)
   - owner_user_id (uuid, fk -> users.id)
   - plan_tier (varchar)
   - created_at, updated_at

3. workspace_members
   - id (uuid, pk)
   - workspace_id (uuid, fk -> workspaces.id)
   - user_id (uuid, fk -> users.id)
   - role (varchar, not null) // owner/editor/viewer
   - created_at
   - unique(workspace_id, user_id)

4. projects
   - id (uuid, pk)
   - workspace_id (uuid, fk -> workspaces.id)
   - title (varchar, not null)
   - genre (varchar)
   - language (varchar, default 'zh-CN')
   - status (varchar, default 'draft')
   - story_bible_json (jsonb)
   - pinned_facts_json (jsonb)
   - created_by (uuid, fk -> users.id)
   - created_at, updated_at

5. chapters
   - id (uuid, pk)
   - project_id (uuid, fk -> projects.id)
   - chapter_no (int, not null)
   - title (varchar)
   - latest_version_id (uuid, nullable)
   - status (varchar, default 'draft')
   - created_at, updated_at
   - unique(project_id, chapter_no)

6. chapter_versions
   - id (uuid, pk)
   - chapter_id (uuid, fk -> chapters.id)
   - parent_version_id (uuid, fk -> chapter_versions.id, nullable)
   - version_no (int, not null)
   - content_uri (varchar, not null) // 对象存储路径
   - content_sha256 (char(64), not null)
   - word_count (int)
   - change_note (varchar)
   - generation_mode (varchar) // generate/rewrite/expand/shorten
   - model_name (varchar)
   - prompt_snapshot_id (uuid, nullable)
   - created_by (uuid, fk -> users.id)
   - created_at
   - unique(chapter_id, version_no)

7. skills
   - id (uuid, pk)
   - scope (varchar, not null) // personal/project/global
   - owner_user_id (uuid, fk -> users.id, nullable)
   - workspace_id (uuid, fk -> workspaces.id, nullable)
   - name (varchar, not null)
   - description (text)
   - is_active (boolean, default true)
   - created_at, updated_at

8. skill_versions
   - id (uuid, pk)
   - skill_id (uuid, fk -> skills.id)
   - version_no (int, not null)
   - trigger_rules_json (jsonb)
   - writing_rules_md (text)
   - positive_examples_md (text)
   - negative_examples_md (text)
   - compatibility_json (jsonb)
   - created_by (uuid, fk -> users.id)
   - created_at
   - unique(skill_id, version_no)

9. project_skill_bindings
   - id (uuid, pk)
   - project_id (uuid, fk -> projects.id)
   - skill_id (uuid, fk -> skills.id)
   - skill_version_id (uuid, fk -> skill_versions.id)
   - priority (int, not null)
   - enabled (boolean, default true)
   - created_at, updated_at
   - unique(project_id, skill_id)

10. memory_items
   - id (uuid, pk)
   - project_id (uuid, fk -> projects.id)
   - layer (varchar, not null) // short/mid/long
   - memory_type (varchar, not null) // fact/event/style/summary
   - source_type (varchar) // user/llm/system
   - source_ref_id (uuid, nullable) // chapter_version_id等
   - content_text (text, not null)
   - structured_json (jsonb)
   - confidence (numeric(4,3), default 0.800)
   - is_pinned (boolean, default false)
   - expires_at (timestamptz, nullable)
   - created_at, updated_at

11. memory_embeddings
   - id (uuid, pk)
   - memory_item_id (uuid, fk -> memory_items.id, unique)
   - embedding (vector) // 维度随模型配置
   - model_name (varchar)
   - created_at

12. entities
   - id (uuid, pk)
   - project_id (uuid, fk -> projects.id)
   - entity_type (varchar) // character/location/org/item
   - name (varchar, not null)
   - profile_json (jsonb)
   - first_seen_version_id (uuid, fk -> chapter_versions.id)
   - created_at, updated_at
   - unique(project_id, entity_type, name)

13. timeline_events
   - id (uuid, pk)
   - project_id (uuid, fk -> projects.id)
   - chapter_version_id (uuid, fk -> chapter_versions.id)
   - event_time_label (varchar) // 第三天夜晚 / 2210-03-11
   - title (varchar)
   - description (text)
   - participants_json (jsonb)
   - causality_refs_json (jsonb)
   - created_at

14. generation_jobs
   - id (uuid, pk)
   - project_id (uuid, fk -> projects.id)
   - chapter_id (uuid, fk -> chapters.id, nullable)
   - job_type (varchar) // outline/chapter/rewrite/polish
   - status (varchar) // queued/running/succeeded/failed/canceled
   - idempotency_key (varchar, unique)
   - input_snapshot_json (jsonb)
   - output_version_id (uuid, fk -> chapter_versions.id, nullable)
   - error_code (varchar, nullable)
   - error_message (text, nullable)
   - created_at, started_at, finished_at

15. llm_calls
   - id (uuid, pk)
   - generation_job_id (uuid, fk -> generation_jobs.id)
   - provider (varchar)
   - model_name (varchar)
   - prompt_tokens (int)
   - completion_tokens (int)
   - total_tokens (int)
   - latency_ms (int)
   - estimated_cost (numeric(12,6))
   - request_trace_id (varchar)
   - created_at

16. prompt_snapshots
   - id (uuid, pk)
   - project_id (uuid, fk -> projects.id)
   - template_version (varchar)
   - merged_prompt_text (text)
   - material_json (jsonb)
   - redacted (boolean, default true)
   - created_at

17. audit_logs
   - id (uuid, pk)
   - workspace_id (uuid, fk -> workspaces.id)
   - actor_user_id (uuid, fk -> users.id)
   - action (varchar)
   - target_type (varchar)
   - target_id (uuid)
   - payload_json (jsonb)
   - ip (varchar)
   - user_agent (varchar)
   - created_at

### 15.4 索引与约束（必须）
1. chapters(project_id, chapter_no) 唯一索引，保证章节序号唯一。
2. chapter_versions(chapter_id, version_no) 唯一索引，保证版本序列。
3. generation_jobs(idempotency_key) 唯一索引，保证幂等。
4. memory_items(project_id, layer, memory_type, updated_at desc) 复合索引。
5. memory_embeddings(embedding) 向量索引（HNSW/IVFFlat）。
6. entities(project_id, entity_type, name) 唯一索引，防止重复实体。
7. llm_calls(generation_job_id) 普通索引，便于作业追踪。

### 15.5 数据生命周期策略
1. 正文快照永久保留或按项目策略归档到低频存储。
2. 短期记忆默认 7-30 天过期，中长期记忆仅清理低置信冗余项。
3. prompt_snapshots 默认脱敏，按合规要求设置保留天数。
4. audit_logs 至少保留 180 天（企业版可配置更长）。

### 15.6 最小 DDL 示例（PostgreSQL）
```sql
create table projects (
  id uuid primary key,
  workspace_id uuid not null,
  title varchar(256) not null,
  genre varchar(64),
  language varchar(16) not null default 'zh-CN',
  status varchar(32) not null default 'draft',
  story_bible_json jsonb,
  pinned_facts_json jsonb,
  created_by uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table chapters (
  id uuid primary key,
  project_id uuid not null references projects(id),
  chapter_no int not null,
  title varchar(256),
  latest_version_id uuid,
  status varchar(32) not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(project_id, chapter_no)
);

create table chapter_versions (
  id uuid primary key,
  chapter_id uuid not null references chapters(id),
  parent_version_id uuid references chapter_versions(id),
  version_no int not null,
  content_uri varchar(1024) not null,
  content_sha256 char(64) not null,
  word_count int,
  change_note varchar(512),
  generation_mode varchar(32),
  model_name varchar(128),
  prompt_snapshot_id uuid,
  created_by uuid not null,
  created_at timestamptz not null default now(),
  unique(chapter_id, version_no)
);

create table generation_jobs (
  id uuid primary key,
  project_id uuid not null references projects(id),
  chapter_id uuid references chapters(id),
  job_type varchar(32) not null,
  status varchar(32) not null,
  idempotency_key varchar(128) not null unique,
  input_snapshot_json jsonb,
  output_version_id uuid references chapter_versions(id),
  error_code varchar(64),
  error_message text,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz
);
```

## 16. API 设计（REST，v1）
### 16.1 设计原则
1. 资源化路径：以项目、章节、版本、skill、memory 为核心资源。
2. 幂等保证：写接口支持 Idempotency-Key 请求头。
3. 异步优先：长耗时生成走 Job 模式，支持轮询与回调。
4. 可追踪：所有响应返回 traceId。

### 16.2 通用约定
1. Base URL: /api/v1
2. Auth: Bearer Token（JWT/OAuth2）
3. Headers:
   - Authorization: Bearer <token>
   - Idempotency-Key: <uuid or hash>（POST/PATCH 推荐）
   - X-Request-Id: <client-request-id>
4. 分页参数：page, pageSize（默认 1, 20）
5. 时间格式：ISO-8601（UTC）

### 16.3 统一响应结构
```json
{
  "traceId": "trc_01H...",
  "data": {},
  "error": null
}
```

错误结构：
```json
{
  "traceId": "trc_01H...",
  "data": null,
  "error": {
    "code": "MEMORY_CONFLICT",
    "message": "conflict found in character profile",
    "details": {}
  }
}
```

### 16.4 项目与章节 API
1. POST /projects
   - 用途：创建项目。
   - body: { title, genre, language, storyBible }
   - resp: { projectId }

2. GET /projects/{projectId}
   - 用途：查询项目详情与配置。

3. PATCH /projects/{projectId}
   - 用途：更新项目基础信息与 Story Bible。

4. POST /projects/{projectId}/chapters
   - 用途：创建章节草稿。
   - body: { chapterNo, title }
   - resp: { chapterId }

5. GET /projects/{projectId}/chapters
   - 用途：分页查询章节列表。

6. GET /chapters/{chapterId}
   - 用途：查看章节与 latestVersion 摘要。

### 16.5 生成与改稿 API（核心）
1. POST /generation/jobs
   - 用途：发起生成任务（大纲/章节/改稿/润色）。
   - body:
```json
{
  "projectId": "uuid",
  "chapterId": "uuid",
  "jobType": "rewrite",
  "instruction": "保持人设不变，将节奏加快",
  "constraints": { "targetWords": 2200, "style": ["冷峻", "悬疑"] },
  "enabledSkillIds": ["uuid1", "uuid2"],
  "memoryPolicy": { "allowCompression": true, "maxContextTokens": 16000 }
}
```
   - resp: { jobId, status }

2. GET /generation/jobs/{jobId}
   - 用途：查询任务状态与进度。
   - resp: { status, progress, outputVersionId, diagnostics }

3. POST /generation/jobs/{jobId}/cancel
   - 用途：取消运行中的任务。

4. GET /generation/jobs/{jobId}/result
   - 用途：拉取生成结果（文本、校验报告、成本摘要）。

### 16.6 版本管理 API
1. GET /chapters/{chapterId}/versions
   - 用途：获取版本列表。

2. GET /versions/{versionId}
   - 用途：获取指定版本正文与元数据。

3. GET /versions/{versionId}/diff?baseVersionId={base}
   - 用途：计算两个版本差异。

4. POST /chapters/{chapterId}/rollback
   - 用途：回滚到指定版本并创建新分叉。
   - body: { toVersionId, reason }

### 16.7 Skill API
1. POST /skills
   - 用途：创建 skill。
   - body: { name, scope, description }

2. POST /skills/{skillId}/versions
   - 用途：创建 skill 新版本。
   - body: { triggerRules, writingRules, examples, compatibility }

3. GET /skills
   - 用途：查询可用 skill（支持 scope 过滤）。

4. POST /projects/{projectId}/skills:bind
   - 用途：绑定/启用 skill。
   - body: { skillId, skillVersionId, priority, enabled }

5. PATCH /projects/{projectId}/skills:reorder
   - 用途：批量调整优先级。

6. GET /projects/{projectId}/skills/debug-prompt
   - 用途：查看 skill 注入后的规则摘要（脱敏）。

### 16.8 Memory API
1. GET /projects/{projectId}/memory
   - 用途：查询记忆项。
   - query: layer, type, keyword, page, pageSize

2. POST /projects/{projectId}/memory
   - 用途：人工写入关键记忆。
   - body: { layer, type, content, structured, pinned }

3. PATCH /memory/{memoryId}
   - 用途：更新记忆（置信度、过期时间、锁定状态）。

4. POST /projects/{projectId}/memory:compress
   - 用途：手动触发压缩。
   - body: { scope: "chapter|project", keepPinned: true }

5. GET /projects/{projectId}/memory/conflicts
   - 用途：查看冲突项及建议修复。

### 16.9 一致性、合规、观测 API
1. POST /projects/{projectId}/consistency:check
   - 用途：执行人设/时间线一致性检查。

2. POST /projects/{projectId}/compliance:check
   - 用途：执行内容安全与版权风险检查。

3. GET /projects/{projectId}/metrics/cost
   - 用途：查看 token 与费用统计。

4. GET /generation/jobs/{jobId}/llm-calls
   - 用途：查看模型调用明细（调试权限）。

### 16.10 Webhook（可选）
1. 事件类型：job.succeeded, job.failed, version.created, memory.conflict.detected
2. POST 回调体包含：eventId, eventType, timestamp, payload, signature
3. 重试策略：指数退避，最多 10 次

### 16.11 错误码建议
1. AUTH_UNAUTHORIZED (401)
2. AUTH_FORBIDDEN (403)
3. RESOURCE_NOT_FOUND (404)
4. IDEMPOTENCY_CONFLICT (409)
5. MEMORY_CONFLICT (409)
6. POLICY_VIOLATION (422)
7. MODEL_TIMEOUT (504)
8. RATE_LIMITED (429)
9. INTERNAL_ERROR (500)

### 16.12 OpenAPI 落地建议
1. 为 /generation/jobs、/skills、/memory、/versions 优先产出 OpenAPI 3.1。
2. 将 error.code 维护为枚举，配合 SDK 自动生成。
3. 在 schema 中显式标记脱敏字段，避免 prompt 泄漏。

## 17. 工具开发清单（4 周执行版）
### 17.1 目标
1. 建立可观测、可诊断、可回归的创作工程体系。
2. 优先保障“反复改稿”场景下的一致性、可控性和成本。
3. 通过内部工具降低线上故障定位与质量回退风险。

### 17.2 工具总览（优先级）
1. P0：Prompt/Skill 调试台
2. P0：记忆可视化与压缩回放工具
3. P0：一致性检查与修复建议工具
4. P0：版本 Diff 与回滚工具
5. P1：评测与回归测试工具
6. P1：成本与性能观测工具
7. P1：合规审核与人工复核工具
8. P2：数据标注与反馈闭环工具

### 17.3 工具详细清单
#### T1. Prompt/Skill 调试台（P0）
1. 核心功能
   - 展示最终 prompt（脱敏后）与组装来源。
   - 展示 skill 注入顺序、优先级与冲突决议。
   - 支持同一请求多次运行结果对比。
2. 依赖模块
   - Prompt Builder、Skill Engine、prompt_snapshots。
3. 关键接口
   - GET /projects/{projectId}/skills/debug-prompt
   - GET /generation/jobs/{jobId}/llm-calls
4. 验收标准
   - 任意任务可追溯到完整 prompt 快照ID。
   - skill 冲突时可清晰显示“被覆盖规则与原因”。

#### T2. 记忆可视化与压缩回放（P0）
1. 核心功能
   - 分层查看 short/mid/long 记忆。
   - 显示压缩前后差异与关键事实保留率。
   - 支持 pin/unpin、冲突标记、人工修订。
2. 依赖模块
   - Memory Manager、memory_items、memory_embeddings。
3. 关键接口
   - GET /projects/{projectId}/memory
   - POST /projects/{projectId}/memory:compress
   - GET /projects/{projectId}/memory/conflicts
4. 验收标准
   - 压缩任务可回放；可查看“保留/丢弃”依据。
   - 人工 pin 的事实在压缩后 100% 保留。

#### T3. 一致性检查与修复建议（P0）
1. 核心功能
   - 检测人设冲突、时间线冲突、设定冲突。
   - 输出可执行修复建议（定位到版本与段落）。
   - 支持“仅检测”和“自动修复草案”两种模式。
2. 依赖模块
   - Consistency Checker、entities、timeline_events。
3. 关键接口
   - POST /projects/{projectId}/consistency:check
4. 验收标准
   - 检测结果可关联到具体章节版本。
   - 修复建议可一键转为改稿任务输入。

#### T4. 版本 Diff 与回滚（P0）
1. 核心功能
   - 文本级 + 语义级 diff 高亮。
   - 一键回滚并创建新分叉版本。
   - 支持按“改稿理由/模型/时间”筛选版本。
2. 依赖模块
   - Versioning Service、chapter_versions。
3. 关键接口
   - GET /versions/{versionId}/diff?baseVersionId={base}
   - POST /chapters/{chapterId}/rollback
4. 验收标准
   - 版本链完整可追溯，无孤儿节点。
   - 回滚操作全程审计并可撤销。

#### T5. 评测与回归测试（P1）
1. 核心功能
   - 固定基准集回放（题材/风格/长度组合）。
   - 输出一致性、可读性、风格匹配、成本四类评分。
   - 支持模型和 prompt 变更前后对比。
2. 依赖模块
   - Eval Service、generation_jobs、llm_calls。
3. 关键接口
   - POST /eval/runs
   - GET /eval/runs/{runId}
4. 验收标准
   - 每次规则/模型变更自动触发一次回归。
   - 评分下降超阈值自动告警并阻断发布。

#### T6. 成本与性能观测（P1）
1. 核心功能
   - 展示 TTFT、成功率、P95 延迟、token 成本。
   - 按项目/模型/任务类型分维度分析。
   - 预算阈值告警与路由策略建议。
2. 依赖模块
   - Observability、Cost Service、llm_calls。
3. 关键接口
   - GET /projects/{projectId}/metrics/cost
   - GET /metrics/performance
4. 验收标准
   - 能定位到高成本任务与异常模型调用。
   - 告警误报率低于约定阈值（如 < 5%）。

#### T7. 合规审核与人工复核（P1）
1. 核心功能
   - 展示内容安全与版权风险命中详情。
   - 支持人工复核流程（通过/驳回/重写）。
   - 支持敏感类型统计与策略调优。
2. 依赖模块
   - Compliance Guard、audit_logs。
3. 关键接口
   - POST /projects/{projectId}/compliance:check
   - POST /review/tasks
4. 验收标准
   - 所有拦截结果可追溯到规则版本。
   - 人工决策可反哺策略配置。

#### T8. 数据标注与反馈闭环（P2）
1. 核心功能
   - 收集“改稿理由”、用户评分、偏好标签。
   - 形成可用于评测或优化的数据资产。
   - 支持按题材/风格抽样分析。
2. 依赖模块
   - generation_jobs、chapter_versions、audit_logs。
3. 关键接口
   - POST /feedback/items
   - GET /feedback/datasets
4. 验收标准
   - 关键反馈字段完整率 >= 95%。
   - 可一键导出用于离线评测的数据集。

### 17.4 4 周里程碑
1. 第 1 周（P0 基础）
   - 完成 T1、T4 后端接口与最小页面。
   - 打通 prompt 快照、版本 diff、回滚链路。
2. 第 2 周（P0 闭环）
   - 完成 T2、T3 与 T1/T4 联动。
   - 可从一致性问题一键创建改稿任务。
3. 第 3 周（P1 可观测）
   - 完成 T5、T6 MVP。
   - 建立回归任务与成本看板告警。
4. 第 4 周（P1 风险控制）
   - 完成 T7，接入审核流与审计。
   - 联调发布门禁：评测分数/合规状态/成本阈值。

### 17.5 人力配置建议（最小团队）
1. 后端 2 人：编排接口、数据层、任务系统、审计。
2. 前端 1 人：调试台、记忆视图、diff 与看板。
3. 算法/提示工程 1 人：一致性规则、评测指标、skill 体系。
4. QA 1 人（可兼职）：回归用例、发布门禁、稳定性测试。

### 17.6 发布门禁（建议）
1. 功能门禁：P0 四工具必须可用并联通主流程。
2. 质量门禁：关键场景一致性得分不低于基线。
3. 性能门禁：TTFT 与 P95 延迟满足目标。
4. 成本门禁：单千字成本波动不超过阈值。
5. 合规门禁：高风险内容漏检率低于约定阈值。
