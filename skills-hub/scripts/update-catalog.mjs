#!/usr/bin/env node
// 拉取公开榜单，把新增的 Agent Skills 合并进 data/skills.json，并生成 data/updates.json。
// 用法：node scripts/update-catalog.mjs [--dry-run]
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dryRun = process.argv.includes('--dry-run');

const VOLTAGENT_README =
  'https://raw.githubusercontent.com/VoltAgent/awesome-agent-skills/main/README.md';
const ANTHROPIC_API = 'https://api.github.com/repos/anthropics/skills/contents/skills';

const CATS = [
  ['security', '安全'],
  ['test', '测试与质量'],
  ['data', '数据与数据库'],
  ['infra', '云与基础设施'],
  ['media', '视频与媒体'],
  ['design', '设计与前端'],
  ['docs', '文档与办公'],
  ['marketing', '营销与增长'],
  ['product', '产品与项目管理'],
  ['research', '研究与检索'],
  ['automation', '自动化'],
  ['ai', 'AI 与模型'],
  ['writing', '写作与内容'],
  ['productivity', '效率与协作'],
  ['dev', '开发与工程'],
];

const RULES = [
  ['security', /trail ?of ?bits|security|vulnerab|audit|penetration|owasp|cve|auth0|better ?auth|secrets?|exploit|threat/i],
  ['test', /playwright|cypress|jest|vitest|mocha|junit|pytest|testmu|testing|test suite|e2e|qa |quality|snapshot|coverage/i],
  ['data', /postgres|sql|duckdb|mongo|redis|clickhouse|database|bigquery|snowflake|neon|supabase|tinybird|data model|analytics|etl|warehouse/i],
  ['infra', /cloudflare|vercel|netlify|aws|azure|google cloud|firebase|docker|kubernetes|terraform|hashicorp|deploy|ci\/cd|serverless|infra/i],
  ['media', /video|remotion|image|photo|gif|audio|music|ffmpeg|render|media|replicate|fal\.ai/i],
  ['design', /design|figma|css|tailwind|ui |ui\/ux|ux|frontend|animation|gsap|stitch|canvas|poster|typography|layout|theme|brand/i],
  ['docs', /docx|pptx|xlsx|pdf|word|excel|powerpoint|slide|spreadsheet|document|office|invoice|contract/i],
  ['marketing', /marketing|seo|copywriting|advertis|campaign|growth|newsletter|social media|landing page|conversion|funnel|brand voice/i],
  ['product', /product manager|product management|prd|roadmap|jira|linear|okr|sprint|backlog|user research|persona|spec|stakeholder/i],
  ['research', /search|crawl|scrap|serp|brave|firecrawl|browserbase|browsing|research|web access|web search|monitor/i],
  ['automation', /n8n|zapier|automation|workflow|scheduler|cron|webhook/i],
  ['ai', /openai|claude|llm|gpt|gemini|hugging ?face|model|embedding|prompt|agent|mcp|rag|token|inference/i],
  ['writing', /writing|copy|blog|article|prose|edit|proofread|documentation|translate|story/i],
  ['productivity', /notion|slack|calendar|email|gmail|task|productivity|collaborat|meeting|telegram|linear|notes/i],
  ['dev', /code|sdk|api|framework|typescript|javascript|python|react|vue|angular|flutter|expo|github|git|refactor|debug|build|lint/i],
];

const PROVIDERS = {
  'official claude skills': 'Anthropic',
  'skills by voltagent': 'VoltAgent',
  'skills by serpapi': 'SerpApi',
  'skills by crawlbase': 'Crawlbase',
  'skills by testmu ai': 'TestMu AI',
  'skills by modem dev': 'Modem Dev',
  'skills by zero': 'Zero',
  'skills by angular': 'Angular',
  'skills by composio team': 'Composio',
  'skills by supabase team': 'Supabase',
  'skills by google gemini': 'Google Gemini',
  'skills by stripe team': 'Stripe',
  'skills by courier': 'Courier',
  'skills by callstack': 'CallStack',
  'skills by better auth team': 'Better Auth',
  'skills by tinybird team': 'Tinybird',
  'skills by hashicorp team for terraform': 'HashiCorp',
  'skills by sanity team': 'Sanity',
  'skills by firecrawl team': 'Firecrawl',
  'skills by neon': 'Neon',
  'skills by clickhouse': 'ClickHouse',
  'skills by postgresai': 'PostgresAI',
  'skills by remotion': 'Remotion',
  'skills by replicate': 'Replicate',
  'skills by typefully': 'Typefully',
  'skills by venice.ai': 'Venice.ai',
  'skills by vercel engineering team': 'Vercel',
  'skills by cloudflare team': 'Cloudflare',
  'skills by netlify team': 'Netlify',
  'skills by google labs (stitch)': 'Google Labs',
  'skills by google workspace cli': 'Google Workspace',
  'skills by expo team': 'Expo',
  'skills by hugging face team': 'Hugging Face',
  'security skills by trail of bits team': 'Trail of Bits',
  'skills by sentry team for their dev team.': 'Sentry',
  'skills by microsoft': 'Microsoft',
  'skills by fal.ai team': 'fal.ai',
  'skills by wordpress development team': 'WordPress',
  'skills by openai': 'OpenAI',
  'skills by figma': 'Figma',
  'marketing skills by corey haines': 'Corey Haines',
  'advertising skills by kim barrett': 'Kim Barrett',
  'skills by binance': 'Binance',
  'skills by apollo graphql': 'Apollo GraphQL',
  'skills by auth0': 'Auth0',
  'skills by brave': 'Brave',
  'skills by browserbase': 'Browserbase',
  'skills by coderabbit': 'CodeRabbit',
  'skills by coinbase': 'Coinbase',
  'skills by datadog labs': 'Datadog',
  'skills by firebase': 'Firebase',
  'skills by flutter': 'Flutter',
  'product manager skills by dean peters': 'Dean Peters',
  'product management skills by pawel huryn': 'Pawel Huryn',
  'skills by minimax team': 'MiniMax',
  'skills by duckdb': 'DuckDB',
  'skills by gsap (greensock)': 'GSAP',
  'skills by garry tan (gstack)': 'Garry Tan',
  'skills by notion': 'Notion',
  'skills by resend': 'Resend',
  'skills by - google chrome team - addy osmani (web quality)': 'Addy Osmani',
  'skills by mongodb': 'MongoDB',
  'skills by redis': 'Redis',
  'skills by nvidia': 'NVIDIA',
  'skills by google cloud': 'Google Cloud',
  'skills by redhat': 'Red Hat',
  'skills by cypress': 'Cypress',
};

const prettyOwner = (owner) =>
  ({ anthropics: 'Anthropic', voltagent: 'VoltAgent', getsentry: 'Sentry', garrytan: 'Garry Tan' }[owner] || owner || '社区');

function parseReadme(text) {
  const out = [];
  let section = '';
  for (const line of text.split('\n')) {
    const head = line.match(/<summary><h3[^>]*>(.*?)<\/h3><\/summary>/);
    if (head) {
      section = head[1];
      continue;
    }
    const m = line.match(/^\s*-\s+\*\*\[([^\]]+)\]\(([^)]+)\)\*\*\s+-\s+(.*)$/);
    if (m) out.push({ name: m[1].trim(), url: m[2], desc: m[3].trim(), section });
  }
  return out;
}

function toItem(raw) {
  if (!raw.name.includes('/')) return null;
  const [owner, ...rest] = raw.name.split('/');
  const skill = rest.join('/');
  const sectionKey = (raw.section || '').trim().toLowerCase();
  const provider = PROVIDERS[sectionKey] || prettyOwner(owner);
  const desc = raw.desc.replace(/\s+/g, ' ').trim().slice(0, 170);
  const text = `${raw.name} ${desc} ${raw.section || ''} ${provider}`;
  const cat = sectionKey === 'n8n automation'
    ? 'automation'
    : (RULES.find(([, re]) => re.test(text)) || ['dev'])[0];
  return {
    id: `${owner}--${skill}`.toLowerCase(),
    name: raw.name,
    skill,
    owner,
    provider,
    category: cat,
    desc,
    url: raw.url,
    featured: false,
  };
}

async function fetchVoltAgent() {
  const res = await fetch(VOLTAGENT_README, { headers: { 'user-agent': 'SkillHub-Updater' } });
  if (!res.ok) throw new Error(`VoltAgent README ${res.status}`);
  return parseReadme(await res.text()).map(toItem).filter(Boolean);
}

async function fetchAnthropic() {
  const res = await fetch(ANTHROPIC_API, { headers: { 'user-agent': 'SkillHub-Updater' } });
  if (!res.ok) throw new Error(`Anthropic API ${res.status}`);
  const dirs = (await res.json()).filter((x) => x.type === 'dir');
  return dirs.map((d) => ({
    id: `anthropics--${d.name}`.toLowerCase(),
    name: `anthropics/${d.name}`,
    skill: d.name,
    owner: 'anthropics',
    provider: 'Anthropic',
    category: 'ai',
    desc: 'Anthropic 官方开源技能',
    url: `https://github.com/anthropics/skills/tree/main/skills/${d.name}`,
    featured: false,
  }));
}

const old = JSON.parse(await readFile(join(root, 'data/skills.json'), 'utf8'));
const featured = old.skills.filter((s) => s.featured);
const existing = old.skills.filter((s) => !s.featured);
const keys = new Set(existing.map((s) => `${s.owner}/${s.skill}`.toLowerCase()));
const featuredSkills = new Set(featured.map((s) => s.skill.toLowerCase()));

const sources = [];
for (const [label, fn] of [['VoltAgent', fetchVoltAgent], ['Anthropic', fetchAnthropic]]) {
  try {
    sources.push(...(await fn()));
  } catch (err) {
    console.error(`[warn] ${label} 拉取失败：${err.message}`);
  }
}
if (!sources.length) {
  console.error('所有来源都拉取失败，保留现有目录。');
  process.exit(1);
}

// 人工/Agent 检索到的新技能（由每日任务写入），格式见 data/manual-skills.json
try {
  const manual = JSON.parse(await readFile(join(root, 'data/manual-skills.json'), 'utf8'));
  for (const m of manual) {
    if (!m.name || !m.url) continue;
    const [owner, ...rest] = m.name.split('/');
    const skill = rest.join('/') || m.name;
    const desc = String(m.desc || '').replace(/\s+/g, ' ').trim().slice(0, 170);
    const text = `${m.name} ${desc} ${m.provider || owner} ${m.category || ''}`;
    sources.push({
      id: `${owner}--${skill}`.toLowerCase(),
      name: m.name,
      skill,
      owner,
      provider: m.provider || prettyOwner(owner),
      category: m.category || (RULES.find(([, re]) => re.test(text)) || ['dev'])[0],
      desc,
      url: m.url,
      install: m.install,
      featured: false,
    });
  }
} catch {}

const seen = new Set();
const added = [];
for (const item of sources) {
  const key = `${item.owner}/${item.skill}`.toLowerCase();
  if (keys.has(key) || seen.has(key) || featuredSkills.has(item.skill.toLowerCase())) continue;
  seen.add(key);
  // Anthropic API 缺描述时，若 VoltAgent 已有同名技能则跳过
  added.push(item);
}

const all = [...featured, ...existing, ...added];
all.sort((a, b) => {
  if (a.featured && b.featured) return a.rank - b.rank;
  if (a.featured) return -1;
  if (b.featured) return 1;
  return a.category.localeCompare(b.category) || a.name.toLowerCase().localeCompare(b.name.toLowerCase());
});

const catCount = {};
const provCount = {};
for (const s of all) {
  catCount[s.category] = (catCount[s.category] || 0) + 1;
  provCount[s.provider] = (provCount[s.provider] || 0) + 1;
}

const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Shanghai' });
const data = {
  updated: today,
  total: all.length,
  categories: CATS.filter(([slug]) => catCount[slug]).map(([slug, label]) => ({
    slug, label, count: catCount[slug],
  })),
  providers: Object.entries(provCount)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count),
  skills: all,
};

let updates = { updated: today, addedCount: 0, total: all.length, added: [], history: [] };
try {
  updates = JSON.parse(await readFile(join(root, 'data/updates.json'), 'utf8'));
} catch {}

updates.updated = today;
updates.total = all.length;
updates.addedCount = added.length;
updates.added = added.slice(0, 60).map(({ name, provider, category, desc, url }) => ({
  name, provider, category, desc, url,
}));
updates.history = Array.isArray(updates.history) ? updates.history : [];
if (added.length) {
  updates.history.unshift({ date: today, added: added.length, total: all.length, names: added.slice(0, 8).map((a) => a.name) });
  updates.history = updates.history.slice(0, 30);
}

if (dryRun) {
  console.log(JSON.stringify({ dryRun: true, previousTotal: old.total, total: all.length, addedCount: added.length, added: updates.added.slice(0, 10) }, null, 2));
  process.exit(0);
}

await writeFile(join(root, 'data/skills.json'), JSON.stringify(data), 'utf8');
await writeFile(join(root, 'data/updates.json'), JSON.stringify(updates, null, 2), 'utf8');
console.log(JSON.stringify({ updated: today, previousTotal: old.total, total: all.length, addedCount: added.length, added: updates.added.slice(0, 10) }, null, 2));
