<div align="center">

# APUE INTERACTIVE

### Understand UNIX by tracing the mechanisms.

**把 UNIX 拆开看。让每一次状态变化都有迹可循。**

An original bilingual learning environment for UNIX / POSIX systems programming — built around visual models, guided reasoning, C examples, and verifiable Linux experiments.

一个独立原创的双语交互教材：从资源关系、状态变化与失败边界出发，通过图解、推演、C 示例和 Linux 实验理解系统编程。

[![Live workstation](https://img.shields.io/badge/OPEN-LIVE%20WORKSTATION-087f78?style=for-the-badge)](https://noname4me.github.io/apue-interactive/)
[![Pages CI](https://github.com/NoName4Me/apue-interactive/actions/workflows/pages.yml/badge.svg)](https://github.com/NoName4Me/apue-interactive/actions/workflows/pages.yml)
![Bilingual](https://img.shields.io/badge/content-ZH%20%2F%20EN-526477?style=flat-square)
![Lessons](https://img.shields.io/badge/lessons-155-526477?style=flat-square)
![Labs](https://img.shields.io/badge/Linux-verified%20labs-526477?style=flat-square)

<br />

[**进入交互工作台 ↗**](https://noname4me.github.io/apue-interactive/) · [课程结构](#课程地图) · [本地运行](#本地运行)

</div>

\`\`\`text
┌─ APUE / tty0 ─────────────────────────────────────────────────────┐
│                                                                    │
│   PROCESS ── fd table ── OPEN FILE DESCRIPTION ── inode / object  │
│       │          │                 │                    │          │
│       └──────────┴────── trace the state ────────────────┘          │
│                                                                    │
│   observe  →  reason  →  experiment  →  verify                      │
└────────────────────────────────────────────────────────────────────┘
\`\`\`

## 这不是又一份静态笔记

APUE 的难点不只是记住 API，而是理解 **状态由谁持有、调用改变了什么、对象如何关联，以及失败会留下什么结果**。

本项目把这些问题做成可以探索的学习过程：

- **看见机制**：用可交互图解呈现 fd、OFD、inode、进程、信号、线程、IPC、网络和存储之间的关系。
- **跟踪状态**：通过分步课程和情境案例推演调用前后发生的变化，而不是只看结论。
- **阅读真实代码**：C 示例直接嵌入课程页面，可展开查看、复制和对照讲解。
- **动手验证**：从章节实验到独立专题实验，在 Linux 环境中编译、运行并检查行为。
- **连接成系统**：用四个原创综合项目，把零散 API 组织成有边界、有故障处理的工程实现。

## What's inside / 内容规模

| 内容 | 数量 | 说明 |
|---|---:|---|
| 双语学习单元 | **155** | 中文 / English |
| 分步教学课程 | **21** | 共 82 个教学步骤 |
| 情境推导案例 | **134** | 从具体场景推演机制 |
| 交互图解 | **27** | 资源关系、时序、状态迁移、数据流等 |
| 独立专题实验 | **54** | 由 Linux CI 验证 |
| 综合工程项目 | **4** | 从单一机制走向完整系统 |

### A practical learning loop / 学习路径

1. **Observe / 观察** — 先看资源关系和调用边界。
2. **Trace / 推演** — 沿着步骤追踪状态、时序与错误路径。
3. **Read / 阅读** — 对照完整 C 示例，理解 API 如何组合。
4. **Run / 实验** — 在 Linux 上编译运行，验证预期与边界条件。
5. **Build / 构建** — 在综合项目中处理并发、持久化、协议和故障恢复。

## 课程地图

| 范围 | 主题 |
|---|---|
| **01–04** | 程序与内核、标准与可移植性、文件描述符、inode 与权限 |
| **05–07** | stdio 与缓冲、身份数据库、进程运行环境 |
| **08–10** | 进程创建与回收、作业控制、信号与异步安全 |
| **11–13** | 线程同步、线程工程、后台服务与可靠关闭 |
| **14–17** | 非阻塞 I/O、事件循环、本机 IPC、网络与 UNIX socket |
| **18–19** | 终端驱动、伪终端与远程交互 |
| **20–21** | 文件型存储引擎、网络打印与可靠任务服务 |

## 四个原创综合项目

| 项目 | 核心工程问题 |
|---|---|
| **01 / 最小作业控制 Shell** | 进程组、前后台切换、终端控制与信号 |
| **02 / 有界非阻塞 TCP 服务** | 消息边界、短读写、背压与连接状态 |
| **03 / 可恢复的追加日志 KV** | 日志格式、校验、崩溃恢复与并发访问 |
| **04 / 持久任务服务与模拟远端** | 原子领取、稳定任务 ID、重试与不确定结果 |

## 设计边界 / Scope and engineering notes

- 本项目是**独立原创教材**，不是《Advanced Programming in the UNIX Environment》原书电子版、翻译或逐页复刻。
- 课程以 APUE 第三版公开目录作为主题范围参照；映射不代表覆盖原书全部细节，也不宣称与原书逐节等价。
- 浏览器中的图解和交互实验是用于解释机制的**简化模型**，不会执行真实系统调用。
- 真实 C 实验应在本机 Linux / POSIX 环境运行；不同操作系统、libc 和内核版本可能表现不同。
- 综合项目是教学实现，不是生产级服务或安全审计认证。

## 本地运行

无需安装前端依赖，也不需要构建步骤。使用 Python 启动静态站点：

\`\`\`bash
python3 -m http.server 8080 --directory docs
\`\`\`

打开 <http://localhost:8080>。

### 内容与浏览器检查

\`\`\`bash
node scripts/check.mjs
node scripts/check-visuals.mjs
sh scripts/check-examples.sh
python3 scripts/check-guides.py
python3 scripts/check-case-labs.py
python3 scripts/check-projects.py
\`\`\`

GitHub Actions 会在发布 Pages 前执行内容、实验和桌面 Chromium 检查。章节数据与较重的教学模块按需加载；首页不必等待全部课程数据下载后才显示。

## 实现约定

- 桌面优先的 UNIX 工程工作台视觉语言，支持中文 / English 与日间 / 夜间主题。
- 图解使用内联 SVG 和 DOM 控件，与课程主题和语言保持一致。
- 代码高亮保留原始文本；复制代码不会混入格式标记。
- 不依赖外部可视化运行时，不嵌入第三方教学页面。
- 学习进度保存在本地；项目不会上传用户学习数据。

---

<div align="center">

**Stop memorizing calls. Start tracing systems.**

[**Launch APUE Interactive ↗**](https://noname4me.github.io/apue-interactive/)

</div>
