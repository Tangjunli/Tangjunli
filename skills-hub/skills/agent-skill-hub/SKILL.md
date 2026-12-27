---
name: agent-skill-hub
description: 从本地 SkillHub 目录（1400+ 个公开 Agent Skills）中检索、筛选并安装合适的技能。当用户说「找一个 skill」「有没有能做 X 的技能」「安装某个技能」，或需要为某类任务挑选 Agent Skill 时使用。
---

# Agent Skill Hub

本技能让 Agent 直接检索 SkillHub 离线目录，帮用户挑到合适的技能并完成安装，而不是凭记忆推荐。

## 数据位置

- 目录数据：`data/skills.json`（与本站点同级的仓库目录，或用户指定的 SkillHub 路径）
- 每条记录包含：`name`、`provider`、`category`、`desc`、`url`、`install`（部分精选技能有）

如果找不到 `data/skills.json`，先询问用户 SkillHub 仓库的本地路径，或从
`https://github.com/Tangjunli/Tangjunli/tree/main/skills-hub` 获取。

## 工作流程

1. **理解任务**：提取用户目标里的关键词（领域、产物类型、语言、工具）。
2. **检索**：优先用命令行
   ```bash
   node bin/skillhub.mjs search <关键词>
   ```
   也可以直接读取 `data/skills.json`，在 `name` / `desc` / `provider` / `category`
   上做不区分大小写的匹配。
3. **推荐 3–5 个**：按「官方团队 > 高相关关键词 > 社区」排序，说明每个技能解决什么问题、
   是否需要额外依赖（API Key、CLI、账号）。
4. **安装前**：把候选技能的来源链接给用户确认，并提醒先阅读 SKILL.md；
   不要在没有确认的情况下执行第三方脚本。
5. **安装**：精选技能直接运行记录里的 `install` 命令，
   例如 `npx skills add anthropics/skills --skill pdf -g`；
   其余技能给出仓库链接 + 手动复制方式：
   ```bash
   git clone <repo-url>
   cp -r <repo>/skills/<skill-name> ~/.claude/skills/
   ```
6. **收尾**：告诉用户技能已装到哪里、如何触发（自然语言或 `/技能名`）、
   以及需要重启会话时提示重启。

## 注意

- 目录只是索引，没有做安全审计。涉及网络、密钥、文件写入的技能必须先读源码。
- 不要编造技能名或安装命令；以 `data/skills.json` 中的记录为准。
- 用户用中文提问时，用中文回答；技能名与命令保持原样。
