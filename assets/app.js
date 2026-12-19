/* =========================================================
   AppBox · 页面逻辑
   列表来自 data/apps.json；站点本身没有上传或写入入口。
   ========================================================= */

(function () {
  'use strict';

  const CONFIG = window.APPBOX_CONFIG || {};
  const APP_ALIASES = {
    qingyun: 'zhiyuanbao',
    huaxue: 'huaxue-junior',
    yingcitong: 'ying-junior'
  };
  const VERSION_TTL = 5 * 60 * 1000;

  let apps = [];
  let byId = new Map();
  let serverError = false;
  let embedAppUrl = '';
  let embedAppId = '';
  let embedLoadingTimer = null;

  const state = { query: '', category: '全部' };

  const $ = sel => document.querySelector(sel);
  const $$ = sel => Array.from(document.querySelectorAll(sel));

  const searchInput = $('#searchInput');
  const themeBtn = $('#themeBtn');
  const embedLayer = $('#embedLayer');
  const embedFrame = $('#embedFrame');

  /* ---------------- 工具函数 ---------------- */

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function tint(color, alpha) {
    const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(color || '').trim());
    if (!match) return color;
    let hex = match[1];
    if (hex.length === 3) hex = hex.split('').map(ch => ch + ch).join('');
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    return 'rgba(' + r + ', ' + g + ', ' + b + ', ' + alpha + ')';
  }

  function isExternal(url) {
    return /^(https?:)?\/\//i.test(url || '');
  }

  function kindOf(app) {
    if (app.kind === 'web' || app.kind === 'link' || app.kind === 'download') {
      return app.kind;
    }
    if (
      app.download === true ||
      /\.(exe|msi|zip|rar|7z|apk|dmg|pkg)$/i.test(app.url || '')
    ) {
      return 'download';
    }
    return isExternal(app.url) ? 'link' : 'web';
  }

  function iconIsImage(icon) {
    return /\.(png|jpe?g|gif|svg|webp|avif|ico)$/i.test(icon || '');
  }

  function iconMarkup(app, extraClass) {
    const accent = app.accent || '#5b7cfa';
    const bg =
      'background:linear-gradient(140deg, ' +
      tint(accent, 0.26) +
      ', ' +
      tint(accent, 0.07) +
      ');border-color:' +
      tint(accent, 0.2);
    const cls = 'app-icon' + (extraClass ? ' ' + extraClass : '');
    if (iconIsImage(app.icon)) {
      return (
        '<span class="' + cls + ' has-img"><img src="' +
        esc(app.icon) + '" alt=""></span>'
      );
    }
    return (
      '<span class="' + cls + '" style="' + bg + '">' +
      esc(app.icon || '📦') + '</span>'
    );
  }

  function formatBytes(size) {
    const value = Number(size) || 0;
    if (!value) return '';
    const units = ['B', 'KB', 'MB', 'GB'];
    let number = value;
    let index = 0;
    while (number >= 1024 && index < units.length - 1) {
      number /= 1024;
      index += 1;
    }
    return (index === 0 ? Math.round(number) : number.toFixed(1)) + ' ' + units[index];
  }

  function shareUrl(id) {
    return location.href.split('#')[0] + '#/app/' + encodeURIComponent(id);
  }

  function toast(message) {
    let el = $('#appToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'appToast';
      el.className = 'toast';
      el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add('is-show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => el.classList.remove('is-show'), 2200);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      toast('链接已复制');
    } catch (err) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.top = '-100px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try {
        ok = document.execCommand('copy');
      } catch (e) {
        ok = false;
      }
      ta.remove();
      toast(ok ? '链接已复制' : '复制失败，请手动复制');
    }
  }

  function indexApps() {
    byId = new Map(apps.map(app => [app.id, app]));
  }

  function categories() {
    return ['全部'].concat(
      Array.from(new Set(apps.map(app => app.category).filter(Boolean)))
    );
  }

  function updateStats() {
    document.getElementById('statApps').textContent = apps.length;
    document.getElementById('statCats').textContent = Math.max(
      categories().length - 1,
      0
    );
  }

  /* ---------------- 数据加载 ---------------- */

  async function loadApps() {
    try {
      const res = await fetch('data/apps.json?t=' + Date.now(), {
        cache: 'no-store'
      });
      if (!res.ok) return null;
      const data = await res.json();
      return Array.isArray(data) ? data : null;
    } catch (err) {
      return null;
    }
  }

  /* ---------------- 列表 ---------------- */

  function filteredApps() {
    const query = state.query.trim().toLowerCase();
    return apps
      .filter(app => state.category === '全部' || app.category === state.category)
      .filter(app => {
        if (!query) return true;
        const haystack = [
          app.name,
          app.tagline,
          app.category,
          app.description,
          (app.tags || []).join(' ')
        ]
          .join(' ')
          .toLowerCase();
        return haystack.indexOf(query) !== -1;
      });
  }

  function coverMarkup(app, cls) {
    if (!app.cover) return '';
    return (
      '<div class="' + cls + '" aria-hidden="true">' +
        '<img src="' + esc(app.cover) + '" alt="" loading="lazy">' +
      '</div>'
    );
  }

  function cardArt(app, accent) {
    if (app.cover) {
      return (
        '<div class="card-art has-img">' +
          '<img src="' + esc(app.cover) + '" alt="" loading="lazy">' +
          '<span class="card-arrow" aria-hidden="true">↗</span>' +
        '</div>'
      );
    }
    return (
      '<div class="card-art" style="--app-accent:' + esc(accent) + '">' +
        '<span class="card-art-glow" aria-hidden="true"></span>' +
        iconMarkup(app, 'art-icon') +
        '<span class="card-arrow" aria-hidden="true">↗</span>' +
      '</div>'
    );
  }

  function cardHtml(app) {
    const accent = app.accent || '#5b7cfa';
    return (
      '<a class="card has-art" href="#/app/' + encodeURIComponent(app.id) + '">' +
        cardArt(app, accent) +
        '<div class="card-text">' +
          '<h3>' + esc(app.name) + '</h3>' +
          '<p>' + esc(app.tagline || '') + '</p>' +
        '</div>' +
        '<div class="card-foot">' +
          '<span class="cat-dot" style="background:' + esc(accent) + '"></span>' +
          '<span>' + esc(app.category || '未分类') + '</span>' +
          '<span class="card-foot-right">' +
            (app.free ? '<span class="badge free">全免费</span>' : '') +
            (app.featured ? '<span class="badge">推荐</span>' : '') +
          '</span>' +
        '</div>' +
      '</a>'
    );
  }

  function renderChips() {
    $('#categoryChips').innerHTML = categories()
      .map(category =>
        '<button class="chip' +
        (category === state.category ? ' is-active' : '') +
        '" type="button" data-cat="' + esc(category) + '">' +
        esc(category) + '</button>'
      )
      .join('');
  }

  function renderGrid() {
    const list = filteredApps();
    $('#appGrid').innerHTML = list.map(cardHtml).join('');
    $('#emptyState').hidden = list.length > 0;
    $('#resultCount').textContent =
      list.length + (state.query.trim() ? ' 个结果' : ' 个程序');
  }

  function renderServerError() {
    serverError = true;
    $('#categoryChips').innerHTML = '';
    $('#resultCount').textContent = '';
    $('#emptyState').hidden = true;
    $('#appGrid').innerHTML =
      '<div class="panel server-error">' +
        '<h2>没有读到程序列表</h2>' +
        '<p>请通过 GitHub Pages 网址打开，或在项目目录运行 <code>start.bat</code> 后访问 ' +
        '<code>http://localhost:8080</code>。</p>' +
        '<p class="muted">直接双击 HTML 时，浏览器不允许读取本地数据文件。</p>' +
      '</div>';
  }

  function renderStore() {
    if (serverError) renderServerError();
    else renderGrid();
  }

  /* ---------------- 详情 ---------------- */

  function renderDetail(app) {
    const accent = app.accent || '#5b7cfa';
    const kind = kindOf(app);
    const canEmbed = kind === 'web' && app.embed !== false;
    const download = kind === 'download';
    const external = kind === 'link';

    const tags = (app.tags || [])
      .map(tag => '<span class="tag">' + esc(tag) + '</span>')
      .join('');

    const paragraphs = String(app.description || '')
      .split(/\n{2,}/)
      .filter(part => part.trim())
      .map(part => '<p>' + esc(part.trim()).replace(/\n/g, '<br>') + '</p>')
      .join('');

    const usage = (app.usage || [])
      .map((step, index) => {
        const title = step && step.title ? step.title : '第 ' + (index + 1) + ' 步';
        const text = step && step.text ? step.text : '';
        return (
          '<li><h4>' + esc(title) + '</h4><p>' +
          esc(text).replace(/\n/g, '<br>') +
          '</p></li>'
        );
      })
      .join('');

    const tips = (app.tips || [])
      .map(tip => '<li>' + esc(tip) + '</li>')
      .join('');

    const metaRows = [];
    if (app.category) metaRows.push(['分类', app.category]);
    if (app.version) metaRows.push(['版本', app.version]);
    if (app.updated) metaRows.push(['更新', app.updated]);
    if (download && app.size) metaRows.push(['大小', formatBytes(app.size)]);
    metaRows.push([
      '打开方式',
      download ? '下载文件' : external ? '新窗口打开' : '站内运行'
    ]);

    let actions = '';
    if (app.url) {
      if (download) {
        actions +=
          '<a class="btn primary" href="' + esc(app.url) + '" download>⬇ 下载程序' +
          (app.size ? ' · ' + esc(formatBytes(app.size)) : '') +
          '</a>';
      } else {
        actions +=
          '<button class="btn primary" id="actOpen" type="button">' +
          (canEmbed ? '▶ 打开程序' : '↗ 打开链接') +
          '</button>';
        if (canEmbed) {
          actions +=
            '<button class="btn ghost" id="actWindow" type="button">↗ 新窗口打开</button>';
        }
      }
    } else {
      actions += '<button class="btn primary" type="button" disabled>暂未上线</button>';
    }
    actions += '<button class="btn ghost" id="actCopy" type="button">🔗 复制链接</button>';

    const metaHtml = metaRows
      .map(row =>
        '<div class="meta-row"><dt>' + esc(row[0]) + '</dt><dd>' +
        esc(row[1]) + '</dd></div>'
      )
      .join('');

    $('#view-app').innerHTML =
      '<div class="wrap detail">' +
        '<a class="back" href="#/">← 返回商店</a>' +
        (app.cover
          ? '<figure class="detail-cover"><img src="' + esc(app.cover) + '" alt="' + esc(app.name) + '"></figure>'
          : '') +
        '<section class="detail-hero" style="--app-accent:' + esc(accent) + '">' +
          iconMarkup(app, 'big') +
          '<div class="detail-head">' +
            (app.category ? '<span class="eyebrow">' + esc(app.category) + '</span>' : '') +
            '<h1>' + esc(app.name) + '</h1>' +
            (app.tagline ? '<p class="detail-tagline">' + esc(app.tagline) + '</p>' : '') +
            (tags ? '<div class="tags">' + tags + '</div>' : '') +
            '<div class="actions">' + actions + '</div>' +
          '</div>' +
        '</section>' +
        '<div class="detail-body">' +
          '<article class="panel">' +
            (paragraphs ? '<h2>这是什么</h2>' + paragraphs : '') +
            (usage ? '<h2>使用方法</h2><ol class="steps">' + usage + '</ol>' : '') +
          '</article>' +
          '<aside class="panel side">' +
            (tips ? '<h3>小提示</h3><ul class="tips">' + tips + '</ul>' : '') +
            '<dl class="meta">' + metaHtml + '</dl>' +
          '</aside>' +
        '</div>' +
      '</div>';

    bindDetail(app, canEmbed);
  }

  function bindDetail(app, canEmbed) {
    const openBtn = $('#actOpen');
    if (openBtn) {
      openBtn.addEventListener('click', () => {
        if (canEmbed) openEmbed(app);
        else if (app.url) window.open(app.url, '_blank', 'noopener');
      });
    }

    const windowBtn = $('#actWindow');
    if (windowBtn) {
      windowBtn.addEventListener('click', () => {
        if (app.url) window.open(app.url, '_blank', 'noopener');
      });
    }

    const copyBtn = $('#actCopy');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => copyText(shareUrl(app.id)));
    }
  }

  /* ---------------- 站内窗口 ---------------- */

  function clearEmbedLoading() {
    if (embedLoadingTimer) {
      clearTimeout(embedLoadingTimer);
      embedLoadingTimer = null;
    }
  }

  function showEmbedLoading() {
    clearEmbedLoading();
    const el = $('#embedLoading');
    if (!el) return;
    el.hidden = true;
    embedLoadingTimer = setTimeout(() => {
      embedLoadingTimer = null;
      if (!embedLayer.hidden && embedFrame.getAttribute('src') !== 'about:blank') {
        el.hidden = false;
      }
    }, 200);
  }

  function hideEmbedLoading() {
    clearEmbedLoading();
    const el = $('#embedLoading');
    if (el) el.hidden = true;
  }

  function openEmbed(app) {
    embedAppId = app.id;
    embedAppUrl = app.url;
    $('#embedTitle').textContent = app.name;
    embedLayer.hidden = false;
    document.body.classList.add('no-scroll');
    showEmbedLoading();
    embedFrame.src = app.url;
    $('#embedClose').focus();
  }

  function closeEmbed() {
    if (embedLayer.hidden) return;
    hideEmbedLoading();
    embedLayer.hidden = true;
    embedFrame.src = 'about:blank';
    embedAppUrl = '';
    embedAppId = '';
    document.body.classList.remove('no-scroll');
  }

  function reloadEmbed() {
    if (!embedAppUrl) return;
    const base = embedAppUrl.split('#')[0];
    const separator = base.indexOf('?') === -1 ? '?' : '&';
    showEmbedLoading();
    embedFrame.src = base + separator + 'appbox_refresh=' + Date.now();
    if (embedAppId) {
      try {
        sessionStorage.removeItem('appbox-version:' + embedAppId);
      } catch (err) {
        /* ignore */
      }
      checkVersions();
    }
  }

  /* ---------------- 版本检查 ---------------- */

  async function checkVersions() {
    const targets = apps.filter(
      app => app.versionUrl && /^https?:\/\//i.test(app.versionUrl)
    );
    if (!targets.length) return;

    let changed = false;
    await Promise.all(
      targets.map(async app => {
        const key = 'appbox-version:' + app.id;
        let version = '';
        try {
          const raw = sessionStorage.getItem(key);
          if (raw) {
            const cached = JSON.parse(raw);
            if (cached && cached.v && Date.now() - cached.t < VERSION_TTL) {
              version = cached.v;
            }
          }
        } catch (err) {
          /* ignore */
        }

        if (!version) {
          try {
            const response = await fetch(app.versionUrl, { cache: 'no-store' });
            if (!response.ok) return;
            const text = (await response.text())
              .trim()
              .replace(/^\uFEFF/, '')
              .replace(/^v/i, '');
            if (!/^[0-9A-Za-z][0-9A-Za-z._+\- ]{0,24}$/.test(text)) return;
            version = text;
            try {
              sessionStorage.setItem(
                key,
                JSON.stringify({ v: version, t: Date.now() })
              );
            } catch (err) {
              /* ignore */
            }
          } catch (err) {
            return;
          }
        }

        if (version && app.version !== version) {
          app.version = version;
          changed = true;
        }
      })
    );

    if (!changed) return;
    const current = parseRoute();
    if (current.view === 'app') {
      const app = byId.get(current.id);
      if (app) renderDetail(app);
    } else if (current.view === 'store') {
      renderStore();
    }
  }

  /* ---------------- 百度统计 ---------------- */

  function analyticsId() {
    return String(CONFIG.baiduId || '').trim();
  }

  function initAnalytics() {
    const id = analyticsId();
    if (!id) return;
    window._hmt = window._hmt || [];
    if (document.getElementById('appbox-baidu-hm')) return;
    const script = document.createElement('script');
    script.id = 'appbox-baidu-hm';
    script.async = true;
    script.src = 'https://hm.baidu.com/hm.js?' + encodeURIComponent(id);
    document.head.appendChild(script);
  }

  function trackAppEvent(app, action) {
    if (!app || !app.id || !analyticsId()) return;
    window._hmt = window._hmt || [];
    window._hmt.push(['_trackEvent', '应用', action || '打开详情', app.id, 1]);
  }

  /* ---------------- 主题 ---------------- */

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('appbox-theme', theme);
    } catch (err) {
      /* ignore */
    }
    const dark = theme === 'dark';
    themeBtn.textContent = dark ? '☀' : '☾';
    themeBtn.setAttribute('aria-label', dark ? '切换到浅色模式' : '切换到深色模式');
    themeBtn.title = dark ? '切换到浅色模式' : '切换到深色模式';
  }

  /* ---------------- 路由 ---------------- */

  function parseRoute() {
    const raw = location.hash.replace(/^#\/?/, '');
    if (raw === 'guide') return { view: 'guide' };
    if (raw.indexOf('app/') === 0) {
      return { view: 'app', id: decodeURIComponent(raw.slice(4)) };
    }
    return { view: 'store' };
  }

  function route() {
    closeEmbed();
    const current = parseRoute();

    ['store', 'app', 'guide'].forEach(name => {
      const el = document.getElementById('view-' + name);
      if (el) el.hidden = name !== current.view;
    });

    $$('.site-nav a[data-nav]').forEach(link => {
      const target = current.view === 'app' ? 'store' : current.view;
      link.classList.toggle('is-active', link.dataset.nav === target);
    });

    if (current.view === 'app') {
      const app = byId.get(current.id);
      if (!app && APP_ALIASES[current.id]) {
        location.replace('#/app/' + encodeURIComponent(APP_ALIASES[current.id]));
        return;
      }
      if (!app) {
        location.replace('#/');
        return;
      }
      renderDetail(app);
      trackAppEvent(app, '打开详情');
      document.title = app.name + ' · ' + (CONFIG.siteName || 'AppBox');
    } else if (current.view === 'guide') {
      document.title = '使用指南 · ' + (CONFIG.siteName || 'AppBox');
    } else {
      document.title =
        (CONFIG.siteName || 'AppBox') + ' · ' + (CONFIG.tagline || '我的程序都在这里');
      renderStore();
    }

    window.scrollTo(0, 0);
  }

  /* ---------------- 初始化 ---------------- */

  async function init() {
    document.getElementById('brandName').textContent = CONFIG.siteName || 'AppBox';
    document.getElementById('brandMark').textContent = CONFIG.siteMark || '▦';
    document.getElementById('heroSub').textContent =
      CONFIG.subTagline || '零广告 · 免注册 · 手机 / iPad 点开即用';
    document.getElementById('footerText').textContent =
      CONFIG.footer || '个人程序盒子 · 持续更新中';
    document.getElementById('footerAuthor').textContent =
      CONFIG.author || '安得半日闲';
    document.getElementById('footerYear').textContent = new Date().getFullYear();

    let savedTheme = null;
    try {
      savedTheme = localStorage.getItem('appbox-theme');
    } catch (err) {
      savedTheme = null;
    }
    const prefersDark =
      window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(savedTheme || (prefersDark ? 'dark' : 'light'));

    themeBtn.addEventListener('click', () => {
      applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
    });

    $('#categoryChips').addEventListener('click', event => {
      const chip = event.target.closest('.chip');
      if (!chip) return;
      state.category = chip.dataset.cat;
      renderChips();
      renderStore();
    });

    searchInput.addEventListener('input', () => {
      state.query = searchInput.value;
      if (parseRoute().view !== 'store') location.hash = '#/';
      renderStore();
    });

    $('#clearSearch').addEventListener('click', () => {
      searchInput.value = '';
      state.query = '';
      renderStore();
      searchInput.focus();
    });

    $('#embedClose').addEventListener('click', closeEmbed);
    $('#embedReload').addEventListener('click', reloadEmbed);
    $('#embedNewWindow').addEventListener('click', () => {
      if (embedAppUrl) window.open(embedAppUrl, '_blank', 'noopener');
    });
    embedLayer.addEventListener('mousedown', event => {
      if (event.target === embedLayer) closeEmbed();
    });
    embedFrame.addEventListener('load', () => {
      if (embedLayer.hidden) return;
      const src = embedFrame.getAttribute('src');
      if (src && src !== 'about:blank') hideEmbedLoading();
    });
    window.addEventListener('message', event => {
      if (event.source !== embedFrame.contentWindow) return;
      if (!event.data || typeof event.data !== 'object') return;
      if (event.data.type !== 'appbox-ready') return;
      if (!event.data.app || event.data.app === embedAppId) hideEmbedLoading();
    });

    const ua = navigator.userAgent || '';
    const platform = /iPad|iPhone|iPod/i.test(ua)
      ? 'ios'
      : /Android/i.test(ua)
      ? 'android'
      : 'desktop';
    $$('.save-way').forEach(el => {
      el.classList.toggle('is-current', el.dataset.platform === platform);
    });
    $('#copySiteBtn').addEventListener('click', () => {
      copyText(location.href.split('#')[0]);
    });

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') closeEmbed();
      if (
        event.key === '/' &&
        !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)
      ) {
        event.preventDefault();
        searchInput.focus();
      }
    });

    $$('[data-scroll]').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = document.getElementById(btn.dataset.scroll);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    window.addEventListener('hashchange', route);

    const data = await loadApps();
    if (data === null) {
      serverError = true;
      apps = [];
      indexApps();
      renderChips();
      updateStats();
      route();
      initAnalytics();
      return;
    }

    serverError = false;
    apps = data;
    indexApps();
    updateStats();
    renderChips();
    route();
    checkVersions();
    initAnalytics();
  }

  init();
})();
