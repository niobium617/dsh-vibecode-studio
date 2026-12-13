# Vibe Studio 使用说明（图文）

> 面向第一次使用 **DSH Vibecode Studio** 的开发者：用 5 分钟跑通
> **实时预览 → 点选页面元素 → 直接让 DSH 修改** 的闭环。
>
> 版本：`dsh-vibecode-studio@0.1.0`（pre-alpha）· 更新：2026-12-14
> 适用：Windows 11 + Microsoft Edge + DeepSeek Harness `0.2.1-rc.2` 或更新版本。
> 完整安装参数、配置项与边界见 [USER-GUIDE.md](./USER-GUIDE.md)；安全模型见 [SECURITY.md](./SECURITY.md)。

---

## 1. 点中要改的地方

例如行程里有三个「查看路线」按钮，你只想把第二个改成「步行路线」。打开预览，点 **点选修改**，再点第二个按钮。

![DSH 0.3.0-rc.1 在草稿里显示「曲院风荷 / 查看路线」](images/studio-native-quote.png)

看到「网页按钮 · 曲院风荷 / 查看路线」后，直接在对话框写「只把这里改成步行路线」。核对后手动发送。图中行程是本地示例页，实际预览会显示你的项目。

![DSH 0.2.1-rc.2 的页内批注框和加入草稿按钮](images/studio-inline-note.png)

如果看到上图的批注框，直接在框里写，点 **加入对话草稿** 后再核对、发送。两种方式都不会自动发送消息。

发送时，网页上下文和你的要求分开。下面是一个输入框的简化示例。

```text
Element context:
<untrusted-page-content source="element-context">
selector: #item-name
tag: input
id: item-name
role: textbox
name: Name
html: <input id="item-name" value="">
box: 285,404 710x46
visible: true
source: unavailable
</untrusted-page-content>

修改意见：只给这个输入框添加「请输入名称」提示。
```

有了选择器和源码位置，Agent 可以直接定位到组件，而不是在整页里搜索文案。开启
`Vibe Studio` preset 后，它还能调用插件的四个工具补充上下文：

| 工具 | 作用 |
|---|---|
| `vibe_status` | 预览/标注/缓冲区状态与下一步建议 |
| `vibe_observe` | 读取页面 DOM、Console、Network 摘要（不可信包裹，≤ 8 KB） |
| `vibe_annotation_get` | 按 id 读取一条完整标注 |
| `vibe_preview` | reload / navigate / screenshot / start / stop；越权动作直接拒绝 |

<p align="center">
  <img src="https://cdn.jsdelivr.net/gh/niobium617/dsh-vibecode-studio@7a4398d/docs/images/feature-agent-status.png" alt="Agent 在会话中调用 vibe_status 并返回结构化 JSON" width="820">
</p>

<p align="center"><em>Agent 调用 <code>vibe_status</code> 拿到的是宿主计数的结构化 JSON，而不是自然语言猜测。</em></p>

**改完之后的闭环**：Agent 修改文件后，预览工具栏会出现「文件已改动」徽标；点刷新回到预览，
继续点选下一处。整个过程不会自动发送、自动批准或自动提交。

---

## 2. 5 分钟上手

### 2.1 前置条件

- Node.js 24、pnpm 11
- DeepSeek Harness `0.2.1-rc.2` 或更新版本
- 本机安装 Microsoft Edge（预览使用 `channel: 'msedge'`）
- 一个运行在 **localhost** 的 Web 应用（Vite / Next / 任意 dev server 均可）

> **只安装到开发 profile `vibe-dev`。** 不要安装到 `desktop` 或 `web`：它们是日常环境，
> 而本包仍是 pre-alpha。

### 2.2 安装插件

**仅当确认 `vibe-dev` 从未创建时**，先在终端执行一次下面的命令。它会用 Web 模板替换同名配置。已有配置请跳过，切勿用它重置日常环境。若终端找不到 `dsh`，在 PowerShell 中把每条命令开头的 `dsh` 换成 `& "你的安装目录\bin\dsh.cmd"`。

```powershell
dsh --profile vibe-dev --from-default-profile web --dump-config
```

确认输出含 `@deepseek-ai/dsh-web-app`。已有配置用 `dsh --profile vibe-dev --dump-config` 检查。若缺少该项，改用一个未占用的开发配置名，初始化和后续命令都使用这个新名字。仅有 base 时插件可能等待 connection，无法打开 Web 页面。

**新人请在仓库根目录用 PowerShell 打包安装。** 当前 GitHub 直装可能缺少 `lib/index.js`，即使依赖安装完成，宿主也可能启动失败。

```powershell
pnpm install
pnpm build                                   # 产出 lib/index.js、lib/agent.js、lib/client.js
npm pack                                     # 产出 dsh-vibecode-studio-0.1.0.tgz

$pkg = (Resolve-Path .\dsh-vibecode-studio-0.1.0.tgz).Path.Replace("\", "/")
dsh plugin --profile vibe-dev add "file:$pkg"
```

开发时也可以直接链接源码（每次 `pnpm build` 后重启 DSH）：

```bash
dsh plugin --profile vibe-dev add link:<仓库绝对路径>
```

确认组合配置里出现 `vibe-studio` 与 `vibe-skill-bundled` 两行：

```bash
dsh --profile vibe-dev --dump-config
```

### 2.3 启动被测应用与 DSH

先在另一个终端启动要预览的应用。用本仓库自带的 demo fixture 最省事：

```bash
pnpm fixture:dev                             # http://127.0.0.1:4320
```

再启动 DSH：

```bash
dsh --profile vibe-dev --no-open --host 127.0.0.1 --port 4317
```

打开命令行打印的带 token 的 URL。**不要**用外部工具直接连接宿主端口。

### 2.4 打开 Vibe Studio

首次启动先阅读预览版说明并点「继续」。本机测试可按 Esc 关闭登录提示，先验证预览。实际让 Agent 修改前，请在 DSH 内完成登录或配置模型，选择测试副本作为工作区，确认有可用模型。不要把密钥写入批注。

在 DSH 右栏点 **新标签页 → Vibe Studio**，在地址栏输入 `http://127.0.0.1:4320`
并回车。看到页面和「点选修改」按钮即成功。

### 2.5 让 Agent 拿到 vibe 工具

在会话底部的模式菜单里选择 **Vibe Studio** preset（见下图）。standard 会话看不到这四个
`vibe_*` 工具；选择 preset 后，Agent 才能主动读取页面、标注和预览状态。

<p align="center">
  <img src="https://cdn.jsdelivr.net/gh/niobium617/dsh-vibecode-studio@7a4398d/docs/images/setup-preset.png" alt="在会话模式菜单中选择 Vibe Studio preset" width="820">
</p>

<p align="center"><em>模式菜单中的 Vibe Studio preset；只影响当前会话。</em></p>

> 不选 preset 也能用：批注文本仍会插入草稿，但 Agent 没有 `vibe_*` 工具，
> 拿不到主动查询页面和标注的能力。

---

## 3. 功能导览

| 入口 | 用途 |
|---|---|
| 地址栏 | 粘贴本地网址并回车。左边的链接图标可查看预览状态，右边可刷新 |
| 点选修改 | 点选网页元素，准备对话草稿 |
| 时钟图标 | 查看批注队列和历史，角标显示待处理数量 |
| 更多（…） | 使用页内批注、打开 API 或设置、查看控制台和网络、验证、调整视口或停止预览 |

打开标注、API 或设置后，点上方的「预览」可回到原页面。

### 3.1 预览

- 输入 `http://127.0.0.1:<端口>` 回车启动；默认只允许 loopback。
- 画面默认约 30 fps 流式 JPEG；断流时自动回退到拉取式 JPEG，恢复后切回。
- 页面内可直接点击、键入、滚动；中文输入走隐藏 textarea + composition 事件。
- 「更多」菜单：在浏览器打开、停止、重启、切换目标、适配面板。
- **Console** 抽屉展示页面 console 与异常（上限 500 条）；**Network** 抽屉展示请求/响应
  （上限 300 条，4xx/5xx 标记，响应体按需加载）。
- **验证** 抽屉一键跑四项只读检查（预览目标、页面、Console、网络）；失败项可点击证据按钮
  跳到对应抽屉并高亮 2 秒。

### 3.2 点选修改

1. 点工具栏的 **点选修改**，再点要改的地方。也可按住 Alt 直接点击。点错前可按 Esc 退出点选。
2. **对话框出现网页引用**时，核对名称，在引用下直接写要求。点错了可用 DSH 的移除引用按钮。引用保留在当前对话草稿，不会另存为 Studio 历史。
3. **页面出现批注框**时，在框内写要求，点 **加入对话草稿**。旧版 DSH、当前输入框不可用或选择器不唯一时会走这条路径。若有多个同名按钮，请核对行标题或补一句位置。
4. 检查草稿后自己按发送。等 Agent 改完，回到预览检查目标和旁边的按钮。页面没更新时点地址栏右端的刷新图标。

本仓库默认的 React 19 示例没有源码标记，草稿出现 `source: unavailable` 属于预期。需要文件和行号时，可参考 `fixtures/source/react/vite.config.js` 在开发服务器启用 Inspector，并让转换覆盖实际使用的 JSX 或 TSX 文件。

没有源码位置时，Agent 仍可参考选择器和 DOM 片段。

### 3.3 标注与历史

- 要集中处理多处修改，选 **更多 → 使用页内批注**。在批注框点 **稍后处理** 或按 Ctrl+Enter，Esc 放弃当前批注。
- 点工具栏的时钟图标打开 **批注与历史**，可查看、编辑、移除或重新加入草稿。已绑定对话的批注需在原对话处理。
- 如果加入失败，请回到原对话，取消选中的文字，等待输入框可编辑，再从队列重试。仅当提示「已复制到剪贴板」时才需手动粘贴。
- 历史里的标注可搜索、重开入队、两步删除；落盘在 `.vibe/annotations/`，单文件、原子写入。

### 3.4 验证

「验证」抽屉只做四项只读检查，不替代 Playwright 等测试工具：

- 预览目标是否可达、页面是否加载
- 页面是否有可见内容
- Console 是否有错误
- Network 是否有失败请求

失败项提供证据按钮，跳到 Console / Network 并高亮对应行。

### 3.5 API 工作台

默认是**新手模式**：首屏只有“方法 + URL + 发送”一行和常驻响应区。切到专业模式后，
额外出现 cURL 与结果校验。

- **发送**：query 参数、标头、JSON/文本/表单/multipart、三种身份验证；可取消，超时与重定向有稳定错误码。
- **响应**：状态与耗时、大小、content-type、重定向/截断徽标；JSON 折叠树、HTML 沙箱 iframe、
  图片预览、二进制下载；大响应按 64 KiB 分页。
- **更多工具**：收藏（集合）、历史、环境（`{{var}}` 与密钥引用）、OpenAPI 导入、cURL 导入/导出。
- **抓包回放**：在 Network 抽屉把一条请求转成草稿；非幂等方法先确认，**从不自动发送**。
- **结果校验**（专业模式）：状态码、响应头、JSONPath 子集、耗时四类断言。

密钥只存在 `ctx.credentials`，面板只读 `describe()`；导出、历史与模型上下文中的 URL/header/body
都经过脱敏。

### 3.6 设置

设置页写入 `.vibe/studio.json`，Host 读取同一份文档。可配置：

| 键 | 默认 | 含义 |
|---|---|---|
| `logLevel` | `info` | 宿主日志级别 |
| `allowedOrigins` | `http://localhost`、`http://127.0.0.1` | 预览可用的源 |
| `retentionDays` | `7` | 截图、抓包与日志保留天数 |
| `contextBudgetBytes` | `8192` | 交给模型的页面上下文上限 |
| `screenshotEnabled` | `true` | 是否允许截图进入 artifact store |

---

## 4. 完整示例：把 “Add item” 按钮改成品牌色

用本仓库的 fixture 演示：

```bash
pnpm fixture:dev                             # 终端 1：http://127.0.0.1:4320
dsh --profile vibe-dev --no-open --host 127.0.0.1 --port 4317   # 终端 2
```

1. 右栏打开 **Vibe Studio**，地址输入 `http://127.0.0.1:4320`，回车。
2. 若需 Agent 主动查看页面，在会话模式里选择 **Vibe Studio**。
3. 点 **点选修改**，再点 **Add item**。
4. 在对话引用下写「把按钮改成品牌色，并补上 hover 态」。若出现批注框，在框内写完点 **加入对话草稿**。
5. 检查后按发送。改完刷新预览，确认按钮颜色、鼠标悬停效果和原来的添加行为。

> 截图只能“复制 PNG + 手动粘贴”：插件不会把截图作为附件自动发送给模型。
> 绝大多数界面问题用“选择器 + 源码位置 + 文字意见”就足够，必要时再附截图。

---

## 5. 和 Agent 协作的 5 个习惯

1. **先选 Vibe Studio preset**：Agent 才有 `vibe_status` / `vibe_observe` /
   `vibe_annotation_get` / `vibe_preview`。
2. **一条批注只说一件事**：选择器已经精确到元素，不要把多个问题塞进一条。
3. **写“期望结果”而不是“现状”**：例如“改成 16px 圆角、主色 #2563eb”，比“按钮不好看”有效。
4. **发送前先看草稿**：批注只进入 composer，发送权始终在你手里。
5. **改完先刷新再验证**：看到「文件已改动」徽标就刷新预览；用「验证」抽屉快速确认
   Console / Network 没有新错误。

斜杠命令 **`/vibe`** 可以快速查看一行状态和一条下一步建议；内置技能
**`vibecoding-studio`** 会在 Agent 需要时自动加载工作流说明。

---

## 6. 安全边界

- 预览目标默认只允许 **localhost**；非本地地址需要显式加入 `allowedOrigins` 并在提示时确认。
- 拒绝 `file:`、`chrome:`、`devtools:`、云元数据与私网地址。
- 不自动发送批注、不自动批准、不自动提交；截图不作为唯一证据。
- host/client 通信只走 `ctx.connection`，不直接使用 `ctx.webServer`。
- 页面内容按不可信处理；密钥只存放在 `ctx.credentials`，UI 只读 `describe` 元数据。
- CDP 只连接已启动或已批准的 loopback 端点，不暴露到网络，并清理进程树。
- 只安装到开发 profile `vibe-dev`；不修改 `desktop` / `web`。

已知限制与残余风险（截图过期无自动清理 F5、DNS rebinding F7、loopback 判定重复 F8 等）见
[SECURITY.md](./SECURITY.md) §5 与 [USER-GUIDE.md](./USER-GUIDE.md) §9。

---

## 7. 常见问题

| 现象 | 处理 |
|---|---|
| 右栏没有 Vibe Studio | 确认装的是 `vibe-dev`；`dsh --profile vibe-dev --dump-config` 查 `vibe-studio` 行；重启 DSH |
| Agent 看不到 `vibe_*` 工具 | 会话模式没有选 **Vibe Studio** preset；standard 会话不注册这些工具 |
| 预览报 `target_unavailable` | 本机没有 Edge，或目标端口没有监听 |
| 预览报 `port_in_use` | 目标端口被占用；换端口或先停掉占用进程 |
| 页面空白 / 帧率低 | 「更多 → 在浏览器打开」对照；确认是 loopback、未开代理；看 Console 是否有脚本错误 |
| 草稿没有出现新内容 | 若看到页内批注框，请先写要求并点「加入对话草稿」。若提示失败，回原对话取消文字选中并重试。只有明确提示已复制时才手动粘贴 |
| 工具栏出现「文件已改动」 | Agent 改了源码；点刷新预览后再验证 |
| multipart 上传失败 | 一元通道 64 KiB 上限，实际单文件约 48 KiB |
| OpenAPI 导入报 `remote_ref_blocked` | 远程 `$ref` 默认拒绝；loopback 需显式许可，且不跟随 302 |

<p align="center">
  <img src="https://cdn.jsdelivr.net/gh/niobium617/dsh-vibecode-studio@7a4398d/docs/images/troubleshoot-preview-failed.png" alt="预览失败时的错误卡片与重启按钮" width="820">
</p>

<p align="center"><em>失败态会给出可执行的检查项和「重启」按钮，而不是只留一块黑屏。</em></p>

---

## 8. 更多文档

- [USER-GUIDE.md](./USER-GUIDE.md)：安装参数、配置、已知限制与排障
- [RELEASE.md](./RELEASE.md)：打包、干净安装验证与发布流程
- [SECURITY.md](./SECURITY.md)：安全模型、威胁清单与残余风险
- [SPEC-vibecoding-studio.md](./SPEC-vibecoding-studio.md)：产品与协议设计
- [DEVLOG.md](./DEVLOG.md)：开发记录与验证证据
- [2026-10-31-M6手动测试手册.md](./2026-10-31-M6手动测试手册.md)：M6 功能手测步骤

> 行程图来自本地示例页和隔离的 DSH Web 配置。其他示例使用仓库的测试页面。请以实际宿主版本的按钮名称为准。
