---
title: goblin-stack
summary: "A Claude Code plugin that forks pstack and cuts its process down, so a feature task loads about 16KB of skill text instead of 58KB. Built for people on capped plans."
repoUrl: "https://github.com/thegoblinforge/goblin-stack"
status: active
tags:
  - claude-code
  - plugin
  - ai
  - developer-tools
logo: "/crafts/goblin-stack.webp"
startedAt: 2026-11-25
accent: secondary
highlights:
  - value: "16KB"
    label: "of skill text per feature task, down from 58KB"
  - value: "$0.66"
    label: "vs $0.86 for pstack, on three tasks on Sonnet"
  - value: "~25%"
    label: "faster than pstack in the same test"
---

## What it is

goblin-stack is a Claude Code plugin. It is a fork of [pstack](https://github.com/cursor/plugins/tree/main/pstack) by Lauren Tan (MIT) that keeps pstack's engineering principles and writing rules and drops most of its multi-agent process.

It is for people on a capped subscription, such as Claude Pro, who hit usage limits.

## What changed from pstack

- The main skill is under 6KB and uses Claude Code tool names, so it needs no adapter.
- All 22 principles live in one reference file, read only when the one-line index is not enough.
- Work runs in the main session. Automatic fan-out stops at two subagents.
- Model choice starts at Haiku or Sonnet with low or medium effort.
- Replies come in caveman talk by default. Say "talk normal" to turn it off.

## Skills

`goblin` is the entry point. It routes to playbooks for features, bug fixes, refactors, investigations and pull requests. The other skills are `unslop`, `review`, `verify`, `how`, `figure-it-out`, `poke`, `tinker`, `interrogate`, `code-quality`, `typescript` and `setup-goblin`.

## Measured cost

On a small Python CLI with three tasks (bug fix, feature, and a "how does it work" question) on Sonnet, goblin-stack cost $0.66 against pstack's $0.86, and ran about 25% faster. Both passed all 12 checks.

## Install

```bash
claude plugin marketplace add thegoblinforge/goblin-stack
claude plugin install goblin-stack@goblin-stack
```

Then run `/goblin-stack:goblin` in a session.
