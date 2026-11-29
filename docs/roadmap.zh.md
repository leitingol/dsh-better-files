# Better Files 后续优化

字号为第一项已经落地的调整。默认使用小号，可在文件页切换小、标准和大号，两页共用当前客户端保存的偏好。

| 顺序 | 动作 | 验收 |
| --- | --- | --- |
| 1 · 已实现 | 产物页默认搜索当前会话。跨会话搜索按批读取已加载会话和更早记录，结果按来源会话分组并显示交付轮次。 | 用多会话和重名文件验证结果归属、分页范围、取消搜索以及打开或定位的目标。 |
| 2 · 已实现 | 临时文件提供可移出和待恢复快捷入口，显示目录数和占用。 | 验证共享目录保护不受筛选影响，恢复后的目录和占用信息一起刷新。 |
| 3 · 已实现 | 用长会话和大列表对照测量，产物页限制为每页 48 行，切页复用缓存与视图。 | [加载对照](./load-benchmark.zh.md) |
| 4 | 完成便携性验收。使用单独的测试配置验证官方 Windows DSH 从本地安装包安装、打开文件页和受保护目录操作。 | 分别记录安装、启动、产物访问和临时文件能力，实测通过后再扩大分发。 |

## 待产品决策：产物范围

当前"产物页"只列 `deliverables/presented` 事件里明确交付的文件（`src/file-events.js`）。若"文档管理"期望的是会话中出现过的全部文档（含工具输出、附件、粘贴内容），那是**数据源扩展**，不是渲染层改动：需要确认纳入哪些事件类型、如何去重、如何标注来源与归属，以及旧会话记录能否回溯。该决策未定前不扩大事件源，避免把附件误当成交付物或暴露非预期路径。

## 本轮已落地（2026-11-28）

| 顺序 | 动作 | 验收 |
| --- | --- | --- |
| 5 · 已实现 | 宿主能力显式协商，路由始终注册，不支持时返回机器可读 reason 与中文提示；profile 缺失改为软降级并提示。 | `tests/temp-manager.test.js` 覆盖协商分支、422 正文与 `managed` 标记。 |
| 6 · 已实现 | 跨会话搜索用 `bySession` 索引渲染，命中数上限 2000，消除每次分页的数组复制与全量过滤。 | `tests/cross-search.test.js` 覆盖索引、上限与调用方状态不被污染。 |
| 7 · 已实现 | 会话视图按 `sessionId` 存储，切换会话保留搜索词、类型与分页。 | `tests/file-events.test.js` 覆盖多会话视图互不干扰。 |

## 本轮已落地（2026-11-28 晚）

| 顺序 | 动作 | 验收 |
| --- | --- | --- |
| 8 · 已实现 | 临时文件批量操作：勾选可移动目录（最多 50 个），全选可见、批量移出/恢复、结果按 moved/changed/blocked 汇总。共享目录与受保护目录不可勾选。 | `tests/file-types.test.js` 覆盖批量结果汇总；手工验证多选、上限与确认对话框。 |
| 9 · 已实现 | 产物页体验：类型多选筛选、三种排序（交付时间/文件名/类型）、收藏（localStorage 持久化）与"只看收藏"。视图按会话保存，兼容旧结构。 | `tests/file-events.test.js` 覆盖多选切换、排序、收藏键与旧视图升级。 |

## 本轮已落地（2026-11-28 深夜）

| 顺序 | 动作 | 验收 |
| --- | --- | --- |
| 10 · 已实现 | 代码类不算阅读型文档：代码与网页单独归类并标注"非文档"，不计入文档统计；文档统计只数 PDF/Word/PPT/图片/表格/压缩包。 | `tests/file-types.test.js` 覆盖 isDocumentType / splitDocuments。 |
| 11 · 已废弃 | 曾实现"覆盖官方文件管理"开关（依赖 remote.pluginManager）。实测发现禁用官方 ui-sidebar-files 后，better-sidebar 会自动补位接管 files tab 显示目录树，覆盖没有实际意义。按用户决策移除开关；设置页签改为插件说明。patch 里 `ui-sidebar-files disabled: true` 保持现状未擅自改回。 | 用户确认"覆盖不需要了"。 |

## 本轮已落地（2026-11-29 凌晨）

| 顺序 | 动作 | 验收 |
| --- | --- | --- |
| 12 · 已实现 | 开始页联动：注册 `sidebarRightTabs` 类型（kind=better-files）+ guide 卡片 + tab body，复用 FileManager。开始页会出现"文件管理"卡片，点击打开右侧栏文件管理面板。服务缺失时优雅降级。 | bundle 确认含注册代码；22/22 测试通过。需重启实测卡片出现与点击。 |
| 13 · 已修复 | 设置页签不显示：注册回调改用 slot inject face 传 manager，加 try/catch 防止服务未就绪时 inject 被永久停用。 | 需重启实测页签出现。 |

## 本轮已落地（2026-11-29 下午）

| 顺序 | 动作 | 验收 |
| --- | --- | --- |
| 15 · 已实现 | 简化产物分类标签：去掉类型 tab 与分组标题里重复的"· 非文档"后缀，保留虚线边框的视觉区分与"文档 N · 代码与其他 N"统计口径。 | `client.jsx` 两处文案移除；19→20 测试通过。 |
| 16 · 已实现 | 精简临时文件分类：实测进入列表的目录只有 `dsh-workspace-changes`(13) 与 `dsh-acl-skill`(74)，全部 `shared` 只读；其余 3 个用途分类实际为 0。删除"按用途查看"条形图与 `selectedType` 筛选状态，保留总占用统计与状态快捷筛选；"工作区辅助"改名为"系统缓存"以符合其只读本质。同步清理 `summarizeTemporary().groups` 死代码与相关 CSS。 | `tests/file-types.test.js` 新增分类与汇总用例；20/20 通过。 |

## 本轮已落地（2026-11-29 下午·续）

| 顺序 | 动作 | 验收 |
| --- | --- | --- |
| 17 · 已实现 | 修复"全选可见灰掉点了没用"：CDP 运行时确认该复选框 `disabled=true`、行复选框 0 个（87 个目录全为 shared 只读）。根因不是点击失效而是无可选对象却显示禁用控件。改为仅当 `selectable.length > 0` 时渲染批量操作栏，并在切换筛选/搜索/排序时清空选中，避免隐形选中。 | CDP 取证 + bundle 确认条件渲染；20/20 测试通过。 |

## 本轮已落地（2026-11-29 下午·通用化）

| 顺序 | 动作 | 验收 |
| --- | --- | --- |
| 18 · 已实现 | 产物分类从"按当前工作区文件"改为面向公开插件的通用映射：扩展名表从约 60 扩到 177 个，覆盖办公（key/epub/mobi）、设计稿（fig/psd/sketch/xmind）、RAW、音视频、数据（jsonl/parquet/sqlite）、开发（ipynb/ts/scss/graphql）与打包格式（whl/deb/apk）。保持六类不变；修正 `ts` 在视频与 TypeScript 间的冲突（归 code，视频用 m2ts）；未收录扩展名统一落 other，不动态生成分类。 | 新增 12 个通用格式断言用例；21/21 通过；README 补分类规则说明。 |

## 本轮已落地（2026-11-29 下午·收录规则）

| 顺序 | 动作 | 验收 |
| --- | --- | --- |
| 19 · 已实现 | 产物按"可阅读性"过滤：只收录文档/图片/数据/压缩包 + HTML/XHTML 网页；C/Python/Java/TS/JS 源码与未知文件不进产物列表，也不进跨会话搜索。新增 filterReadableFiles/isReadableDelivery，两处调用点统一应用。 | 新增 12 格式断言用例；23/23 通过。 |
| 20 · 已实现 | 临时 scratch 前缀从 7 扩到 12（加 knowledge-agent/subprocess/bd-empty/efficiency/primary）。排除 harmony/flexus/workbench/theme/temp 等 profile 运行时树。测试抓到 dsh-spill 与受管理目录 files/ 的语义冲突，已从前缀表移除；新增断言覆盖扩展前缀与排除项。 | 23/23 通过；README 补收录规则。 |

## 本轮已落地（2026-11-29 下午·边界厘清）

| 顺序 | 动作 | 验收 |
| --- | --- | --- |
| 21 · 已实现 | 参考业界临时文件分类方法（位置/时间/状态三层边界）收紧收录：实测 `dsh-efficiency-*` 含 profiles/sessions/storages、`dsh-primary-*` 含 payload，属用户/运行时数据，从白名单移除；`dsh-spill` 语义是溢出输出非 scratch，保持排除。白名单 12→10，注释写明三条判定规则与排除理由。 | 前缀断言 + 测试更新；24/24 通过。 |
| 22 · 已实现 | 时间边界：共享目录按修改时间标注「已闲置 7 天以上」/「近期仍在变动」，详情给出是否可手动清理的提示；不改状态机（shared 仍只读）。新增 scratchAgeLabel 纯函数与 3 个用例。 | 24/24 通过；README 补三层边界说明。 |

## 本轮已落地（2026-11-29 下午·增强服务）

| 顺序 | 动作 | 验收 |
| --- | --- | --- |
| 23 · 已实现 | 新增「其他智能体」只读分区：扫描同类智能体（claude/workbuddy/trae/cursor-agent/codex/grok/agent-harness）scratch 目录，Host 新增 GET `api/better-files/agents`（只读、无移动删除）。沿用三层边界：位置白名单 + 内容排除（profiles/sessions/cookies/credentials 等，不展示路径）+ 时间标注。按占用降序，避免空壳淹没真实占用。 | 新增 AgentTempInventory 2 个边界用例；真实磁盘验证识别 393 项（WorkBuddy 19.5MB/codex 113/agent 2）；26/26 通过。 |
| 24 · 已实现（按用户反馈简化） | 去掉活跃度/进程相关表述与 stale 字段：判定只看前缀白名单，前缀即"无用临时数据"的定义；保留内容检查排除用户数据目录。UI 不再显示"近期仍在变动/可能正在使用"。补 agentSnapshot 分组测试。 | 27/27 通过。 |
| 25 · 已修复（真 bug） | 重启后界面仍失败：CDP 实测 agents 接口从 404 变 400 空 body。查 DSH `ConnectionFetchRoute` 契约发现 `requestBody` 是必填字段，官方 GET-only 样例也都写 `requestBody:'buffered'`——我的路由漏写，桥接层按 JSON 解析 GET 空 body 返回 400。另发现 `fetch` 回调未 await async 的 agentSnapshot，会导致 Response.json 序列化 Promise 成 `{}`。两处修复。 | 新增路由注册测试（校验 requestBody + 实际调用 fetch 断言 items/total）；28/28 通过。 |

## 本轮已落地（2026-11-29 下午·分类与报告）

| 顺序 | 动作 | 验收 |
| --- | --- | --- |
| 26 · 已实现 | 智能体目录按「智能体 + 用途」二级分类（产物溢出/对话产物/更新缓存/运行时产物/索引缓存/草稿区等），标出空壳（0 文件 0 字节）。真实数据：396 项中 357 项为空壳。 | classifyAgentScratch 4 用例；29/29 通过。 |
| 27 · 已实现 | 「导出报告」按钮生成 Markdown：摘要 + 可删性建议分档（全空壳类别标"可直接删除"）+ 完整清单含路径/大小/时间，便于拿去问其他智能体。纯前端 Blob 下载。 | 用真实数据生成 431 行报告验证；package.json 补 file-types.js 确保 Host 打包后可加载分类函数。 |

## 本轮已落地（2026-11-29 下午·兼容修复）

| 顺序 | 动作 | 验收 |
| --- | --- | --- |
| 28 · 已修复（真 bug） | 升级到 0.10.0 后点开其他智能体页整个面板空白。CDP 确认 `.better-files` DOM 不存在（组件渲染崩溃），接口返回旧格式（有 byAgent，无 byPurpose/emptyCount），前端直接访问 `snapshot.byPurpose.length` 抛异常。根因是前后端版本不一致（Host 未重启）。新增 normalizeSnapshot() 在 fetch 后把旧格式补齐（用 classifyAgentScratch 前端自行派生用途/空壳），下游无需改动，跨版本升级不再崩溃。 | 旧格式归一化验证通过；29/29 测试；bundle 含归一化函数。 |

## 本轮已落地（2026-11-29 下午·自选分类与复制）

| 顺序 | 动作 | 验收 |
| --- | --- | --- |
| 29 · 已实现 | 分类可自选：用途 chip 改为多选筛选按钮（含「全部」）；单条展开可标"可删/需确认/保留"，localStorage 持久化并显示于列表。 | bundle 确认新文案；29/29 通过。 |
| 30 · 已实现 | 按分类集中复制：点「复制当前筛选」一次复制筛选内全部目录的结构化信息（名称/分类/路径/占用/文件数/时间/标记）；单条「复制信息」复制一条。避免 400+ 条逐个勾选。 | 文本格式样例验证；保留原「复制路径」与「导出报告」。 |

## 本轮已落地（2026-11-29 下午·内容分级）

| 顺序 | 动作 | 验收 |
| --- | --- | --- |
| 31 · 已修复 | 空目录"修改时间未知"：inspect 只在文件上取 mtime，空目录 mtime 被忽略。改为所有条目都取。 | 新增空目录 mtime 用例；31/31 通过。 |
| 32 · 已实现 | 内容指纹与重复识别：对每目录文件算 SHA-256（>8MB 或不可读跳过），目录签名 = 文件相对路径+大小+hash 的聚合哈希。按签名分组标记重复副本。实测 42 个有内容目录识别出 2 个重复组（37 份 + 4 份），与手工 md5 验证吻合。 | 真实磁盘验证 + 重复识别断言；31/31 通过。 |
| 33 · 已实现 | 清理建议分级：空壳/内容重复/独立内容/未知，UI meta、详情、导出报告均显示；报告快速结论给出三级统计。方案通用，不硬编码具体文件名。 | 31/31 通过。 |

## 本轮已落地（2026-11-29 下午·AI 工具接入）

| 顺序 | 动作 | 验收 |
| --- | --- | --- |
| 34 · 已实现 | 调研 DSH 工具架构：ToolsService 中央注册 + 插件 `ctx.tools.register()` 贡献；MCP server 桥接为 `mcp__*` 工具；插件 package.json 无 tool 字段，只能运行时注册。选路径 A（直接注册），不改 DSH 源码。 | 源码逐项取证，多文件路径引用。 |
| 35 · 已实现 | 新增 `src/tools.js`：`dev_better_files_scan`（分级摘要）+ `dev_better_files_query`（按级别/智能体查询目录），均为只读。普通对象实现 ToolDefinition，避免硬依赖 dsh-tools；`agentSnapshot` 抽到 agent-summary.js 供 UI 与工具共用，避免循环依赖。host.js 声明 `tools` inject 并注册。 | 用 DSH 真实 `assertSupportedJsonSchema` 校验 schema 通过；34/34 测试。 |
| 36 · 已实现（诊断） | 用户实测：17:11 问"扫描临时文件"，AI 用 Bash 自己扫，未调用 better_files 工具。根因确认：用户**没重启插件 Host**，运行的仍是旧代码（Electron 17:10 启动但那是 DSH 主进程，Host 未重载）。新增 `api/better-files/diagnostics` GET 接口 + UI 状态提示：接口 404 = 旧进程需重启；200 显示 registered/names/error = 新代码注册状态。诊断也可区分注册失败。 | 诊断状态测试；35/35 通过。 |
| 37 · 已验证（部分） | 用户重启后诊断 200 + registered:true，工具确实注册成功；但 AI 明确反馈"两个工具没有出现在会话工具列表中，所以直接调用扫描引擎"。 | CDP 取证会话文本确认。 |
| 38 · 已修复（真根因） | 查 `chat-mode/agent-tools.ts` 的 `restrictAgentTools()`：auto/light 模式用 group 正则白名单过滤，plugin 组是 `/^(dev_.+\|oil_ui_.+\|plugin_manager\|ui\|cg\|inspect_.+)$/`，`better_files_*` 不匹配任何组 → 被过滤。改名为 `dev_better_files_scan` / `dev_better_files_query`，落入 plugin 组自动放行。 | 用真实 group 正则写断言；36/36 通过。 |

## 本轮已落地（2026-11-29 下午·审计联动）

| 顺序 | 动作 | 验收 |
| --- | --- | --- |
| 39 · 已实现 | 用户提出把 AI 定位为审计员（验证扫描对不对/该不该删/需不需要补盲），并确认三方向全做、写入边界"只写标记不删文件"。用图说明"同源验证无意义"，需独立方法交叉核对。 | 架构图 + 用户确认。 |
| 40 · 已实现 | 证据上行：scan 加 detail 参数返回文件级明细（hash/大小/mtime/路径）；新增 `dev_better_files_boundaries` 暴露收录前缀、排除规则、上限与已知盲区（dsh-*/浏览器 profile/包缓存）；新增 `dev_better_files_verify` 按 id/名称重新核验。 | 38/38 测试。 |
| 41 · 已实现 | 意见回流：新增 `src/audit-store.js` 原子写 `.ai-audit.json`（仅标记，不碰扫描目录）；AI 工具 `dev_better_files_mark` / `dev_better_files_marks`；Host GET `api/better-files/audit`；前端读取并分列显示 AI 标记与人工标记 + 复核说明。 | 审计存储测试发现并修复 readAudit 漏返 note 的真 bug；38/38 通过。 |

## 用户实测反馈（2026-11-29 17:40–17:54，v0.14.0）

| 顺序 | 动作 | 验收 |
| --- | --- | --- |
| 42 · 已验证 | AI 独立复核（不经过插件代码，自行遍历磁盘重算字节/文件数/SHA-256）：400 项字节与文件数全部一致、分类 0 处不一致、两组重复逐文件哈希相同、partial=true 正确反映 400 上限。**证明扫描与分类准确**。 | 会话记录 17:43；核对结论"工具自身统计和分类准确，可信任"。 |
| 43 · 已修复 | AI 发现盲区：扫描器只处理目录，不处理临时根下顶层文件（11 个 codex-clipboard-*.png，1.17MB）。这是有意设计（避免误碰用户数据），但 boundaries 未声明。已补入 knownBlindSpots。 | 顶层文件 11 个实测仍存在，未被扫描器列出。 |
| 44 · 已修复 | 版本号显示 0.13.2 但实际 0.14.0（加工具时漏同步诊断版本字符串）。已同步。 | CDP 诊断接口确认不一致后修复。 |
| 45 · 待改善 | AI 未调用 `dev_better_files_mark` 回写复核结论（审计标记为空），而是自行生成 CSV 并用 Bash 删除 400 个目录/23.9MiB。已在 scan/verify 工具描述中明确要求"审计后写回标记"。**无法强制 AI 调用**，属模型选择层面。 | 审计接口 marks 为空确认。 |
| 46 · 已观察 | 用户明确同意后 AI 执行了删除（跳过 10 分钟内改动、逐项复核哈希、0 失败）。插件本身仍只读——删除是 AI 用 Bash 完成，非插件能力。边界保持。 | 执行日志 JSONL 在 E:\Temp\CurrentUser\。 |

## 开源就绪评估（2026-11-29 18:13）

| 顺序 | 动作 | 验收 |
| --- | --- | --- |
| 47 · 已实现 | 测试硬编码本机路径 `D:/dsh-dev/better-files/src/.ai-audit.json`，开源 clone 后必挂。改为 audit-store 支持 `DSH_BETTER_FILES_AUDIT` 环境变量覆盖，测试用临时目录。 | 干净副本 `/tmp` 复测 38/38 通过。 |
| 48 · 未做（开源前必须） | package.json: 去 `private:true`、加 license/repository/keywords/homepage、加 `dsh.bundle.platforms:["win32"]`、确认无 `workspace:*` 依赖。 | 源码取证：market generator 会跳过 private 包（packages.ts:68-74）；无官方市场（CONTRIBUTING.md:9 不收外部 PR）。 |
| 49 · 认知修正 | "收录到 GitHub 插件仓库"实际不存在：官方无 index、不收 PR。路径是自建仓库 + `dsh-plugin` topic + 自发布 index.json，用户在 Discover 添加 URL。 | plugin-market README、CONTRIBUTING、market-generator 多处证据。 |

## 官方扶持计划与开源合规（2026-11-29 18:18）

| 顺序 | 动作 | 验收 |
| --- | --- | --- |
| 50 · 认知修正 | 用户目标"获得官方扶持"。初看本地源码误判"无扶持计划"；Web 搜索证实官方 2026-11-05 公布：Token 激励/技术交流/作品推荐 + 官方插件市场建设中 + 意向报名表（飞书）。 | 53AI 转载官方原文 + AI·RADAR 译文双重确认。 |
| 51 · 已实现 | 开源合规：去 `private:true`、加 MIT LICENSE、license/author/homepage/repository(占位)/keywords/publishConfig、`dsh.bundle.platforms:["win32"]`。README 顶部标注发布前替换占位符。 | 打包清单 12 文件含 LICENSE；manifest 字段核验通过；38/38 测试。 |
| 52 · 已实现 | 写 `docs/支持计划报名.md`：突出"AI 审计闭环"差异化（官方点名的四个标杆插件均为能力型，无同类）；对齐官方三方向（安全机制/API兼容/AI联动）；含真实实测数据与支持诉求。 | 基于实测与官方原文，无臆造。 |

## 仍待决策 / 未做

- **产物范围扩展**：是否纳入全部文档事件（工具输出/附件/粘贴）仍未定；本轮只明确了"代码类不算文档"。
- **官方 Windows DSH 安装验收**：roadmap 第 4 项，未做。
- **启动后偶发慢档**：与文件管理无关，需 Host 启动期 CPU profile（`_tools/profile-host-startup.mjs`）。

下一项为官方 Windows DSH 的独立安装验收。
