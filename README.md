# UNIX Systems Lab / UNIX 系统编程实验室

[GitHub Pages（启用后）](https://noname4me.github.io/unix-env-advanced-program/) · [APUE 官方网站](https://apuebook.com/) · [Archify](https://github.com/tt-a1i/archify)

面向开发者的原创双语 UNIX/POSIX 学习课程，主题对应 W. Richard Stevens、Stephen A. Rago 的 *Advanced Programming in the UNIX Environment* 英文第 3 版（2013）。不是原书翻译或替代，没有转载原书正文、代码或习题。

An independent bilingual UNIX/POSIX systems programming companion aligned with APUE third edition. Not a translation or replacement.

## Features / 功能

21 learning topics; 101 API contract groups; 21 diagnostic drills; 42 self-check questions; 21 terminal labs and challenges; 12 standalone C examples; four capstones; 13 click-through mechanism maps; nine deterministic browser models; Chinese/English, light/dark, search, progress and review. Standard and modern reference links open separately. Study records are local to the browser.

## Local / 本地访问

From the repository root:

    python3 -m http.server 8000 --directory docs

Open http://localhost:8000/ . Do not use file://.

Validate:

    node --check docs/app.js
    node scripts/check.mjs
    sh scripts/check-examples.sh

Native Archify build (requires Node and supported Chrome/Chromium):

    git clone https://github.com/tt-a1i/archify.git /tmp/archify
    git -C /tmp/archify checkout b42e7d7fd769f47159b5894609b25201b4ce6064
    ARCHIFY_CLI=/tmp/archify/archify/bin/archify.mjs node scripts/build-archify.mjs

The builder creates bilingual Architecture IR and invokes the upstream Archify 3.3.2 finalize command with showcase quality. Only passing maps are linked; failure logs are in build/archify. The static course works independently.

## GitHub Pages

Recommended: Settings → Pages → Build and deployment → Source → GitHub Actions. Inspect Actions for the actual build and deployment status. Alternatively choose Deploy from a branch → master → /docs (without CI-rendered native Archify maps).

## Scope / 范围

All 21 chapter-level themes are represented. The course includes an independent API index, error-handling guide and original exercises, not a replacement for every original subsection, prototype or complete case study. Some labs use Python to observe OS primitives, others use C. Use a fresh temporary directory and do not run as root. Linux is the primary environment; macOS differences are noted where applicable. The official APUE examples and errata are linked, along with POSIX.1-2024, Linux man-pages, io_uring, pidfd, eBPF, systemd, SQLite and RFCs.

Archify is a third-party Apache-2.0 project; this course is not affiliated with the book authors or Archify. Generated third-party assets retain upstream notices.
