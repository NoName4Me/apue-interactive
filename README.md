# APUE Interactive

**[在线学习 / Read online](https://noname4me.github.io/apue-interactive/)**

UNIX 环境高级编程 · 独立原创双语交互教材。以 APUE 第三版公开目录为主题范围参照，从机制出发，通过图解、状态推演、代码与实验理解 POSIX 系统编程。

## 课程结构

- 21 章、155 个双语单元，映射 216 个实质性一级小节。
- 21 个分步教学课程（82 步），134 个情境推导案例。
- 27 个内联交互图解，覆盖资源关系、时序、树、数据流、状态迁移和决策路径；可操作机制实验与图解互补。
- 54 个独立专题实验由 Linux CI 验证；另有章节实验、C 示例和四个原创综合项目。
- 支持 PC 端、中文/英文、日夜主题、搜索及本地学习进度。

课程不是原书电子版、翻译或逐页复刻。主题映射不代表穷尽原书全部细节。浏览器图解与实验是简化模型，不执行真实系统调用；真实实验在本机 Linux/POSIX 环境运行。项目是教学实现，不是生产服务。

## Development

Serve directly: `python3 -m http.server 8080 --directory docs`.
The site has no external visualization runtime or embedded pages. Inline diagrams use SVG and DOM controls, sharing the course's theme and language. No user data is uploaded.

```sh
node scripts/check.mjs
node scripts/check-visuals.mjs
sh scripts/check-examples.sh
python3 scripts/check-guides.py
python3 scripts/check-case-labs.py
python3 scripts/check-projects.py
```

GitHub Actions runs the content, lab and desktop Chromium checks before publishing to Pages. Visual review screenshots are available as workflow artifacts.

The length-prefixed TCP experiment uses the same protocol as the lesson and tests partial headers, partial bodies, coalesced frames, oversized lengths and truncated EOF. Resource graphs expose distinct descriptor, open-file-description and file-object layers.

## Reading and content review

The desktop UI uses a UNIX manual/workstation visual language, with high-contrast C, shell and Python syntax highlighting, including nested lab heredocs. The lexical highlighter preserves original text and copying does not include formatting. Review corrected misleading examples, clarified model lifetimes, tightened topic mapping and added explicit API boundaries. Mapping is not a claim of exhaustive textbook equivalence.

The review adds ten isolated executable labs for dirfd, exclusive temporary files, exec error channels, readiness gates, singleton locks, select set mutation, named semaphores, nonblocking connect, ancillary data and PTY allocation. Copy is delegated across dynamic step changes; explicit language tags avoid ambiguous snippet detection.
