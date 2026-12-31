const PAGE_SIZE = 60;

const state = {
  data: null,
  skills: [],
  cat: 'all',
  provider: 'all',
  sort: 'default',
  query: '',
  shown: PAGE_SIZE,
  featuredOpen: false,
};

const $ = (id) => document.getElementById(id);

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 1800);
}

async function copyText(text, okMsg) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
  toast(okMsg);
}

function formatNum(n) {
  return n.toLocaleString('en-US');
}

function catLabel(slug) {
  const c = state.data.categories.find((x) => x.slug === slug);
  return c ? c.label : slug;
}

function renderStats() {
  const d = state.data;
  $('statTotal').textContent = formatNum(d.total) + '+';
  $('statProviders').textContent = d.providers.length;
  $('statCats').textContent = d.categories.length;
  $('updatedDate').textContent = d.updated;
  $('updatedDate2').textContent = d.updated;
  document.title = `SkillHub · ${formatNum(d.total)} 个 Agent Skills 聚合站`;
}

function renderChips() {
  const box = $('catChips');
  const all = document.createElement('button');
  all.className = 'chip';
  all.type = 'button';
  all.dataset.cat = 'all';
  all.setAttribute('aria-pressed', 'true');
  all.innerHTML = `全部 <em>${state.data.total}</em>`;
  box.appendChild(all);

  state.data.categories.forEach((c) => {
    const b = document.createElement('button');
    b.className = 'chip';
    b.type = 'button';
    b.dataset.cat = c.slug;
    b.setAttribute('aria-pressed', 'false');
    b.innerHTML = `${esc(c.label)} <em>${c.count}</em>`;
    box.appendChild(b);
  });

  box.addEventListener('click', (e) => {
    const btn = e.target.closest('.chip');
    if (!btn) return;
    state.cat = btn.dataset.cat;
    state.shown = PAGE_SIZE;
    [...box.children].forEach((c) => c.setAttribute('aria-pressed', String(c === btn)));
    renderGrid();
  });
}

function renderProviders() {
  const sel = $('providerSelect');
  const opts = ['<option value="all">全部来源团队</option>']
    .concat(state.data.providers.map((p) => `<option value="${esc(p.name)}">${esc(p.name)} (${p.count})</option>`));
  sel.innerHTML = opts.join('');
}

function renderTeams() {
  const wall = $('teamWall');
  wall.innerHTML = state.data.providers
    .slice(0, 18)
    .map(
      (p) => `<button class="team-chip" type="button" data-provider="${esc(p.name)}">${esc(p.name)}<em>${p.count}</em></button>`
    )
    .join('');
}

async function renderUpdates() {
  const badge = $('freshBadge');
  const grid = $('freshGrid');
  const hist = $('freshHistory');
  try {
    const res = await fetch('data/updates.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(res.status);
    const u = await res.json();
    const added = u.added || [];
    badge.textContent = added.length
      ? `本次新增 ${added.length} 个 · 总计 ${formatNum(u.total)}`
      : `已是最新 · 总计 ${formatNum(u.total)}`;

    if (added.length) {
      grid.innerHTML = added
        .slice(0, 6)
        .map(
          (s) => `
          <article class="fresh-card">
            <div class="fresh-meta-row">
              <span>${esc(s.provider)}</span>
              <span class="skill-cat">${esc(catLabel(s.category))}</span>
            </div>
            <h3>${esc(s.name)}</h3>
            <p>${esc(s.desc || '暂无描述，点击来源查看详情。')}</p>
            <a class="skill-link" href="${esc(s.url)}" target="_blank" rel="noopener">查看来源 →</a>
          </article>`
        )
        .join('');
    } else {
      grid.innerHTML = `
        <div class="fresh-empty">
          <span>今天还没有新的公开技能进入榜单，目录保持 <strong>${formatNum(u.total)}</strong> 个。明天 12:00 继续检索。</span>
          <button class="btn btn-ghost btn-sm" type="button" data-q="skill-creator">先看看技能创建器</button>
        </div>`;
    }

    const history = (u.history || []).slice(0, 5);
    hist.innerHTML = history.length
      ? `<div class="history-item" style="color:var(--muted)"><span class="history-date">更新日期</span><span class="history-delta">新增</span><span>示例</span></div>` +
        history
          .map(
            (h) => `
        <div class="history-item">
          <span class="history-date">${esc(h.date)}</span>
          <span class="history-delta">+${h.added}</span>
          <span class="history-names">${esc((h.names || []).join(' · '))}</span>
        </div>`
          )
          .join('')
      : '';
  } catch {
    badge.textContent = '更新数据暂不可用';
    grid.innerHTML = '';
  }
}

function goSearch(q) {
  state.query = q;
  state.cat = 'all';
  state.shown = PAGE_SIZE;
  $('search').value = q;
  [...$('catChips').children].forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.cat === 'all')));
  renderGrid();
  $('catalog').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function goProvider(name) {
  state.provider = name;
  state.shown = PAGE_SIZE;
  $('providerSelect').value = name;
  renderGrid();
  $('catalog').scrollIntoView({ behavior: 'smooth', block: 'start' });
}


function renderFeatured() {
  const grid = $('featuredGrid');
  const picks = state.skills.filter((s) => s.featured);
  grid.innerHTML = picks
    .map(
      (s, i) => `
      <article class="pick" data-featured-idx="${i}" ${i >= 8 ? 'hidden' : ''}>
        <div class="pick-top">
          <span class="pick-rank">${String(s.rank).padStart(2, '0')}</span>
          <span class="skill-cat">${esc(catLabel(s.category))}</span>
        </div>
        <h3>${esc(s.name)}</h3>
        <p>${esc(s.desc)}</p>
        <div class="pick-foot">
          <span>${esc(s.provider)}</span>
          <span style="display:flex;gap:6px">
            <button class="icon-btn" type="button" data-copy="${esc(s.install || s.url)}" data-msg="安装命令已复制">安装</button>
            <a class="icon-btn" href="${esc(s.url)}" target="_blank" rel="noopener">源码</a>
          </span>
        </div>
      </article>`
    )
    .join('');

  grid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-copy]');
    if (!btn) return;
    e.preventDefault();
    copyText(btn.dataset.copy, btn.dataset.msg || '已复制');
  });

  const toggle = $('featuredToggle');
  toggle.addEventListener('click', () => {
    state.featuredOpen = !state.featuredOpen;
    [...grid.children].forEach((el, i) => {
      if (i >= 8) el.hidden = !state.featuredOpen;
    });
    toggle.textContent = state.featuredOpen ? '收起' : '展开全部 23 个';
    toggle.setAttribute('aria-expanded', String(state.featuredOpen));
  });
}

function filtered() {
  const q = state.query.trim().toLowerCase();
  let list = state.skills.filter((s) => {
    if (state.cat !== 'all' && s.category !== state.cat) return false;
    if (state.provider !== 'all' && s.provider !== state.provider) return false;
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.desc.toLowerCase().includes(q) ||
      s.provider.toLowerCase().includes(q) ||
      catLabel(s.category).includes(q)
    );
  });

  if (state.sort === 'name') {
    list = [...list].sort((a, b) => a.name.localeCompare(b.name));
  } else if (state.sort === 'provider') {
    list = [...list].sort(
      (a, b) => a.provider.localeCompare(b.provider) || a.name.localeCompare(b.name)
    );
  }
  return list;
}

function renderGrid() {
  const grid = $('skillGrid');
  const list = filtered();
  const slice = list.slice(0, state.shown);

  grid.innerHTML = slice
    .map(
      (s) => `
      <article class="skill">
        <div class="skill-top">
          <span class="skill-provider">${esc(s.provider)}</span>
          ${s.featured ? '<span class="pick-rank" style="font-size:10px;padding:0 6px">精选</span>' : ''}
          <span class="skill-cat">${esc(catLabel(s.category))}</span>
        </div>
        <h3>${esc(s.name)}</h3>
        <p>${esc(s.desc || '暂无描述，点击右侧查看来源。')}</p>
        <div class="skill-actions">
          <button class="icon-btn" type="button" data-copy="${esc(s.install || s.url)}" data-msg="${s.install ? '安装命令已复制' : '来源链接已复制'}">${s.install ? '复制安装命令' : '复制链接'}</button>
          <a class="skill-link" href="${esc(s.url)}" target="_blank" rel="noopener">查看来源 →</a>
        </div>
      </article>`
    )
    .join('');

  const hasMore = list.length > state.shown;
  $('loadMore').hidden = !hasMore;
  $('loadMore').textContent = `加载更多（剩余 ${list.length - state.shown}）`;
  $('empty').hidden = list.length !== 0;
  $('resultCount').textContent = `共 ${formatNum(list.length)} 个技能 · 已显示 ${formatNum(slice.length)}`;
  $('resetBtn').hidden = state.cat === 'all' && state.provider === 'all' && !state.query;
}

function resetFilters() {
  state.cat = 'all';
  state.provider = 'all';
  state.query = '';
  state.shown = PAGE_SIZE;
  $('search').value = '';
  $('providerSelect').value = 'all';
  [...$('catChips').children].forEach((c) =>
    c.setAttribute('aria-pressed', String(c.dataset.cat === 'all'))
  );
  renderGrid();
}

function bind() {
  $('search').addEventListener('input', (e) => {
    state.query = e.target.value;
    state.shown = PAGE_SIZE;
    renderGrid();
  });

  $('providerSelect').addEventListener('change', (e) => {
    state.provider = e.target.value;
    state.shown = PAGE_SIZE;
    renderGrid();
  });

  $('sortSelect').addEventListener('change', (e) => {
    state.sort = e.target.value;
    state.shown = PAGE_SIZE;
    renderGrid();
  });

  $('loadMore').addEventListener('click', () => {
    state.shown += PAGE_SIZE;
    renderGrid();
  });

  $('resetBtn').addEventListener('click', resetFilters);

  document.addEventListener('click', (e) => {
    const hot = e.target.closest('[data-q]');
    if (hot) {
      goSearch(hot.dataset.q);
      return;
    }
    const team = e.target.closest('#teamWall [data-provider]');
    if (team) goProvider(team.dataset.provider);
  });

  $('shareBtn').addEventListener('click', () => {
    const url = `${location.origin}${location.pathname}`;
    copyText(
      `SkillHub：${formatNum(state.data.total)} 个 Agent Skills 一站逛完，复制一条命令就能装进 AI —— ${url}`,
      '分享文案已复制'
    );
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement !== $('search')) {
      e.preventDefault();
      $('search').focus();
    }
  });

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('#skillGrid [data-copy], #install [data-copy]');
    if (!btn) return;
    copyText(btn.dataset.copy, btn.dataset.msg || '已复制');
    if (btn.classList.contains('copy')) {
      btn.classList.add('done');
      btn.textContent = '已复制';
      setTimeout(() => {
        btn.classList.remove('done');
        btn.textContent = '复制';
      }, 1600);
    }
  });
}

async function init() {
  try {
    const res = await fetch('data/skills.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(res.status);
    state.data = await res.json();
  } catch (err) {
    $('skillGrid').innerHTML =
      '<div class="empty"><p>数据加载失败</p><span>请通过本地服务器或线上地址访问本页（直接双击打开 HTML 时浏览器会拦截读取 JSON）。</span></div>';
    return;
  }

  state.skills = state.data.skills;
  renderStats();
  renderChips();
  renderProviders();
  renderFeatured();
  renderTeams();
  bind();
  renderGrid();
  renderUpdates();
}

init();
