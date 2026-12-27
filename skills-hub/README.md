# SkillHub · 全网 Agent Skills 聚合站

**在线体验：<https://37s8qvqq4o13s81gzn9.traesite.cn>**

把散落在各个仓库、官方团队和社区里的 **Agent Skills（`SKILL.md`）** 收集到一处：可搜索的导航站 + 可直接安装的技能库。

- **技能导航站**：1,400+ 条技能，按 15 个场景分类，支持关键词搜索、来源筛选、一键复制安装命令
- **可安装技能库**：`skills/agent-skill-hub` 让 AI 直接读取本地目录，为你挑技能并安装
- **命令行工具**：`node bin/skillhub.mjs search <关键词>`，在终端里快速检索

兼容 Claude Code、Codex、Cursor、Gemini CLI、GitHub Copilot、Windsurf 等支持 `SKILL.md` 的客户端。

## 目录结构

```
skills-hub/
├── index.html                 # 站点首页
├── assets/
│   ├── style.css              # 视觉样式
│   └── app.js                 # 搜索 / 筛选 / 渲染逻辑
├── data/
│   ├── skills.json            # 技能目录（1,400+ 条，含分类与来源）
│   ├── updates.json           # 最近一次更新结果与历史记录
│   └── manual-skills.json     # 人工 / Agent 检索到的新技能（待合并）
├── scripts/update-catalog.mjs # 拉取榜单、合并新增、生成更新记录
├── bin/skillhub.mjs           # 命令行检索工具
├── skills/agent-skill-hub/    # 可安装的 Skill：让 AI 帮你选技能
└── package.json
```

## 每天自动更新

定时任务每天 12:00（Asia/Shanghai）执行：

```bash
node scripts/update-catalog.mjs
```

脚本会拉取 VoltAgent 榜单与 `anthropics/skills` 官方仓库，按名称去重后把新技能合并进目录，
同时写入 `data/updates.json`（新增列表 + 近 30 天更新历史），站点「新技能速递」据此渲染。

如果当天在网页上发现了榜单之外的新技能，按以下格式写入 `data/manual-skills.json` 后再运行脚本：

```json
[
  {
    "name": "owner/skill-name",
    "provider": "团队或作者",
    "category": "dev",
    "desc": "一句话说明它能做什么",
    "url": "https://github.com/owner/repo/tree/main/skills/skill-name",
    "install": "npx skills add owner/repo --skill skill-name -g"
  }
]
```

更新完成后提交并推送仓库、重新部署站点即可。

## 本地运行

```bash
cd skills-hub
python3 -m http.server 4173
# 打开 http://localhost:4173
```

> 页面通过 `fetch` 读取 `data/skills.json`，请用本地服务器访问，不要直接双击 `index.html`。

## 命令行用法

```bash
node bin/skillhub.mjs search pdf          # 按关键词搜索
node bin/skillhub.mjs list --category docs --limit 20
node bin/skillhub.mjs featured            # 编辑精选 23 个
node bin/skillhub.mjs install pdf         # 调用 npx skills 安装精选技能
node bin/skillhub.mjs cats                # 查看分类
```

## 安装技能

三种方式，任选其一：

```bash
# 1) skills CLI（推荐）
npx skills add anthropics/skills --skill pdf -g

# 2) 手动复制到客户端目录
git clone https://github.com/anthropics/skills.git
cp -r skills/skills/pdf ~/.claude/skills/

# 3) 安装本项目自带的「选技能」技能
cp -r skills/agent-skill-hub ~/.claude/skills/
```

技能装好后，AI 会在匹配的任务上自动调用，也可以用 `/技能名` 手动触发。

## 数据来源

目录整理自以下公开资源，感谢原作者与维护者：

- [VoltAgent/awesome-agent-skills](https://github.com/VoltAgent/awesome-agent-skills)（主要来源，1,800+ 条）
- [anthropics/skills](https://github.com/anthropics/skills)（Anthropic 官方技能）
- [officialskills.sh](https://officialskills.sh)（官方团队技能索引）
- [skills.sh](https://skills.sh) / [awesome-skills.com](https://awesome-skills.com/) / [obra/superpowers](https://github.com/obra/superpowers)
- [Claude Code Club：1000+ 免费技能先装哪 23 个](https://www.claudecodeclub.ai/free-resources/1000-free-claude-skills)
- [Agent Skills 官方文档](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview)

## 安全声明

本站是索引与推荐，**不是安全审计**。技能可能执行代码、访问网络，也可能在作者更新后改变行为。
请优先选择官方团队维护的技能，并在安装前阅读 `SKILL.md` 与其中的脚本。

## 许可

站点代码以 MIT 发布；每条技能的版权归其原作者所有，请遵循各来源仓库的许可协议。
