# UNIX Systems Programming — 交互式 UNIX 系统编程教材

**[在线学习 / Read online](https://noname4me.github.io/unix-env-advanced-program/)**

以 APUE 第三版的公开目录为学习范围参照，独立撰写的双语系统编程教材。不是原书的电子版、翻译或逐页复刻。内容以 POSIX 接口语义和独立实验为基础。

## 学习结构

- 21 章、155 个独立双语知识单元，每单元包含机制、边界、推理题与参考来源。
- 21 组机制图、42 份 Archify 原生双语 Explainer，使用架构、时序、工作流、状态机、树与数据流六类表达。
- 18 个可操作的机制实验；21 个章节实验与独立 C 示例。
- 4 个原创可运行项目：作业控制 Shell（语法子集）、有界 TCP 服务、可恢复追加日志 KV、持久任务服务（模拟远端，非真实 IPP）。
- 全局搜索、章节目录、覆盖矩阵、本地进度、双语和明暗主题。

## Development

Serve the site with `python3 -m http.server 8080 --directory docs`.
The static UI and content work before native visual generation; diagrams have text fallbacks.
Run `node scripts/check.mjs`, `sh scripts/check-examples.sh`, and `python3 scripts/check-projects.py` to check course data and executable examples.
CI checks out the pinned [Archify](https://github.com/tt-a1i/archify) source into `.archify` and builds native HTML via its CLI.
Browser acceptance and screenshot artifacts are available in Actions. The site is deployed to GitHub Pages after successful acceptance.

The coverage matrix maps 216 substantive numbered top-level sections (excluding introductions and summaries), using the publisher contents. It is a learning-topic map, not a guarantee of line-by-line or exhaustive book coverage. Labs target POSIX/Linux; platform-specific observations are identified where applicable. Models simplify OS behavior. Projects are teaching implementations, not production services. No user data is sent to a server; learning state is stored locally.

## Guided teaching

Every chapter has an original guided deep lesson (82 steps in total), including code excerpts, observations, runnable isolated labs and choice-specific feedback. Selected mechanisms have synchronized deterministic snapshots; native Archify viewers remain available for independent exploration. Other topic units retain the original concise explanation and practice link and are not yet deep-guide equivalents.

### 教学内容分层 / Teaching depth

- 155 个双语主题单元：21 个分步教学（82 步、独立可执行实验与测验），134 个情境案例（机制推导、代码片段、预测验证任务）。
- 216 个 APUE 第三版实质性一级小节索引；覆盖指主题映射，不代表逐页复刻或穷尽原书细节。
- 21 guided lessons with executable labs and assessments; 134 worked cases with excerpts and prediction tasks. Excerpts are not all standalone programs.

27 原生 Archify 机制模型（54 个双语 Explainer），覆盖每章并补足核心分步课程中的资源限制、日历时间、内存、fork、作业控制与 TCP 分帧；四个综合项目各含四个源码走读/故障实验节点。

另有 23 个专题完整实验由 Linux CI 执行（与 21 个分步课程实验分开计数）；包含真实描述符、stdio、信号、pthread、锁、IPC、PTY，以及明确标注的哈希碰撞和离线 IPP 编码模型。其余情境任务不宣称均为可独立编译程序。浏览器验收遍历 155 个中文与 155 个英文单元，并检查主界面嵌入的原生图、案例展开、项目走读、复习统计和移动导航。

## PC interaction review

The desktop course opens the original Archify Viewer directly in a large centered in-page canvas. The pinned Explainer's native payload is extracted byte-for-byte and checked against its recorded length and SHA-256. Four key lessons (open files, fork, job control and TCP framing) attach bilingual Archify Stories to the same native graph instead of a separate diagram. Selected guided steps link to stable native node IDs. Browser acceptance exercises the direct Viewer, node focus, Story initialization/seek, both themes, and the desktop viewport; mobile is outside the current design target. Generic Archify component-type labels are visual categories, not UNIX subsystem semantics.
