#!/usr/bin/env node
// SkillHub CLI：检索本地技能目录，必要时调用 skills CLI 安装精选技能。
import { readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(await readFile(join(root, 'data/skills.json'), 'utf8'));

const args = process.argv.slice(2);
const cmd = args[0] || 'help';
const flags = {};
for (let i = 1; i < args.length; i++) {
  if (args[i].startsWith('--')) {
    const key = args[i].slice(2);
    const next = args[i + 1];
    if (next && !next.startsWith('--')) {
      flags[key] = next;
      i++;
    } else {
      flags[key] = true;
    }
  } else if (!flags._) {
    flags._ = args[i];
  }
}

const C = {
  dim: (s) => `\x1b[2m${s}\x1b[0m`,
  bold: (s) => `\x1b[1m${s}\x1b[0m`,
  violet: (s) => `\x1b[35m${s}\x1b[0m`,
  cyan: (s) => `\x1b[36m${s}\x1b[0m`,
  green: (s) => `\x1b[32m${s}\x1b[0m`,
};

const catLabel = (slug) => data.categories.find((c) => c.slug === slug)?.label || slug;

function print(list, note) {
  if (!list.length) {
    console.log(C.dim('没有匹配的技能，换个关键词或分类试试。'));
    return;
  }
  console.log(C.dim(`${note}（${list.length} 条）\n`));
  for (const s of list) {
    console.log(`${C.bold(s.name)}  ${C.dim('·')} ${s.provider} ${C.dim('·')} ${C.cyan(catLabel(s.category))}${s.featured ? C.violet('  精选') : ''}`);
    console.log(`  ${s.desc}`);
    console.log(C.dim(`  ${s.url}`));
    if (s.install) console.log(`  ${C.green(s.install)}`);
    console.log();
  }
  console.log(C.dim('提示：安装前请先阅读技能的 SKILL.md。'));
}

function filterByCategory(list) {
  if (!flags.category || flags.category === 'all') return list;
  return list.filter((s) => s.category === flags.category);
}

function limit(list) {
  const n = Number(flags.limit) || 12;
  return list.slice(0, n);
}

function help() {
  console.log(`
${C.bold('SkillHub')} ${C.dim('· 全网 Agent Skills 聚合目录')}

  ${C.bold('search')} <关键词>        按名称 / 描述 / 来源 / 分类搜索
  ${C.bold('list')}                  浏览目录，可加 --category <slug> --limit <n>
  ${C.bold('featured')}              查看编辑精选 23 个技能
  ${C.bold('install')} <技能名>      安装精选技能（调用 npx skills）
  ${C.bold('cats')}                  列出全部分类

${C.dim('分类：')}${data.categories.map((c) => `${c.slug}(${c.count})`).join('  ')}

  ${C.dim('例：node bin/skillhub.mjs search pdf')}`);
}

switch (cmd) {
  case 'search': {
    const q = (flags._ || '').toLowerCase();
    if (!q) {
      console.log('用法：node bin/skillhub.mjs search <关键词>');
      break;
    }
    const list = data.skills.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.desc.toLowerCase().includes(q) ||
        s.provider.toLowerCase().includes(q) ||
        catLabel(s.category).includes(flags._)
    );
    print(limit(filterByCategory(list)), `搜索「${flags._}」`);
    break;
  }
  case 'list':
    print(limit(filterByCategory(data.skills)), '技能目录');
    break;
  case 'featured':
    print(data.skills.filter((s) => s.featured), '编辑精选');
    break;
  case 'cats':
    for (const c of data.categories) console.log(`${C.cyan(c.slug.padEnd(14))} ${c.label}  ${C.dim(c.count)}`);
    break;
  case 'install': {
    const q = (flags._ || '').toLowerCase();
    const s = data.skills.find((x) => x.featured && (x.name.toLowerCase() === q || x.skill.toLowerCase() === q));
    if (!s) {
      console.log(`未找到精选技能「${flags._}」。先运行 ${C.bold('featured')} 查看可安装列表，或运行 ${C.bold('search')} 手动安装。`);
      break;
    }
    if (!s.install) {
      console.log(`${s.name} 暂无现成安装命令，请访问：${s.url}`);
      break;
    }
    console.log(C.dim(`$ ${s.install}`));
    const child = spawn(s.install, { shell: true, stdio: 'inherit' });
    child.on('exit', (code) => process.exit(code ?? 0));
    break;
  }
  default:
    help();
}
