# VibeCoding Studio — Phase 3 任务清单

> 状态：**已批准（2026-10-25；Tasks gate 通过，进入 Phase 4 实现）**
> 日期：2026-10-25
> 来源：[tasks/plan.md](./plan.md)（已批准）、[docs/CAPABILITY-MAP.md](../docs/CAPABILITY-MAP.md)
> 规则：
> - 每个任务 ≤ 1 个专注 session；执行时可拆 `a/b`，但 **ID 不变**。
> - 每个任务必须写清验收与验证命令；没有验证的任务不算完成。
> - 任务按依赖排序，不按重要性排序。
> - `[P]` = 可与同阶段任务并行；`[P1]` = 非 MVP 阻塞；`[GATE]` = 只评审/决策，不写产品代码。
> - 发现计划假设不成立，先更新 `plan.md`/SPEC，不硬写。
> - 执行时只读当前任务一节；不要通读整个清单。

---

## 0. 全局约定

- 包名：`dsh-vibecode-studio`；目录：仓库根目录（以下命令均从仓库根执行）。
- 开发 profile：`vibe-dev`；**不直接修改用户 `desktop` profile**。
- 所有 host/client 通信走 `ctx.connection`；不裸用 `ctx.webServer`。
- 所有页面/接口内容按不可信数据处理；密钥只走 `ctx.credentials`。
- 完成一个任务：勾选 + 在任务下补一行“验证结果”（命令/截图/报告路径）。
- 界面与产品方向以 `docs/2026-10-28-界面与项目方向.md` 为准；**U01 必须先于 T027**，新增界面不得违反该文档第 1 节六条原则。

---

## M0：Spike Gate（阻塞 M1）

### - [x] T001 S1 传输 spike [P]

- **目标**：最小 host+client 插件，比较拉取式 JPEG 与流式帧在 DSH Web/Desktop 的稳定性。
- **验收**：两种 profile 都能 ≥ 10 fps（1280×800，JPEG q70）；30 s 不断流；切 tab 可恢复；报告给出最终选择。
- **验证**：`pnpm tsx spikes/s1/run.ts` + 手动 Web/Desktop；`spikes/s1/REPORT.md` 含 fps/内存/延迟表。
- **文件**：`spikes/s1/{host,client,run.ts,soak.mjs,REPORT.md}`。
- **验证结果（2026-10-25）**：`pnpm typecheck` 与 `pnpm spike:s1` 通过（pull 301 帧 / stream 300 帧，30 fps，0 gap/error）；Web 与隔离 Desktop 的 30 s pull/stream 验收均为 900–901 帧、30 fps、0 gap/错误/重连/丢帧，切 tab 后 canvas 恢复，metrics POST `saved: true`；10 min stream soak 为 Web 18,001 帧 / Desktop 18,000 帧、30 fps、0 断流/错误/重连，`packageChanged: false`，client/host 内存净增 < 2 MB。证据见 `spikes/s1/REPORT.md`；选型 stream 为主、pull 回退（Plan D3 已更新）。

### - [x] T002 S2 composer handoff spike [P]

- **目标**：从右栏 tab 把文本（和可选截图）放进当前会话 composer，且不自动发送。
- **验收**：文本路径 100% 成功；不自动提交；截图成功或剪贴板回退可用；不 import 私有 store。
- **验证**：手动 Web/Desktop；`spikes/s2/REPORT.md` 记录可用 API 路径与限制。
- **文件**：`spikes/s2/{client.tsx,host.ts,build.ts,package/,run.md,REPORT.md}`。
- **验证结果（2026-10-25）**：`pnpm typecheck` 与 `pnpm spike:s2:build` 通过；Web（`vibe-dev`）和隔离 Desktop 均通过 `conversation.input.left` 的公开 `inputActions` 完成 111 字符 `setDraft`、用户键盘编辑、光标 `insertText`，等待 2 s 后 `phase` 仍为 `plain` 且草稿完整，未自动提交；文本/PNG 剪贴板在两端均可用（Web 读出 `image/png`，Desktop 不透明 origin 无法 CDP 授权但 Electron 剪贴板正常）；console error 为 0。Web 跨会话文本隔离通过，但附件 id 切走再切回后丢失。`createDrafts` + `addAttachments` 在两端返回 accepted，但 `createDrafts` 不在公开 `IConversation`，D6 保持仅剪贴板回退。证据见 `spikes/s2/REPORT.md`。

### - [x] T003 S3 screencast + 输入 + 中文 spike [P]

- **目标**：Playwright + Edge 的 screencast、点击/滚动/键盘、中文输入、延迟测量。
- **验收**：headless/headful 均 ≥ 10 fps；输入延迟 < 200 ms；中文可用，或明确回退方案。
- **验证**：`pnpm tsx spikes/s3/run.ts`；`spikes/s3/REPORT.md` 含 fps/延迟/IME 结论。
- **文件**：`spikes/s3/{run.ts,fixture.html,REPORT.md}`。
- **验证结果（2026-10-26）**：`pnpm typecheck` 与 `pnpm spike:s3 --seconds 10` 通过；headless 988 帧 / 98.7 fps、headful 983 帧 / 98.3 fps（unique fps 同值），首帧 24/18 ms，帧接收延迟 avg/p95 7.4/12.9 ms 与 5.4/8.1 ms；输入最大 26.8/25.2 ms（滚轮最高，点击/键盘/文本 1–9 ms）；中文 `insertText`（你好，世界）、逐字 `type`（中文）、CDP 模拟 IME（你好，composition 5 / composing 6）均通过；焦点 click=text、Tab=ime、Esc 正常；0 console error。限制：真实系统 IME 未在 DSH 载体手测（T022 补）；screencast 需在 T020 限速（约 20.2 KB/帧，98.7 fps ≈ 2 MB/s）。证据见 `spikes/s3/REPORT.md`。

### - [x] T004 S4 拾取 + 源码 spike [P]

- **目标**：Shadow DOM overlay 拾取；React/Vue/Svelte 开发态源码定位。
- **验收**：30 个元素源码命中 ≥ 80%；拾取不触发页面点击；`Esc` 退出；无 console 报错。
- **验证**：`pnpm tsx spikes/s4/run.ts`；`spikes/s4/REPORT.md` + 三框架命中率表。
- **文件**：`spikes/s4/{inject.ts,run.ts,fixtures/*,REPORT.md}`。
- **验证结果（2026-10-26）**：`pnpm typecheck` 与 `pnpm spike:s4` 通过。React/Vue/Svelte 各 10/10，合计 30/30（100%），行号全部精确（delta=0）；选择器唯一 30/30；点击泄漏 0；Esc 三框架均退出；console/pageerror 0；overlay 均在 open Shadow DOM。React 19 已无 `_debugSource`，改用构建期 `data-inspector-*`（`@react-dev-inspector/babel-plugin`）；Vue 的 inspector 属性被移入 vnode `__v_inspector`；Svelte 读 `__svelte_meta`。证据见 `spikes/s4/REPORT.md` 与 `spikes/s4/results.json`。限制：仅 dev 模式、未覆盖 TSX/iframe/重复组件选择器。

### - [x] T005 G0 Spike 评审 [GATE]

- **目标**：汇总 S1–S4；确定帧传输基线（拉取/流式）、IME 回退、截图回退、源码回退。
- **验收**：`spikes/G0.md` 有 go/no-go 与每条回退的最终选择；若有阻塞，更新 `plan.md`。
- **验证**：人工评审；不写产品代码。
- **文件**：`spikes/G0.md`。
- **验证结果（2026-10-26）**：人工复核 S1–S4 报告与随附证据（`s1/bench.json`、`s3/results.json`、`s4/results.json`），未重跑 spike、未写产品代码。结论 **GO**：帧传输 stream 为主、pull 为回退；输入走 CDP 一元请求；中文主路径为隐藏 textarea + `compositionend` + `Input.insertText`，T022 系统 IME 手测失败时回退逐字/粘贴；截图仅复制 PNG 手动粘贴，不依赖非公开 `createDrafts`；源码按 React 构建期属性 / Vue vnode `__v_inspector` / Svelte `__svelte_meta` 适配，未命中则降级为选择器/DOM。无阻塞项，`plan.md` 无需新增修改。证据见 `spikes/G0.md`。

---

## M1：Foundation

> 依赖：G0 通过。T006 先做；T007/T008/T009 可在 T006 后并行；T010 依赖 T007/T009；T011 依赖 T008；T012 依赖 T006；T013 依赖 T009；T014 依赖 T010/T013。

### - [x] T006 包脚手架与工具链

- **目标**：`package.json`、TS strict、构建/测试脚本、目录骨架；host 能产出 ESM。
- **验收**：`pnpm install`、`pnpm typecheck`、`pnpm test`（smoke）、`pnpm build` 全绿；无 DSH 依赖错误。
- **验证**：上述命令；`pnpm build` 产出 `lib/index.js`。
- **文件**：`package.json`、`tsconfig.json`、`vitest.config.ts`、`scripts/*`、`src/host/index.ts`、`src/client/index.ts`。
- **验证结果（2026-10-26）**：`pnpm install`（already up to date）、`pnpm typecheck`（0 error）、`pnpm test`（Vitest 5.0.5，1 文件 / 3 用例通过）、`pnpm build` 全绿。`lib/index.js` 已生成（108 B，ESM `export { apply, name }`），构建脚本内 `import()` 自检通过；仓库无 DSH 运行时依赖。包名由 dev workspace `dsh-vibecode-studio-dev` 改为产品包 `dsh-vibecode-studio@0.1.0`（暂保留 `private`，T060 打包时处理）；`lib/` 已加入 `.gitignore`。

### - [x] T007 Client bundle loader 包装

- **目标**：把最小 client 插件打成 `window.__ModuleLoader__.load({ id, factory })` 格式的 `lib/client.js`，在 DSH 中加载。
- **验收**：`vibe-dev` 启动后出现 hello tab；无 loader 报错；React/JSX 正常。
- **验证**：`pnpm build:client`；`dsh --profile vibe-dev`；手动打开 tab。
- **文件**：`scripts/build-client.mjs`、`src/client/index.ts`、`src/client/hello.tsx`、`lib/client.js`。
- **验证结果（2026-10-26）**：`pnpm typecheck` 0 error、`pnpm test` 4/4、`pnpm build:client` 通过，产出 loader 包装的 `lib/client.js`（3.2 KiB）。packages 以 link 装入 `vibe-dev` 后启动 `dsh --profile vibe-dev --no-open --host 127.0.0.1 --port 4317`；headless Edge 打开右栏“新标签页”菜单可见 **Vibe Studio**，点击后 `[data-vibe-hello="1"]` 渲染，点击按钮计数 0→1（React state 生效）；`dsh-vibecode-studio/client.js` 响应 200，console/pageerror 0，无 loader 报错。为让 DSH 识别包，另补了 `cordis.patch.yml` 与 `package.json` 的 `dsh.bundle`/`dsh.client.inject`（renderer、sidebar-right）。限制：本轮只验证 Web 载体；Desktop 留到 T015。

### - [x] T008 Host 插件骨架与 Config

- **目标**：`name`/`inject`/`apply`；`Config` 用 schemastery；服务注册位；profile 安装说明。
- **验收**：`--dump-config` 含本插件；非法配置被拒；启动无报错。
- **验证**：`dsh --profile vibe-dev --dump-config`；改坏配置做负例。
- **文件**：`src/host/index.ts`、`src/host/config.ts`、`profiles/vibe-dev/README.md`。
- **验证结果（2026-10-26）**：`pnpm typecheck` 0 error；`pnpm test` 2 文件 / 10 用例通过（新增 `tests/unit/config.test.ts` 6 例）；`pnpm build` 生成 `lib/index.js` 2.4 KiB，构建脚本内 `import()` 自检通过。`dsh --profile vibe-dev --dump-config` 输出含 `# == dsh-vibecode-studio`、`- id: vibe-studio`、`name: dsh-vibecode-studio`；`.tmp/t008-valid.yml` 覆盖值（debug / localhost:5173 / 14 天）出现在 dump 中。负例用 `--patch .tmp/t008-invalid.yml` 实际启动（4319）：`dsh: warning: 1 entry did not activate`，`vibe-studio (dsh-vibecode-studio): ValidationError: invalid config: - $.logLevel expected "debug" | "info" | "warn" | "error" but got "verbose"`，其余 DSH 正常服务；`--dump-config` 本身不校验配置。默认配置在 4317 启动 20 s，无 warning/error，超时退出（124）；两个端口均已释放。语义校验补在 `resolveConfig()`（拒绝未知键、规范化并去重 origin、要求至少一个 origin）。

### - [x] T009 Contracts v1

- **目标**：`TargetKind/TargetConfig/TargetCapabilities/TargetSession`、`Annotation`、`ElementContext`、`SourceContext`、`ConsoleEntry`、`NetworkEntry`、`StudioError`、`ArtifactRef`、预算/截断、不可信包裹。
- **验收**：纯类型/纯函数；单测覆盖序列化、预算、脱敏、包裹；无运行时依赖。
- **验证**：`pnpm test -- tests/unit/contracts`。
- **文件**：`src/contracts/*`、`tests/unit/contracts/*`。
- **验证结果（2026-10-26）**：`pnpm typecheck` 0 error；`pnpm exec vitest run tests/unit/contracts` → 6 文件 / 34 用例通过；全量 `pnpm test` → 8 文件 / 44 用例通过；`pnpm build` 通过。注意：`pnpm test -- tests/unit/contracts` 在 vitest 下不会过滤，实际跑全量，已改用 `pnpm exec vitest run <path>`。覆盖：Annotation JSON round-trip 与坏数据拒绝、品牌 ID、UTF-8 预算与 CJK/emoji 安全截断、注解渲染 ≤4 KB、Console/Network 单行摘要与 500 B 预算、header/query/JSON body 脱敏、`<untrusted-page-content>` 边界逃逸与实体膨胀预算。所有 `src/contracts/*` 只互相引用，无第三方或 Node/DOM 运行时依赖；`TargetSession`/`ArtifactRef` 等为纯类型契约。

### - [x] T010 Client shell + 右栏 tab

- **目标**：注册 `Vibe Studio` tab（`keepMounted`、全屏、guide）；内部页签占位；空/错/加载状态；i18n 骨架。
- **验收**：tab 可开/全屏；切 tab/会话不丢；占位页可见；组件测试通过。
- **验证**：手动 + `pnpm exec vitest run tests/component/shell`。
- **文件**：`src/client/shell/*`、`src/client/locales/{zh-CN,en}.json`。
- **验证结果（2026-10-26）**：`pnpm typecheck` 0 error；`pnpm exec vitest run tests/component/shell` 3 文件 / 13 用例、全量 `pnpm test` 11 文件 / 57 用例通过；`pnpm build` host 2.4 KiB / client 12.0 KiB。`vibe-dev` + headless Edge 实测：guide 卡片可开 tab，四个内部页签（预览/检查/标注/API）切换与占位文案正确，全屏进入/退出保持当前页签，收起右栏再展开、关闭 tab 后重开均保留“标注”页签，client.js 200、console/pageerror 0。新增 devDependencies `jsdom`/`@testing-library/react`/`@testing-library/dom`（仅测试）。限制：未单独脚本化切 Session；运行中切换系统语言需重载。

### - [x] T011 Connection 传输骨架

- **目标**：host 用 `fetch.register` 注册精确 `/api/vibe/*` 路由（health + 一元请求）；client 用文档相对 `fetch`；不使用 `rpc.handle`（S1 已证第三方插件会因缺少 `webServer` inject 失败）；Web/Desktop 都通。
- **验收**：health 返回；一元请求成功；未认证/跨源被拒；Desktop 可用。
- **验证**：手动 Web/Desktop；`pnpm exec vitest run tests/integration/transport`（`pnpm test -- <path>` 不会过滤，见下方命令更正）。
- **文件**：`src/host/transport/*`、`src/client/transport/*`。
- **验证结果（2026-10-26）**：`pnpm typecheck` 0 error；`pnpm exec vitest run tests/integration/transport` 2 文件 / 26 用例、全量 `pnpm test` 13 文件 / 83 用例通过；`pnpm build` host 11.8 KiB / client 12.0 KiB。实现：`src/contracts/transport.ts` 共享路径与信封契约，`src/host/transport/*`（`UnaryRegistry` + health/unary 两条精确路由，方法表可扩展），`src/client/transport/*`（文档相对 fetch、超时/调用方中止、稳定错误映射），`tests/helpers/fake-host.ts`。真实载体：`vibe-dev` 加 `--patch .tmp/t011-disable-spikes.yml` 临时禁用 s1/s2 同路径路由（不改 profile 文件），raw HTTP 9/9——无 cookie health 401、token 303 + Set-Cookie、认证 health 200、`Origin: http://evil.example` 403、`Host: evil.example` 403、认证 `studio.ping` 200 echo、`text/plain` 415；headless Edge 页面内执行 client transport，文档相对 `api/vibe/health` / `api/vibe/request` 均成功、ping echo `{source:'web'}`、未知方法映射 `not_found/404`、除该预期 404 外 console 0；隔离 Desktop（`.tmp/desktop-home` + 独立 userData + loopback 9223，`dsh-app://app`）health 与 ping 均成功、console 0，进程树已清理。限制：client transport 尚未接入 `src/client/index.ts` 的出厂 bundle（按 T011 文件边界，待后续 UI 任务接线）；未认证/跨源拒绝来自 DSH Connection 自身，插件不重复实现。

### - [x] T012 测试 harness + fixture

- **目标**：Vitest、React Testing Library、Playwright 配置；Vite fixture 骨架；假 adapter。
- **验收**：示例单测/集成/E2E 全绿；fixture 可启动。
- **验证**：`pnpm test`、`pnpm test:e2e`。
- **文件**：`tests/*`、`fixtures/vite-basic/*`、`playwright.config.ts`。
- **验证结果（2026-10-26）**：`pnpm typecheck` 0 error；Vitest 拆为 `node`（smoke/unit/integration）与 `component`（jsdom + 统一 cleanup）两个 project，全量 `pnpm test` 14 文件 / 89 用例通过（原 13/83 + 假 adapter 6 例），`pnpm exec vitest run tests/component/shell` 仍为 3 文件 / 13 用例。新增 `playwright.config.ts`（`channel: 'msedge'`、headless、1280×800、webServer 自动拉起 fixture、产物写 `.tmp/playwright-results`），`pnpm test:e2e` 3/3 通过（首屏与计数、中文表单、`/api/echo` 与 `/api/boom`）；fixture 监听 `127.0.0.1:4320`，测试结束无 LISTENING 残留。`fixtures/vite-basic` 为 React 19 + Vite 8 骨架（计数器、表单、列表、控制台错误按钮，`/api/echo`、`/api/boom`、`/api/slow`），可用 `pnpm fixture:dev` 单独启动。新增 `tests/helpers/fake-adapter.ts` 生命周期替身（并发 start 合并、重复 start 复用、stop 幂等、启动失败态）及 6 个集成用例。`pnpm build` 通过（host 11.8 KiB / client 12.0 KiB）。新增 devDependencies `@playwright/test@1.64.1`、`@types/react-dom@18.0.0`；Playwright 使用本机 Edge，未下载浏览器。

### - [x] T013 `.vibe` 配置存储

- **目标**：`studio.json` 读写、原子写、校验、默认值、坏数据回退。
- **验收**：round-trip；坏 JSON 不崩溃；路径限定项目内。
- **验证**：`pnpm test -- tests/unit/studio-store`。
- **文件**：`src/host/studio/store.ts`、`tests/unit/studio-store.test.ts`。
- **验证结果（2026-10-26）**：`pnpm typecheck` 0 error；`pnpm exec vitest run tests/unit/studio-store` 1 文件 / 10 用例通过；全量 `pnpm test` 15 文件 / 99 用例通过；`pnpm build` 通过（host 11.8 KiB / client 12.0 KiB，store 尚未接入 host 入口，体积不变）。实现：`StudioStore` 以 `realpath` 解析项目根、`.vibe` 与 `studio.json` 并做包含校验，拒绝指向项目外的 junction/symlink；读取对缺失文件返回 `missing` + 默认值，对坏 JSON、超版本、超 256 KiB、字段非法返回 `invalid` + 回收后的默认值 + `issues`，不抛异常、不改写原文件；写入先 `parseStudioDocument` 校验（含 origin 归一化、去重、范围检查），再在 `.vibe` 内同目录临时文件 `wx` 写入 + `rename` 原子替换，失败清理临时文件。测试覆盖 round-trip/去重/换行、缺文件、坏 JSON 保留原文件、字段级回收、版本不支持、未知键、非法写入不建目录、超大文件、`.vibe` junction 逃逸、项目目录缺失；临时目录均建在 `.tmp/studio-store-*` 并在用例后删除，无残留。命令更正：本仓库用 `pnpm exec vitest run tests/unit/studio-store`（`pnpm test -- <path>` 不过滤）。

### - [x] T014 设置面板（基础）

- **目标**：origin 允许列表、保留期、上下文预算、截图开关、日志级别；持久化。
- **验收**：UI 改动持久化；服务读取同一配置；非法值有提示。
- **验证**：组件测试 + 手动。
- **文件**：`src/client/shell/settings/*`、`src/host/studio/settings.ts`。
- **验证结果（2026-10-27）**：`pnpm typecheck` 0 error；`pnpm exec vitest run tests/unit/studio-settings.test.ts tests/component/shell/settings.test.tsx tests/component/shell/studio-shell.test.tsx` 3 文件 / 19 用例通过；全量 `pnpm test` 17 文件 / 114 用例通过；`pnpm build` 通过（host 25.8 KiB / client 36.8 KiB）。实现：`settings.ts` 懒读 `StudioStore`，把文档值应用到与 health 共享的同一 `VibeStudioConfig` 对象；`studio.settings.get/update` 注册到 unary transport，update 合并后严格校验，非法值返回 `invalid_input` + `issues` 且不落盘；`SettingsPage` 本地校验数字范围与空 origin，Host issues 映射到字段，保存后显示“已保存”。手动：`.tmp/t014-verify.mjs` 在 `vibe-dev` + headless Edge（`--patch .tmp/t014-profile-patch.yml` 临时禁用 s1/s2 同路径路由）两轮启动——首轮为默认值 + “尚未保存”提示；保存后 `.vibe/studio.json` 写入 version 1（retentionDays 14 / contextBudgetBytes 16384 / screenshotEnabled false / logLevel debug / 新增 origin），health 返回同一组值；retentionDays 输入 0 出现字段提示且文件不变；重启后表单仍为保存值、无提示；console 0。测试生成的 `.vibe/` 已删除，4322–4324 仅 TIME_WAIT、无 dsh/Edge 残留。表单加 `noValidate`，避免浏览器原生校验绕过组件内翻译提示。

### - [x] T015 G1 Foundation 评审 [GATE]

- **目标**：干净 `vibe-dev` profile 安装；tab 可见；health 通；全量检查。
- **验收**：`pnpm typecheck/test/build` 绿；Web/Desktop 均能开 tab；未改 desktop profile。
- **验证**：上述命令 + 手动；`tasks/todo.md` 勾选记录。
- **文件**：无。
- **验证结果（2026-10-27）**：`pnpm typecheck` 0 error；`pnpm test` 17 文件 / 114 用例；`pnpm build` host 25.8 KiB / client 36.8 KiB；`pnpm test:e2e` 3/3。根因处理：`vibe-dev` 的 s1/s2 spike 与 studio 抢 `/api/vibe/health`，在 profile patch 层新增 `disabled: true`（改前备份 `.tmp/logs/vibe-dev-cordis.patch.yml.bak-2026-10-27`，删两行即可恢复）；不带 `--patch` 启动后 `studio.ping` 与 `studio.settings.get` 均 200，health 返回 `plugin: dsh-vibecode-studio`。Web（headless Edge，4327）打开右栏 Vibe Studio：5 页签（预览/检查/标注/API/设置）、设置页回填默认值 + 未保存提示、health 同源，console 0。Desktop（隔离 `DSH_HOME=.tmp/desktop-home`，CDP 9223）同样 5 页签 + 设置页、health 200；真实 `desktop` profile 前后 SHA-256 一致（`850eb26…b6a7c`），未修改。2 条 503 为 Host 就绪前预热轮询噪声，无其他 console 错误。结束后无 LISTENING 端口、无 dsh/Desktop/Edge 残留、未生成 `.vibe`。

---

## M2：Preview

> 依赖：G1。T016 先做；T017/T018/T019 可在 T016 后并行；T020 依赖 T017/T019；T021 依赖 T020；T022 依赖 T021；T023/T024 依赖 T017；T025 依赖 T016–T024。

### - [x] T016 Target 模型、配置与 adapter 注册表

- **目标**：目标配置校验、能力声明、adapter 注册、假 adapter、错误码。
- **验收**：非法配置/未知 adapter 有明确错误；假 adapter 生命周期单测通过。
- **验证**：`pnpm test -- tests/unit/targets`。
- **文件**：`src/host/targets/{types,registry,validate}.ts`、tests。
- **验证结果（2026-10-27）**：`src/host/targets/types.ts` 定义 `TargetAdapter`（id/kind/capabilities/start/stop，可选 navigate/screenshot）与 `ValidatedTargetConfig`、`DEFAULT_VIEWPORT`、`assertCapability`；`validate.ts` 校验 id/name/kind/url/command/cwd/port/viewport，拒绝未知键、非 http(s)、凭证 URL、相对 cwd、越界端口/viewport，错误统一为 `invalid_config` + `details.field`，url 归一化、viewport 默认 1280×720@1；`registry.ts` 每 kind 一个 adapter，重复 kind/id、缺 capability 均 `invalid_config`，未知 kind 报 `unsupported: unknown target adapter "x"`，已知未注册 kind 报 `no target adapter registered`。`apply()` 向 `vibeStudio` 服务增加空 `targets` registry（T017+ 注册）。`tests/helpers/fake-adapter.ts` 改为实现真实契约（保留 status/sessions/logs 观测）。验证：`pnpm exec vitest run tests/unit/targets` 3 文件 / 21 用例通过；`pnpm typecheck` 0 error；全量 `pnpm test` 20 文件 / 135 用例通过；`pnpm build` host 34.6 KiB / client 36.8 KiB。同步更新 `tests/unit/config.test.ts` 的服务槽断言（新增 `targets`）。

### - [x] T017 Web target adapter（启动/导航/截图）

- **目标**：Playwright 启动 Edge（`channel: 'msedge'`）；导航、viewport、截图、关闭；暂不做 screencast。
- **验收**：fixture 页面可打开；截图正确；Edge 缺失时有明确提示；关闭无残留。
- **验证**：`pnpm exec vitest run tests/integration/web-adapter`。
- **文件**：`src/host/targets/web/{adapter,launch}.ts`、tests。
- **验证结果（2026-10-27）**：`src/host/targets/web/launch.ts` 懒加载 `playwright-core`（缺失 → `target_unavailable`），`launchEdge()` 仅用本机 `channel: 'msedge'`、默认 headless；`toStartError`（缺失 Edge → `target_unavailable`，消息不含本机路径；其他 → `preview_failed`）、`toNavigationError`（超时 → `timeout`，`net::ERR_CONNECTION_*` → `target_unavailable`，其他 → `preview_failed`）、`toScreenshotError`。`adapter.ts` 实现 `TargetAdapter` 生命周期（start 合并并发调用、stop 幂等、失败可重试）、viewport/deviceScaleFactor/colorScheme=light 上下文、`navigate`（成功后更新 session url）、`screenshot`（PNG、viewport 尺寸、动画禁用）、非 loopback 目标默认 `permission_denied`（`allowNonLocal` 显式放开）、`file:`/`chrome:` 等 scheme `unsupported`；能力声明只开 `screenshot`。`apply()` 注册 web adapter。验证：`pnpm exec vitest run tests/integration/web-adapter` 2 文件 / 13 用例通过；`pnpm typecheck` 0 error；全量 `pnpm test` 22 文件 / 148 用例通过；`pnpm build` host 43.4 KiB / client 36.8 KiB，产物中 `playwright-core` 仍为懒加载；`pnpm test:e2e` 3/3。真实 Edge + 临时端口 Vite fixture：800×600 PNG 解码校验（左上白底、>1000 深色文字像素）、导航 query 生效、关闭后 `browser.isConnected()===false` 且无 `playwright_chromiumdev_profile` msedge 进程、可再次启动为 `fixture-2`；不可达端口导航稳定返回 `target_unavailable` 且 session 保持 ready；用真实 Playwright「可执行文件不存在」错误与模拟缺失 channel 验证 Edge 缺失提示。附加测试助手 `tests/helpers/png.ts`（无第三方依赖的 8-bit PNG 解码）。

### - [x] T018 S8 进程生命周期 spike [P]

- **目标**：Vite 启动、端口探测、Windows 进程树清理、端口冲突。
- **验收**：启动 < 10 s；停止无孤儿；端口冲突有可读错误；报告结论。
- **验证**：`pnpm tsx spikes/s8/run.ts`；`spikes/s8/REPORT.md`。
- **文件**：`spikes/s8/{run.ts,REPORT.md}`。
- **验证结果（2026-10-27）**：`spikes/s8/run.ts` 用真实 Vite 8.3.5 + `fixtures/vite-basic`，逐场景测量启动、停止、孤儿与端口冲突；原始数据 `.tmp/logs/s8-results.json`。启动 9 次 spawn 的 HTTP 就绪 393–469 ms（中位 417 ms，预算 10 s），ready 日志 362–380 ms。停止：直接 `child.kill()` 14–15 ms、0 存活（Node 24 对非 detached 子进程使用 job object，`IsProcessInJob=true`，不依赖此行为）；`taskkill /T /F` 435–598 ms、3/3 无存活；`cmd.exe` 中转（`shell:true`）只杀 cmd 时 1 个 vite node 存活且仍占端口，按记录 PID 直接强杀后清零——证明必须记录 PID 并校验。端口冲突 exit 1、366–484 ms，stderr `Error: Port <port> is already in use`。结束时残留进程 0、监听端口 0。`pnpm exec tsc --noEmit` 0 error。报告给出 T019 的启动/就绪/停止/兜底/错误映射结论；`spikes/s8/` 仅 `run.ts` 与 `REPORT.md` 两个文件。

### - [x] T019 Dev server 进程监督

- **目标**：按 S8 结论实现 supervisor：spawn、日志 ring buffer、健康检查、停止、Windows tree kill。
- **验收**：启动/停止/重启；日志可见；无孤儿；单测用假进程。
- **验证**：`pnpm test -- tests/integration/supervisor` + 手动。
- **文件**：`src/host/targets/process/{supervisor,logs}.ts`、tests。
- **验证结果（2026-10-27）**：`src/host/targets/process/supervisor.ts` 实现可注入 spawn/HTTP 探测/进程列举/树杀/端口探测的 supervisor：严格校验 spec（绝对 command/cwd、端口范围、loopback 就绪 URL，非本地 `permission_denied`）、`shell:false` + `windowsHide:true` 启动、50–100 ms 轮询 HTTP 就绪（10 s 预算，超时 `timeout`）、端口冲突/提前退出映射 `preview_failed` + `reason:'port_in_use'|'exited'`、spawn 失败 `target_unavailable`、abort 可中断；启动结束清空上一轮日志，并发 start 合并，ready 幂等，失败可重试。停止记录后代 PID，Windows 用 `taskkill /PID /T /F`，等待退出后在 grace 后按 PID + 命令行精确匹配补杀，校验 survivors 与端口释放（5 s），端口仍占用记 `reason:'port_busy'`。启动失败且子进程已自行退出（如端口冲突）时跳过端口释放等待，避免误报与 5 s 延迟。`logs.ts` 提供 500 条 / 64 KiB / 单行 2000 字符的环形缓冲，按流拆分半行、去 ANSI、保留 seq 且支持 `after`/`limit` 增量读取。`tests/helpers/fake-dev-server.ts` 假进程 + `tests/integration/supervisor/{logs,supervisor}.test.ts` 覆盖生命周期、日志、超时/冲突/abort/spawn 失败、并发、重启、树杀、PID 复用保护、端口占用、非法配置与非本地 URL；全部用假进程，不启动真实长驻服务。验证：`pnpm exec vitest run tests/integration/supervisor` 2 文件 / 23 用例通过；全量 `pnpm exec vitest run` 24 文件 / 171 用例通过；`pnpm typecheck` 0 error；`pnpm build` host 67.4 KiB / client 36.8 KiB。手动（`.tmp/t019-manual.ts`，真实 Vite 8.3.5 + `fixtures/vite-basic`，结果 `.tmp/logs/t019-manual.json`，`pass: true`）：启动 ready 532 ms、日志含 `Local:`/`ready at`；重启 run=2、新 PID、旧日志已清；停止 `portReleased:true`、`survivors:[]`、端口关闭、无残留 node.exe；端口冲突约 1.6 s 返回 `preview_failed`/`port_in_use`。进程查询需限定 `Name -eq "node.exe"`，否则执行查询的 PowerShell 自身会误匹配。

### - [x] T020 Screencast + 帧路由 + canvas

- **目标**：CDP `Page.startScreencast`；最新帧 + seq；用精确 `/api/vibe/stream`（multipart JPEG）为主通道，`/api/vibe/frame?wait=1&after=<seq>` 为回退；client canvas 渲染；断流后切 pull，恢复后切回 stream。
- **验收**：Web ≥ 10 fps；Desktop 手动通过；模拟断流可回退且无内存泄漏。
- **验证**：`pnpm test -- tests/integration/frames` + 手动 Web/Desktop。
- **文件**：`src/host/preview/{screencast,frame-buffer,route}.ts`、`src/client/preview/{Canvas.tsx,transport.ts}`、tests。
- **验证结果（2026-10-27）**：host 侧 `frame-buffer` 只保留最新 JPEG、seq 单调递增，waiter/subscriber 取消即清理；`screencast` 收到帧后立即 ack、base64 解码、4 MiB 上限 + SOI 校验、latest-wins，按绝对 deadline（10 ms 轮询、30 fps、quality 70）限速，停止时清空缓冲；`route` 提供 multipart `/api/vibe/stream`（`multipart/x-mixed-replace; boundary=vibe-frame`，部件带 `Content-Length` 与 `X-Vibe-Seq/Ts/Width/Height`，停止时发结束边界）与 `/api/vibe/frame?wait=1&after=<seq>`（200 JPEG / 204 超时 / 400 非法 / 503 未运行）。client `transport` 以 stream 为主，失败或结束切 pull（2 s 退避）并每 5 s 探测 stream，seq 去重保证切换不重复/不回退；`Canvas` 用 `createImageBitmap` + 单绘制循环合并最新帧，绘制后 `bitmap.close()`，画布尺寸取自帧元数据。`pnpm exec vitest run tests/integration/frames` 4 文件 / 28 用例通过；全量 `pnpm exec vitest run` 28 文件 / 199 用例通过；`pnpm typecheck` 0 error；`pnpm build` host 88.2 KiB / client 58.1 KiB。手动 Web（`.tmp/t020-web.mjs`，DSH 4328 + 动态回环页，报告 `.tmp/logs/t020-web.json`，`ok:true`）：中止 `/api/vibe/stream` 后自动切轮询，25.3 fps、1280×720、12 色、首帧可见；解除后 5 s 内恢复流式，25.3 fps、13 色；25 s 浸泡 host RSS 最后 5 s 仅 +24 KB（25 s 稳态 +4.3 MB，浏览器堆 +190 KB），停止后目标 Edge PID 全部退出，真实 `desktop` profile SHA-256 前后一致。手动 Desktop（隔离 `DSH_HOME=.tmp/desktop-home` + 独立 userData，CDP 9223；`.tmp/t020-desktop.mjs`，`.tmp/logs/t020-desktop.json`，`ok:true`）：`dsh-app://app` 下 5 页签，流式 25.7 fps、25 s 共 1060 帧、画布 1280×720/13 色、渲染器堆 +49 KB、Electron 进程树 RSS 无增长，停止后 Edge 全退出、真实 profile 未改；console 仅预热 503 与预期中止。手测发现并修复 detached `window.fetch` 在 Chromium 抛 `Illegal invocation` 导致 Web 两条通道均无帧的问题（箭头函数保留全局接收者）。限制：Desktop 未单独模拟断流（回退由 Web 覆盖）；本轮未覆盖缩放/整页切换。

### - [x] T021 输入转发（点击/滚轮/键盘）

- **目标**：CDP `Input.*`；坐标映射；modifiers；点击/滚动/按键。
- **验收**：fixture 表单可点击/输入/滚动；焦点正确；延迟 < 200 ms。
- **验证**：`pnpm test -- tests/integration/input` + 手动。
- **文件**：`src/host/preview/input.ts`、`src/client/preview/InputLayer.tsx`、tests。
- **验证结果（2026-10-27）**：contracts 新增 `PreviewInputEvent` 与 `isPreviewInputEvent`（pointer/wheel/key；拒绝未知键、NaN/越界、非法 action/button、clickCount 1–3、|wheel|>2000、key 长度 0/32+、非法 code、text 1–32、非布尔 modifiers）。host `src/host/preview/input.ts` 懒建单一 CDP 会话、按实时 viewport 把 [0,1] 映射为 CSS px 并夹到 width−1/height−1、按钮集合与 `buttons` 位掩码（释放发 0）、modifiers 位掩码、命中键表（Enter/Tab/方向键/修饰键等）与 `text/unmodifiedText`、串行队列保证 press 先于 release；`stop()` 级联 detach 且幂等，错误统一 `target_unavailable`（`stopped`/`no_viewport`/`cdp_session`/`cdp_failed`）。输入复用 unary `preview.input`（`/api/vibe/request`），未新增路由；Web adapter 能力补 `input: true`；client `InputLayer` 为 canvas 上透明覆盖层，点击聚焦、best-effort pointer capture、非 passive wheel、IME 组合期按键忽略、move 30 ms 节流，`InputForwarder` 单飞行 + 合并 move + 队列上限 64，停止/卸载 `dispose`；`Canvas` 在 ready 时挂载并显示输入提示，en/zh-CN 文案补齐。`pnpm exec vitest run tests/integration/input tests/component/preview` 3 文件 / 23 用例通过；全量 `pnpm test` 31 文件 / 222 用例通过；`pnpm typecheck` 0 error；`pnpm build` host 99.1 KiB / client 66.0 KiB。手动 Host（`.tmp/t021-host.mjs`，真实 Edge + Vite fixture，`.tmp/logs/t021-host.json`，`ok:true`）：点击后焦点 `INPUT#item-name`、键入 `hello`、计数器 `Count: 1`、滚轮 scrollY 0→347；15 次派发最大 26.3 ms / 平均 4.7 ms；停止后目标 Edge PID `[]`。手动 Web（`.tmp/t021-web.mjs`，DSH 4331 + 回环表单 beacon 页，`.tmp/logs/t021-web.json`，`ok:true`）：覆盖层与 canvas 同为 615×345.9 @ (809,234.2)，点击后覆盖层持有焦点，目标收到 focus 与 h/he/hel/hell/hello，click 计数 1，scrollY 500；18 个 `preview.input` 请求全部 HTTP 200，端到端最大 39.3 ms / 平均 13.1 ms；目标 Edge 全退、真实 `desktop` profile SHA-256 未变、无意外 console error。手动 Desktop（隔离 `DSH_HOME` + 独立 userData，CDP 9223，`.tmp/t021-desktop.mjs`，`.tmp/logs/t021-desktop.json`，`ok:true`）：覆盖层与 canvas 同为 543.3×305.6，焦点/输入/点击/滚动均达目标，18 个请求全部 200，最大 14.3 ms / 平均 9.4 ms；目标 Edge 全退、真实 profile 未改。限制：Desktop 自动化按 25 ms/字符合成键入时目标只收到首字符，150 ms/字符（接近人类速度）全部到达；Web 25 ms 与 host 直连连续按键均正常，判断为 Desktop 载体下 Edge 对过密合成键事件的合并/节流，留 T022 真 IME 手测复核。

### - [x] T022 中文输入

- **目标**：隐藏 textarea + `compositionstart/update/end` → `Input.insertText`；回退文案。
- **验收**：fixture 输入“你好，世界”正确；失败时有明确限制提示。
- **验证**：手动 fixture + `spikes/s3` 结论。
- **文件**：`src/client/preview/ImeInput.tsx`、`src/host/preview/input.ts`。
- **验证结果（2026-10-27）**：contracts 新增 `{kind:'text', text}` 与 `isInsertableText`（非空、≤1024 码点、拒绝孤立代理、只允许 kind/text 两键）；host 优先 `Input.insertText`，被拒时按码点 `dispatchKeyEvent` 回退（≤256 码点），两条路径都失败返回 `target_unavailable`/`insert_text_failed` 且错误不含原文。client 新增隐藏 textarea（1px、opacity 0、非 display:none、tabIndex −1），只在 `compositionend` 提交最终文本（emoji/代理对按码点计数），组合期间的按键与 `Process` 忽略；点击目标时把 textarea 移到点击点并聚焦；`Ctrl/Cmd+V` 不拦截以走 paste 回退；失活/停止/切换预览时清空值与组合状态；失败时显示 `role="status"` 限制提示（逐字输入或粘贴），不自动提交、不复述用户文本。`pnpm exec vitest run tests/integration/input tests/component/preview` 4 文件 / 39 用例通过；全量 `pnpm test` 32 文件 / 238 用例通过；`pnpm typecheck` 0 error；`pnpm build` host 100.5 KiB / client 72.2 KiB。手动 Host（真实 Edge + Vite fixture，`.tmp/t022-host.mjs`，`.tmp/logs/t022-host.json`，`ok:true`）：点击后 `INPUT#item-name` 获得焦点，一次 text 事件后 value = `你好，世界`，3 次派发最大 8.6 ms / 平均 6.9 ms，停止后 Edge 全部退出。手动 Web（DSH 4332 + 回环表单，CDP `Input.imeSetComposition`→`Input.insertText` 驱动真实 Chromium IME 管线，`.tmp/t022-web.mjs`，`.tmp/logs/t022-web.json`，`ok:true`）：点击后活动元素为隐藏 TEXTAREA；组合中间态（`nihao`/候选）未产生 text 请求、也未触达目标；提交后仅 1 个 `{kind:'text',text:'你好，世界'}`，目标收到完整值，textarea 清空，无部分/中间值；强制 `/api/vibe/request` 的 text 请求 500 后目标值不变且出现中文限制提示（`role=status`，无 alert），解除后重试恢复；粘贴事件被 textarea 接管并整段送达；请求状态含 200/500，最大 15.7 ms / 平均 8.1 ms；目标 Edge 全退、真实 `desktop` profile SHA-256 未变、无意外 console error。手动 Desktop（隔离 `DSH_HOME` + 独立 userData，CDP 9223，`.tmp/t022-desktop.mjs`，`.tmp/logs/t022-desktop.json`，`ok:true`）：同样流程通过（提交值、单次请求、失败提示、恢复、粘贴），200 请求最大 59.6 ms / 平均 16.7 ms，失败注入通过渲染进程 fetch 包装完成（`dsh-app://` 无法被 Playwright route 拦截），未改产品代码；目标 Edge 全退、真实 profile 未改。限制：自动化以 CDP 模拟 IME 组合，不能替代 Microsoft Pinyin 系统级真手测；仍建议在 `vibe-dev` Web 与隔离 Desktop 手测组合中途候选、上屏、emoji、超长输入与切换预览。

### - [x] T023 Console 采集与抽屉

- **目标**：CDP `Runtime.consoleAPICalled`/`exceptionThrown`；ring buffer；UI 过滤/清空。
- **验收**：错误/警告可见；上限生效；清空可用。
- **验证**：integration + component test。
- **文件**：`src/host/preview/console.ts`、`src/client/preview/ConsoleDrawer.tsx`、tests。

- **验证结果（2026-10-28）**：contracts 新增 `preview.console.list` / `preview.console.clear` 两个一元方法（`after`/`limit` 严格校验，`MAX_CONSOLE_ENTRIES=500`、单条文本 500 字节），不新增全局路由；host 新增 `src/host/preview/console.ts`：独立 CDP 会话在 `Runtime.enable` 前挂 `Runtime.consoleAPICalled` / `Runtime.exceptionThrown`，按 info/debug/warn/error 分级，异常合并 `description`，来源先 `redactUrl` 再截 512 字节且行号 +1；页面文本先去 ANSI/控制字符并归一 CRLF，再按 UTF-8 截断；ring buffer 500 条 / 64 KiB，超出淘汰最旧并累计 `dropped`，`seq` 跨 clear 单调；`stop()` 移除监听（`off` 可选）、detach 且清空缓冲；采集失败不阻断预览，只把快照能力降为 `console:false`。route 在 `release()` 中先停采集器再停输入/adapter；`consoleList` 未运行 `target_unavailable`、能力缺失 `unsupported`、非法 query `invalid_input`。client 新增 `ConsoleDrawer`：1 s 轮询 `after` 增量、按 id 去重、本地 500 上限、Host `lastSeq` 回退时全量重取、`clearEpoch` 防在途响应回填、all/error/warn/info 过滤、清空同时清 Host 与本地、失败 `role="status"`、来源按纯文本渲染；仅当快照 `capabilities.console` 为 true 时挂到 Canvas；en/zh-CN 文案补齐。`pnpm exec vitest run tests/integration/console tests/component/preview/console-drawer.test.tsx` 3 文件 / 22 用例通过；全量 `pnpm test` 35 文件 / 260 用例通过；`pnpm typecheck` 0 error；`pnpm build` host 116.1 KiB / client 83.4 KiB。手动 Host（真实 Edge + Vite fixture，`.tmp/t023-host.mjs`，`.tmp/logs/t023-host.json`，`ok:true`）：info/warn/error 与异步 throw 均入缓冲（异常文本含 `boom-exception`），Vite/React DevTools 既有日志也正常采集；510 条 `console.log` 后缓冲恰为 500 条、`lastSeq=517`、`dropped=17`、首条 `bulk-10`；clear 返回 `{cleared:500,lastSeq:517}`，快照为空且 seq 不变，随后 `console.error('after-clear')` 得到唯一 `console-518`；停止后目标 Edge 全退。限制：T023 只要求 integration + component，未做 Web/隔离 Desktop 载体手测；异常 `description` 可能自带堆栈，已受单条文本上限约束。
### - [x] T024 Network 采集与抽屉

- **目标**：CDP Network 事件；请求/响应摘要；body 按需；上限与脱敏；UI。
- **验收**：method/url/status/time 可见；4xx/5xx 标记；敏感 header 脱敏。
- **验证**：integration + component test。
- **文件**：`src/host/preview/network.ts`、`src/client/preview/NetworkDrawer.tsx`、tests。

- **验证结果（2026-10-28）**：contracts 新增 `preview.network.list` / `preview.network.clear` / `preview.network.body` 三个一元方法（`after`/`limit` 严格校验，`MAX_NETWORK_ENTRIES=300`、`MAX_NETWORK_BODY_BYTES=64 KiB`），不新增全局路由。host 新增 `src/host/preview/network.ts`：独立 CDP 会话先挂 `requestWillBeSent`/`responseReceived`/`loadingFinished`/`loadingFailed` 再 `Network.enable`（总缓冲 20 MiB、单资源 5 MiB）；请求/响应按 `requestId` 合并，4xx/5xx 记 `error`，`loadingFailed` 的 `canceled` 记 `aborted`；header 上限 64 条、单值 512 字节并先 `redactHeaders`，URL 先 `redactUrl` 再截 512 字节，非 http(s) 请求拒绝；ring buffer 300 条 / 256 KiB，淘汰最旧并累计 `dropped`；采用 revision 游标，pending 行更新后会再次下发，client 按 id 原位替换；`seq` 跨 clear 单调；body 仅按需 `Network.getResponseBody`，文本按 UTF-8 截断（下限 64 字节）、base64 解码后按字节截断，body 不脱敏只截断，失败映射 `not_found`；`stop()` 移除监听、detach 并清空缓冲。route 在 `release()` 中按 console → network → input → adapter 顺序清理；`networkList` 未运行 `target_unavailable`、能力缺失 `unsupported`、非法 query/params `invalid_input`。client 新增 `NetworkDrawer`：500 ms 轮询 revision 增量、按 id 合并、pending→completed 原位更新、`clearEpoch` 防在途响应回填、All/Failed 过滤、4xx/5xx 红色与 `data-error` 标记、清空同时清 Host 与本地、展开时按需取 body 并缓存、header/body 按纯文本渲染、失败 `role="status"`；仅当快照 `capabilities.network` 为 true 时挂到 Canvas；en/zh-CN 文案补齐。聚焦 `pnpm exec vitest run tests/integration/network tests/component/preview/network-drawer.test.tsx` 3 文件 / 27 用例通过；全量 `pnpm test` 38 文件 / 287 用例通过；`pnpm typecheck` 0 error；`pnpm build` host 134.2 KiB / client 102.1 KiB。限制：T024 只要求 integration + component，未做真实 Edge 手测，抽屉在真实载体的布局/轮询开销留 T025/G2；未采集 POST body/WebSocket/SSE 事件。

### - [x] T025 预览工具栏与生命周期

- **目标**：工具栏（目标/URL/刷新/视口/外部打开）；浏览器崩溃/断线提示；关 tab/停目标清理。
- **验收**：操作可用；崩溃可重启；5 s 内进程退出；无孤儿。
- **验证**：手动矩阵 + integration。
- **文件**：`src/client/preview/Toolbar.tsx`、`src/host/preview/session.ts`、tests。

- **验证结果（2026-10-28）**：contracts 新增 `preview.session.navigate` / `preview.session.reload` / `preview.session.viewport` / `preview.targets` 四个一元方法，`PreviewSessionSnapshot` 增加 `kind`，`PreviewStartParams` 支持可选 `kind`，并新增严格参数校验（URL 1..2048 去空白、viewport 有限数值、target 仅 `{id,kind}`）；不新增全局路由。host 把会话服务迁到 `src/host/preview/session.ts`（`route.ts` 仅保留 stream/frame 路由与 re-export）：`snapshot()`、stream 与 `start()` 都会调用 `checkHealth()`，adapter `isAlive()` 为 false 时置 `failed` + `target_unavailable`，只提示不自动重连；重启先 `release()` 旧句柄再取新句柄；reload 无 adapter 实现时回退 `navigate(url)`；`setViewport` 复用目标配置校验（占位 URL），保留 `deviceScaleFactor`，越界 `invalid_input`；`listTargets` 仅暴露 `{id,kind}`。Web adapter 增加 `reload`/`setViewport`/`isAlive`（`ready && browser.isConnected() && !page.isClosed()`），registry 的必选方法校验扩展。client 新增 `Toolbar`（目标下拉、URL 表单、刷新/前往、视口 64–7680 应用、外部打开仅 loopback、状态行、崩溃提示 + Restart/Stop）与 `local-url` 校验；Canvas 1 s 轮询状态、500 ms 帧统计、动作 busy/错误包装、重启复用 start；`lifecycle` 用模块级 active 标记区分内部 tab 切换与面板关闭，只有 shell 卸载才调用 stop（15 s 超时），失败不复活标记。聚焦 `pnpm exec vitest run tests/integration/preview/session-lifecycle.test.ts tests/component/preview/toolbar.test.tsx tests/unit/preview/lifecycle.test.ts` 3 文件 / 14 用例通过；全量 `pnpm test` 41 文件 / 301 用例通过；`pnpm typecheck` 0 error；`pnpm build` host 140.5 KiB / client 115.1 KiB。手动矩阵：Host 真 Edge（`.tmp/t025-host.mjs`，`.tmp/logs/t025-host.json` ok）navigate/reload/viewport 生效，崩溃 101 ms 检出且 1.5 s 后仍 `failed`、Edge 进程 0，重启为新会话，stop 调用 301 ms、进程 4471 ms 内退出、无孤儿；隔离 Desktop（`.tmp/t025-desktop.mjs`，`.tmp/logs/t025-desktop.json` ok，中文载体）工具栏刷新/视口 900×700/导航均生效，Console 与 Network 抽屉在真实载体有数据，杀 Edge 后出现断开提示且不自动重启，Restart 恢复，内部切到“检查”再回“预览”会话保留且无重载，停止后 3820 ms 内 Edge 全退、无孤儿，真实 desktop profile 哈希前后一致。限制：崩溃后不会自动恢复；改 DPR 需重启会话；Desktop 的 `window.open` 返回 null 属正常拦截路径；未在真实载体验证“关闭整个 DSH 面板”触发的 stop（由 lifecycle 单测覆盖）。

### - [x] T026 G2 Preview 评审 [GATE]

- **目标**：验证预览闭环与性能。
- **验收**：10 fps；点击/输入/滚动；Console/Network；停止清理；SPEC 相关条目通过。
- **验证**：手动 + `pnpm test`；记录到 `tasks/todo.md`。
- **文件**：无。

- **验证结果（2026-10-28）**：**G2 通过（GO）**，未改产品代码。基线 `pnpm typecheck` 0 error、`pnpm test` 41 文件 / 301 用例通过、`pnpm build` host 140.5 KiB / client 115.1 KiB。手动矩阵三端均先经工具栏设 1280×800（SPEC FR-PRE-04 口径）：**Host 真 Edge**（`.tmp/t026-host.mjs`，`.tmp/logs/t026-host.json`，`ok:true`）带全页 CSS 动画持续 10 s 得 258–259 帧 / 25.8–25.9 fps（p50 间隔 41–42 ms、p95 49–50 ms）；点击 `#item-name` 聚焦、键入 `hello`、计数器 0→1、滚轮 scrollY 0→267；点击到首帧 49–54 ms、输入 ack 1–2 ms；Console 采集到 log/warn/error/异步 throw（`g2-async-boom`），Network 采集 200 与连接失败（`outcome=error`），`network.body` 602 字节；停止调用 354–377 ms、Edge 1357 ms 内全退、无孤儿。**Web**（`.tmp/t026-web.mjs`，`.tmp/logs/t026-web.json`，`ok:true`）`vibe-dev` + headless Edge 面板，流式模式 10 s 244 帧 / 24.4 fps；聚焦/键入 `hello`/点击计数 1/滚轮 500 均生效；Console 16 条、Network 39 条；停止后 2940 ms Edge 全退、无孤儿。**隔离 Desktop**（`.tmp/t026-desktop.mjs`，`.tmp/logs/t026-desktop.json`，`ok:true`，CDP 9225）流式 10 s 250 帧 / 25.0 fps；聚焦/键入/点击/滚动均生效；Console 32 条、Network 71 条；停止后 4886 ms Edge 全退、无孤儿，真实 `desktop` profile 哈希前后一致。**SPEC 相关条目**：FR-PRE-01/03/06/07/10 由 T025 手动矩阵与 shell 用例覆盖（切 tab 会话保留、重启、视口、外部打开按钮可用、崩溃提示），FR-PRE-02/05/08 本次三端实测，FR-PRE-04 本次实测 ≥10 fps；FR-PRE-09（多目标独立会话）当前仅注册 web 目标，未验证，属 SHOULD，留到多目标任务。输入反馈 <200 ms：Host 点击到首帧 49–54 ms，Web/Desktop 沿用 T021/T022 的请求延迟（最大 39.3/59.6 ms）加 ~40 ms 帧间隔。限制：Desktop 预览 Edge 在后台被遮挡时 rAF 计时器会被 Chromium 节流，测量前脚本用 `SetForegroundWindow` 拉起预览窗口；停止清理 Desktop 4886 ms 接近 5 s 上限；未验证真实“关闭整个 DSH 面板”的 stop（仅 lifecycle 单测）。

---

## M2.5：UI Layout v2（T027 前置）

> 依赖：G2。**阻塞 T027**：T027 的 overlay 需要基于定稿后的画布几何取坐标。范围只限预览页排版与引导文案，不新增功能。
> 依据：`docs/2026-10-28-界面与项目方向.md` 第 2 节；用户《M1界面修改意见》。

### - [x] U01 预览界面精简（Layout v2）

- **目标**：画布优先。状态压成单行；视口等参数移入设置页或“更多”菜单；Console/Network 改为底部常驻 tab + 覆盖式抽屉；补空状态/失败态引导。
- **验收**：
  - 右栏宽 320/400/500px、窗口高 900px：无横向溢出，画布高度 ≥ 面板 60%。
  - 常驻行 ≤ 3（状态条、地址行、底部 tab）；视口宽高输入不再常驻预览页。
  - 抽屉开合不改变画布尺寸；点击/键入/滚动仍正常。
  - 帧率约 25 fps 不下降；浏览器 console 0 error。
  - 手动回归 P1–P5、V1–V6、I1–I8、C1–C5、N1–N6、L1–L7、S1–S7（编号见 `docs/2026-10-28-手动测试手册.md`）。
- **验证**：`pnpm typecheck`、`pnpm test`、`pnpm build`；`vibe-dev` + headless Edge 在 320/400/500px 三档各截图 + 断言；组件测试更新。
- **文件**：`src/client/preview/{Canvas,Toolbar,PreviewTabs,ConsoleDrawer,NetworkDrawer}.tsx`、`src/client/shell/StudioShell.tsx`、`src/client/shell/settings/{SettingsPage,PreviewSettings}.tsx`、`src/client/locales/*.json`、tests（实现无 CSS 文件，全部内联样式）。
- **验证结果（2026-10-28）**：
  - 静态检查：`pnpm typecheck` 0 error；`pnpm test` 43 文件 / 319 用例通过（新增 `preview-tabs.test.tsx`、`preview-settings.test.tsx`，重写 toolbar/console/network/studio-shell 用例）；`pnpm build` host 140.5 KiB / client 140.9 KiB。
  - 真实载体（`.tmp/u01-verify.mjs` → `.tmp/logs/u01-verify.json`，`vibe-dev` + headless Edge 1440×900，右栏强制 320/400/500px，`ok:true`）：三档面板宽均无横向溢出（document/预览根/状态行/地址行 scrollWidth == clientWidth，预览根 scrollHeight == clientHeight）；舞台（画布区域）高 657.6px = 面板 768.6px 的 **85.6% ≥ 60%**，实际位图按 16:9 居中letterbox（320px 宽时位图 304×171 = 22.2%，受几何限制，非布局问题）；常驻行恰 3（工具条/舞台/tab），视口宽高输入 0；抽屉开/关（Console→Network→关）canvas 恒为 304×171；fps 264 帧 / 10.1 s = **26.2 fps**（状态条运行中 · 30 fps 为目标值），≥ 20；点击/键入 `hello`/滚轮 500px 均经 InputLayer 生效；Console 18 条、Network 46 条，tab 标签 `控制台 (17)` / `网络 (42)`；失败态（不可达 4399）显示 3 条检查项 + 重启按钮，重启到良好地址成功；停止后 3086 ms 内 9 个目标 Edge 进程全退、无孤儿、状态回空闲。
  - console：正常流程 0 error；唯一一条 503 是**故意**启动不可达目标时 `preview.session.start` 的设计性错误响应（浏览器对任何 5xx 都会记录），非缺陷。首轮发现并已修复：`/api/vibe/request` 返回 501 `unsupported` 两次（Console/Network 抽屉在 Stop 过程中仍轮询已释放句柄的会话）——`Canvas` 现在在 `busy === 'stop'` 时立即停用抽屉并关闭已开抽屉，末轮 501 = 0。
  - 截图：`.tmp/logs/u01-{320,400,500}.png`、`u01-failure.png`、`u01-stopped.png`。
  - 限制：真实系统中文 IME、外部浏览器打开跳转、以及 P/V/I/C/N/L/S 全量手测矩阵未自动化（本轮覆盖 P1–P5/V1–V6/I1–I8/C1–C5/N1–N6 的脚本等价项，L/S 类（切 tab、关闭面板）沿用 T025 手测与 lifecycle 单测结论）；失败态测试必然产生 1 条 503 日志。

---

## M3：Inspect + Annotation

> 依赖：G2 + **U01**（画布几何定稿，T027 overlay 依赖它）。T028 可在 U01 后与 T027 并行。T030 依赖 T009；T031 依赖 T010/T030；T032 依赖 T031；T033 依赖 T030。

### - [x] T027 拾取 overlay 与选择器

- **目标**：注入脚本、Shadow DOM overlay、hover/click、`Esc`、`Alt+Click`；选择器生成。
- **验收**：不触发页面原点击；选择器唯一或标注“非唯一”；10 个元素抽测通过。
- **验证**：复用 S4 harness + integration。
- **文件**：`src/host/inspect/{inject.ts,selector.ts}`、`src/client/inspect/Picker.tsx`、tests。
- **验证结果（2026-10-28）**：
  - 静态检查：`pnpm typecheck` 0 error；`pnpm test` 49 文件 / 363 用例通过（新增 `unit/preview/picker.test.ts`、`component/inspect/{selector,page-script,picker-ui}.test.ts*`、`integration/preview/{picker-service,picker-edge}.test.ts`，toolbar 用例补 2 条）；`pnpm build` host 159.6 KiB / client 149.1 KiB。完整日志 `.tmp/logs/t027-full.log`、`.tmp/logs/t027-build.log`。
  - 真实 Edge（`tests/integration/preview/picker-edge.test.ts`，Vite fixture 临时端口 + 900×700）：10 种形状全部通过——`data-testid`、唯一 `id`、`aria-label`、`name`、语义 class、`#pick-panel > ul > li:nth-of-type(2)`、重复 class、生成式 `css-1x2y3z`、开放 Shadow DOM `#inner`、深层 `div:nth-of-type(2) > span`；每次 hover 均画出 overlay，点击后 `element.getRootNode().querySelector(selector) === element` 为 true，box 与元素 rect 一致，`unique` 均为 true。
  - 不触发页面原点击：10 次拾取期间页面自身 `click`/`pointerdown` 计数均为 0；关闭模式下的普通点击泄漏 `click:1` 且不计为拾取；`Alt+Click` 在关闭状态下仍拾取 `#email` 并吞掉事件；`Esc` 上报 cancel、移除 overlay、保留上一次拾取；teardown 后 overlay 移除、无 Edge 进程残留。
  - 机制：CDP `Runtime.enable → Runtime.addBinding → Page.addScriptToEvaluateOnNewDocument → Runtime.evaluate`；选择器函数随脚本序列化（模块常量已移入函数体，避免页面内 free variable），`buildPickerScript` 拒绝 esbuild `keepNames` 泄漏；open Shadow DOM overlay（`all: initial`、z-index 2147483647、`pointer-events:none`）、仅顶层帧安装、`pointermove` 穿透 open shadow 命中、捕获阶段吞掉 press/click、重复安装替换旧实例。
  - 降级与生命周期：脚本被页面拒绝时 `capabilities.pick=false` 且预览不失败；navigate/reload 重置 active；释放会话时先 dispose picker 再停 adapter（单测覆盖命令顺序与幂等）。
  - 客户端：工具栏 `⌖` 开关（仅 ready 且 `capabilities.pick` 时可用）、拾取中顶栏提示 + 画布 crosshair、拾取卡片（selector 可整段选中复制、唯一/非唯一徽标、tag/classes/box、可收起）；轮询 active 300 ms / idle 1000 ms；Esc 由页面上报后 UI 自动同步。
  - 限制：拾取卡片只做组件测试（T027 验证要求为 S4 harness + integration），未做 `vibe-dev` 截图；`text/html/role/source` 仍为空占位，由 T028/T029 填充。

### - [x] T028 元素上下文提取

- **目标**：DOM 片段、文本、role/name、box、可见性；深度/长度上限。
- **验收**：DOM ≤ 2 KB；文本 ≤ 200 字；box/role 正确；单测通过。
- **验证**：`pnpm test -- tests/unit/inspect-context`。
- **文件**：`src/host/inspect/{dom,accessibility}.ts`、tests。
- **验证结果（2026-10-28）**：
  - 静态检查：`pnpm typecheck` 0 error；`pnpm test` 51 文件 / 384 用例通过（新增 `tests/unit/inspect-context/{dom,accessibility}.test.ts` 2 文件 / 20 用例；`unit/preview/picker.test.ts` 补 T028 字段解析与上限断言；`component/inspect/page-script.test.ts` 更新 payload）；`pnpm build` host 172.8 KiB / client 149.1 KiB。日志 `.tmp/logs/t028-{typecheck,full,build}.log`。
  - 页面侧：`src/host/inspect/dom.ts` 的 `extractDomContext()` 克隆节点、去掉 `script/style/template/noscript`、深度 ≤ 6、元素节点 ≤ 200，`outerHTML` 空白归一后按 UTF-8 截到 2048 B（连同 `…` 计入预算，半截标签回退到最后一个完整标签）；文本取 `innerText`（缺失时用去脚本克隆的 `textContent`），空白折叠后截到 200 码点（含 `…`）；可见性 = 已连接、无 `hidden`、rect 宽高 > 0、`display/visibility/opacity` 非隐藏、`checkVisibility({checkOpacity,checkVisibilityCSS})` 不否决。
  - 无障碍：`src/host/inspect/accessibility.ts` 的 `describeAccessibility(element, roles)` 先按 `aria-labelledby → aria-label → 原生（alt/value/label/legend/caption/figcaption）→ title → placeholder → 文本内容` 计算名称（landmark 不用文本内容），再取显式 `role`（白名单 `ARIA_ROLES`，非法 token 丢弃）或原生映射（button/a/input 分类型/select/textarea/h1–h6/img/nav/main/aside/form/section/table/tr/td/li 等）；名称截 200 码点。
  - 信任边界：页面回传的 `html/text/role/name/visible` 在 `normalizePickedElement()` 里经 `normalizeDomSnippet`（≤ 2 KB UTF-8，去控制字符）、`normalizeElementText`（≤ 200 码点）、`normalizeRole`（单 token + ARIA 白名单）、`normalizeAccessibleName`、`normalizeVisibility`（仅字面 `true`）重新校验；`ElementContext` 新增 `name` 与 `visible` 并更新 `isElementContext`，注解文本同步输出 `name`/`visible`。
  - 注入复用：`buildPickerScript()` 组合 `buildSelector` + `extractDomContext` + `describeAccessibility` + `installVibePicker`，角色白名单以 JSON 参数传入页面（避免序列化函数引用模块常量），仍拒绝 esbuild `keepNames` 泄漏；提取异常只让该字段留空，不影响拾取。
  - 真实 Edge（`tests/integration/preview/picker-edge.test.ts`）10 种元素：role/name/text/visible 全部符合预期（button/input/li/span、aria-label、Shadow DOM 内按钮、nth-of-type 路径），html 非空且 ≤ 2048 B，box 仍与元素 rect 一致。
  - 限制：无障碍名称是近似实现（非完整 accessibility tree），`aria-owns`/`aria-describedby` 与嵌套 landmark 特例未覆盖；拾取卡片尚未展示 text/role（T029/T030 使用这些字段）。

### - [x] T029 源码适配（React/Vue/Svelte）

- **目标**：React fiber、Vue `__file`、Svelte `__svelte_meta`；不可用回退。
- **验收**：30 个元素 ≥ 80%；生产态/无 source 时不报错；回退明确。
- **验证**：三 fixture + `pnpm test -- tests/e2e/source-adapters`。
- **文件**：`src/host/inspect/source/{react,vue,svelte,index}.ts`、tests。
- **验证结果（2026-10-28）**：
  - 静态检查：`pnpm typecheck` 0 error；`pnpm test` 52 文件 / 404 用例通过（新增 `tests/unit/inspect-context/source.test.ts` 17 用例；`component/inspect/page-script.test.ts` payload 补 `source` 并新增页面内适配器断言；`component/inspect/picker-ui.test.tsx` 新增 PickCard 源码行；`unit/preview/picker.test.ts` 补脚本组合断言）；`pnpm build` host 181.0 KiB / client 150.0 KiB。日志 `.tmp/logs/t029-{vitest-3,build,e2e-2}.log`。
  - E2E：`pnpm test:e2e` 9 用例通过（fixture 3 + 新增 `tests/e2e/source-adapters.spec.ts` 6）。三 fixture `fixtures/source/{react,vue,svelte}` 各 30 个 `id` 元素，dev 下 30/30 命中（框架 + 文件 basename + 行号 ±2，实际 0 miss，高于 80% 门槛），控制台/页面错误为 0；每个框架另用真实鼠标点击 `#title` 复核与合成点击一致。
  - 适配器与回退：`react.ts` 先读 `@react-dev-inspector/babel-plugin` 注入的 `data-inspector-relative-path/-line/-column`（React 19 无 `_debugSource`），再走 React 18 dev fiber `_debugSource`，否则 `null`；`vue.ts` 先读 vnode 隐藏 prop `__v_inspector` 与 `__vue_inspector_store__.vnodeToPos`，再读遗留 `data-v-inspector`，最后组件 `__file`（仅文件、无行号），否则 `null`；`svelte.ts` 从元素向上 ≤ 64 层读 `__svelte_meta.loc`，否则 `null`。每个适配器全程 `try/catch`，页面对象被改写只会退化为 `null`，不影响拾取。
  - 生产回退：三个 fixture 用 Vite `build()` + `preview()`（输出 `.tmp/source-adapters/<框架>`）跑同一拾取脚本，30/30 拾取仍成功且 `source === null`，无控制台/页面错误——无 source 不是错误，UI 显示“无源码信息”。测试内显式固定 `process.env.NODE_ENV`，否则先启动的 dev server 会把后续 build 的 Vue/Svelte 插件留在 dev 模式而误带 `__file`/`__svelte_meta`。
  - 信任边界：页面回传的 `source` 经 `normalizeSourceContext()`（`src/host/inspect/source/index.ts`）重新校验：框架白名单、文件去控制字符/折叠空白/截 512 码点、`via` 限 `SOURCE_VIAS` 风格 token、行列为 0–1,000,000 的整数，越界置 `null`；未知字段丢弃。
  - 注入复用与依赖：仍由 `buildPickerScript()` 用 `toString()` 组合 `reactSource/vueSource/svelteSource` 并作为第 5 个参数传给 `installVibePicker`，未改 T027/T028 结构；未新增依赖（`@react-dev-inspector/babel-plugin`、`vite-plugin-vue-inspector`、`@sveltejs/vite-plugin-svelte` 均已在 devDependencies）。
  - 限制：React 19 需在目标项目 dev 构建里启用 inspector babel 插件才有一级路径；Vue `__file` 回退只有文件没有行号（不计命中）；Svelte 4 的 `add_location` 与生产态均无行号；`spikes/s4/REPORT.md` 的结论仍适用于手写 fixture，真实项目插件的版本差异需在 G3 复核。

### - [x] T030 标注模型、存储与文本渲染

- **目标**：`Annotation` schema、序列化、文本渲染、预算、`.vibe/annotations` 存储。
- **验收**：round-trip；≤ 4 KB；不可信包裹；坏数据回退。
- **验证**：`pnpm test -- tests/unit/annotation`。
- **文件**：`src/contracts/annotation/*`、`src/host/inspect/annotation-store.ts`、tests。
- **验证结果（2026-10-28）**：
  - 模型与渲染：`src/contracts/annotation.ts`（T009 已建）提供 `Annotation`/`isAnnotation`/`serializeAnnotation`/`deserializeAnnotation`/`renderAnnotationText`；本次新增并导出 `isAnnotationId`（id 直接用作 `.vibe/annotations/<id>.json` 文件名，正则禁止路径分隔符与前导点），`isAnnotation` 复用它。
  - 存储：新增 `src/host/inspect/annotation-store.ts`。`save()` 先 `isAnnotation` 校验、序列化后按 UTF-8 字节限 64 KiB，再在 `.vibe/annotations` 同目录写 `wx` 临时文件并 `rename` 原子替换；`read()` 对缺失、损坏 JSON、形状不合法、超过 64 KiB、symlink 或解析到目录外的文件一律返回 `null`；`list()` 只认 `<合法 id>.json`、跳过坏文件、按 `createdAt` 倒序（同时间按 id）；`remove()` 返回是否真的删除；`.vibe` 或 `.vibe/annotations` 为越界 junction/symlink 时抛 `path_outside_project`。`src/host/index.ts` 导出 store 与常量。
  - 验收对应：`tests/unit/annotation/annotation-store.test.ts`（10 用例）覆盖 save→read→render 往返、渲染结果 ≤ `ANNOTATION_BUDGET_BYTES`（4 KB）且 `<untrusted-page-content>` 边界在磁盘往返后仍只出现一次、损坏/形状非法/超大文件回退为 `null` 且 `list` 跳过、非法与超限存储被拒且不落盘、非法 id 不触达文件系统、删除与空历史、`.vibe` junction 越界拒绝；原有 `tests/unit/contracts/annotation.test.ts` 9 用例继续通过。
  - 静态检查与构建：`pnpm typecheck` 0 error；`pnpm test` 53 文件 / 414 用例；`pnpm build` host 192.8 KiB / client 150.0 KiB。日志 `.tmp/logs/t030-{typecheck,test,build}.log`。
  - 限制：store 尚未接入 host 服务/agent 工具（T031 用模型、T033 做历史列表与搜索）；未替目标项目写 `.vibe/annotations` 的 gitignore；同一 id 并发保存以最后完成的 `rename` 为准，无文件锁；未做跨进程历史大小/保留期清理（`retentionDays` 属 T033/G3）。

### - [x] T031 标注气泡与队列

- **目标**：元素旁气泡、侧栏队列、编辑/取消/发送；空状态。
- **验收**：拾取 → 写意见 → 放入对话 ≤ 3 步；组件测试通过。
- **验证**：`pnpm test -- tests/component/annotation` + 手动。
- **文件**：`src/client/inspect/{AnnotationBubble,AnnotationQueue}.tsx`、tests。
- **验证结果（2026-10-28）**：
  - 气泡：`src/client/inspect/AnnotationBubble.tsx` 导出纯函数 `placeBubble`（把元素 `box` 按 `frame/viewport` 缩放后放在元素下方，越界右移夹紧、下方不足时翻到上方，帧小于气泡时贴边钳制，零视口按 1 px 防除零）与 `AnnotationBubble`（`role=group`、代码头 `tag.classes`、`autoFocus`、2 000 字符上限、空意见拒绝并以 `role=status` 说明、`Ctrl/Cmd+Enter` 保存、`Esc` 取消）。
  - 队列：`src/client/inspect/AnnotationQueue.tsx` 提供模块级 store（`useSyncExternalStore`：`addAnnotationToQueue`/`updateQueuedAnnotation`/`removeQueuedAnnotation`/`clearAnnotationQueue`/`annotationQueueSnapshot`，快照在下次变更前保持同一引用）、`createElementAnnotation`（复用 T030 `Annotation` 与 `asTargetId`）、`renderAnnotationText` 发送文本；列表最新在前，显示选择器、时间、源码末段行、意见，动作“发送到对话/编辑/移除”，编辑支持保存/取消与空值提示；空态复用 shell `EmptyState`。
  - 发送：注入式 `AnnotationSender`，默认 `copyAnnotationToClipboard(renderAnnotationText(...))`（S2 回退）；**只在点击时发送**，成功后移除草稿并显示发送器返回消息或默认文案，失败保留草稿并 `role=alert`；发送中禁用该条动作。未接 composer，T032 再替换发送器。
  - 接线：`Canvas.tsx` 在拾取后按舞台框计算 `placeBubble` 并把保存结果入队，同时显示“已加入队列 / 查看队列”提示；`StudioShell.tsx` 的标注页签渲染队列，并在有草稿时给 tab 加数量徽标（`aria-hidden`，不改变可访问名）。两语各 +20 key，key 集合 160/160 一致。
  - 验收对应：`tests/component/annotation/annotation-bubble.test.tsx`（11）、`annotation-queue.test.tsx`（19）、`annotation-shell.test.tsx`（2），覆盖定位/空意见/Ctrl+Enter/Esc、增删改与通知、无自动发送、发送成功/失败/剪贴板回退/发送中禁用、跨重挂载保留、壳层徽标与列表、中文文案。
  - 静态检查与构建：`pnpm typecheck` 0 error；`pnpm test` 56 文件 / 446 用例；`pnpm build` host 192.8 KiB / client 179.4 KiB。日志 `.tmp/logs/t031-{typecheck,test,build}.log`。
  - 限制：队列只在面板会话内存中，重开 DSH 面板即清空（持久化/历史属 T033）；未做 `vibe-dev` + headless Edge 的真实气泡定位截图，3 步闭环的真机证据留 G3/T034；尚未接 composer，发送目前落到剪贴板；气泡位置在视口变化后不重算（拾取时一次计算），滚动页面时元素框仍是拾取瞬间的值。

### - [x] T032 Composer handoff

- **目标**：按 S2 结论走公开 API 插入草稿；不自动发送；截图/剪贴板回退。
- **验收**：文本 100% 成功；不自动提交；附件路径或剪贴板回退可用；切会话不串。
- **验证**：手动 Web/Desktop + integration。
- **文件**：`src/client/inspect/handoff.ts`、`src/client/inspect/handoff.test.ts`。
- **验证结果（2026-10-28）**：
  - 桥接：`src/client/inspect/handoff.ts` 用 `conversation.input.left` 的作用域 slot（id + order + `inject: (sessionId) => ({ sessionId })`）取公开 `inputActions`；模块级 `Map<sessionId, attachment>` + `activeSessionId`，只在快照变化时通知；`ComposerHandoffSlot` 为 null 渲染，只 attach/detach 并用 `useInput` 镜像草稿/阶段，不写输入。
  - 插入：`handoffAnnotationText` 优先 `captureInsertion()` + `insertText(text, span)`（用户已有草稿时前置 `\n\n`），`insertText` 明确返回 `false` 时才 `setDraft(草稿 + 文本)`；抛错或没有 composer 时 `copyTextToClipboard` 回退。任何路径都不调用 `submit`，发送器 `createComposerHandoffSender` 返回“已插入对话草稿，尚未发送。”或剪贴板文案。
  - 接线：`src/client/index.ts` 注册 slot；`StudioShell.tsx` 把发送器注入 T031 `AnnotationQueue` 的 `send`；两语各 +1 key（`annotation.item.inserted`），复用 `renderAnnotationText`。
  - 验收对应：`tests/component/annotation/composer-handoff.test.tsx` 20 用例覆盖光标插入/分隔符/`false`→`setDraft`/抛错与缺 composer→剪贴板/从不 submit/会话隔离（后挂载生效、过期 detach 忽略、退回上一会话、各会话草稿独立）/快照稳定性与通知次数/两语文案；`tests/component/annotation` 4 文件 / 52 用例。
  - 手动 Web（`.tmp/logs/t032-web.json`，`ok:true`）：真实会话拾取 → 队列 1 → 发送后 composer 含完整标注、面板外 marker 0、3 s 后仍在（未自动提交）、队列清空、草稿按会话持久化（`localStorage['dsh.conversation.<id>']`）；新建会话 composer 为空且新会话草稿不含 marker；切回原会话草稿仍在、marker 仅出现在 composer；console 0 error。
  - 手动隔离 Desktop（`.tmp/logs/t032-desktop.json`，`ok:true`）：拾取 `#root > main > section:nth-of-type(2) > form`（唯一 1）→ 保存 → 发送后状态“已插入对话草稿，尚未发送。”、composer 含完整标注、面板外 0（点击前/后/3 s 后）、队列清空、草稿按会话持久化；停止预览目标 Edge 9 个 PID → 0、真实 `desktop` profile 哈希未变；3 条启动期 503 属隔离宿主预热噪声，无 pageerror。
  - 静态检查与构建：`pnpm typecheck` 0 error；`pnpm exec vitest run tests/component/annotation` 4 文件 / 52 用例；`pnpm test` 57 文件 / 466 用例；`pnpm build` host 192.8 KiB / client 184.7 KiB。日志 `.tmp/logs/t032-{typecheck,test,build}.log`。
  - 限制：未接附件（S2 无公开附件 API，截图仍“复制 + 手动粘贴”，T034/G3 复核）；隔离 Desktop 载体点 `新建会话` 不建会话（`.tmp/logs/t032-desktop-probe{,2}.json`：行不变、无 toast、无报错），跨会话隔离以 Web 手动 + 组件测试为准；草稿持久化依赖 DSH 自身 `localStorage`，本项目不另存。

### - [x] T033 标注历史

- **目标**：列表、搜索、重新打开、删除；持久化。
- **验收**：重启后仍在；坏数据不崩溃；删除生效。
- **验证**：`pnpm test -- tests/unit/annotation-history` + 手动。
- **文件**：`src/host/inspect/history.ts`、`src/client/inspect/History.tsx`、tests。
- **验证结果（2026-10-28）**：
  - 契约：`src/contracts/annotation.ts` 新增 `AnnotationHistoryQuery`/`Entry`/`Result` 与 `isAnnotationHistoryQuery`、`isAnnotationIdParams`、`matchesAnnotationQuery`、`toAnnotationHistoryEntry`；查询上限 200 字符，`limit` 默认 50、最大 200；搜索对 id/targetId/意见/选择器/标签/可访问名/文本/源码文件做大小写不敏感子串匹配（中文同样生效）；列表项只带摘要（意见截断 300 字符 + `…`、选择器/标签/源码位置），不带 `element.html`。`src/contracts/transport.ts` 新增 `annotation.history.{list,get,save,remove}`。
  - Host：`src/host/inspect/history.ts` 新增 `AnnotationHistoryService`（`list`/`get`/`save`/`remove`）与 `registerAnnotationHistoryMethods`；`list` 返回 `{entries,total,skipped}`，`get` 对缺失/损坏返回 `not_found`，`remove` 对未知 id 返回 `{removed:false}`；store 错误映射为稳定码（`invalid_annotation`/`annotation_too_large`→`invalid_input`、`project_missing`→`not_found`、`path_outside_project`→`permission_denied`、`invalid_project_path`→`invalid_config`、`io`→`internal`）。`annotation-store.ts` 新增 `listWithIssues()`（`list()` 委托它），坏 JSON、空文件、字段不合法、超 64 KiB、符号链接/越界文件计 `skipped` 而不抛错；`src/host/index.ts` 用 `ctx.effect` 注册四个方法并把 `annotationHistory` 放进 `ctx.provide('vibeStudio')`。
  - Client store：`src/client/inspect/history-store.ts` 沿用 T031 模块级写法（`useSyncExternalStore` + 注入式 `AnnotationHistoryApi`），`requestSeq` 保证快速输入时最新请求胜出；`persistAnnotation` 失败返回 `false` 不抛；`reopenAnnotationFromHistory` 只把记录放回队列，`removeHistoryAnnotation` 删除后刷新列表。
  - UI：`src/client/inspect/History.tsx` 渲染标题/计数、搜索框、加载/错误（可重试）/空态/无匹配（可清空搜索）/坏数据提示，条目显示选择器、本地时间、源码末段、意见，动作为“重新打开/删除”，删除需二次确认；全部动作带 `data-vibe-history-*` 钩子。`StudioShell.tsx` 在标注页签把队列与历史并列，并向队列注入 `persist`；`Canvas.tsx` 气泡保存后写入历史，失败只把提示降级为“已加入队列，但没能保存到历史。”；`AnnotationQueue.tsx` 编辑保存后写穿历史（`persist` 可选，既有队列用例不受影响）。两语各 +23 key，key 集合 184/184 一致。
  - 验收对应：`tests/unit/annotation-history/history.test.ts` 27 用例（排序/摘要字段/意见截断/空目录/limit 与 total/坏文件与超限跳过/查询校验/越界链接/搜索各字段与中文/`get` 缺失与损坏/保存校验与覆盖/删除与重启后仍删除/unary 信封 400 与 404/注入 store）；`tests/component/annotation/annotation-history.test.tsx` 14 用例（空态、条目渲染、坏数据提示、错误重试、中文、搜索与清空、重新打开入队且不发送、打开失败、两步删除/取消/已不存在/失败保留、与队列互不干扰）。
  - 验收对应（手动，`.tmp/logs/t033-history.json`，`ok:true`）：真实 Host 通过 `annotation.history.save` 写入 2 条（HTTP 200，磁盘 2 文件）→ 面板列出 2 条 → 搜索“品牌色”只剩 1 条 → 重新打开后队列 1 条、composer 仍为空（未自动发送）→ 停 Host、写入坏文件 `ann-t033-broken.json` → 重启后列表仍 2 条并提示“已跳过 1 个无法读取的标注文件。”→ UI 两步确认删除 1 条：状态“标注已删除。”、该文件已删、另一条仍在、列表剩 1；面板无 pageerror（7 条 DSH 自身 mux/资源断线属停/重启噪声，单独记录）。清理只删本轮 3 个 id，空的 `.vibe/annotations`、`.vibe` 已移除，端口无 LISTEN 残留。
  - 静态检查与构建：`pnpm typecheck` 0 error；`pnpm test` 59 文件 / 507 用例；`pnpm build` host 199.8 KiB / client 202.1 KiB。日志 `.tmp/logs/t033-{unit,component,full,typecheck,build,history}.log`。
  - 计划偏差/限制：客户端 store 命名为 `history-store.ts`（`history.ts` 与 `History.tsx` 仅大小写不同，会被 TS `forceConsistentCasingInFileNames` 拒绝）；列表按 `limit` 截断但搜索在 Host 端对全量过滤（当前目录规模可接受，未做索引/分页）；历史仅是本地记录，不进入聊天、不随发送删除；保存失败不影响队列；未接 region/截图来源的历史展示。

### - [x] T034 G3 Inspect 评审 [GATE]

- **目标**：验证圈选/标注/发送闭环与预算。
- **验收**：50 元素源码 ≥ 80%；标注 ≤ 4 KB；3 步内进 composer；不自动发送。
- **验证**：手动 + `pnpm test`；记录结果。
- **文件**：无。
- **评审结果（2026-10-29，不改产品代码）**：
  - 基线：`pnpm typecheck` 0 error；`pnpm test` 59 文件 / 507 用例；`pnpm test:e2e` 9/9（含三框架 dev 各 30/30、生产各 30/30 `source: null`）。日志 `.tmp/logs/g3-{typecheck,test,e2e}.log`。
  - ① 50 元素源码命中：**通过**。评审脚本 `.tmp/g3/source-sample.ts`（真实 `buildPickerScript` + `normalizePickedElement`，Vite dev server + headless Edge）在 React 17 / Vue 17 / Svelte 16 共 50 个元素上命中 50（100%，门槛 80%），0 miss、0 console/pageerror，结果 `.tmp/logs/g3-source.json`。与 `pnpm test:e2e` 的 90 元素（30×3，全部命中）互相印证。
  - ② 标注 ≤ 4 KB：**通过**。`.tmp/g3/budget.ts` 走真实 `renderAnnotationText`：常规中文 1,235 B；2,000 字中文 + >2 KB HTML 4,094 B；2,000 ASCII 4,096 B；1,000 emoji 4,096 B，均 ≤ 4,096 且无断开的代理对（`.tmp/logs/g3-budget.json`）。真实载体 `.tmp/g3/live.mjs`：2,000 字中文意见送入 composer 后实测 **4,095 B**。
  - ③ 3 步内进 composer：**初评未达标 → 用户批准返工后通过**。初评实测（不改产品代码）动作为：开启“拾取”(1) → 点击画布元素(2) → 输入意见 + `Ctrl+Enter` 保存(3) → 点击“查看队列”(4) → 点击“发送”(5)；从点击元素算起 4 个动作，根因是预览页签没有发送入口。返工：保存通知新增“发送到对话”（`src/client/inspect/AnnotationSaveNotice.tsx`，由 `StudioShell` 注入 composer handoff 发送器），复测动作为 点击元素(1) → 输入 + 保存(2) → 发送(3)，**3 个动作直达 composer**；计入“开启拾取”为 4 个（原先 5 个）。证据 `.tmp/logs/g3-live.json`（`ok:true`，动作序列 `pick-element → save-bubble → send-now`）。
  - ④ 不自动发送：**通过**。保存气泡后 composer 仍为空、页面外 marker 0；点击发送后状态“已插入对话草稿，尚未发送。”，4 s 后 composer 文本逐字节不变（4,095 B），面板外 marker 0，无用户消息出现，console 0；`handoff.ts` 只用 `captureInsertion`/`insertText`/可选 `setDraft`，无 `submit`/`send` 路径。
  - 附带发现（非本次验收阻断项）：2,000 字中文意见在 composer 里被截到约 1,617 字（4,095 B 预算），气泡没有“已截断”提示；`fixtures/vite-basic` 预览拾取 `source: null`（真实项目需装 dev 构建插件，属 T029 已知限制）；保存时面板不在标注页签，`[data-vibe-annotation-item]` 计数为 0 属测量时序，非缺陷；评审写入的 `.vibe/annotations/a-mvsaxlbb-1.json` 已删除，端口与 Edge 无残留。
  - 返工验证（经用户批准，仅动保存通知与发送路径，不碰拾取/上下文/预算）：`pnpm typecheck` 0 error；`pnpm test` 60 文件 / 514 用例（新增 `tests/component/annotation/annotation-save-notice.test.tsx` 7 用例：不自动发送、成功清队列、无消息回退剪贴板文案、失败保留队列并可重试、发送中禁用、历史失败仍可发送、中文文案）；`pnpm test:e2e` 9/9；`pnpm build` host 199.8 / client 204.1 KiB；真实 Web 复测 `.tmp/logs/g3-live.json` `ok:true`（composer 4,095 B ≤ 4,096、保存后 composer 空、发送后 4 s 逐字节不变、面板外 marker 0、发送后队列 0 条、console 0）。
  - 结论：**返工后 4 项验收全部通过，G3 GO**。第 3 项按用户确认的口径“点元素 → 保存 → 发送 = 3 次点击”达标（另需先开启拾取，如实记录为额外 1 次点击）；附带问题（2,000 字中文意见在 composer 截断到约 1,617 字且无提示、`fixtures/vite-basic` `source: null` 属 T029 已知限制）不阻断验收，已记入 HANDOFF 遗留。

---

## M3.5：M3 界面优化（用户《M3修改意见》）

> 依赖：M3 已合并 `main`。范围只限标注气泡、队列与历史的界面和状态逻辑；不改拾取、上下文、预算、存储格式与发送语义（仍不自动提交）。依据：用户本地界面审查材料（未入库）与 `docs/2026-10-28-界面与项目方向.md` §1。

### - [x] U02 标注发送入口与状态归位

- **目标**：气泡增加直达发送；状态提示从列表底部移入对应卡片，随该标注的操作同步更新或解除；历史删除改为弹窗确认。
- **验收**：
  1. 气泡按钮顺序为“加入标注队列 / 发送到对话 / 取消”；点击“发送到对话”= 保存到历史 + 插入对话草稿（不自动提交），失败保留队列草稿可重试。
  2. 所有状态提示只出现在对应标注卡片内、“移除/删除”按钮右侧；队列与历史列表底部不再有状态行。
  3. 状态按标注 id 同步：重开 → 历史卡片显示“已重新放入上方队列，尚未发送。”；队列移除该条 → 该状态解除；队列/气泡/通知发送成功 → 两个列表中的该状态都解除（发送结果只在气泡保存通知里显示）；发送失败 → 卡片内提示且保留草稿。
  4. 历史删除改为弹窗确认，取消/Esc 可退出；删除成功后无残留“标注已删除”提示，失败在弹窗内提示。
  5. `pnpm typecheck` 0 error、`pnpm test` 全绿、`pnpm build`、`pnpm test:e2e` 9/9；`vibe-dev` + headless Edge 实测按钮排版与状态流转（DOM 断言 + 截图）。
- **验证**：组件测试覆盖气泡三按钮顺序与发送、队列/历史状态同步、删除弹窗；真实载体手测。
- **文件**：`src/client/inspect/{AnnotationBubble,AnnotationQueue,History,AnnotationSaveNotice}.tsx`、新增 `src/client/inspect/annotation-status.ts`、`src/client/preview/Canvas.tsx`、`src/client/locales/*.json`、tests。
- **结果（2026-10-29）**：新增 `annotation-status.ts`（模块级 `Map<id, {kind, message}>` + `useSyncExternalStore`，队列/历史按 id 共享同一条提示；`setAnnotationStatus` 同值不重复通知，`clearAnnotationStatus` 用于移除/编辑/删除）。`AnnotationBubble` 增加 `onSend` 与三按钮行（`加入标注队列 / 发送到对话 / 取消`，发送为强调色，`data-vibe-bubble-send` 与队列的 `data-vibe-annotation-send` 区分；`Ctrl+Enter` 仍只入队），`Canvas` 新增 `queuePickedComment`/`sendPickedComment`（发送 = 入队 + 落盘 + `sendQueuedAnnotation`，落盘失败只降级提示、不阻断发送），`QueueNotice` 改为 `{annotation, persisted, sent}`。`AnnotationSaveNotice` 新增 `sent`/`initialMessage`，气泡直达发送的结果在通知挂载后到达也能显示，并把“发送”按钮收起。队列/历史底部状态行删除，提示改到卡片内“移除/删除”右侧；队列移除与编辑会清除该 id 的提示；历史重开写“已重新放入上方队列，尚未发送。”，发送成功清除该 id 的状态（两个列表同时解除；发送结果仍由 `sendQueuedAnnotation` 返回，供气泡保存通知显示）。历史删除改为 `role="dialog"` 弹窗（遮罩点击/Esc/取消可退出，失败提示留在弹窗内），删除成功后不再残留“标注已删除”。两语：+`annotation.bubble.send`、+`annotation.history.deleteConfirm.{title,body}`，−`annotation.history.{deleted,gone}`（184→185，en/zh 对齐）。
- **验证结果（2026-10-29）**：`pnpm typecheck` 0 error；`pnpm test` 60 文件 / **529 用例**（新增 12：气泡三按钮顺序、气泡发送、`Ctrl+Enter` 不入发送、队列卡片内提示位置、移除清提示、发送失败提示在卡片内、历史提示位置、队列发送替换重开提示、队列移除清历史提示、删除弹窗确认/取消/Esc/已消失/失败、通知 `sent` 初值与挂载后到达、失败保留重试）；`pnpm build` host 200.6 / client 210.7 KiB；`pnpm test:e2e` 9/9。真实载体（`.tmp/u02-verify.mjs` → `.tmp/logs/u02-verify.json`，`ok:true`，0 console error，12 个动作）：气泡按钮为“加入标注队列/发送到对话/取消”；点“发送到对话”后通知“已插入对话草稿，尚未发送。”、composer 含完整标注、面板外 marker 0、队列 0 条、历史 1 条（首版此处显示发送结果，修正后为空）、列表底部状态 0 条；重开后队列 1 条、两边显示“已重新放入上方队列，尚未发送。”；队列移除后历史提示清空；删除弹窗 Esc/取消均退出且条目保留，确认后条目消失、无残留提示；3 s 后 composer 逐字节不变（未自动提交）。截图 `.tmp/logs/u02-{01-bubble,02-history-status,03-delete-dialog}.png`。清理：测试写入的 `.vibe/annotations` 与其空目录已删除，4320/4338 无监听残留。

### - [x] U03 拾取注入与重开会话恢复（用户实测反馈）

- **目标**：修掉用户实测的三类现象——“element picking is unavailable on this page”、点击选不中元素、面板内停止再启动后要好一会儿（或只能刷新页面）才能选中。不改拾取交互、选择器、上下文与预算。
- **验收**：
  1. 页面自身 reload / 导航（含 dev server 重启后的 HMR 整页刷新）后，不重启预览即可继续拾取，不再出现 “unavailable on this page”。
  2. 页面自身导航完成后，面板的拾取态与地址/提示复位，不会停在“正在拾取”而点击无效。
  3. 面板内“停止 → 再启动”后，新会话的第一次点击即显示气泡，不被上一会话的关闭记录挡住。
  4. 真正无法注入时（如错误页、`data:`/`about:blank` 等）仍给出原错误，不静默失败。
  5. `pnpm typecheck` 0 error、`pnpm test` 全绿（除已知环境误报）、`pnpm build`、`pnpm test:e2e` 9/9。
- **验证**：`tests/unit/preview/picker.test.ts`、`tests/component/inspect/picker-ui.test.tsx` + 真实载体 `.tmp/verify-pick-recovery.mjs`。
- **文件**：`src/host/inspect/inject.ts`、`src/client/inspect/Picker.tsx`、`tests/unit/preview/picker.test.ts`、`tests/component/inspect/picker-ui.test.tsx`。
- **结果（2026-10-29）**：三个独立成因。① **`Page.addScriptToEvaluateOnNewDocument` 没有 `Page.enable` 就是空操作**：CDP 接受调用并返回 identifier，但 Chromium 不会把它应用到后续文档（Edge 实测：加 `Page.enable` 前 reload 后 `window.__vibePicker` 为 `undefined`，加上后存在）。此前只在首个文档里 `Runtime.evaluate` 装过一次，所以任何 reload/导航后拾取都失效，面板显示 “element picking is unavailable on this page”，只有重启预览才恢复。现 `install()` 在 `Runtime.addBinding` 之前先 `Page.enable`。② **页面驱动的导航让 Host 的 `activeNow` 残留为 true**：新文档里的 picker 是空闲的，面板却仍显示“正在拾取”，点击无反应。现监听 `Page.frameNavigated`，只在顶层帧（`frame.parentId === undefined`）复位 `activeNow`，子帧导航不动。③ **客户端 `dismissedSeq` 跨会话残留**：Host 的 `seq` 在每个新会话从 0 重新计数，上一会话关闭过的序号会挡住新会话的首次拾取（`state.seq > dismissedSeq`）。现 `enabled` 变 false 时清零 `dismissedSeq`。另加防御性修复：`activate()` 发现当前文档没有脚本时，先就地重装一次再重试启动，仍失败才抛原错误。
- **验证结果（2026-10-29）**：`pnpm typecheck` 0 error；`pnpm test` 60 文件 / **533 用例**，通过 532，1 个已知环境误报（`tests/integration/preview/picker-edge.test.ts` 的“无 Playwright Edge 残留”断言看到用户正在运行的 `vibe-dev`（4317）预览 Edge，与本改动无关）；`pnpm build` host 201.1 / client 210.7 KiB；`pnpm test:e2e` 9/9（另跑）。真实载体（`.tmp/verify-pick-recovery.mjs` → `.tmp/logs/verify-pick-recovery.json`，`ok:true`，0 console error）：基线拾取气泡 true；页面自身 reload 拾取态先复位、新文档里 `PROBE-PARSE/LOAD object`（脚本已注入）、再拾取气泡 true；页面自身 `location.href` 导航同样；导航到不可达端口得到“preview page is not reachable”，回到活页后不需重启即可拾取；面板内“停止 → 再启动”后首次点击气泡 true。
- **清理**：验证脚本用一次性 `vibe-dev`（4341）与临时静态服务（4323/4322），结束 `taskkill /T /F` 全清；未触碰用户的 4317 与 `desktop`/`web` profile；`.tmp/` 脚本与日志未入库。
- **合并（2026-10-29）**：用户手测确认后，`task/m3-ui-refine` 推送 `origin` 并以 `--no-ff` 合并入 `main`（合并提交 `1067e52`，含 U02 + U03）；`main` 回归 60 文件 / **533 用例全通过**、host 201.1 / client 210.7 KiB、e2e 9/9。
- **口径修正（2026-10-29，用户实测反馈）**：首版把“发送成功”实现成“历史卡片改显‘已插入对话草稿，尚未发送。’”，用户实测指出“上方队列点发送后历史队列的状态还在”。现改为发送成功即 `clearAnnotationStatus(id)`，两个列表同时解除；发送结果只保留在气泡保存通知里（`sendQueuedAnnotation` 仍返回 message）。对应更新 3 个组件测试与 `.tmp/u02-verify.mjs`（新增“重开 → 队列点发送 → 两边状态都为空”步骤），复测：`pnpm typecheck` 0 error、`pnpm test` 60 文件 / 527 用例通过（另 2 个已知环境误报：`edge.test.ts`、`picker-edge.test.ts` 的“无 Playwright Edge 残留”断言看到用户正在运行的 `vibe-dev`（4317）预览 Edge，父进程为该 DSH host）、`pnpm test:e2e` 9/9、`pnpm build` host 200.6 / client 210.7 KiB、真实载体 `ok:true`（`historyStatusAfterSend: null`、`queueStatusAfterQueueSend: null`、`historyStatusAfterQueueSend: null`、未自动发送）。

---

## M4：API Workbench

> 依赖：G1；可与 M2 并行。T035/T036/T037 可并行；T038 依赖 T035/T036；T039 依赖 T038；T040 依赖 T035；T041 独立；T042 依赖 T041；T043 依赖 T024/T037；T044 依赖 T037/T038/T043；T045 依赖 T035；T046 汇总。

### - [x] T035 HTTP 执行器

- **目标**：method/url/query/headers/body/auth；超时/取消/重定向/响应上限。
- **验收**：JSON/form/multipart；取消不泄漏；重定向可控；大响应截断；单测通过。
- **验证**：`pnpm test -- tests/unit/http-executor` + 本地 echo server。
- **文件**：`src/host/api/{executor,request}.ts`、tests。
- **验证结果（2026-10-29，`task/m4-api-workbench`）**：
  - 契约：新增 `src/contracts/api.ts`（`HTTP_METHODS`/`HTTP_REDIRECT_POLICIES`/`HttpAuth`/`HttpRequestBody`/`HttpRequestSpec`/`HttpExecutionResult` 与 `isHttpRequestSpec` 等手写守卫；体一律 text/base64，跨 unary 传输不带 Buffer）并从 `src/contracts/index.ts` 导出。
  - 归一化：`src/host/api/request.ts` 把 `HttpRequestSpec` 解析成 `fetch` 可用的请求——只允许 http(s)、拒绝 URL 内凭证（改用 auth 字段）、拦截 169.254.0.0/16 与 metadata 主机（`permission_denied`/`blocked_host`）、合并 query（禁用行跳过、保留 URL 原有参数）、header 名/值校验（禁 CRLF、禁 runtime 头、大小写不敏感查重）、bearer/basic/api-key（header 或 query，冲突 `Authorization` 报 `invalid_input`）、JSON（先 `JSON.parse` 校验）/text/form/multipart 编码（固定 boundary 可注入、base64 校验与 4 MiB 文件上限）、GET/HEAD 禁 body、body 与 timeout/redirect/响应上限边界。
  - 执行：`src/host/api/executor.ts` 的 `HttpExecutor`/`createHttpExecutor` 让超时与调用方 `AbortSignal` 共用一个 `AbortController`；`redirect: 'manual'` 手写跟随，记录 hop、302/303 改写（303→GET、301/302 POST→GET 并去掉 body 头）、307/308 保留方法与 body，`manual` 停在 3xx、`error` 抛 `redirect_not_allowed`、超 `maxRedirects` 抛 `too_many_redirects`、跳到 metadata/非 http(s) 抛 `blocked_redirect`；响应体流式读取并在 `maxResponseBytes` 处截断后 `reader.cancel()` 释放连接；响应头经 `redactHeaders`（`set-cookie` 等为 `REDACTED`）；错误映射 `timeout`/`network_error{cancelled|request_failed|…}`，消息不回显请求内容、只附 undici cause code。
  - 验收对应：`tests/unit/http-executor/` 2 文件 / 34 用例（request 15 + executor 19，后者跑真实 `node:http` echo server）——JSON/form/multipart 往返、HEAD/二进制/204/404、302 跟随与 hop 记录、307 保留 body、303 改写 GET、manual/error 策略、maxRedirects、metadata 重定向拦截、64 KiB 响应按 1 KiB 截断、超时与取消都会让服务端观察到连接关闭（`res.on('close')`）、已中止 signal 不发请求、连接拒绝映射、校验先于建连。
  - 静态检查与构建：`pnpm typecheck` 0 error；`pnpm test` 62 文件 / 567 用例（基线 60 / 533）；`pnpm build` host 221.1 / client 210.7 KiB；`pnpm test:e2e` 9/9。日志 `.tmp/logs/t035-{typecheck,test,build,e2e}.log`。
  - 限制：未注册 unary 方法与 UI（T038 接）；跟随重定向时跨源仍携带 Authorization（与 curl/Postman 一致，未做浏览器式剥离）；文本一律按 UTF-8 解码（不读 charset）；结果携带截断后的 base64 全量（≤16 MiB）；`fetchImpl`/`now`/`boundary` 为测试注入点，运行时不外露。

### - [x] T036 环境、变量与密钥

- **目标**：环境模型、`{{var}}` 解析、`ctx.credentials` 集成；UI 只读 describe。
- **验收**：未解析变量有提示；密钥不回传客户端；单测通过。
- **验证**：`pnpm test -- tests/unit/api-env`。
- **文件**：`src/host/api/{environment,secrets}.ts`、`src/client/api/EnvironmentEditor.tsx`、tests。
- **验证结果（2026-10-29，`task/m4-api-workbench`）**：
  - 契约：`src/contracts/api.ts` 追加 `ApiEnvironment`/`ApiEnvironmentVariable`（值必填、`secret` 变量只能存凭证引用名）、客户端安全视图 `ApiEnvironmentView`/`ApiEnvironmentVariableView`（明文行带 `value`；secret 行只有 `configured`/`writable`/`source`）、`UnresolvedVariable{name, where, reason: 'missing'|'secret_not_configured'|'disabled'}`、`API_ENV_*` 限额，以及 `isApiEnvironmentVariableName`/`isApiEnvironmentVariable`/`isApiEnvironment`/`isApiEnvironmentView` 守卫（最后一个拒绝 secret 行携带 `value`）。
  - 密钥接缝：`src/host/api/secrets.ts` 的 `createApiSecretStore({ credentials })` 用结构化类型镜像 DSH 的 credentials 服务（不新增依赖）；`resolve` 只在 host 侧调用，空值与缺失一律视为未配置；无 provider 时 resolve→`undefined`、describe→`{configured:false,writable:false}`、set/unset→`permission_denied{credentials_unavailable}`；provider 异常映射 `internal{credential_resolve_failed|credential_store_failed}` 且不回显值或原始错误消息。
  - 解析：`src/host/api/environment.ts` 的 `parseApiEnvironment()`（名字格式、重名、secret 必须指向凭证名）、`resolveHttpRequest(request, { environment, secrets })` 按字段展开 url/query 行/header 名与值/JSON·text·form·multipart 元数据/auth（`url`、`query[i].value`、`headers[i].name|value`、`body.json`、`body.files[i].fileName|contentType`、`auth.token|username|password` 等），base64 文件内容不展开；单次扫描（展开出的值里再出现 `{{x}}` 不二次展开）；同一请求内密钥按引用缓存、只 resolve 一次；失败逐字段进 `unresolved` 并区分三种原因。`describeEnvironment()` 生成客户端视图（describe 抛错按未配置处理），`secretReferences()` 列出环境引用的凭证。
  - UI：`src/client/api/EnvironmentEditor.tsx` 只读面板——明文值、密钥仅“Configured / Not configured”+“from {source}”、禁用标记、未解析列表（`{name} in {where}` + 原因）与逐行徽标；`EmptyState` 空态；中英 `api.env.*` 14 个键两侧一致。
  - 接线：`src/host/index.ts` 服务槽新增 `apiSecrets`，`HostContext` 增加可选 `credentials`，`apply()` 用 `ctx.credentials` 构造 store（无该接缝的主机整体降级为“未配置”而不是另存密钥）。
  - 验收对应：`tests/unit/api-env/secrets.test.ts`（6 用例：解析/描述/空值/无 provider/set·unset 透传/非法名/异常不回显）、`tests/unit/api-env/environment.test.ts`（12 用例：解析校验、跨 URL·query·header·JSON·bearer 展开、三种未解析原因与逐字段去重、单次展开、密钥同请求只 resolve 一次、multipart 元数据、describe 视图不含明文且 describe 失败按未配置）、`tests/component/api/environment-editor.test.tsx`（3 用例：明文与密钥状态、未解析框与徽标、空态与 zh-CN 文案）；`tests/unit/config.test.ts` 服务形状断言补 `apiSecrets`。
  - 静态检查与构建：`pnpm typecheck` 0 error；`pnpm exec vitest run tests/unit/api-env tests/component/api` 3 文件 / 21 用例通过；`pnpm test` 65 文件 / 588 用例（基线 62 / 567）；`pnpm build` host 232.1 / client 211.9 KiB；`pnpm test:e2e` 9/9。日志 `.tmp/logs/t036-{test,build,e2e}.log`。
  - 限制：未注册 unary 方法、面板未挂到页面（T038）；未做集合/历史持久化（T037）；`{{var}}` 单次展开、不支持嵌套或表达式；describe 失败与无 provider 都显示“未配置”，不区分原因；secret 变量只能引用凭证名，不能在环境里内联写值。

### - [x] T037 集合与历史持久化

- **目标**：集合/文件夹/历史 JSON；原子写；脱敏；schema 校验。
- **验收**：保存/重开/复制/删除；历史搜索/清空；无明文密钥。
- **验证**：`pnpm test -- tests/unit/api-store`。
- **文件**：`src/host/api/{collection-store,history-store}.ts`、tests。
- **验证结果（2026-10-29，`task/m4-api-workbench`）**：
  - 契约：`src/contracts/api.ts` 追加集合/历史形状与守卫——`ApiSavedRequest`/`ApiCollectionFolder`（单层文件夹）/`ApiCollection`、`ApiHistoryEntry{id, at, method, url, status?, elapsedMs?, request}`、`ApiHistoryQuery`、`API_STORE_ID_PATTERN`/`API_COLLECTION_FILE_BYTES_MAX`(256 KiB)/`API_HISTORY_FILE_BYTES_MAX`(1 MiB)/`API_HISTORY_ENTRIES_MAX`(200) 等限额、`isApiStoreId`/`isApiSavedRequest`/`isApiCollectionFolder`/`isApiCollection`/`isApiHistoryEntry`/`isApiHistoryQuery`，以及 `redactHttpRequest()`（URL 凭证与敏感 query 清除、敏感 header/query/form 行置 `REDACTED`、auth 只留 kind/用户名·名、JSON body 递归脱敏、multipart 丢弃文件字节）。
  - 公共文件层：`src/host/api/store-files.ts` 提供 `.vibe/api` 的路径封闭（realpath/junction/symlink 拒绝）、大小上限、同目录临时文件 + `rename`（EPERM/EBUSY/EACCES 有界重试）与“坏文件读作 undefined”的读法，以及 `ApiStoreError` 稳定码（`invalid_project_path|project_missing|path_outside_project|invalid_id|invalid_data|too_large|not_found|io`）。
  - 集合：`src/host/api/collection-store.ts` 的 `ApiCollectionStore` 用 `.vibe/api/collections/<id>.json` 一集合一文件；`save` 先校验（`isApiCollection`）再 `redactCollection` 再原子写，`read`/`list`（按名排序、坏文件计入 `skipped`、文件名与内文 id 必须一致）/`remove`，`duplicate(id, {id?,name?})` 生成新集合 id 与全新嵌套 id、源文件不动、源缺失 `not_found`。
  - 历史：`src/host/api/history-store.ts` 的 `ApiHistoryStore` 用单个有界 `.vibe/api/history.json`（`{version:1, entries}`，最新在前，200 条封顶）；`append(request, {status?, elapsedMs?, at?})` 先脱敏再写，`list({query?, limit?})` 按 method/url/status 大小写不敏感子串过滤、`total` 为截断前匹配数、`skipped` 统计非法条目，`clear()` 删文档；坏文档读作空并在下次 append 时自然重建；`now`/`nextId`/`renameFile` 可注入。
  - 接线：`src/host/index.ts` 导出两个 store 与 `ApiStoreError`；未注册 unary 方法、未挂 UI（T038），未改服务槽与 `config.test.ts`。
  - 验收对应：`tests/unit/api-store/` 3 文件 / 26 用例——redact（7：auth 三类、敏感行、URL、JSON/text/form/multipart、整体无明文且仍是合法 spec）、collection（10：落盘往返、按名列出与 skipped、写盘脱敏、文件字节不落盘、非法集合拒绝、超上限、复制新 id 且源不变、缺源复制、删除幂等、非法 id、`.vibe` junction 越界）、history（9：最新在前与响应字段、显式时间戳、写盘脱敏、200 条封顶、搜索与 limit、清空、坏文档自愈、坏条目跳过、非法 query/请求拒绝）。
  - 静态检查与构建：`pnpm typecheck` 0 error；`pnpm exec vitest run tests/unit/api-store` 3 文件 / 26 用例通过；`pnpm test` 68 文件 / 614 用例（基线 65 / 588）；`pnpm build` host 253.4 / client 211.9 KiB；`pnpm test:e2e` 9/9。日志 `.tmp/logs/t037-{typecheck,test,build,e2e}.log`。
  - 限制：未接 unary/UI（T038），没有“运行中请求记录自动写入”的调用方；多部件文件字节与文本型 body 的原样内容不落盘/不深度脱敏（变量 `{{name}}` 原样保留，只在发送时展开）；文件夹只支持一层。

### - [x] T038 请求构建 UI

- **目标**：method/URL/query/headers/body/auth；发送/取消；校验与错误提示。
- **验收**：常见 JSON/form/multipart 可发；错误可读；组件测试通过。
- **验证**：`pnpm test -- tests/component/api-request` + 手动。
- **文件**：`src/client/api/{RequestBuilder,RequestForm}.tsx`、tests。
- **验证结果（2026-10-29，`task/m4-api-workbench`）**：
  - 契约：`src/contracts/api.ts` 追加 `API_HTTP_SEND_METHOD = 'api.http.send'`。
  - Host 接线：新增 `src/host/api/service.ts`（`ApiService.send` → `resolveHttpRequest`（`{{var}}` 展开、密钥一次 resolve）→ `HttpExecutor.execute`，返回 `{result, unresolved}`；参数与环境文档不合法抛 `invalid_input` + `details.field`），`registerApiMethods()` 在 `apply()` 里以 `ctx.effect(..., 'vibe-studio: api methods')` 注册，客户端中止信号直接成为执行器的 `signal`；`store-files.ts` 新增 `toApiStoreStudioError()`（`invalid_id|invalid_data|too_large → invalid_input`、`path_outside_project → permission_denied`、`not_found → not_found`、`io → internal`，消息不含本机路径，`details.reason` 保留原码）。`VibeStudioService` 服务槽未改，未改 `tests/unit/config.test.ts`。
  - 客户端：`src/client/api/request-model.ts` 纯函数草稿模型（`buildRequestSpec` 校验 URL 绝对 http(s)、拒绝 URL 内凭证、行名缺失/header 非法/重复、JSON 体解析、auth 必填、multipart 字段名；禁用行原样保留但不过校验；`readFileAsBase64`/`fieldNameForFile`）；`RequestForm.tsx` 表单（查询/请求头/请求体/认证四个分区、JSON/text/form/multipart、文件选择）；`RequestBuilder.tsx` 容器（发送/取消、`AbortController`、卸载中止、`TransportError` → 可读标题、未解析变量提示、结果行“HTTP 200 OK · 12 ms · 4 B”）；`StudioShell` 的 API 页签改为渲染 `RequestBuilder`；`api.request.*` 中英各约 60 键。
  - 验收对应：`tests/component/api-request/` 2 文件 / 15 用例（model 9：URL/行校验/header/JSON/auth/multipart/文件读取；builder 6：POST+query+header 生成精确 spec 与结果行、非法 URL 不发、超时可读、取消传递 signal、multipart 文件 base64、zh-CN 文案）；`tests/unit/api-send/` 1 文件 / 5 用例（host 侧展开密钥且不回传、未解析占位符仍发送、非法参数/环境、blocked host → 403 `permission_denied`、中止 → `network_error|cancelled`）；`tests/unit/api-store/store-errors.test.ts` 3 用例（映射与不泄露路径）。`tests/integration/transport/host.test.ts` 补 `'vibe-studio: api methods'` 与 `transport.has('api.http.send')`。
  - 静态检查与构建：`pnpm typecheck` 0 error；`pnpm exec vitest run tests/unit/api-store tests/unit/api-send tests/component/api-request` 7 文件 / 49 用例通过；`pnpm test` 72 文件 / 637 用例（基线 68 / 614）；`pnpm build` host 256.3 / client 251.4 KiB；`pnpm test:e2e` 9/9。日志 `.tmp/logs/t038-{typecheck,test,build,e2e}.log`。
  - 限制：unary envelope 上限 64 KiB，multipart 实际可传文件约 48 KiB（契约允许 4 MiB/文件），大文件上传需后续专用通道；历史/集合尚未在发送后自动写入（T044）；T039 才有响应体查看，当前只显示状态/耗时/字节数。

### - [x] T039 响应查看 UI（基础）

- **目标**：状态/耗时/大小/headers/body；raw/文本/JSON 基础美化；大响应虚拟化。
- **验收**：10 MB 响应不冻结；错误状态可读；组件测试通过。
- **验证**：`pnpm test -- tests/component/api-response` + 手动。
- **文件**：`src/client/api/{ResponseView,ResponseHeaders}.tsx`、tests。
- **验证结果（2026-10-29，`task/m4-api-workbench`）**：
  - 组件：新增 `ResponseView.tsx`（状态徽标按 2xx/3xx/4xx/5xx 着色、`{elapsed} ms · {bytes}`、content type、重定向次数、截断徽标；`body|headers` 页签；`pretty|raw` 仅在 JSON 可解析时出现；按 `RESPONSE_PAGE_BYTES = 64 KiB` 分页，>256 KiB 的 JSON 不美化并提示；二进制/空响应不渲染文本；`buildBodyContent`/`formatResponseBytes` 导出供测试与 T040 复用）；`ResponseHeaders.tsx`（逐行 `data-vibe-response-header`、空态、Host 侧脱敏说明）。
  - 接线：`RequestBuilder` 的已发送分支改为渲染 `ResponseView`，删除 T038 的重复结果行与本地 `formatBytes`；移除已无引用的 `api.request.result.summary` / `api.request.result.truncated` 两个键，新增 17 个 `api.response.*` 键（中英同步）。
  - 验收对应：`tests/component/api-response/response-view.test.tsx` 10 用例（200 状态/耗时/字节 + 默认美化、raw 切换、500 + 截断徽标、**10 MB 体**只渲染 65536 字符且 `Page 1 of 160` 并可前后翻页、二进制/空体说明、响应头两行 + 脱敏说明、300 KiB JSON 保持 raw 并提示、zh-CN 文案、从文本识别 JSON、字节格式化）；`tests/component/api-request` 的 T038 断言改指向 `ResponseView`。
  - 静态检查与构建：`pnpm typecheck` 0 error；`pnpm exec vitest run tests/component/api-response tests/component/api-request` 3 文件 / 25 用例；`pnpm test` 73 文件 / 647 用例（基线 72 / 637）；`pnpm build` host 256.3 / client 263.8 KiB；`pnpm test:e2e` 9/9。日志 `.tmp/logs/t039-{typecheck,test,build,e2e}.log`。
  - 手动（真实载体）：`.tmp/t039-manual.mjs` — dsh `vibe-dev` + 无头 Edge，本地 echo 服务返回 10 MB 与 500。结果 `.tmp/logs/t039-web.json`：`HTTP 200 OK`、`87 ms · 4.0 MB`、截断徽标“已按大小上限截断”、DOM 仅 65536 字符、`第 1 / 64 页` 翻页耗时 1.1 ms、500 页面 `HTTP 500 Internal Server Error` + 32 B 可读、0 控制台错误。**注意**：执行器 `maxResponseBytes` 默认 4 MiB，服务端 10 MB 到面板时已截断；10 MB 视图内分页由组件测试覆盖。
  - 修复（手动启动发现）：`apply()` 直接读 `ctx.credentials` 但 `inject` 只声明 `connection`，Cordis 拒绝未声明服务访问，导致插件在真实 carrier 中 `cannot get property "credentials" without inject` 完全不激活（单测用裸 ctx 无法覆盖）。`src/host/index.ts` 改为 `export const inject = ['connection', 'credentials']` 后启动无告警；重跑 typecheck / 647 用例 / e2e 9/9 全绿。
  - 限制：二进制、HTML、图片预览与下载是 T040；响应体仍受执行器 `maxResponseBytes`（默认 4 MiB）截断；分页按字符切分，超长单行会跨页断开。

### - [x] T040 富响应体（JSON 树/HTML/图片/二进制）

- **目标**：可折叠 JSON 树、HTML 沙箱 iframe、图片预览、二进制下载；深度/节点上限。
- **验收**：XSS 沙箱；大 JSON 不卡；图片正确；组件测试。
- **验证**：`pnpm test -- tests/component/api-rich-response` + 手动。
- **文件**：`src/client/api/{JsonTree,HtmlPreview,ImagePreview}.tsx`、tests。
- **验证结果（2026-10-29，`task/m4-api-workbench`）**：
  - 组件：`JsonTree.tsx`（`buildJsonTree` 先建有限模型：`JSON_TREE_MAX_NODES = 2000`、`JSON_TREE_MAX_DEPTH = 16`、`JSON_TREE_INITIAL_DEPTH = 2`；超预算 `truncated`、触顶 `deep`+`omitted`+`depthLimited` 各有说明行；值只走 React 文本节点，`text` 变化重置展开状态）；`HtmlPreview.tsx`（`sandbox=""` + `csp="default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:"`，`csp` 因缺类型用 ref 设属性）；`ImagePreview.tsx`（8 种图片 MIME 白名单 → `data:` URI，`<img>` 内 SVG 不执行脚本）。
  - `ResponseView.tsx` 集成：默认模式 JSON→`tree`、HTML→`html`、其余 `raw`；JSON 额外 `pretty`/`raw`，HTML 额外 `raw`；二进制优先内联图片（仅未截断且 base64 非空），否则大小说明；有 base64 即可下载（`Blob` + 对象 URL + `<a download>`，MIME→扩展名，点击后 revoke）。新增 9 个 `api.response.*` 键（中英同步），`api.response.binary` 文案改为“该类型暂无内联预览”。
  - 验收对应：`tests/component/api-rich-response/rich-response.test.tsx` 17 用例（节点/深度上限、初始折叠与展开、字符串不当 HTML、无效 JSON、zh-CN、iframe `sandbox=""`+CSP+srcdoc、`window.__xss` 未执行、data URI 与白名单、扩展名映射、Blob 字节/文件名、空体不下载、HTML/图片/PDF 集成）；T039 默认模式断言改为“默认树 + 点美化看 `<pre>`”。
  - 静态检查与构建：`pnpm typecheck` 0 error；`pnpm exec vitest run tests/component/api-rich-response tests/component/api-response tests/component/api-request` 4 文件 / 43 用例；`pnpm test` 74 文件 / 665 用例（基线 73 / 647）；`pnpm build` host 256.3 / client 279.0 KiB；`pnpm test:e2e` 9/9。日志 `.tmp/logs/t040-*.log`。
  - 手动（真实载体）：`.tmp/t040-manual.mjs` — dsh `vibe-dev` + 无头 Edge，本地服务 `/json`、`/html`（内嵌 `<script>window.__xss=1</script>`）、`/png`（1×1）、`/pdf`。结果 `.tmp/logs/t040-web.json` **`ok:true`**：JSON 默认树、4 个折叠开关、展开后 `admin` 出现；iframe `sandbox=""` + CSP 正确、`srcdoc` 含脚本但 `window.__xss` 未定义、面板文本不含 `<h1>`、raw 可见源码；图片 `naturalWidth 1`；PDF 下载 `response.pdf` 59 B 与服务端一致；0 其他控制台错误。
  - 限制：下载整段 base64 解码，尺寸仍受执行器 `maxResponseBytes`（默认 4 MiB）限制；图片只按 MIME 判断不校验文件头；HTML 预览固定 280 px 高。

### - [x] T041 S7 OpenAPI spike [P]

- **目标**：500 端点、远程 ref、循环 ref、SSRF 限制、导入耗时。
- **验收**：< 5 s；远程 ref 拦截；错误可读；报告。
- **验证**：`pnpm tsx spikes/s7/run.ts`；`spikes/s7/REPORT.md`。
- **文件**：`spikes/s7/{run.ts,REPORT.md}`。
- **验证结果（2026-10-29，`task/m4-api-workbench`）**：
  - 脚本：`spikes/s7/run.ts` 零新增依赖（Node 内置 + `src/contracts`），生成 100 路径 × 5 方法 = 500 操作的 OpenAPI 3.0.3 样例（327,748 B，10 tag，server 变量、allOf/自引用 schema、query/header/cookie、300 个 JSON 体），按 parse / bundle / map / serialize 分段计时，每个映射结果用真实 `isHttpRequestSpec` 校验；远程 `$ref` 只访问自起 `127.0.0.1` fixture，允许清单用假 fetch。
  - 耗时（`pnpm tsx spikes/s7/run.ts`，36/36 检查 PASS，原始数据 `.tmp/logs/s7-results.json`）：500 端点冷启动 **28.67 ms**（parse 12.76 / bundle 3.47 / map 12.45 / serialize 1.31），热启动中位数 **16.15 ms**（min 12.62 / max 18.57）；规模 250 / 1000 操作中位数 6.69 / 29.26 ms，约 0.03 ms/操作；1000 操作最慢 32.21 ms，远低于 5 s。
  - 映射：500/500 契约有效，0 skipped；10 个 tag 分组；体 none 200 / json 300；认证 bearer 350 / basic 50 / api-key 50 / none 50；`{id}` → `{{id}}`、server 变量代入默认值；唯一警告 `cookie_param_unsupported` 30。
  - 远程 `$ref`/SSRF：默认策略下公网 ref `remote_ref_blocked` 且 **0 次网络调用**；13/13 策略矩阵（loopback 需显式开关、显式 origin 精确端口、169.254/元数据/`file:`/URL 凭据/RFC1918/阿里云元数据一律拒绝）；loopback fetch 1 次、同文档去重 1 次；302 → 元数据 `remote_ref_redirect` 不跟随；content-length 与 chunked 两种 2 MiB 超限均 `remote_ref_too_large`；非法 JSON / 404 可读。
  - 循环 `$ref`：纯别名环 `PureA -> PureB -> PureA` 抛 `ref_cycle`（消息含完整链），映射时体降级 `none` 并保留警告；结构环 A↔B 4/4 端点有效（`{"b":{}}`）；自引用数组示例 `{"id":"n1","children":[]}`（25 B）。
  - 其他失败路径：缺失 ref `ref_unresolved`、>8 MiB `document_too_large`、非法 JSON `invalid_json`、缺 paths `invalid_document`、1005 操作 `too_many_operations`；17/17 错误单行 ≤ 300 字符；示例数据里的 `$ref` 字符串 0 fetch 原样保留。
  - Swagger 2.0 冒烟：host/basePath/schemes + body 参数 + basic auth，3/3 有效。
  - 报告：`spikes/s7/REPORT.md` 含环境/耗时/映射/SSRF/循环/失败路径/依赖调研（swagger-parser MIT、json-schema-ref-parser MIT、yaml ISC）与 T042 实现建议。

### - [x] T042 OpenAPI 导入

- **目标**：Swagger 2.0/OpenAPI 3.x；tag 分组；示例 body；远程 ref 限制；端点上限。
- **验收**：500 端点可用；循环 ref 不崩；导入结果可保存；单测通过。
- **验证**：`pnpm exec vitest run tests/integration/openapi`（`pnpm test -- <path>` 不过滤）。
- **文件**：`src/host/api/openapi/{parser,resolver,mapper}.ts`、tests。
- **验证结果（2026-10-29，`task/m4-api-workbench`）**：
  - 命令与结果：`pnpm typecheck` 0 error；`pnpm exec vitest run tests/integration/openapi` 5 文件 / 36 用例全通过；`pnpm test` 79 文件 / 702 用例全通过（首次全量跑时 `api-rich-response` 的 4000 节点用例 5.6 s 超时，单独重跑 17/17 通过，再跑全量全绿，判定为并行负载抖动）；`pnpm build` host 257.1 KiB / client 279.0 KiB；`pnpm test:e2e` 9/9。
  - 结构：`parser` 只做形状检查/操作清点/结构 `$ref` 扫描，不做 I/O；`resolver` 先 `resolveRemotePolicy` 再 `bundleRemoteRefs`（默认 0 fetch），`OpenApiRefResolver` 懒解引用；`mapper` 生成示例并逐条 `isHttpRequestSpec` 校验，最后 `isApiCollection` 兜底。
  - 映射：OpenAPI 3.x tag → 文件夹、path 参数 → `{{name}}`、可选行 `enabled:false`、cookie/GET body/禁用 header 只警告不失败、auth → `{{scheme}}` 占位符；Swagger 2.0 host/basePath/schemes、body/formData、basic/apiKey 均覆盖；缺 server → `{{baseUrl}}` 前缀。
  - 远程：默认公网 ref `remote_ref_blocked` 且 fetch 0 次；loopback 需 `allowLoopback`；同文档去重 1 次；302 `remote_ref_redirect`；`maxBytes` 超限 `remote_ref_too_large`；嵌套 ref 走同一策略；元数据地址即使显式允许也拒绝；相对 ref 拒绝；缺失 fragment `ref_unresolved`。
  - 循环：别名环映射时降级 `body none` 并保留 `ref_cycle:` 警告，`resolveRef` 直接调用抛 `ref_cycle`；自引用 schema 展开一层后停（`{"id":"string","child":{"id":"string"}}`），互引用 A↔B 有界（`{"b":{}}`），体 < 4 KiB。
  - 规模/保存：500 端点（100 路径 × 5 方法）导入 < 5 s、500/500 契约有效、0 skipped、10 组；`ApiCollectionStore.save` 后 `read` 与原结果深度相等（占位符未被脱敏）。
  - 上限：1001 操作 `too_many_operations`；单 tag 250 端点拆成 200 + 50 两个文件夹（`one`、`one (2)`）以满足 `API_COLLECTION_ITEMS_MAX`；集合文件上限由 256 KiB 提到 2 MiB。
  - 配套契约改动：脱敏保留整值 `{{placeholder}}`（header/query/auth/JSON/URL，URL 里 `%7B%7Bname%7D%7D` 还原为 `{{name}}`），新增 1 条单测；`tests/unit/api-store/collection-store.test.ts` 的超限样例改为 2.5 MiB。

### - [x] T043 抓包回放

- **目标**：`NetworkEntry` → 请求草稿；method/url/headers/body；不自动发送非幂等。
- **验收**：回放与原请求一致；DELETE/PUT/PATCH 需确认；避免自动重放。
- **验证**：`pnpm test -- tests/integration/capture-replay` + 手动。
- **文件**：`src/host/api/replay.ts`、`src/client/api/ReplayButton.tsx`、tests。
- **验证结果（2026-10-29，`task/m4-api-workbench`）**：
  - 命令与结果：`pnpm typecheck` 0 error；`pnpm exec vitest run tests/integration/capture-replay` 4 文件 / 45 用例全通过；`pnpm test` 83 文件 / 747 用例全通过（`.tmp/logs/t043-full-test.log`）；`pnpm build` host 264.7 KiB / client 295.7 KiB（`.tmp/logs/t043-build.log`）；`pnpm test:e2e` 9/9（`.tmp/logs/t043-e2e.log`）。
  - host：`prepareReplay(entry,{confirm})` 是纯转换，不执行任何请求（测试用假 fetch 断言 0 次调用）；URL 逐字节保留；header 跳过 HTTP/2 伪头（静默）、运行时自有头（`host`/`content-length`/…）、`content-encoding`、已脱敏值（`REDACTED`）、含 CR/LF 值、超长值与非法名，大小写不敏感去重，被略去的真实名经 `omittedHeaders` 返回；JSON 体仅在声明的 content-type 匹配 `^application/(?:[A-Za-z0-9.+-]+\+)?json\b` 且 `JSON.parse` 成功时按 json 重建，否则原文 + 原 content-type 走 text；GET/HEAD 丢弃 body 并给 `body_dropped`；超过 16 KiB 的 body 拒绝；warning 顺序固定 `body_truncated`→`body_unavailable`→`body_dropped`→`url_redacted`→`headers_omitted`。
  - 非幂等：`REPLAY_SAFE_METHODS=['GET','HEAD','OPTIONS']`，其余（含 POST/PUT/PATCH/DELETE）未显式 `confirm:true` 时抛 `permission_denied` + `details.reason='confirmation_required'`；确认后也只返回 `requiresConfirmation:true` 的草稿，从不发送；确认值只认布尔 `true`。
  - 采集侧（T024 增量）：`NetworkEntry.requestBody` 上限 16 KiB（超出 `requestBodyTruncated` + 尾部 `…`），`hasPostData` 无数据 → `requestBodyUnavailable`；重定向 hop 307/308 保留 body、303/改 GET 清除 body。
  - 客户端：`ReplayButton` 对非幂等方法先弹确认框（取消/确认），载入草稿后只显示“还没有发送”提示、略去头与 warnings，必须用户点“发送”；`RequestBuilder` 消费 pending replay 并经 `draftFromRequestSpec` 往返一致（json/text/form/auth/query 行不改写）。
  - 手动（`.tmp/t043-manual.mjs` → `.tmp/logs/t043-web.json`，`ok:true`）：真实 `vibe-dev` + 无头 Edge，站点依次发起 GET / POST(json) / PUT(text) / DELETE；四个回放的 method/path/body/content-type 在站点侧与原请求完全一致；POST/PUT/DELETE 均先出确认框（弹窗期间 0 请求），取消后保持预览且不发；GET 无弹框；草稿载入后均未自动发送，只有点“发送”才发出；0 其他 console 错误。
  - 发现并记录（不属于 T043 范围，未改产品代码）：`src/host/preview/session.ts` 在 `target.start()` 完成导航之后才启动 network 采集器，首屏加载的请求不在缓冲里；手测改为先开抽屉再点刷新触发请求。建议在后续任务（T044 或单独立项）把采集器启动提前到导航前。

### - [x] T044 集合/历史 UI

- **目标**：集合树、保存/重开、历史搜索/重放/清空；空状态。
- **验收**：抓包 → 回放 → 保存 → 重开 ≤ 3 次点击；组件测试。
- **验证**：`pnpm test -- tests/component/api-collections` + 手动。
- **文件**：`src/client/api/{CollectionTree,HistoryList}.tsx`、tests。
- **验证结果（2026-10-29，`task/m4-api-workbench`）**：
  - 命令与结果：`pnpm typecheck` 0 error；`pnpm exec vitest run tests/component/api-collections` 3 文件 / 21 用例全通过；`pnpm exec vitest run tests/unit/api-send/api-service-stores.test.ts` 10 用例全通过；`pnpm test` 87 文件 / 778 用例全通过（基线 83/747，`.tmp/logs/2026-10-29-t044-test.log`）；`pnpm build` host 272.1 KiB / client 331.7 KiB（`.tmp/logs/2026-10-29-t044-build.log`）；`pnpm test:e2e` 9/9、20.0 s（`.tmp/logs/2026-10-29-t044-e2e.log`）。
  - host：新增 `api.collection.{list,get,add,remove}` 与 `api.history.{list,clear}`；`list` 只回摘要（`requestCount` 含文件夹）/`skipped`，展开才 `get`；`add` 在 Host 侧读-改-写**一条**请求（unary 体 64 KiB 装不下整份大集合），首次保存用 `collectionName` 建集合，超过 `API_COLLECTION_ITEMS_MAX` 抛 `invalid_input` + `details.reason='collection_full'`；`get` 缺失 → `not_found`；`remove` 回 `{removed}`；`history.list` 支持 `query`（Host 侧过滤、最新在前、`limit` 默认 50），`history.clear` 回 `{cleared}` 并删除文件；发送失败也记一条无 status/elapsedMs 的历史，写历史失败不影响发送结果。
  - 脱敏：历史与集合存**未展开**的请求；`authorization: Bearer plain-token` → `REDACTED`，`x-api-key: {{apiKey}}` 与普通 header 保留。
  - 修复：`withCollections`/`withHistory` 原先把服务自己抛的 `StudioError` 交给 `toApiStoreStudioError`，被压平成 `internal`（单测先红后绿）；现在 `isStudioError` 命中直接透传。
  - 客户端：`CollectionTree`（摘要行 + 计数、展开读、两步删除、空/错误/重试/跳过态、中文标签）、`HistoryList`（最新在前、Host 侧搜索与“清空搜索”、两步清空、打开不回填即不发送、中文标签）、`ApiWorkbench` 组合表单/集合/历史；保存后自动展开默认集合 `saved` 并高亮新行。
  - 组件测试：`api-collections/` 用注入的假 Host（不碰 `.vibe`、不碰 transport）；workbench 验收从 `openDraftInBuilder`（T043 回放点击）起数点击，Save 调用参数为 `{collectionId:'saved',collectionName:'Saved requests',name:'GET /items',request}`，重开只回填 1 次 `add`、0 次发送；另有保存失败与 `collection_full` 两条错误路径。
  - 手动（`.tmp/t044-manual.mjs` → `.tmp/logs/t044-web.json`，`ok:true`）：真实 `vibe-dev` + 无头 Edge；回放（第 1 击）→ 保存（第 2 击，写 `.vibe/api/collections/saved.json`、集合自动展开）→ 点新行（第 3 击，提示“已载入保存的请求”），三次点击期间站点请求数 4 → 4；整页 reload 后集合与条目仍在；点发送得 `HTTP 200 OK` 并写入 1 条历史；搜索 `zzz` 0 行 / `items` 1 行；从历史重开不重发；清空历史与删除集合均先确认、确认后列表与磁盘文件都清空；0 其他 console 错误；DSH/Edge/站点进程已清理。
  - 未做（范围外）：T024 采集器晚于首屏导航的问题未修（手测仍先开抽屉再刷新）；保存固定落到 `saved` 集合，暂不支持选集合/改名；历史无分页，超出只提示“还有 N 条”。

### - [x] T045 断言（P1）

- **目标**：状态码/header/JSONPath/耗时；pass/fail；不执行任意 JS。
- **验收**：四类断言可用；错误可读；单测通过。
- **验证**：`pnpm test -- tests/unit/assertions`。
- **文件**：`src/host/api/assertions.ts`、`src/client/api/AssertionsEditor.tsx`、tests。
- **验证结果（2026-10-30，`task/m4-api-workbench`）**：
  - 命令与结果：`pnpm typecheck` 0 error；`pnpm exec vitest run tests/unit/assertions tests/component/api-request/assertions-editor.test.tsx` 2 文件 / 17 用例全通过（`.tmp/logs/2026-10-30-t045-focused.log`）；`pnpm test` 89 文件 / 795 用例全通过（基线 87/778，`.tmp/logs/2026-10-30-t045-test.log`）；`pnpm build` host 278.8 KiB / client 349.4 KiB（`.tmp/logs/2026-10-30-t045-build.log`）；`pnpm test:e2e` 9/9、51.5 s。
  - 契约：`ApiAssertion` 四种形状——status 100–599；header name 1–256 + equals/contains；json path 1–200 + equals/contains；duration maxMs 0–`HTTP_TIMEOUT_MAX_MS`；`API_ASSERTIONS_MAX=50`、期望值 ≤1000 字符、回显实际值 ≤500 字符；`isApiAssertion` 拒绝未知 kind 与越界值。
  - host：`evaluateAssertions` 是纯函数（无 `eval`/`Function`）；JSONPath 只支持 `$` + `.key` + `['k']`/`["k"]`（支持 `\` 转义）+ `[n]`，其余一律 `path_syntax`；header 名大小写不敏感；比较文本化（字符串原样、null/number/boolean 字面量、对象/数组紧凑 JSON）。`api.http.send` 新增可选 `assertions`：先校验（坏列表 → `invalid_input` + `details.field='assertions'`，不发请求），发送后按序求值，`ApiSendOutcome.assertions` 与输入等长；未提交时不返回该字段。
  - 可读失败：`status_mismatch` / `header_missing` / `body_not_json` / `path_syntax` / `path_missing` / `value_mismatch` / `duration_exceeded`；坏路径只让该条失败，不中断其余检查。
  - 客户端：`AssertionsEditor` 用草稿行（数值先存文本），`buildAssertions` 预校验（`status_invalid`/`duration_invalid`/`name_empty`/`path_invalid`/`value_too_long`/`too_many`），任一行有问题就**不发送**；每行显示 pass/fail + 实际值，顶部汇总“通过 x/y”；改任意行即清除旧结论；载入回放/集合/历史草稿时保留检查、清除结论；有空状态与 50 条上限。
  - 手动（`.tmp/t045-manual.mjs` → `.tmp/logs/t045-web.json`，`ok:true`）：真实 `vibe-dev` + 无头 Edge；对本地站点加四类检查（status 200 / header content-type contains json / `$.items[0].id` equals item-1 / duration ≤5000）→ 一次发送，站点只收到 1 次请求，四行全 pass、汇总“通过 4/4”；把 status 改成 201 再发 → 该行 fail 且文案“期望状态码 201，实际 200。”，其余三行仍 pass；期望值填 `abc` 再点发送 → 不发请求并显示“状态码须为三位数字（100–599）”；0 其他 console 错误；DSH/Edge/站点进程已清理。
  - 未做（范围外）：断言不随请求进入集合/历史（`HttpRequestSpec` 未扩展）；JSONPath 无通配/递归/filter；单条无“跳过”开关。

### - [x] T046 G4 API 评审 [GATE]

- **目标**：验证 API 工作台闭环与安全。
- **验收**：抓包 → 回放 → 保存 → 重开；500 端点导入；密钥不泄漏；SPEC 相关条目通过。
- **验证**：手动 + `pnpm test`；记录结果。
- **文件**：无。
- **初评结果（2026-10-30，`task/m4-api-workbench`，NO-GO，未改产品代码）**：
  - 基线：`pnpm typecheck` 0 error；`pnpm test` 89 文件 / 795 用例通过（26.04 s）；`pnpm build` host 278.8 / client 349.4 KiB；`pnpm test:e2e` 9/9（18.6 s）。日志 `.tmp/logs/g4-{typecheck,test,build,e2e}.log`。
  - ✅ **抓包 → 回放 → 保存 → 重开**（真实载体）：`.tmp/g4/flow.mjs` + `vibe-dev` + 无头 Edge，Host 以隔离临时项目为 cwd，不写仓库 `.vibe`；`.tmp/logs/g4-flow.json` `ok:true`。回放 GET `/api/items`、保存显示“已保存。”、重开显示“已载入保存的请求…”并提示发送前不会发出请求；3 次点击；保存/重开期间站点请求数保持 4；整页 reload 后 1 集合 / 1 请求仍在；发送 1 次得 `HTTP 200 OK`、历史 1 条；0 其他 console 错误。
  - ⚠️ **500 端点导入**（仅模块级）：`.tmp/g4/evidence.ts`（`.tmp/logs/g4-evidence.out`）47,712 B、100 路径 × 5 方法 = 500 端点、18.27 ms、10 分组、0 跳过、逐条 `isHttpRequestSpec` 通过、整份 `isApiCollection` 通过、save→read 逐字节相等。但 repo 内没有 unary/UI 调用 `importOpenApi`，用户无法从工作台导入（对应 FR-API-08 缺口），因此不能记为闭环通过。
  - ❌ **密钥不泄漏**：bearer/basic/header api-key 正常（响应不含密钥、历史/集合落盘不含密钥、环境视图不含密钥、字面量落盘为 `REDACTED`、历史保留 `{{token}}`），但 **query 场景泄漏**：`api-key in=query` 与普通 `{{token}}` query 变量都会把解析后的密钥拼进最终 URL，`api.http.send` 返回的 `result.url`（以及重定向 hop 的 `url`/`location`）原样带回客户端。证据：`flows.queryKey.sent.url=/query-key?api_key=g4-secret-abc123`、`flows.queryVar.sent.url=/query-var?token=g4-secret-abc123`，两者 `outcomeHasSecret:true`。根因：`src/host/api/request.ts:190` 把 auth 值 append 到 URL、`:128` append query 行，`:349` 返回拼好的 `url`；`src/host/api/executor.ts:303-304` 原样返回 `url` 与 `redirects`；`src/host/api/service.ts:170` 未脱敏就返回。与 T038“解析后的密钥不进响应”的约定冲突；现有 `tests/unit/api-send/api-service.test.ts` 只覆盖 bearer header，未覆盖 query secret。
  - **SPEC 矩阵**：FR-API-01/02/03/09/10/12 通过；FR-API-11 按 D8 延后（手动 Cookie header 可用）；FR-API-04 部分——展开与未解析提示可用，但 `EnvironmentEditor` 从未挂载、客户端从不提交 `environment`，没有变量值来源与持久化；FR-API-05 部分——保存/重开/删除/持久化可用，无改名，`duplicate` 只在 store 层、无 unary/UI；FR-API-06 部分——搜索/重开/清空可用，N 固定 200 不可配置；FR-API-07 **未实现**（repo 无 cURL 导入/导出，MUST）；FR-API-08 部分——mapper 可用但无入口（MUST）。
  - **结论：NO-GO**。3 项专项验收 1 项通过、1 项仅模块级、1 项失败；SPEC 有 1 个 MUST 完全缺失（FR-API-07）、4 个 MUST 部分缺失（FR-API-04/05/06/08）。待用户选择返工范围后另开任务并复评；本节保持未勾选。
- **返工计划（用户已选“补齐全部 M4 缺口”，2026-10-30）**：
  - [x] **R1 密钥回传修复**：`resolveHttpRequest` 新增 host-only `secretValues`；新增 `src/host/api/result-redaction.ts`，`api.http.send` 返回前清洗 `result.url` 与每个重定向 hop 的 `url`/`location`（精确值 + percent-encoded + `+` 空格形式，再套 `redactUrl` 兜底字面量敏感键）；断言仍对真实响应求值。验证：`pnpm typecheck` 0；`pnpm test` 90 文件 / 806 用例通过；`pnpm build` host 280.4 / client 349.4 KiB；`.tmp/g4/evidence.ts` 复跑 `ok:true`，三条 flow 均 `outcomeHasSecret:false`。提交 `b261c84`。
  - [x] **R2 FR-API-07 cURL 导入/导出**：前端纯函数转换（不经 Host、不上网）——`src/client/api/curl.ts` 的 `parseCurl`/`toCurl` 覆盖 `-X/-H/-d/--data-raw/--data-urlencode/-u/--url/-F/-G/-I/-m`、bash 单双引号/ANSI-C、`\` 与 `^` 续行、`--flag=value`/`-XPOST` 紧凑写法；`--compressed` 等无副作用参数忽略，代理/证书/文件上传（`-F @file`）与未知参数报稳定错误码；占位符双向原样保留。UI 为请求表单下的可折叠 cURL 面板（导入文本域 + 导出命令/复制/丢失去向提示），导入只填表不发送（新增 `DraftSource 'curl'` 与载入提示）。验证：`pnpm typecheck` 0；`pnpm test` 92 文件 / 825 用例通过（含 `curl.test.ts` 13 例、`curl-panel.test.tsx` 6 例含往返与真实 `RequestBuilder` 集成）；`pnpm build` host 280.7 / client 385.4 KiB。
  - [x] **R3 FR-API-08 导入入口**：unary `api.openapi.import`（`ApiService.importOpenApi`）host 侧解析并 `ApiCollectionStore.save`（落盘再脱敏），返回集合摘要 + 版本/标题/端点数/分组数/跳过数/文档级警告条数；**不覆盖**已有集合（slug 占用则分配 `-2`/`-3`…，主体截断到 64 字符以内）；默认远程策略不允许任何 origin，文档里的远程 `$ref` 直接以 `permission_denied` + `reason:remote_ref_blocked` 拒绝，不发起请求；`OpenApiError` 映射为稳定 `reason`（`invalid_json`/`invalid_document`/`ref_unresolved`/…）。64 KiB 上限的处理：客户端 `importEnvelopeBytes` 精确计算 `{method,params}` 包体，超限本地提示“单次导入 64 KB，请拆分或去掉内联示例”，Host 侧再按 `MAX_UNARY_BODY_BYTES` 兜底（`reason:document_too_large`）。UI 为集合树下的可折叠 OpenAPI 面板（粘贴 + 选 JSON 文件、导入中/成功摘要/本地化失败原因），成功后刷新并展开新集合。验证：`pnpm typecheck` 0；`pnpm test` 94 文件 / 841 用例通过（`api-service-openapi.test.ts` 9 例、`openapi-import.test.tsx` 7 例）；`pnpm build` host 334.6 / client 399.2 KiB（host 增幅来自 OpenAPI parser/mapper 进入 Host 入口，属功能本身）。
  - [x] **R4 FR-API-04 环境编辑与持久化**：新增 `src/host/api/environment-store.ts`（`.vibe/api/environments`，一环境一文件，原子写 + 2 MiB 上限 + 项目内校验，坏/外来文件计入 `skipped` 而非抛错）与四个 unary `api.env.list/get/save/remove`（save 校验名字长度、`{{}}` 变量语法、重复名、密钥行必须是凭据名；id 由名字 slug 生成，占用则 `-2`…`-99`，不覆盖）；`api.http.send` 新增 `environmentId`，Host 侧读取文档再展开，文档与凭据引用不过线，与内联 `environment` 互斥（同时给出 → `invalid_input`，未知 id → `not_found`）；读取只回 `ApiEnvironmentDetail{document, view}`，view 中密钥仅 `configured/writable/source`。client 新增模块级 `environment-store.ts`，`EnvironmentPanel` 持有草稿并挂到 `ApiWorkbench`，`EnvironmentEditor` 增加编辑模式（选择器/新建/名字/增删行/密钥引用/保存/删除/状态），只读模式保留 T036 行为；`RequestBuilder` 有选中环境时把 `environmentId` 传给发送。验证：`pnpm typecheck` 0；`pnpm test` 97 文件 / **868 用例通过**（`api-service-environments.test.ts` 12、`environment-store.test.ts` 7、`environment-panel.test.tsx` 8）；`pnpm build` host 345.5 / client 422.3 KiB。
  - [x] **R5 FR-API-05 集合改名/复制**：store 新增 `rename`（原地改名，id 与所有请求/文件夹 id 不变，空白名以 `invalid_data` 拒绝）；新增 unary `api.collection.rename`（`{id,name}`，名字 trim + 200 字符上限 + 空名 `invalid_input`，未知 id `not_found`）与 `api.collection.duplicate`（沿用 store `duplicate`，嵌套 id 全部新生成、源不变；名字默认 `<原名> copy`，id 由名字 slug 生成，占用则 `-2`…`-99`，绝不覆盖），两者都返回 `{collection: 摘要}`。UI 集合行新增“重命名”“复制”：重命名行内输入（Enter 保存 / Esc 取消，空名禁用保存，失败行内提示且保留原名），复制后自动刷新并展开副本。验证：`pnpm typecheck` 0；`pnpm test` 98 文件 / **882 用例通过**（`api-service-collections.test.ts` 6、`collection-store.test.ts` +2、`collection-tree.test.tsx` +5）；`pnpm build` host 348.9 / client 427.7 KiB。
  - [x] **R6 FR-API-06 历史 N 可配置**：client `history-store` 新增 `limit`（默认 50，`setApiHistoryLimit` 夹到 1..200，改后保留搜索词重载，重置回 50），`queryOf` 始终携带 `limit` 调 `api.history.list`；`HistoryList` 头部新增 50/100/200 选择器（`data-vibe-send-history-limit`，i18n `api.history.limitLabel`），换大后“还有 N 条未显示”消失。Host 侧校验与默认值原已支持。验证：`pnpm typecheck` 0；`pnpm test` 98 文件 / **885 用例通过**（`history-list.test.tsx` +3：默认 50 且保留搜索、提到 200 后 60 行全显示、500 夹到 200）；`pnpm build` host 348.9 / client 429.6 KiB。
  - [x] **R7 G4 复评（GO）**：四类基线全绿——`pnpm typecheck` 0；`pnpm test` 98 文件 / **885 用例通过**（37.6 s）；`pnpm build` host 348.9 / client 429.6 KiB（gzip host 78.5 / client 86.2 KiB）；`pnpm test:e2e` **9/9**（16.5 s）。证据脚本扩展后 `.tmp/logs/g4-evidence-r7.out` `ok:true`：500 端点 **12.14 ms**；三条密钥 flow `outcomeHasSecret:false`；R4 存储环境发送 `storedSendReachedServerWithSecret:true` 且 `storedSendHasSecret:false`、环境文件无密钥、双来源 `field:environmentId`、未知 id `not_found`；R5 改名保 id、复制 `g4-literal-renamed-copy` 换新嵌套 id 且源不变；R6 `limit:2`/`limit:200` 均按页返回（总数 4）；R8 服务层导入 500 端点，二次导入 `g4-big-api-2`→`g4-big-api-3` 不覆盖。真实载体 `.tmp/g4/flow.mjs`（`.tmp/logs/g4-flow.json`，旧结果备份 `g4-flow-r6-backup.json`）`ok:true`：3 击回放→保存→重开，保存/重开期间站点请求数保持 4，reload 后 1 集合/1 请求，发送 1 次 `HTTP 200 OK` + 历史 1 条，0 其他 console 错误。SPEC 矩阵：FR-API-01/02/03/04/05/06/07/08/09/10/12 通过，FR-API-11 按 D8 延后。结论：**GO**；T046 已勾选；未推送、未合并，等待用户批准后再推送/合并。

### - [x] U04 界面整改（M4 界面审查，2026-10-30）

- **依据**：`界面审查/M4修改意见.docx`（用户本地审查材料，未入库、不提交）。三项已确认设计（2026-10-30）：①默认 **新手模式** 并记住上次选择；②示例端点用 **插件内置本地 loopback 服务**；③术语在本插件**所有界面统一**。
- **目标**：首屏只留“方法 + URL + 发送”一行核心操作；响应区是视觉中心；断言/环境/收藏/OpenAPI/历史收进默认关闭的抽屉；术语口语化；Basic 认证有可见标签。
- **验收**：打开页面不改任何输入即可点“发送”并看到结果；断言、cURL、环境、收藏、OpenAPI、历史默认不可见；`pnpm typecheck` / `test` / `build` / `test:e2e` 全绿。
- **文件**：`src/client/api/{ApiWorkbench,RequestBuilder,RequestForm,ui-mode}.tsx|ts`、`src/host/api/{sample-server,service}.ts`、`src/host/index.ts`、`src/contracts/api.ts`、`src/client/locales/{en,zh-CN}.json`、tests。
- **验证结果（2026-10-30，`task/m4-api-workbench`）**：
  - `pnpm typecheck` 0 error；`pnpm test` **100 文件 / 897 用例全通过**（基线 R7 98/885）；`pnpm build` host 354.0 / client 440.5 KiB；`pnpm test:e2e` **9/9**（34.3 s）。
  - 新增 `tests/unit/api-send/api-sample.test.ts`（6 例：loopback JSON、单监听复用与 dispose 后拒绝、404/405、`ApiService.sampleInfo` 注入/缺失/非法、unary 注册）与 `tests/component/api/api-workbench-u04.test.tsx`（5 例：默认新手、专业模式持久化、抽屉默认关闭、空 URL 填示例、已有草稿不被覆盖）。
  - 布局：`RequestBuilder` 核心行 = 方法 + URL + 发送（`data-vibe-send`，深色强调、600 字重、34 px 高）；保存/取消/请求状态/保存状态降为无边框下划线小字；响应区（`data-vibe-response-area`）常驻，未发送时显示“发送后，结果会显示在这里。”；cURL 与断言只在 `mode === 'pro'` 渲染。
  - 折叠：`RequestForm` 默认只展开「URL 参数」，「更多配置」（`data-vibe-more-config`）内是标头/请求内容/身份验证三个分区；`ApiWorkbench` 的“更多工具”抽屉（`data-vibe-drawer`）默认 `display:none`，内含收藏、历史、环境、OpenAPI 四个面板（保持挂载以维持既有测试与状态）。
  - 模式：`ui-mode.ts` 用 `localStorage['vibe-studio.api-mode']`，默认 `beginner`，右上角分段按钮 `data-vibe-mode="beginner|pro"`。
  - 示例端点：`src/host/api/sample-server.ts` 只绑 `127.0.0.1:0`、`GET|HEAD /sample` 返回固定 JSON、其余 404、写方法 405 + `allow: GET, HEAD`；懒启动、`ctx.effect` 释放后终态拒绝；unary `api.sample.info`（`API_SAMPLE_INFO_METHOD`）返回 `{url, method}`，`isApiSampleInfo` 只接受 `http:` + `127.0.0.1`。panel 只在 URL 未被用户触碰时填入（`urlTouchedRef`），已载入的集合/历史草稿永不被覆盖。
  - 术语（中/英统一）：查询参数→URL 参数、认证→身份验证、断言→结果校验、集合→我的收藏/收藏。
  - Basic 认证：用户名/密码均加可见 `<span>` 标签与占位（`例如 admin` / `例如 密码或 {{password}}`）。
  - 反向影响：英文文案改为 “Saved requests” 等后，`collection-tree`/`history-list`/`workbench` 三处既有断言同步更新（8 条），未回退文案。
  - 未做（范围外）：抽屉内四个面板的进一步合并/重排；未在真实载体做像素级视觉复核（组件测试 + e2e 覆盖行为）。

> **M4 已于 2026-10-30 推送并合并入 `main`**（合并提交 `d291c2c`，用户手测后批准）：T035–T046 + U04，共 28 个提交；推送前回归 typecheck 0 / 100 文件 897 用例 / build host 354.0 client 440.5 KiB / e2e 9/9。分支 `task/m4-api-workbench` 远端保留，不再提交新工作。M5 请从 `main` 新建分支。

---

## M5：Agent Integration

> 依赖：G3/G4 的公开接口。T047 先做；T048 依赖 T020/T030；T049 依赖 T020；T050 依赖 T047；T051 依赖 T047；T052 依赖 T047/T051；T053 依赖 T020/T030；T054 汇总。

### - [x] T047 工具 schema 与注册

- **目标**：`vibe_status`/`vibe_observe`/`vibe_annotation_get`/`vibe_preview` 的 schema、注册、假服务测试。
- **验收**：schema 可被模型调用；preset 中可见；错误码统一；单测通过。
- **验证**：`pnpm test -- tests/unit/tools`。
- **文件**：`src/host/agent/tools/{definitions,register}.ts`、tests。
- **验证结果（2026-10-30，`task/m5-agent-integration`）**：
  - 命令与结果：`pnpm typecheck` 0 error；`pnpm exec vitest run tests/unit/tools` 2 文件 / 22 用例通过；`pnpm test` **102 文件 / 919 用例**通过（基线 100/897）；`pnpm build` host **372.8 KiB** / client **440.5 KiB**（`host entry imports cleanly`）；`pnpm test:e2e` **9/9**（15.1 s）。
  - schema：四个工具与 `VIBE_TOOL_SPECS` 单一定义源；参数/输出均为 object 根、`additionalProperties:false`；只使用 DSH 强制子集（标量 `type`、`enum`/`const`、`properties`/`required`、`items`、独占 `oneOf`、注解），`validateToolSpecs` 在注册前拒绝子集外关键字（`minimum`/`anyOf`/错误嵌套/未声明的 `required`/歧义 `oneOf`）。
  - 真实 DSH 校验：`.tmp/t047-schema-check.mjs` 用 DSH 自带 `assertObjectJsonSchema` + `validateJsonSchemaValue` 校验构建产物，`.tmp/logs/t047-schema-check.json` 为 `ok:true`，16/16 检查通过（4 工具 × 参数/输出 schema + 有效/无效示例参数）。
  - 注册与错误码：`createVibeToolDefinitions` 产出 `{name,description,parameters,output:{schema,render},timeoutMs,execute}`；`registerVibeTools` 返回幂等 disposer；未接实现 → `unsupported`；参数不合法在调 handler 前 → `invalid_input`（`details.violations`）；`StudioError` 码原样保留，普通 `Error`/未知值 → `internal`。
  - 渲染预算：`renderToolResult` 单个 text block，紧凑 JSON 超 `OBSERVE_BUDGET_BYTES`（8 KB）时用 `truncateUtf8` 截断并以 `…` 结尾；循环引用退化为 `{"error":"unserializable tool result"}` 而不抛错。
  - **未接线（有意）**：`apply()` 未调用 `registerVibeTools`——四个工具的实现体在 T048/T049、preset 可见性门禁在 T052；现在注册会把无实现的工具暴露给标准会话。
  - 未做（范围外）：工具实现体、审批/门禁、skill、preset、hooks（T048–T053）。
  - 提交：`29411dd`（`task/m5-agent-integration`，未推送、未合并）。

### - [x] T048 status/observe/annotation 实现

- **目标**：三个工具的实际数据；摘要 + artifact id；预算截断。
- **验收**：默认 ≤ 8 KB；数据正确；不可信包裹；单测通过。
- **验证**：`pnpm test -- tests/integration/tools`。
- **文件**：`src/host/agent/tools/{status,observe,annotation,preview-data}.ts`、`src/host/preview/{dom,session}.ts`、tests。
- **验证结果（2026-10-30，`task/m5-agent-integration`）**：
  - 命令与结果：`pnpm typecheck` 0 error；`pnpm exec vitest run tests/integration/tools` **4 文件 / 31 用例**通过；`pnpm exec vitest run tests/unit/tools` 2 文件 / 22 用例通过；`pnpm test` **106 文件 / 950 用例**通过（T047 基线 102/919）；`pnpm build` host **398.7 KiB** / client **440.5 KiB**（`host entry imports cleanly`，T047 基线 372.8）；`pnpm test:e2e` **9/9**（21.4 s）。
  - `vibe_status`：只读宿主自有数据（`preview.status()`、缓冲区快照、`annotations.list({limit:1}).total`），默认不读页面源码；输出 `{target?,preview:{state,fps},consoleErrors,networkFailures,annotations:{queued,saved},summary}`。`idle` 映射为工具的 `closed`；缓冲区只在 `ready` 时读取；console/network 不可用写进 `summary` 而不失败；`queued` 恒为 0（客户端队列，宿主不可见）并注明；`stale` 留给 T053。
  - `vibe_observe`：`detail`（`summary` 2 KB / `full` 4 KB DOM）与 `include`（空 = 全部）解析严格；DOM/console/network 各自降级为摘要备注，单一指定 section 失败时抛真实错误，`invalid_input` 始终上抛；DOM/console/network 文本全部经 `wrapUntrustedPageContent`（source 分别为 selector/`document`、`preview-console`、`preview-network`）；`truncated` 在丢弃条目或触页面上限时为 true；8 KB 适配循环先丢 network/console 行再截 DOM，保证 JSON 可解析（不依赖注册层字符串截断）。
  - `vibe_annotation_get`：`history.get({id})`，用户评论在结构化字段与 `content` 中位于不可信包裹之外；元素数据（selector/tag/text/source 定位）在 `renderAnnotationText` 的包裹内；有意不重复输出 `element.html`（页面标记只存在于包裹内）；超长评论按 8 KB 收缩评论字段，仍保持可解析 JSON。
  - 新增只读能力：`PreviewService.domSnapshot(params?)`（`src/host/preview/session.ts`）+ 页内序列化器 `src/host/preview/dom.ts`（4 KB 上限、400 节点、14 层、跳过 script/style/hidden，逐次 `Runtime.evaluate` 后 `detach`）；页面回包在宿主侧再归一化（去控制字符、按字节截断、nodeCount ≤ 400），畸形回包 → `preview_failed`，选择器无效 → `invalid_input`，无匹配 → `not_found`。
  - **artifact id 未做（有意）**：仓库只有 `ArtifactRef` 契约，没有 artifact 存储/读取实现；`vibe_observe` 的二次读取用 `detail:'full'` 承载 FR-AGENT-10，`artifactId` 留到 T049 截图/artifact 路径落地后再接入。
  - 支持性偏差：T048 文件清单外新增 `src/host/preview/dom.ts`、`src/host/agent/tools/preview-data.ts`、`PreviewService.domSnapshot`，因为 DOM 读取无既有通道；`apply()` 仍未调用 `registerVibeTools`（T052 门禁）。
  - 未做（范围外）：preview 工具与审批、`/vibe`、skill、preset、hooks（T049–T053）。
  - 提交：`0ff888c`（实现）、`9a49127`（文档）（`task/m5-agent-integration`，未推送、未合并）。

### - [x] T049 preview 工具与门禁

- **目标**：reload/navigate/screenshot/start/stop；origin 限制；start/stop 走 ask/审批。
- **验收**：越权/非 localhost 被拒；审批触发；单测通过。
- **验证**：`pnpm test -- tests/integration/preview-tool`。
- **文件**：`src/host/agent/tools/preview.ts`、tests。
- **验证结果（2026-10-30，`task/m5-agent-integration`）**：
  - 命令与结果：`pnpm typecheck` 0 error；`pnpm exec vitest run tests/integration/preview-tool tests/unit/artifacts` **4 文件 / 52 用例**通过；`pnpm test` **110 文件 / 1002 用例**通过（T048 基线 106/950）；`pnpm build` host **420.3 KiB** / client **440.5 KiB**（`host entry imports cleanly`）；`pnpm test:e2e` **9/9**（23.6 s）。
  - 五个动作：`reload`/`navigate` 只在 `ready` 时执行（关闭 → `target_unavailable`，沿用 `requireReady()`）；`start` 在已运行时返回 `state:'ready'` + “already running; use navigate”，不静默改地址；`stop` 报告是否真在运行；`url` 只允许出现在 `navigate`/`start`（其余 → `invalid_input` + `details.field='url'`）；`targetId` 只接受当前目标 id 与 `preview`（`start` 时），否则 `not_found`。
  - origin 门禁顺序：绝对 http(s)（拒绝 `file:`/凭证 URL/超 2048 字符）→ loopback（`isLoopbackHost`，`127.0.0.0/8`、`localhost`、`*.localhost`、`::1`；非本地 → `permission_denied` + `details.host`）→ `allowedOrigins`（`permission_denied` + `details.origin`）→ 运行状态 → 与当前页同源（不同源 → `permission_denied` + `details.{origin,currentOrigin}`）。`allowedOrigins` 此前没有任何执行点，现由 preview 工具统一执行。
  - 截图（FR-AGENT-09）：`PreviewService.captureScreenshot()` 能力门控（无 `screenshot` → `unsupported` + `capability`，适配器异常 → `preview_failed`，空图 → `preview_failed`），返回 `{bytes,width,height}`；工具侧读**实时** `screenshotEnabled`（关闭 → `permission_denied` 且不采集），字节交给新的 `ArtifactStore.saveScreenshot()` 落 `.vibe/artifacts/<id>.png` + `<id>.json` 边车，结果只含 `{artifactId,width,height,bytes}` 与说明文字；测试断言结果 JSON 不含 base64、总长 < 1 KB。
  - artifact 存储（`src/host/artifacts/store.ts`）：`.vibe/artifacts` 先字节后边车的原子写（临时文件 + `rename`，`EPERM`/`EBUSY`/`EACCES` 有界重试 4 次）、8 MiB / 4 KiB 上限、id 白名单（同时是文件名）、`realpath` 校验拒绝 `.vibe` 或 `artifacts` 越界 junction、`read()` 对缺失/坏 JSON/版本不符/id 不符/尺寸不符/符号链接一律 `null`；`toArtifactStudioError()` 映射为 `invalid_config`/`permission_denied`/`preview_failed`/`internal`。
  - 审批门禁：“审批触发”由 `tools/pre-execute` 监听器承载（DSH 的 `ToolRunContext` 没有审批字段，工具体无法自行 ask）：`createPreviewApprovalGate()` 只对 `start`/`stop` 返回 `{kind:'ask', reason, displayReason:{en, 'zh-CN'}}`（start 附带 URL，超 120 字符截断并去控制字符），其余调用一律 `next()`，避免用 `allow` 跳过后续监听器；`previewApprovalDecision()` 对畸形参数返回 `null`，交给 schema 报更清楚的错。**尚未挂到 `apply()`**：监听器注册与 preset 可见性门禁在 T052/T053。
  - 共享规则：新增 `src/host/preview/url.ts` 的 `isLoopbackHost`，Web 适配器改用同一实现（原私有副本删除），保证“预览启动”与“工具导航”两处 loopback 判定不会分歧。
  - 未做（范围外）：`apply()` 未接线（T052 preset/wiring）；文件名预留/过期清理与 artifact 读取入口（T050+ 按需）；T048 留下的 `vibe_observe` artifact id 接入未在此任务回填。
  - 提交：`adc4926`（实现）、`884cb13`（文档）；归档 `<local-archive>\2026-10-30-T049-preview工具与门禁.md`。

### - [x] T050 `/vibe` 命令

- **目标**：注册命令；返回状态 + 下一步建议；不执行危险动作。
- **验收**：命令可见；输出 ≤ 2 KB；无副作用；单测通过。
- **验证**：`pnpm test -- tests/integration/command` + 手动。
- **文件**：`src/host/agent/commands/vibe.ts`、tests。
- **验证结果（2026-10-30，`task/m5-agent-integration`）**：
  - 命令与结果：`pnpm typecheck` 0 error；`pnpm exec vitest run tests/integration/command` 1 文件 / 14 用例通过；`pnpm test` **111 文件 / 1016 用例**通过（T049 基线 110/1002）；`pnpm build` host **424.8 KiB** / client **440.5 KiB**（`host entry imports cleanly`）；`pnpm test:e2e` **9/9**（16.9 s）。
  - 实现：`src/host/agent/commands/vibe.ts` 结构化镜像 DSH `commands` 注册表（`register({name,description,input?,recordInput?,handler})`），`VIBE_COMMAND_NAME='vibe'`、`recordInput:false`。处理器复用 `createStatusHandler`（与 `vibe_status` 同一数据源），输出三行：预览状态（含 URL/帧率）· 控制台错误/网络失败/已保存标注计数 · 一条“下一步”建议（失败→重启；未启动→面板启动或 `vibe_preview start`；有报错→`vibe_observe` console/network；有标注→`vibe_annotation_get`；全好→点选标注或 `vibe_observe`）。URL 截断 200 字符，整体再经 `truncateUtf8` 限 2 KB。
  - 无副作用：只调用 `preview.status()`、`consoleList()`、`networkList()`（仅 ready 时）与 `annotations.list({limit:1})`；不 start/stop/navigate/screenshot；带任何参数（`/vibe xxx`）直接返回用法错误且**不读任何状态**（用例断言 `calls` 全 0）。
  - 接线：`apply()` 通过 `resolveCommandRegistry(ctx)` 取 `ctx.get('commands')`（Cordis 无 inject 读服务；裸测试宿主回退到 `ctx.commands` 属性）。**有意不加 `inject: ['commands']`**——命令是 SHOULD 且面向用户，命令服务缺席时面板其余功能仍可用；命令按 DSH 自身惯例（`/feedback`、`/compact`）全局注册，不做 preset 门禁（与工具不同，工具门禁在 T052）。
  - 真机校验：`.tmp/t050-command-check.mjs` 用真实 Cordis + 真实 `@deepseek-ai/dsh-commands` 的 `CommandRuntime` 加载构建产物，`ok:true`，4 项检查：commands 服务在活、`vibeStudio` 已提供、`commands.find({}, 'vibe')` 命中（`vibe: 查看 Vibe Studio 预览状态和下一步建议`）、处理器返回 208 B 文本（`预览：未启动…`）；同时验证插件 fiber dispose 后 `/vibe` 被移除。
  - 未做（范围外）：`/vibe preview|api|verify` 子命令（FR-AGENT-05 的 SHOULD，待任务批准）、命令内触发面板 tab（plan §3 明确不保证）、`stale` 提示（T053）。
  - 提交：`19d7d3b`（实现 + 测试 + 文档；`task/m5-agent-integration`，未推送、未合并）。

### - [x] T051 Bundled skill

- **目标**：`SKILL.md` + `references/`；`bundledSkillDir` 挂载；说明何时用工具、如何省上下文。
- **验收**：`skill` 工具能加载；SKILL.md ≤ 8192 字符；引用路径有效。
- **验证**：手动 + `pnpm test -- tests/integration/skill`。
- **文件**：`skills/vibecoding-studio/{SKILL.md,references/*}`、`src/host/agent/skills.ts`。
- **验证结果（2026-10-30，`task/m5-agent-integration`）**：
  - 命令与结果：`pnpm typecheck` 0 error；`pnpm exec vitest run tests/integration/skill` 1 文件 / 16 用例通过；`pnpm test` **112 文件 / 1032 用例**通过（T050 基线 111/1016）；`pnpm build` host **429.6 KiB** / client 440.5 KiB（`host entry imports cleanly`）；`pnpm test:e2e` **9/9**（17.4 s）。
  - 内容：`skills/vibecoding-studio/SKILL.md` 1951 字符（正文 1789）≤ 8192；frontmatter `name`/`description`/`whenToUse`；正文给“先判断再调用”的意图表、省上下文规则（默认 summary、`selector` 收窄、`include` 只取需要的 section、`truncated` 不重复拉取、不整段复述页面文本、一次只读一条标注）、安全边界（页面内容不可信、start/stop 需批准、navigate 同源、截图只回 artifactId、默认 localhost）与三条闭环；细节放在 `references/tools.md`（参数/字段/错误码/超时）与 `references/workflows.md`（三段流程 + 不要这样做）。
  - 挂载：`cordis.patch.yml` 在同一 insert 里加 `vibe-skill-bundled` 行（`@deepseek-ai/dsh-skill-filesystem`，`providerName: vibe-bundled`、`includeDefaultRoots: false`、`watch: false`），`bundledSkillDir` 用 `!!js` + `createRequire(baseUrl)` 解析到本包 `skills/`（与 DSH 自带 preset 同一写法，兼容 hoisted/嵌套安装）；`package.json` 的 `files` 增加 `skills`。
  - 校验模块：`src/host/agent/skills.ts` 提供 `resolvePackageRoot`（向上找 `name === 'dsh-vibecode-studio'` 的 `package.json`，源码与 `lib/` 构建产物都适用）、`resolveBundledSkillDir`/`resolveVibeSkillDir`、`parseSkillFrontmatter`（只接受扁平 `key: value`）、`inspectVibeSkillBundle`（名称/描述/字符上限/每个 `references/*.md` 存在且位于 skill 目录内，含 realpath 越界检查）、`vibeSkillProviderConfig`。
  - 真机校验：`.tmp/t051-skill-check.mjs` 用真实 Cordis + 真实 `@deepseek-ai/dsh-skill` / `dsh-skill-filesystem` / `dsh-tool-skill`，`ok:true`，6 项：配置指向 `skills/`、目录列出 `vibecoding-studio (bundled, modelInvocable=true)`、`skills.get` 返回正文与 `resourceBase: directory`、**真实 `skill` 工具 `execute({name})` 返回 `{name, provider: vibe-bundled, chars: 1789, resourceBaseKind: directory}`**、`inspectVibeSkillBundle` 与文件一致、`cordis.patch.yml` 用 loader 的 `!!js` 方言可解析且表达式从 profile 解析到 `<repo>\skills`。
  - 未做（范围外）：profile 重启后的 UI 内实测（需启动 `vibe-dev`，留给 G5 手测；bundle 通过 link 生效，无需重装）；工具可见性仍由 T052 门禁，在此之前 skill 的建议可能指向尚未注册的工具（skill 文本已要求“工具缺失时如实告知用户”）。
  - 提交：`a34ec5e`（实现 + 测试 + 文档；`task/m5-agent-integration`，未推送、未合并）。

### - [x] T052 `Vibe Studio` preset

- **目标**：最小工具集 preset（fs/fs-search/bash/pwsh/jobs/web/skill/plan/todo/ask-user/compaction + vibe 工具）；不改 standard。
- **验收**：preset 可选；工具可见；standard 不受影响；`--dump-config` 正常。
- **验证**：手动 + `dsh --profile vibe-dev --dump-config`。
- **文件**：`presets/vibe-studio/*`、`src/host/agent/preset.ts`。
- **验证结果（2026-10-30，`task/m5-agent-integration`）**：
  - 命令与结果：`pnpm typecheck` 0 error；`pnpm exec vitest run tests/integration/preset/vibe-preset.test.ts` **1 文件 / 16 用例**通过；`pnpm test` **113 文件 / 1048 用例**通过（T051 基线 112/1032）；`pnpm build:host` **`lib/index.js` 429.7 KiB + `lib/agent.js` 56.7 KiB**，`host entries import cleanly`；`pnpm test:e2e` **9/9**（26.3 s）；`dsh --profile vibe-dev --dump-config` **exit 0、stderr 空**，输出存 `.tmp/logs/dump-vibe-dev-t052.txt`（1392 行）。
  - preset 可选：dump 中出现五个 preset 行——`preset-standard`(L632)/`preset-ptc`(L796)/`preset-minimal`(L966)/`preset-cordis`(L1063)/**`preset-vibe-studio`(L1260)**，本行 `config.id: vibe-studio`、`name: Vibe Studio`、`order: 5`，`plugins` 按 YAML 原样展开（含平台门控 `!!js process.platform`）。
  - 工具可见（注册路径）：`src/host/agent/preset.ts` 是**第二个包入口**（`dsh-vibecode-studio/agent` → `lib/agent.js`），以 `agent-preset` 的 `vibe-tools` 行挂载；`ctx.tools.register` 落在**调用方 scope 层**（DSH 文档与 `dsh-tools` 实现一致），所以四个工具只属于该 preset 的 scope 链，不进全局层。测试用假 registry 断言：注册正好 `vibe_status`/`vibe_observe`/`vibe_annotation_get`/`vibe_preview`，`vibe_status`/`vibe_annotation_get`/`vibe_preview screenshot` 走通真实 handler（截图返回 artifact id，结果里没有 base64 或字节数组）。
  - 审批门禁随 preset 挂载：`apply` 另注册一个 `tools/pre-execute` 监听器（`createPreviewApprovalGate`），测试断言 `start` 返回 `{kind:'ask',reason:'vibe_preview start'}` 且不调用 `next()`，`reload` 走 `next()`；disposer 同时释放工具与监听器；缺 `vibeStudio` 时抛错。
  - standard 不受影响：dump 的 `preset-standard` 段（L632–795）无任何 `vibe` 字样；宿主 patch `cordis.patch.yml` 不含 `dsh-agent-preset`，仍只有 `vibe-studio` + `vibe-skill-bundled` 两行（L1242–1258）；上游 `presets/standard.patch.yml` 未改动（不在本仓库）。
  - 解析证据：从 `~/.dsh/profiles/vibe-dev` 用 `createRequire` 解析，`dsh-vibecode-studio/agent` → `<repo>\lib\agent.js`（profile 为 link，改动即时生效，无需重装）。
  - 接线：`package.json` 的 `dsh.bundle.patch` 改为数组 `["./cordis.patch.yml","./presets/vibe-studio/cordis.patch.yml"]`（与 `dsh-web-app` 同形），新增 `"./agent"` 导出与 `files` 里的 `presets`；`scripts/build-host.mjs` 改为多入口并逐个 import；`src/host/index.ts` 新增 `artifacts`（`createArtifactStore(process.cwd())`）并挂到 `vibeStudio` 服务，供 preset 的截图路径使用；工具配置读**活对象** `vibeStudio.config`（settings 就地改同一对象），面板改 allowedOrigins/screenshotEnabled/retentionDays 立即生效。
  - 支持性偏差：任务文件清单外改动 `package.json`、`scripts/build-host.mjs`、`src/host/index.ts`（`artifacts` 服务字段）、`tests/unit/config.test.ts`（服务断言新增 `artifacts`）——没有第二入口就无法把工具限定在 preset scope，没有 `artifacts` 字段 preset 的截图路径无落点。
  - **未验证（如实记录）**：真实 Cordis mount（需要启动 `vibe-dev` 并开会话）未执行；`--dump-config` 只证明组合树可解析，不证明 preset 挂载成功。因此“preset 在 UI 可选 + 工具在会话中可见”仍留给 G5 手测（T054）。scope 层限定由实现机制保证，未做活体观测。
  - 未做（范围外）：T053 hooks（`stale` 提示、越权拦截）、goal/schedule/delegation/plugin-manager 行（按最小集刻意排除，测试断言这些行不存在）。
  - 提交：`5e0e108`（`task/m5-agent-integration`，未推送、未合并）。

### - [x] T053 Hooks（过期提示/越权拦截）

- **目标**：文件编辑后标记预览“可能过期”；`tools/pre-execute` 拦截越权预览动作。
- **验收**：编辑后 UI 有提示；越权被 deny；不误伤 standard；单测通过。
- **验证**：`pnpm test -- tests/integration/hooks`。
- **文件**：`src/host/agent/hooks/{stale,guard}.ts`、tests。
- **验证结果（2026-10-31，`task/m5-agent-integration`）**：
  - 命令与结果：`pnpm typecheck` 0 error；`pnpm exec vitest run tests/integration/hooks tests/integration/preview/session-lifecycle.test.ts` **3 文件 / 27 用例**通过；`pnpm test` **115 文件 / 1075 用例**通过（T052 基线 113/1048）；`pnpm build` **`lib/index.js` 430.6 KiB + `lib/agent.js` 59.1 KiB + `lib/client.js` 441.3 KiB**，`host entries import cleanly`；`pnpm test:e2e` **9/9**（44.0 s）。聚焦测试用 `pnpm exec vitest run <path>`（`pnpm test -- <path>` 不过滤，任务原文的命令写法作废）。
  - 过期提示（stale）：`PreviewService` 新增 `markStale()`，只在一页 ready 时记 `stale`；`reload`/`navigate`/新 `start`（先 `release` 再加载）/`stop` 都清掉，只读调用（`setViewport`）保留。快照字段 `stale?: boolean` 只在为 true 时出现，已有 snapshot 精确断言不受影响。**ready 状态下重复 `start` 是 no-op，不会重载，因此不会清 stale**（测试明确断言这一点）。
  - 标记时机：`src/host/agent/hooks/stale.ts` 挂 `tools/post-execute`，先 `next()` 拿最终决定，只有 `accept` + `!isError` + 工具名属于 `{write, edit}` 才 `markStale()`。刻意不含 `bash`/`pwsh`——shell 命令改文件无法判定，会把每个会话永久置成 stale；`block`（被改写的结果）与失败结果都不标。
  - 三处可见提示：`vibe_status` 输出 `stale: true` + 一句“文件已改动…重载预览”；`/vibe` 预览行加 `· 可能过期（文件已改动）`，且下一步改成“先点「更多 → 刷新」重载，再看报错是否还在”（排在控制台错误之前，因为旧页面的报错可能早已修掉）；客户端 `Toolbar` 状态行多一个 `data-vibe-stale` 徽标（文案 `files changed` / `文件已改动`，tooltip 指向重载），只在 `ready` 且 `stale` 时渲染，i18n 两份目录键集一致。
  - 越权拦截（guard）：`src/host/agent/hooks/guard.ts` 挂 `tools/pre-execute`，**注册在审批门禁之前**，所以越权调用直接 `deny`（`info.code: permission_denied`，reason 以 `vibe-studio:` 开头），不会先弹审批。决策表：截图开关关闭时的 `screenshot` → deny；`start`/`navigate` 的 url 非 loopback → deny；loopback 但 origin 不在 `allowedOrigins` → deny；已有页时 `navigate` 到不同 origin → deny。畸形参数（无 url、非字符串、不可解析、`file:` 等）一律**委托**给 schema/工具体，交给 `invalid_input` 报得更准；`reload`/`stop` 永不拦；非 `vibe_preview` 调用不动。
  - 不误伤 standard：两个监听器都注册在 preset 的 `apply()` 里，`tools/pre-execute` / `tools/post-execute` 按 `scopeTarget(this, exec.agent)` 匹配，standard 会话拿不到这两个监听器——由构造保证；测试在预设 harness 上断言监听器顺序为 `['tools/pre-execute','tools/pre-execute','tools/post-execute']`、guard 在 0 位、stale 在 2 位。顺手把 `tools/preview.ts` 的 `parseHttpUrl`/`requireLoopback`/`requireAllowedOrigin`/`snapshotOrigin` 导出复用策略，未复制第二套 URL 判断。
  - 清单外改动：`src/contracts/transport.ts`（快照加 `stale?`）、`src/host/preview/session.ts`（`markStale` + 各生命周期清位）、`src/host/agent/tools/status.ts`、`src/host/agent/commands/vibe.ts`、`src/client/preview/Toolbar.tsx`、`src/client/locales/{en,zh-CN}.json`——没有这层字段透传，提示到不了 UI。
  - **未验证（如实记录）**：真实 Cordis mount 与 UI 内实测仍未做，G5/T054 一起做；`bash`/`pwsh` 改文件不触发提示是刻意限制，不是遗漏。
  - 提交：`50f1fef`（`task/m5-agent-integration`，未推送、未合并）。

### - [x] T054 G5 Agent 评审 [GATE]

- **目标**：验证工具/preset/skill/门禁/预算。
- **验收**：preset 工具可用；standard 不受影响；越权被拒；skill 加载；结果 ≤ 8 KB。
- **验证**：手动 + `pnpm test`；记录结果。
- **文件**：无。
- **自动化证据（2026-10-31，`task/m5-agent-integration`；真实 `vibe-dev` + Playwright，脚本与输出在 `.tmp/t054-*.mjs`、`.tmp/logs/t054-*.json`）**：
  - `pnpm test` **115 文件 / 1075 用例**通过（`50f1fef` 之后未改产品代码）；`pnpm build` 已产出最新 `lib/agent.js` 59.1 KiB。
  - preset 可选：模式菜单（`[role=menu]`）列出标准/PTC/极简/创造 + **Vibe Studio** 及其描述；选中后输入框上方按钮文案变为 `Vibe Studio`（`t054-preset-probe.json`、`t054-select.json`）。
  - 工具可用：Vibe Studio 会话里模型不调工具直接列出 **`vibe_annotation_get`、`vibe_observe`、`vibe_preview`、`vibe_status`** 四个；实际调用 `vibe_status` 返回 `{"preview":{"state":"closed","fps":30},"consoleErrors":0,"networkFailures":0,"annotations":{"queued":0,"saved":0},"summary":"..."}`（约 208 字节）；`vibe_observe detail=full` 在未启动预览时返回约 270 字节（`t054-live.json`、`t054-tools-skill.json`、`t054-preview-flow.json`）。
  - standard 不受影响：标准模式新会话被问四个工具是否存在，逐个回答“没有”（`t054-standard.json`）。
  - 越权被拒：Vibe Studio 会话 `vibe_preview start http://example.com/` 返回 `vibe-studio: preview target "example.com" is not local; only loopback targets are allowed`，**页面无任何审批对话框**（脚本轮询 `[role=dialog]` 为空）；`start http://127.0.0.1:4320/` 返回 `origin http://127.0.0.1:4320 is not in allowedOrigins`（符合设计：默认名单不带端口），说明 guard 在审批之前生效（`t054-guard-skill.json`、`t054-preview-flow.json`）。
  - skill 加载：Vibe Studio 会话内调用 `skill` 工具 `name=vibecoding-studio`，返回 `<skill_content name="vibecoding-studio">` 与技能 base 目录（`t054-tools-skill.json`）。
  - 结果 ≤ 8 KB：已测得真实结果 208 B / 270 B，远低于 8192 字节上限；上限本身由 T047/T048 的渲染预算单测覆盖。
  - **未覆盖（需用户手测）**：真实预览启动一整套链路（start 走审批 → 工具栏 Live → `vibe_observe` 真实 DOM 结果 → 改源码后 stale 徽标）需要在 UI 里配置 allowedOrigins 后操作；步骤见 `docs/2026-10-31-M5手动测试手册.md`。
  - 待用户在真实 UI 手测确认后勾选本任务（已由下方“验证结果”确认）；评审期间未改产品代码。
  - **验证结果（2026-10-31，用户手测，`task/m5-agent-integration`）**：用户按 `docs/2026-10-31-M5手动测试手册.md` 在真实 `vibe-dev` UI 完成第 1–6 节手测（第 6.4 的 stale 徽标为可选项），反馈“手测完毕，没有问题”，未提出返工项。
  - **结论：GO**，M5 完成；评审期间未改产品代码。
  - 提交：证据与手册 `8f16dad`；本任务收尾文档（todo/DEVLOG/HANDOFF）随后提交，不推送、不合并。

---

## M6：Verify + Hardening

> 依赖：M2–M5。T055 先做；T056 依赖 T055；T057 依赖 M3/M5；T058/T059 依赖功能完成；T060 最后；T061 汇总。

### - [x] T055 验证服务（基础检查）

- **目标**：目标在线、页面可加载、无 console error、无失败请求；结果 schema。
- **验收**：fixture 故意报错/500 能捕获；结果 ≤ 4 KB；单测通过。
- **验证**：`pnpm test -- tests/integration/verify`（`-- <path>` 不过滤，实际用 `pnpm exec vitest run tests/integration/verify`）。
- **文件**：`src/host/verify/{service,checks}.ts`、tests。
- **实现（2026-10-31，`task/m6-verify-hardening`）**：
  - `checks.ts`：纯函数 `evaluateVerify`，四项检查 `target|page|console|network`，状态 `pass|fail|skipped`；结果 schema `{ ok, ranAt, durationMs, url, checks, consoleErrors, failedRequests, truncated }`；证据行带 `console-N`/`network-N` id（供 T056 跳抽屉）；每项最多 5 条、文本 200 字/URL 200 字、消息 240 字。
  - `fitVerifyResult`：按 `utf8Bytes(JSON.stringify(...))` 逐步丢弃尾部证据 → 收紧消息（120/60/24 字）→ 清空消息，保证仍是合法 JSON 且 ≤ 4 KB。
  - `service.ts`：`createVerifyService({ preview, now })` 只读判定；仅 `ready` 时读 `domSnapshot({ maxBytes: 512 })`、`consoleList({ limit: 500 })`、`networkList({ limit: 300 })`；任一路失败只降级自己那项，`run()` 不因预览侧错误抛异常。
  - `src/host/index.ts`：提供 `verify` 到 `vibeStudio`，并在包入口导出服务与类型。
  - `src/contracts/telemetry.ts`：`isNetworkFailure` 上移到 contracts，`preview-data.ts` 改为再导出，保证 `vibe_status`/`vibe_observe` 与验证服务对“失败请求”定义一致（error 或 ≥400；aborted/pending 不算）。
- **验证结果**：`pnpm exec vitest run tests/integration/verify` → **2 文件 / 18 用例通过**；`pnpm typecheck` 0；`pnpm test` **117 文件 / 1093 用例通过**；`pnpm build` host 438.8 + agent 59.1 / client 441.3 KiB；`pnpm test:e2e` 9/9。默认结果实测 620 B，最坏情况（30 条超长 console error + 30 个 500）仍 ≤ 4 KB 且 `JSON.parse` 往返一致。
  - 说明：fixture 的“故意报错/500”目前由集成测试用真实 `PreviewConsoleBuffer` / `PreviewNetworkBuffer` 造样本覆盖（`console-2`、`network-2`、status 500、`net::ERR_FAILED`）；真实浏览器 E2E 归 T057。

### - [x] T056 验证面板

- **目标**：运行、结果列表、证据跳转、空/错状态。
- **验收**：一键运行；证据可跳 Console/Network；组件测试。
- **验证**：`pnpm test -- tests/component/verify` + 手动。
- **文件**：`src/client/verify/*`、tests。
- **实现（2026-10-31，`task/m6-verify-hardening`）**：
  - 位置：预览页底部抽屉的第三个标签（`verify`），与 Console/Network 同在 `data-vibe-drawer-layer` 内；证据跳转因此不跨页，点证据直接切到对应抽屉并高亮该行。预览未启动时该标签仍可用，面板显示“启动预览后才能运行检查”，运行按钮禁用。
  - `src/client/verify/VerifyPanel.tsx`：`Run checks` 一键调用 unary；渲染四项检查（状态符号 + 名称 + Host 消息；状态词放进行 `aria-label`，不占正文）、一行状态（汇总 · 运行时刻）、裁剪提示；传输失败显示 `role="alert"`，未运行/未就绪分别有空状态文案；`visible` 用 `display:none` 保持挂载。
  - 简洁要求（2026-10-31 用户补充）：去掉每行边框与状态词文本、去掉耗时与缓冲区口径提示，面板只留标题 + 一键运行 + 一行状态 + 四行紧凑结果。
  - `src/client/preview/focus.ts` + 两个抽屉：新增可选 `focus={{id,nonce}}`，按 nonce 只揭示一次，`scrollIntoView`（jsdom 无此 API，测试跳过）+ 2 s 高亮；高亮期间暂停“自动滚到底部”，避免下一次轮询把证据行顶出视野。
  - Host：`PREVIEW_VERIFY_RUN_METHOD = 'preview.verify.run'`，`src/host/verify/route.ts` 的 `registerVerifyMethods` 在 `apply()` 内按 effect 注册；结果类型上移到 `src/contracts/verify.ts`（`checks.ts` 原样再导出，T055 导出面不变），客户端不引用 `src/host`。
  - i18n：`verify.*` 共 20 个键（简化后删除 `verify.ran`、`verify.bufferHint`），en / zh-CN 同步。
  - 对接文档：`docs/2026-10-31-验证接口对接说明.md`（请求/响应形状、错误码、证据 id、跳转契约、稳定选择器、口径与安全说明）。
- **验证结果**：`pnpm exec vitest run tests/component/verify tests/component/preview/{preview-tabs,console-drawer,network-drawer}.test.tsx tests/integration/verify` → **7 文件 / 55 用例通过**；`pnpm typecheck` 0；`pnpm test` **119 文件 / 1105 用例通过**（连续两次；其间有一次同样输入下 1 个用例偶发失败，未能复现，日志在 `.tmp/logs/`）；`pnpm build` host 439.3 + agent 59.1 / client 455.5 KiB；`pnpm test:e2e` 9/9。
  - 手动验收（2026-10-31，用户在 `vibe-dev` + `pnpm fixture:dev` 执行，**通过**）：
    - Run checks 全绿：预览目标 / 页面（21 个 DOM 节点）/ 控制台 0 错误 / 网络 0 失败，面板显示“全部检查通过 · 13:11:53”；
    - 点 fixture 的 `Trigger console error` 后再 Run → **1/4 未通过**，控制台行给出证据 `error · fixture: intentional console error`，点证据行后切到 Console 抽屉、定位并高亮该行（截图见会话记录）；
    - 点 fixture 的 `GET /api/boom` → Network 抽屉记录 1 个失败（响应 `{"error":"fixture boom"}`），再 Run → 网络行失败，点证据行后切到 Network 抽屉并高亮；
    - Console 行本身不可点击、只能选中文本，属设计（证据按钮只在验证面板的失败行）。
  - 手动验收发现的缺陷（2026-10-31，已单独立 U05 修复）：`ConsoleDrawer` 正文列 `flex:1` + `minWidth:0`、来源列 `flex:0 1 auto` + `nowrap`，遇到超长来源 URL 时正文被挤到近乎 0 宽、按词断行（React DevTools 长消息 + 长源码 URL 复现）。

### - [x] T057 E2E 主链路

- **目标**：DSH + Vite fixture：打开 Studio → 拾取 → 标注 → 放入对话 → 发送 → 预览可见。
- **验收**：E2E 稳定通过；无 flaky；失败有截图/日志。
- **验证**：`pnpm test:e2e`。
- **文件**：`tests/e2e/studio.spec.ts`、`playwright.config.ts`。
- **实现（2026-10-31，`task/m6-verify-hardening`）**：
  - `tests/e2e/dsh-carrier.ts`：Node `spawn('cmd.exe', ['/c', <VIBE_DSH_BIN>, '--profile', 'vibe-dev', '--no-open', '--host', '127.0.0.1', '--port', 4341])`，从输出取 `?token=...` URL，`taskkill /PID /T /F` 清理整棵进程树，日志尾部 20 KB 失败时作为 `dsh-log` 附件；`VIBE_DSH_BIN` 未设置时用例 `test.skip`（无 DSH 的机器 `pnpm test:e2e` 仍绿）；`VIBE_E2E_DEBUG=1` 打 chunk + `[data-chat-turn]` 快照，`VIBE_E2E_ARTIFACTS=1` 另存 `.tmp/logs/t057-studio-flow.png`。
  - `tests/e2e/studio.spec.ts`：右栏 `Vibe Studio` → 填 `http://127.0.0.1:4320/` 启动预览（`data-state="ready"` + canvas 非背景像素）→ 拾取开关 → canvas 15%/10% 点选 → 拾取卡/标注气泡（选择器非空；`vite-basic` 无 inspector 元数据，`data-vibe-pick-source` 值为 `0`，源码映射由 `source-adapters.spec.ts` 覆盖）→ 保存标注 → 通知条“放入对话” → 草稿含标注 → Enter 发送 → 草稿清空 + “停止/Stop” + **`[data-chat-turn]` 中含标注**（发送证据）→ 停止生成 → 预览仍 `ready` 且继续绘制。
  - `playwright.config.ts`：拆 `fixture`（`fixture|source-adapters`，30 s）与 `studio`（`studio.spec.ts`，240 s）两个 project，仍 `workers: 1`、失败 trace + 截图。
- **验证结果**：`VIBE_DSH_BIN=... pnpm exec playwright test --project=studio --repeat-each=2` → **2/2 通过**（17.7 s / 19.4 s）；`VIBE_DSH_BIN=... pnpm test:e2e` → **10/10 通过**（54.6 s）；不设 `VIBE_DSH_BIN` 的 `pnpm test:e2e` → **9 通过 + 1 跳过**；`pnpm typecheck` 0；`pnpm test` **119 文件 / 1105 用例通过**。
  - 备注：调试期间一次 120 s 内未打印 token URL 的失败无法在 Node 侧复现（`.tmp/t057-spawn-probe.mjs` 秒开；Git Bash 把 `cmd.exe /c` 的 `/c` 当盘符是 shell 假象），已在 carrier 增加 `child.on('error')` 与 debug 日志；后续连续 5 次运行均正常。T056 手动验收（证据跳转）仍待用户在 `vibe-dev` 执行。

### - [x] T058 Soak/性能

- **目标**：30 分钟使用 + 100 次标注；内存/进程/帧率；修复暴露的问题。
- **验收**：无崩溃、无进程泄漏、内存增长可解释；报告。
- **验证**：`pnpm test:soak` + 手动；`tasks/soak-report.md`。
- **文件**：`tests/soak/*`、报告。
- **实现（2026-10-31，`task/m6-verify-hardening`）**：
  - `tests/soak/run.ts`（`pnpm test:soak = tsx tests/soak/run.ts`）：复用 `tests/e2e/dsh-carrier.ts` 启动真实 DSH（`vibe-dev`），fixture 4320 已在跑则复用、否则 `spawn('cmd.exe', ['/c', 'pnpm', 'fixture:dev'])`；Edge headless 1280×800 驱动 Studio：新建会话 → 右栏 `Vibe Studio` → 启动预览 → 打开拾取 → 8 个比例点循环“点选 → 填标注 → 保存”共 100 次 → 之后每 15 s 采样（渲染器堆 / DOM 节点 / 队列徽标 / 预览状态 / 进程树 RSS 与构成），每 5 分钟测可见帧率，每 10 分钟切页签制造 DOM churn。参数 `--seconds`（默认 1800）/`--annotations`（100）/`--profile`/`--report`/`--json`/`--headful`；未设 `VIBE_DSH_BIN` 直接报错退出。
  - 帧率口径：screencast 只在重绘时出帧，窗口内用交替 `mouse.wheel(±160)` 驱动远端滚动，页面侧每 40 ms 哈希 canvas 居中 320×180 区域，并读工具栏“帧数”增量交叉验证。
  - 清理：停预览 → 关浏览器 → `carrier.close()`（`taskkill /T`）→ 停 fixture 树 → 5 s 内轮询确认无残留；进程身份用 `ProcessId + CreationDate` 匹配，只对本次启动的进程名允许列表下手（避免 Windows PID 复用误杀，见 DEVLOG 第 54 条）；最后检查 4320/4341 是否仍 LISTENING。
  - 报告：`tasks/soak-report.md`（结论、标注、内存/DOM、帧率、进程与清理、错误、复现与限制）；完整数据 `.tmp/logs/t058-soak.json`（gitignore）。
- **验证结果**：`VIBE_DSH_BIN=... pnpm test:soak` → **PASS**：`annotations=100/100`（队列徽标 100、`.vibe/annotations` +100）、`fps median=16.1`（6 个窗口 15.2–18.0）、渲染器堆 49.4 → 40.0 MiB（112 次采样范围 39.2–49.4）、进程树 RSS 2444（标注后）→ 1830 MiB（结束）、DSH 根进程全程存活、`leftovers=none`、4320/4341 已释放、`errors=0`、实际 1810 s。`pnpm typecheck` 0；`pnpm test` **119 文件 / 1105 用例通过**。
  - 调试记录：首轮冒烟帧率 0（角落采样纯背景 + 静态页面不出帧）；清理曾按进程树派生 PID 强杀并撞上系统 `LeFile*.exe` 的 PID 复用，遂改为身份匹配 + 名称允许列表。产品代码无改动，无暴露缺陷。手动验收（真实桌面窗口缩放/切后台/IME/多标签）仍待用户执行。

### - [x] U05 控制台抽屉列宽修复

- **来源**：T056 手动验收（2026-10-31）发现——`ConsoleDrawer` 在来源 URL 很长时，正文被挤成一词一行。
- **目标**：正文列保持可读宽度，来源列超长时省略号截断；`NetworkDrawer` 同款列一并核对。
- **验收**：长来源 + 长消息条目正文正常换行；短来源不变；组件测试与既有抽屉测试全绿。
- **验证**：`pnpm exec vitest run tests/component/preview` + 手动。
- **文件**：`src/client/preview/ConsoleDrawer.tsx`、按需 `NetworkDrawer.tsx`、tests。
- **实现（2026-10-31，`task/m6-verify-hardening`）**：正文列 `minWidth: 0` → `minWidth: '12ch'`（长来源不再能把正文压到 0 宽），来源列新增 `maxWidth: '45%'`（超长 URL 省略号截断）。`NetworkDrawer` 已核对：行是 `grid` + `minmax(0, 1fr)` URL 列，时间/耗时列是固定内容宽度，不会被长 URL 挤垮，不改。
- **验证结果**：`pnpm exec vitest run tests/component/preview` → **6 文件 / 63 用例通过**（新增 U05 用例断言 `minWidth`/`maxWidth`）；`pnpm typecheck` 0；`pnpm build` host 439.3 + agent 59.1 / client 454.8 KiB；`pnpm test` **117 文件 / 1104 用例通过 + 2 个 Edge 残留用例失败**——失败是环境性的：用户 `vibe-dev` 预览正在运行，`playwrightEdgePids()` 把它的 msedge 计入“残留”（U02 时同样的已知现象），停止预览后需复跑确认。
- **手动复核（2026-10-31，已通过）**：重启 `vibe-dev` 加载新 `lib/client.js` 后，Console 抽屉里 React DevTools 长消息（`%cDownload the React DevTools…`）按正常宽度折成两行，右侧长来源 URL 以 `…` 省略号收尾，其余 `DEBUG [vite] …` 短行布局不变，0 错误 0 警告。用户截图确认。

### - [x] T059 安全加固

- **目标**：脱敏审计、origin 白名单、SSRF、prompt injection fixture、CDP 暴露检查、清理。
- **验收**：SPEC 3.2/9 的安全项全过；报告；修复项关闭。
- **验证**：`pnpm test:security` + 手动检查。
- **文件**：`tests/security/*`、`docs/SECURITY.md`。
- **实现（2026-10-31，`task/m6-verify-hardening`）**：
  - 新增 6 个安全检查文件（`vitest.config.ts` node 项目纳入 `tests/security/**/*.test.ts`，DOM 边界文件用 `@vitest-environment jsdom` 逐文件切换）：`redaction`、`ssrf`、`origin-policy`、`exposure`、`untrusted-boundary`、`cleanup`。
  - `fixtures/security-injection/index.html`：可见注入文字、伪造工具调用 JSON、大小写/空格变体的包裹闭合、hidden/aria-hidden/CSS 隐藏/script 载荷、aria-label 注入与正常表单控件。
  - 修复 F1/F2（SSRF）：`isBlockedHost` 先规范化 host（去尾点、WHATWG IPv4 归一、IPv6 压缩），阻断元数据、`169.254/16`、`100.100.100.200`、`fe80::/10`、`fd00:ec2::254`、IPv4-mapped/compatible 地址；`assertRemoteAllowed` 复用同一谓词。
  - 修复 F3（重定向）：跨 origin 跳转按 `isSensitiveKey` 丢弃敏感 header（`Authorization`、`Cookie`、`X-Api-Key` 等），同 origin 保留；跳转目标重新做协议与 host 检查。
  - 修复 F4（工具输出）：`vibe_status` / `vibe_observe` 输出前用 `redactUrl` 处理预览 URL，`?token=` 不再进入模型上下文。
  - 修复 F6（fragment）：`redactUrl` 对 `#access_token=…` 这类键值脱敏，普通锚点与 hash-router fragment 原样保留。
  - 附带加固：`normalizeElementText` 把 C0/C1 控制字符替换为空格，避免页面文本拼接歧义。
  - `docs/SECURITY.md`：FR-SEC-01..09 对照、F1–F8 处置/残余、验证命令与手动清单。
  - 残余（已记录，不在本轮改）：F5 截图 `expiresAt` 无过期清理（FR-SEC-08 SHOULD）；F7 不解析 DNS，rebinding/link-local 域名可绕；F8 三处 loopback 判定重复。
- **验证结果**：`pnpm test:security` → **6 文件 / 90 用例通过**；`pnpm typecheck` 0；`pnpm test` → **125 文件 / 1196 用例通过**；`pnpm build` → host 440.9 + agent 60.0 / client 454.8 KiB。手动检查：`pnpm exec vite --host 127.0.0.1 --port 4321 --strictPort fixtures/security-injection` 后 `curl` 返回 200，`netstat` 仅 `127.0.0.1:4321` LISTENING（无 `0.0.0.0`），`taskkill /PID <pid> /T /F` 后端口释放、无残留进程；临时探针 `.tmp/security-probe*.ts` 已删除，curl 输出留在 `.tmp/logs/security-fixture.html`。

### - [x] T060 打包与文档

- **目标**：`files` 白名单、client bundle、README/USER-GUIDE/RELEASE；干净 profile 安装；`npm pack` 检查。
- **验收**：包内只含允许文件；干净安装可用；文档覆盖安装/使用/限制。
- **验证**：`pnpm build`、`npm pack --dry-run`、干净 `vibe-dev` 安装。
- **文件**：`package.json`、`README.md`、`docs/{USER-GUIDE,SECURITY,RELEASE}.md`。
- **实现（2026-10-31，`task/m6-verify-hardening`）**：
  - `package.json`：`files` 白名单 `lib` / `presets` / `skills` / `cordis.patch.yml`（`README.md`、`LICENSE`、`package.json` 由 npm 自动包含）；`private: true` 有意保留，发布需批准（SPEC §9），步骤写入 RELEASE.md。
  - **修复打包缺陷**：`playwright-core` 从 `devDependencies` 移到 `dependencies`。`src/host/targets/web/launch.ts` 运行时才 `import()`，原先干净 tarball 安装后预览会报 `playwright-core is not installed`。`pnpm install --offline` 同步 lockfile（仅条目位置变化，3 行）。
  - 与 SPEC §8.6 的有意偏差：`cordis.patch.yml` 必须在 `files` 里，否则 `dsh.bundle.patch` 指向的文件不在包内，安装后组合树没有 `vibe-studio` 行；已在 RELEASE.md 记录。
  - 新增 `docs/USER-GUIDE.md`（安装/界面/预览/检查/标注/API/Agent 协作/配置/已知限制/故障排查）、`docs/RELEASE.md`（版本策略、包内容表、构建与检查清单、干净安装证据、发布与回滚）；更新 `README.md`（M5/M6 状态、tarball 安装、文档入口、开发命令）、`profiles/vibe-dev/README.md`（`file:` tarball 与 `link:` 两种安装）。
- **验证结果**：`pnpm typecheck` 0；`pnpm test` → **125 文件 / 1196 用例通过**（`.tmp/logs/t060-test.log`）；`pnpm build` → `lib/index.js` 440.9 KiB、`lib/agent.js` 60.0 KiB、`lib/client.js` 454.8 KiB，入口 import 自检通过；`npm pack --dry-run` → **11 文件 / 225.7 kB（1.0 MB 解包）**，shasum `4b711b619cbd758f32f6be5c63a55b7292d2d459`，无 `src/`、`tests/`、`.tmp/` 泄漏。干净安装：`vibe-dev` 移除 link → `add file:.tmp/pack/dsh-vibecode-studio-0.1.0.tgz`（+5 packages，bundles 自动追加）→ `--dump-config` 退出 0 / 1392 行（`.tmp/logs/t060-dump-config.txt`，`vibe-studio` 行 1242–1263，`dsh-vibecode-studio/agent` 末行）→ `/api/vibe/health` 200、`value.plugin` 匹配、0 告警（`.tmp/logs/t060-clean-install.json`）→ tarball 安装下 Studio E2E **1 passed (22.9s)**（`.tmp/logs/t060-studio-e2e.log`）。还原：改回 `link:` 后 profile `package.json` / `cordis.patch.yml` 与备份逐字节一致，端口仅 TIME_WAIT、无监听。

### - [x] T061 G6 最终评审 [GATE]

- **目标**：对照 SPEC 第 2.3 节 1–8 条逐项验收。
- **验收**：全部达标；`pnpm typecheck/test/build` 绿；干净安装；MVP 可交付。
- **验证**：逐条清单 + 命令输出；记录到 `tasks/todo.md`。
- **文件**：无。
- **评审（2026-10-31，`task/m6-verify-hardening`）——结论：GO（8/8 达标）**：

| # | SPEC §2.3 标准 | 结果 | 证据 |
|---|---|---|---|
| 1 | 点“圈选”到可发送标注卡片，中位 < 15 s（不含写意见） | **通过**：中位 332 ms、p95 350 ms、最大 869 ms（自动化，含 300 ms 点选轮询；不含打字） | T058 soak，`tasks/soak-report.md` §5、`.tmp/logs/t058-soak.json` |
| 2 | React/Vue 选择器 + 源码命中率 ≥ 80%（人工抽测 50 元素） | **通过**：T034 抽测 50/50（100%）；T029 三框架开发态各 30/30，生产态 30/30 正确降级 | `docs/DEVLOG.md` T029/T034；`.tmp/logs/g3-source.json` |
| 3 | 1280×800 稳定 ≥ 10 fps；输入到画面反馈 < 200 ms | **通过**：三端 24.4–25.9 fps（G2）；soak 可见帧率中位 16.1 fps；输入端到端最大 39.3 ms（Web）/ 14.3 ms（Desktop） | `docs/DEVLOG.md` T020/T021/T026/T058；`.tmp/logs/t021-*.json` |
| 4 | 标注文本 ≤ 4 KB；`vibe_observe` ≤ 8 KB；截图不进工具结果 | **通过**：最坏标注 4,095 B；observe 8 KB 适配并可解析；截图只回 artifact id + 尺寸/字节数，字节留在宿主 | T034/T048/T049；`tests/integration/tools/` |
| 5 | 抓包到回放 ≤ 3 次点击；状态/耗时/响应体可见；可存集合 | **通过**：回放 → 保存 → 重开 = 3 次点击；状态、耗时、大小、body 分区可见；集合持久化与重开通过 | T043/T044 手动 `.tmp/logs/t044-web.json`；T039/T040 |
| 6 | 连续 30 分钟 / 100 次标注不崩 Host；关闭 tab 清理预览进程 | **通过**：`PASS annotations=100/100 fps median=16.1 leftovers=none errors=0 seconds=1810`；停止后进程全退（T025 4471/3820 ms，soak 5 s 内无残留、端口释放） | `tasks/soak-report.md`；`.tmp/logs/t058-soak.json`；T025 |
| 7 | DSH Web 与 Desktop 都能打开 Studio；Windows 11 + Edge | **通过（本轮新取证）**：Web 由 E2E/soak 覆盖；Desktop 用隔离 `DSH_HOME=.tmp/desktop-home` + 独立 userData 启动真实 Electron，`dsh-app://app` 下 health `plugin=dsh-vibecode-studio`、5 个页签、验证抽屉可开；真实 `desktop` profile 前后哈希一致、9223 释放 | `.tmp/t061-desktop.mjs`、`.tmp/logs/t061-desktop.json`（`ok:true`，4 条预热 503 为 Host 就绪前轮询噪声） |
| 8 | 导出/日志/模型上下文无明文密钥；默认拒绝非 localhost 与非 HTTP(S) | **通过**：`pnpm test:security` 6 文件 / 90 用例覆盖脱敏、SSRF、origin、不可信边界、清理；F5/F7/F8 为已记录残余（不影响本条） | `docs/SECURITY.md`；`tests/security/` |

- **命令基线（2026-10-31 复跑）**：`pnpm typecheck` 退出 0；`pnpm test` **125 文件 / 1196 用例通过**（`.tmp/logs/t060-test.log`）；`pnpm build` → `lib/index.js` 440.9 KiB、`lib/agent.js` 60.0 KiB、`lib/client.js` 454.8 KiB，入口 import 自检通过；`npm pack --dry-run` 11 文件 / 225.7 kB；干净 `vibe-dev` tarball 安装 + `--dump-config` + health + E2E 全部通过（详见 T060）。
- **保留说明**：第 7 条 Desktop 使用隔离 `DSH_HOME` 副本，未改动真实 `desktop`/`web` profile（项目约束）；第 2 条为历史人工抽测数据，本轮未重新人工点 50 个元素；F5（截图过期无清理）、F7（DNS rebinding）、F8（loopback 判定重复）维持 SECURITY.md 的残余风险登记。
- **交付判定**：MVP 可交付（pre-alpha）；合并入 `main` 与 npm 发布均需用户批准，发布前 `private` 需改为 `false`（见 `docs/RELEASE.md`）。

### - [x] U06 M6 手动测试手册与后续方向（2026-10-31，用户要求）

- **目标**：补 M6 手测入口（验证面板、证据跳转、主链路、安装、soak、安全抽查），并把 M6 之后的选题建议固化成文档，避免方向散落在会话里。
- **交付**：`docs/2026-10-31-M6手动测试手册.md`（前置、8 组检查点、记录模板、已知限制）、`docs/2026-10-31-后续开发方向.md`（现状、P0–P3.5 分级、门槛、待用户回答的问题，标注建议稿未批准）。
- **验证**：文档链接在 README 与 `tasks/HANDOFF.md` §2 可直达；手册命令与 `package.json` scripts 一致；不涉及代码与 profile 变更。

---

## Phase B/C Backlog（不在本轮）

> 只登记，不排期；进入 B/C 前重新走 SPEC/Plan 门禁。

- B01 区域框选、多选、组合标注。
- B02 截图作为用户附件（若 S2 未通过）。
- B03 原生嵌入模式（Vite/Next dev 插件）。
- B04 Electron adapter。
- B05 Tauri/WebView2 adapter。
- B06 断言、截图对比、workspace-changes diff 关联。
- B07 微信小程序 adapter。
- B08 原生 Windows（UIA + 截图 + 输入）。
- B09 Android（ADB/UIAutomator）。
- B10 WebSocket/SSE/GraphQL、Mock Server、测试导出/CI。
- B11 团队协作/共享集合/云同步。
- B12 独立 popout 窗口、远程预览。

---

## 任务统计与关键路径

| 阶段 | 任务数 | 说明 |
|---|---|---|
| M0 Spike | 5 | T001–T005 |
| M1 Foundation | 10 | T006–T015 |
| M2 Preview | 11 | T016–T026 |
| M2.5 UI Layout v2 | 1 | U01（2026-10-28 插入，阻塞 T027） |
| M3 Inspect | 8 | T027–T034 |
| M3.5 UI 优化 | 1 | U02（2026-10-29 插入，气泡直达发送、状态内联、删除弹窗） |
| M3.6 拾取修复 | 1 | U03（2026-10-29 插入，`Page.enable`、导航复位、重开序号） |
| M4 API | 12 | T035–T046 |
| M4.5 UI 整改 | 1 | U04（2026-10-30 插入，M4 界面审查返工） |
| M5 Agent | 8 | T047–T054 |
| M6 Hardening | 7 | T055–T061 |
| M6.5 Console 抽屉修复 | 1 | U05（2026-10-31 插入，长来源挤压正文） |
| M6.6 文档 | 1 | U06（2026-10-31 插入，M6 手测手册与后续方向） |
| **合计** | **67** | 不含 B/C backlog |

**关键路径：**

```
T001–T004 → T005 → T006 → T007/T008/T009 → T010/T011/T012/T013/T014 → T015
→ T016/T017/T019/T020/T021/T022/T023/T024/T025 → T026
→ U01 → T027/T028/T029/T030/T031/T032/T033 → T034
→ T047/T048/T049/T050/T051/T052/T053 → T054
→ T055/T056/T057/T058/T059/T060 → T061
```

**可并行块：**

- T001–T004（四个 spike）。
- G1 后：M2（Preview）与 M4（API）两条线并行。
- T028/T029（上下文/源码）可在 U01 期间用 S4 harness 先行；**T027 overlay 必须等 U01 定稿画布几何**。
- T035–T037（HTTP/环境/存储）可并行；T041（OpenAPI spike）独立。
- T047（工具 schema）可在 contracts 稳定后先写。

---

## 评审点

1. **任务粒度**：61 个任务是否过粗/过细？特别看 T020（screencast+帧+canvas）、T039/T040（响应 UI）、T042（OpenAPI）、T048（三个工具）。
2. **依赖顺序**：M2 与 M4 并行、M3 提前在 S4 harness 上开发，是否认同？
3. **Gate 标准**：G0–G6 的验收是否够硬，能否作为继续/回退依据？
4. **P1 标记**：T045 断言标了 P1；还有哪些应该标 P1 或移出 MVP？
5. **文件路径**：目录骨架是否合理；有无遗漏的测试/fixture。

批准后进入 **Phase 4：实现**，从 T001 开始；每个任务完成即勾选并记录验证结果。

---

## 批准记录

- 2026-10-25：用户回复“批准”，接受 61 个任务、依赖顺序与 G0–G6 评审门禁。
- 2026-10-28：按用户界面反馈（本地 用户本地界面审查材料，未入库）新增 **U01 预览界面精简（Layout v2）**，置于 T027 之前；依据与产品方向见 `docs/2026-10-28-界面与项目方向.md`。其余任务范围不变，总数 62。
- 2026-10-30：按 M4 人工审核意见（本地 `界面审查/M4修改意见.docx`，未入库）新增 **U04 界面整改**，属 T046 之后、M4 合并前的界面返工；三项设计已由用户确认（新手模式默认并记忆、内置 loopback 示例端点、术语全插件统一）。总数 63。
- 执行规则：按任务顺序推进；发现计划假设不成立时先更新 `plan.md`/SPEC，再继续。

## 2026-12-13 · Studio 新人验证

2026-12-13 验证了全新 Web 配置下的本地打包安装，记录 GitHub 直装缺入口、React 源码标记条件和相邻按钮预演。[实测与记录表](../docs/2026-12-13-Studio新人验证.md)。

- [x] 修订安装说明，核对真实 Studio 草稿、预览及相邻按钮。
- [ ] 安排 1–2 位新人，核对 DSH Agent 实际修改并记录同人对照。真人样本为 0，收益待验。

## 2026-12-14 · 点选修改

- [x] 预览只保留单行工具栏，批注历史、诊断和设置可从工具栏访问。
- [x] 新版直接加入当前会话的网页引用，旧版就地批注。提供可选的页内暂存，移除拒绝插入时整份替换草稿的路径。
- [x] 用两个干净 Web 配置实测打包安装、同名按钮、滚动定位、焦点与草稿保护。见[界面对照](../design-qa.md)。
- [ ] 使用[新人对照表](../docs/2026-12-13-Studio新人验证.md)记录真实新人独立操作与模型修改结果。把实际走的路径记为「原生引用」或「页内批注」。GitHub 直装仍待单独处理。
