/* Periverse web — vanilla JS. Aynı backend'i native uygulama ile paylaşır. */
'use strict';
(() => {
  // ---------- durum ----------
  const S = {
    token: localStorage.getItem('pv_token') || '',
    me: null,
    config: null,
    feedFilter: 'default',
    muted: true,
    unread: 0,
  };
  const $app = document.getElementById('app');
  const $sheets = document.getElementById('sheets');
  const $toasts = document.getElementById('toasts');
  let pageCleanup = [];

  // ---------- simgeler ----------
  const I = {
    logo: '<svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="13" stroke="currentColor" stroke-width="3"/><circle cx="16" cy="16" r="5" fill="currentColor"/><ellipse cx="16" cy="16" rx="15" ry="5.5" stroke="currentColor" stroke-width="2" transform="rotate(-25 16 16)"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M12 8v8M8 12h8"/></svg>',
    reels: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M3 8h18M8 3l3 5M14 3l3 5"/><path d="m10 11.5 5 3-5 3z" fill="currentColor"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 20.5s-7.5-4.6-9.3-9.4C1.4 7.6 3.6 4 7.2 4c2 0 3.6 1.1 4.8 2.8C13.2 5.1 14.8 4 16.8 4c3.6 0 5.8 3.6 4.5 7.1-1.8 4.8-9.3 9.4-9.3 9.4z"/></svg>',
    comment: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M20.5 11.5a8.5 8.5 0 0 1-12.3 7.6L3.5 20.5l1.4-4.4A8.5 8.5 0 1 1 20.5 11.5z"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M21.5 3 10 14.5M21.5 3l-7 18-4.5-6.5L3 10z"/></svg>',
    dm: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M21.5 3 10 14.5M21.5 3l-7 18-4.5-6.5L3 10z"/></svg>',
    more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
    text: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h10"/></svg>',
    volOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor"/><path d="m22 9-6 6M16 9l6 6"/></svg>',
    volOn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/></svg>',
    sliders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>',
    log: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h6"/></svg>',
    out: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
    key: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
    camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 8a2 2 0 0 1 2-2h2l2-3h6l2 3h2a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="4"/></svg>',
    hourglass: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 3h12M6 21h12M7 3v4l5 5 5-5V3M7 21v-4l5-5 5 5v4"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
  };
  const badgeSvg = (color) => `<svg class="badge-ic" viewBox="0 0 24 24"><path fill="${color}" d="M12 1.5l2.4 1.8 3-.2 1 2.8 2.5 1.7-.8 2.9.8 2.9-2.5 1.7-1 2.8-3-.2L12 19.5l-2.4-1.8-3 .2-1-2.8L3.1 13.4l.8-2.9-.8-2.9 2.5-1.7 1-2.8 3 .2z"/><path d="m8 10.5 3 3 5-5.5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  // ---------- DOM yardımcıları ----------
  function el(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') n.className = v;
      else if (k === 'html') n.innerHTML = v; // yalnızca sabit simgeler için
      else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2), v);
      else if (k === 'style' && typeof v === 'object') Object.assign(n.style, v);
      else if (v === true) n.setAttribute(k, '');
      else n.setAttribute(k, v);
    }
    for (const c of kids.flat(Infinity)) if (c != null && c !== false) n.append(c instanceof Node ? c : document.createTextNode(String(c)));
    return n;
  }
  const ic = (name, cls) => el('span', { class: cls || '', html: I[name], style: { display: 'inline-grid' } });
  const clear = (n) => { while (n.firstChild) n.removeChild(n.firstChild); return n; };
  function timeAgo(ts) {
    const s = Math.max(1, Math.floor((Date.now() - ts) / 1000));
    if (s < 60) return 'şimdi';
    const m = Math.floor(s / 60); if (m < 60) return m + ' dk';
    const h = Math.floor(m / 60); if (h < 24) return h + ' sa';
    const d = Math.floor(h / 24); if (d < 7) return d + ' g';
    return new Date(ts).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: d > 300 ? 'numeric' : undefined });
  }
  const fmtNum = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1).replace('.0', '') + ' Mn' : n >= 1e4 ? Math.floor(n / 1e3) + ' B' : String(n));
  const flag = (k) => !!(S.config && S.config.flags && S.config.flags[k]);

  // ---------- API ----------
  async function api(method, url, body) {
    const opts = { method, headers: {} };
    if (S.token) opts.headers.Authorization = 'Bearer ' + S.token;
    if (body instanceof FormData) opts.body = body;
    else if (body !== undefined) { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
    let r;
    try { r = await fetch(url, opts); } catch { throw Object.assign(new Error('Sunucuya ulaşılamıyor. Bağlantınızı kontrol edin.'), { status: 0 }); }
    const data = await r.json().catch(() => ({}));
    if (r.status === 401 && S.token && !url.startsWith('/api/auth')) { logout(true); }
    if (!r.ok) throw Object.assign(new Error(data.error || 'Bir hata oluştu.'), { status: r.status, data });
    return data;
  }
  function upload(url, form, onProgress) {
    return new Promise((resolve, reject) => {
      const x = new XMLHttpRequest();
      x.open('POST', url);
      if (S.token) x.setRequestHeader('Authorization', 'Bearer ' + S.token);
      x.upload.onprogress = (e) => e.lengthComputable && onProgress && onProgress(e.loaded / e.total);
      x.onload = () => {
        let d = {}; try { d = JSON.parse(x.responseText); } catch {}
        if (x.status >= 200 && x.status < 300) resolve(d); else reject(Object.assign(new Error(d.error || 'Yükleme başarısız.'), { status: x.status, data: d }));
      };
      x.onerror = () => reject(new Error('Ağ hatası.'));
      x.send(form);
    });
  }

  // ---------- tema ----------
  function applyTheme(t) {
    const theme = t || localStorage.getItem('pv_theme') || 'auto';
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('pv_theme', theme);
  }
  applyTheme();

  // ---------- toast ----------
  function toast(msg, { action, onAction, until, ms = 3200 } = {}) {
    const t = el('div', { class: 'toast glass' });
    const txt = el('div', { class: 'grow' }, msg);
    t.append(txt);
    let timer, tick;
    const close = () => { clearTimeout(timer); clearInterval(tick); t.remove(); };
    if (action) {
      const b = el('button', { onclick: async () => { close(); await onAction(); } }, action);
      t.append(b);
      if (until) {
        const upd = () => { const left = Math.ceil((until - Date.now()) / 1000); if (left <= 0) close(); else b.textContent = `${action} (${left})`; };
        upd(); tick = setInterval(upd, 250);
      }
    }
    $toasts.append(t);
    timer = setTimeout(close, until ? Math.max(500, until - Date.now()) : ms);
    return close;
  }
  const toastErr = (e) => toast(e && e.message ? e.message : String(e));

  // ---------- sheet ----------
  function sheet(build, { full = false, onClose } = {}) {
    const ov = el('div', { class: 'overlay' });
    const sh = el('div', { class: 'sheet' + (full ? ' full' : ''), role: 'dialog', 'aria-modal': 'true' }, el('div', { class: 'grab' }));
    ov.append(sh);
    const close = () => { ov.remove(); document.removeEventListener('keydown', esc); onClose && onClose(); };
    const esc = (e) => { if (e.key === 'Escape') close(); };
    ov.addEventListener('click', (e) => { if (e.target === ov) close(); });
    document.addEventListener('keydown', esc);
    build(sh, close);
    $sheets.append(ov);
    return close;
  }
  function confirmSheet(title, text, okLabel, danger) {
    return new Promise((resolve) => {
      sheet((sh, close) => {
        sh.append(el('h2', null, title), el('p', { class: 'muted', style: { textAlign: 'center' } }, text),
          el('button', { class: 'btn btn-block ' + (danger ? 'btn-danger' : 'btn-primary'), style: { marginTop: '10px' }, onclick: () => { close(); resolve(true); } }, okLabel),
          el('button', { class: 'btn btn-block', style: { marginTop: '8px' }, onclick: () => { close(); resolve(false); } }, 'Vazgeç'));
      }, { onClose: () => resolve(false) });
    });
  }

  // ---------- bileşenler ----------
  function avatar(u, size = 32) {
    const st = { width: size + 'px', height: size + 'px', fontSize: Math.round(size * 0.42) + 'px' };
    if (u && u.avatarUrl) return el('img', { class: 'avatar', src: u.avatarUrl, alt: '', style: st, loading: 'lazy' });
    return el('div', { class: 'avatar', style: st }, ((u && (u.displayName || u.username)) || '?').trim().charAt(0).toUpperCase());
  }
  function badgesEl(u) {
    const list = (u && u.badges) || [];
    if (!list.length || !S.config) return null;
    const defs = S.config.badges;
    const wrap = el('span', { class: 'badges', title: 'Rozetler', role: 'button', tabindex: '0', onclick: (e) => { e.stopPropagation(); badgeSheet(u); } });
    list.slice(0, 2).forEach((b) => defs[b] && wrap.append(el('span', { html: badgeSvg(defs[b].color), style: { display: 'inline-grid' } })));
    if (list.length > 2) wrap.append(el('span', { class: 'badge-more' }, '+' + (list.length - 2)));
    return wrap;
  }
  function badgeSheet(u) {
    const defs = S.config.badges;
    sheet((sh) => {
      sh.append(el('h2', null, 'Rozetler'), el('p', { class: 'muted small', style: { textAlign: 'center', marginTop: '-8px' } }, '@' + u.username));
      for (const b of u.badges) {
        const d = defs[b]; if (!d) continue;
        sh.append(el('div', { class: 'badge-item' }, el('span', { html: badgeSvg(d.color).replace('class="badge-ic"', 'width="30" height="30"') }),
          el('div', null, el('div', { style: { fontWeight: 700, color: d.color } }, d.label), el('div', { class: 'muted small' }, d.desc))));
      }
    });
  }
  function nameLine(u, { link = true } = {}) {
    return el('span', { class: 'uname' }, link ? el('a', { href: '#/u/' + encodeURIComponent(u.username) }, u.username) : u.username, badgesEl(u));
  }
  function soonPage(icon, title, text, phase) {
    return el('div', { class: 'soon-page' }, ic(icon), el('h2', null, title), el('p', null, text), el('div', { class: 'pill' }, `Yakında (Faz ${phase})`));
  }
  function emptyState(icon, title, text) {
    return el('div', { class: 'empty' }, ic(icon), el('h3', null, title), el('div', null, text));
  }

  // Görünürken otomatik oynatma
  const vidObserver = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const v = e.target;
      if (e.isIntersecting && e.intersectionRatio >= 0.6) { v.muted = S.muted; v.play().catch(() => {}); }
      else v.pause();
    }
  }, { threshold: [0, 0.6, 1] });

  function likeButton(p, onChange, white) {
    const b = el('button', { class: 'icon-btn' + (p.liked ? ' liked' : ''), 'aria-label': 'Beğen', html: I.heart, style: white ? { color: '#fff' } : null });
    b.addEventListener('click', async (e) => {
      e.stopPropagation();
      if (!S.me) return;
      const was = p.liked;
      p.liked = !was; p.likeCount += was ? -1 : 1;
      b.classList.toggle('liked', p.liked); b.classList.remove('pop'); void b.offsetWidth; if (p.liked) b.classList.add('pop');
      onChange && onChange(p);
      try { const r = await api(was ? 'DELETE' : 'POST', `/api/posts/${p.id}/like`); p.likeCount = r.likeCount; p.liked = r.liked; onChange && onChange(p); }
      catch (err) { p.liked = was; p.likeCount += was ? 1 : -1; b.classList.toggle('liked', was); onChange && onChange(p); toastErr(err); }
    });
    return b;
  }
  async function sharePost(p) {
    const url = `${location.origin}/#/p/${p.id}`;
    try {
      if (navigator.share) await navigator.share({ title: 'Periverse', text: p.caption || p.title || p.text || '', url });
      else { await navigator.clipboard.writeText(url); toast('Bağlantı kopyalandı.'); }
    } catch {}
  }

  function postCard(p, { onRemoved } = {}) {
    const card = el('article', { class: 'post glass' });
    const likesLine = el('div', { class: 'likes' });
    const setLikes = () => { likesLine.textContent = p.likeCount ? `${fmtNum(p.likeCount)} beğenme` : 'İlk beğenen sen ol'; };
    setLikes();
    const canManage = S.me && (p.mine || S.me.role === 'owner');
    const head = el('div', { class: 'post-head' },
      el('a', { href: '#/u/' + encodeURIComponent(p.author.username) }, avatar(p.author, 34)),
      el('div', { class: 'meta' }, nameLine(p.author), el('div', { class: 't' }, timeAgo(p.createdAt) + (p.updatedAt ? ' · düzenlendi' : ''))),
      canManage ? el('button', { class: 'icon-btn', 'aria-label': 'Seçenekler', html: I.more, onclick: () => postMenu(p, card, { onRemoved }) }) : null);
    card.append(head);

    if (p.kind === 'photo') {
      const img = el('img', { src: p.mediaUrl, alt: p.caption || 'Fotoğraf', loading: 'lazy' });
      img.addEventListener('dblclick', () => { if (!p.liked) likeBtn.click(); });
      card.append(el('div', { class: 'post-media' }, img));
    } else if (p.kind === 'video') {
      const v = el('video', { src: p.mediaUrl, poster: p.thumbUrl || null, playsinline: true, loop: true, muted: true, preload: 'metadata' });
      v.muted = true;
      const mb = el('button', { class: 'mute-btn', 'aria-label': 'Ses', html: S.muted ? I.volOff : I.volOn });
      mb.onclick = (e) => { e.stopPropagation(); S.muted = !S.muted; v.muted = S.muted; mb.innerHTML = S.muted ? I.volOff : I.volOn; };
      v.addEventListener('click', () => (v.paused ? v.play() : v.pause()));
      vidObserver.observe(v);
      card.append(el('div', { class: 'post-media ' + (p.orientation || 'vertical') }, v, mb, el('span', { class: 'vid-tag' }, p.orientation === 'horizontal' ? 'Yatay' : 'Dikey')));
    } else {
      card.append(el('div', { class: 'post-text' }, p.text));
    }
    const likeBtn = likeButton(p, setLikes);
    card.append(el('div', { class: 'post-actions' }, likeBtn,
      el('button', { class: 'icon-btn', 'aria-label': 'Yorum', html: I.comment, onclick: () => commentsSheet(p, () => { cc.textContent = p.commentCount ? `${p.commentCount} yorumun tümünü gör` : 'Yorum ekle'; }) }),
      el('button', { class: 'icon-btn', 'aria-label': 'Paylaş', html: I.share, onclick: () => sharePost(p) })));
    const cc = el('button', { class: 'link-btn', onclick: () => commentsSheet(p, () => { cc.textContent = p.commentCount ? `${p.commentCount} yorumun tümünü gör` : 'Yorum ekle'; }) }, p.commentCount ? `${p.commentCount} yorumun tümünü gör` : 'Yorum ekle');
    const body = el('div', { class: 'post-body' }, likesLine);
    if (p.title) body.append(el('div', { class: 'title' }, p.title));
    if (p.caption) body.append(el('div', { class: 'cap' }, el('b', null, p.author.username), ' ', p.caption));
    body.append(cc);
    card.append(body);
    return card;
  }

  function postMenu(p, card, { onRemoved } = {}) {
    sheet((sh, close) => {
      if (p.mine) sh.append(el('button', { class: 'menu-item', onclick: () => { close(); editPostSheet(p, card); } }, 'Düzenle'));
      sh.append(el('button', { class: 'menu-item btn-danger', onclick: async () => { close(); await deletePost(p, card, onRemoved); } }, p.mine ? 'Sil' : 'Sil (moderasyon)'));
      sh.append(el('button', { class: 'menu-item', onclick: () => { close(); sharePost(p); } }, 'Bağlantıyı paylaş'));
      sh.append(el('button', { class: 'menu-item muted', onclick: close }, 'Vazgeç'));
    });
  }
  async function deletePost(p, card, onRemoved) {
    try {
      const r = await api('DELETE', `/api/posts/${p.id}`);
      const placeholder = card ? el('div', { style: { display: 'none' } }) : null;
      if (card) card.replaceWith(placeholder);
      onRemoved && onRemoved(p);
      toast('Gönderi silindi.', {
        action: 'Geri Al', until: r.undoUntil,
        onAction: async () => {
          try { const res = await api('POST', `/api/posts/${p.id}/restore`); toast('Gönderi geri alındı.'); if (placeholder && placeholder.isConnected) placeholder.replaceWith(postCard(res.post, { onRemoved })); else route(); }
          catch (e) { toastErr(e); }
        },
      });
    } catch (e) { toastErr(e); }
  }
  function editPostSheet(p, card) {
    sheet((sh, close) => {
      sh.append(el('h2', null, 'Gönderiyi düzenle'));
      const title = el('input', { class: 'field', maxlength: '80', value: p.title || '', placeholder: 'Başlık' });
      const cap = el('textarea', { class: 'field', maxlength: '2200', placeholder: 'Açıklama' }); cap.value = p.caption || '';
      const txt = el('textarea', { class: 'field', maxlength: '2000', placeholder: 'Metin' }); txt.value = p.text || '';
      const err = el('div', { class: 'err' });
      if (p.kind === 'video') sh.append(el('label', { class: 'lbl' }, 'Başlık'), title);
      if (p.kind === 'text') sh.append(el('label', { class: 'lbl' }, 'Metin'), txt);
      else sh.append(el('label', { class: 'lbl' }, 'Açıklama'), cap);
      const save = el('button', { class: 'btn btn-primary btn-block', style: { marginTop: '14px' } }, 'Kaydet');
      save.onclick = async () => {
        save.disabled = true; err.textContent = '';
        try {
          const body = p.kind === 'text' ? { text: txt.value } : { caption: cap.value, title: title.value };
          const r = await api('PUT', `/api/posts/${p.id}`, body);
          Object.assign(p, r.post); close(); toast('Gönderi güncellendi.');
          if (card && card.isConnected) card.replaceWith(postCard(p));
        } catch (e) { err.textContent = e.message; save.disabled = false; }
      };
      sh.append(err, save);
    });
  }

  function commentsSheet(p, onCount) {
    sheet((sh, close) => {
      sh.classList.add('full');
      sh.append(el('div', { class: 'sheet-head' }, el('span', { style: { width: '40px' } }), el('h2', null, 'Yorumlar'), el('button', { class: 'icon-btn', html: I.close, onclick: close })));
      const list = el('div', { style: { flex: 1, overflowY: 'auto' } }, el('div', { class: 'spinner' }));
      const input = el('input', { class: 'field', placeholder: S.me ? 'Yorum ekle…' : 'Yorum için giriş yapın', maxlength: '1000', disabled: !S.me });
      const send = el('button', { class: 'btn btn-primary', disabled: !S.me }, 'Paylaş');
      const form = el('form', { class: 'row', style: { paddingTop: '10px', borderTop: '1px solid var(--line)' } }, avatar(S.me, 32), input, send);
      sh.append(list, form);
      const render = (comments) => {
        clear(list);
        if (p.caption || p.text) list.append(el('div', { class: 'comment', style: { borderBottom: '1px solid var(--line)', paddingBottom: '12px', marginBottom: '6px' } }, avatar(p.author, 32), el('div', { class: 'b' }, el('b', null, p.author.username), ' ', p.caption || p.text, el('div', { class: 't' }, timeAgo(p.createdAt)))));
        if (!comments.length) list.append(el('div', { class: 'empty', style: { padding: '30px' } }, 'Henüz yorum yok. İlk yorumu sen yaz.'));
        for (const c of comments) {
          const row = el('div', { class: 'comment' }, el('a', { href: '#/u/' + encodeURIComponent(c.author.username), onclick: close }, avatar(c.author, 32)),
            el('div', { class: 'b' }, nameLine(c.author), ' ', c.body, el('div', { class: 't' }, timeAgo(c.createdAt))),
            c.canDelete ? el('button', { class: 'icon-btn', 'aria-label': 'Yorumu sil', html: I.trash, style: { width: '32px', height: '32px' }, onclick: async () => {
              try { await api('DELETE', `/api/comments/${c.id}`); row.remove(); p.commentCount = Math.max(0, p.commentCount - 1); onCount && onCount(); } catch (e) { toastErr(e); }
            } }) : null);
          list.append(row);
        }
      };
      api('GET', `/api/posts/${p.id}/comments`).then((r) => render(r.comments)).catch((e) => { clear(list).append(el('div', { class: 'empty' }, e.message)); });
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const body = input.value.trim(); if (!body) return;
        send.disabled = true;
        try {
          await api('POST', `/api/posts/${p.id}/comments`, { body });
          input.value = ''; p.commentCount++; onCount && onCount();
          const r = await api('GET', `/api/posts/${p.id}/comments`); render(r.comments); list.scrollTop = list.scrollHeight;
        } catch (err) { toastErr(err); } finally { send.disabled = false; }
      });
      setTimeout(() => S.me && input.focus(), 250);
    });
  }

  // ---------- Oluştur ----------
  function videoMeta(file) {
    return new Promise((resolve) => {
      const v = document.createElement('video');
      v.preload = 'auto'; v.muted = true; v.playsInline = true;
      const url = URL.createObjectURL(file);
      let done = false;
      const finish = (thumb) => { if (done) return; done = true; resolve({ width: v.videoWidth || null, height: v.videoHeight || null, duration: v.duration || null, thumb, url }); };
      v.onloadeddata = () => { try { v.currentTime = Math.min(0.1, (v.duration || 1) / 2); } catch { finish(null); } };
      v.onseeked = () => {
        try {
          const c = document.createElement('canvas');
          const scale = Math.min(1, 720 / Math.max(v.videoWidth, v.videoHeight));
          c.width = Math.round(v.videoWidth * scale); c.height = Math.round(v.videoHeight * scale);
          c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
          c.toBlob((b) => finish(b), 'image/jpeg', 0.82);
        } catch { finish(null); }
      };
      v.onerror = () => finish(null);
      setTimeout(() => finish(null), 8000);
      v.src = url;
    });
  }
  function createSheet() {
    if (!S.me) return;
    const kinds = [
      { k: 'photo', label: 'Fotoğraf', ok: true },
      { k: 'video', label: 'Video', ok: flag('module_vertical_video') || flag('module_horizontal_video') },
      { k: 'text', label: 'Metin', ok: flag('module_text_stream'), phase: 4 },
    ];
    let kind = 'photo', orientation = flag('module_vertical_video') ? 'vertical' : 'horizontal', file = null, meta = null;
    sheet((sh, close) => {
      sh.append(el('h2', null, 'Yeni gönderi'));
      const seg = el('div', { class: 'seg' });
      const body = el('div');
      const err = el('div', { class: 'err' });
      const prog = el('div', { class: 'progress hidden' }, el('div'));
      const submit = el('button', { class: 'btn btn-primary btn-block', style: { marginTop: '12px' } }, 'Paylaş');
      const renderSeg = () => {
        clear(seg);
        for (const o of kinds) {
          seg.append(el('button', { class: kind === o.k ? 'on' : '', disabled: !o.ok, onclick: () => { kind = o.k; file = null; meta = null; renderSeg(); renderBody(); } },
            o.label, !o.ok ? el('span', { class: 'soon-tag', style: { marginLeft: '4px' } }, `Faz ${o.phase || 3}`) : null));
        }
      };
      const title = el('input', { class: 'field', maxlength: '80', placeholder: 'Başlık (isteğe bağlı)' });
      const cap = el('textarea', { class: 'field', maxlength: '2200', placeholder: 'Açıklama yaz… #etiket' });
      const txt = el('textarea', { class: 'field', maxlength: '2000', placeholder: 'Ne düşünüyorsun?', style: { minHeight: '140px', fontSize: '17px' } });
      const renderBody = () => {
        clear(body); err.textContent = '';
        if (kind === 'text') { body.append(el('label', { class: 'lbl' }, 'Metin'), txt); return; }
        if (kind === 'video') {
          const os = el('div', { class: 'seg', style: { marginTop: '12px' } });
          const oOpts = [{ k: 'vertical', label: 'Dikey (9:16)', ok: flag('module_vertical_video'), phase: 3 }, { k: 'horizontal', label: 'Yatay (16:9)', ok: flag('module_horizontal_video'), phase: 5 }];
          const ro = () => { clear(os); for (const o of oOpts) os.append(el('button', { class: orientation === o.k ? 'on' : '', disabled: !o.ok, onclick: () => { orientation = o.k; ro(); } }, o.label, !o.ok ? el('span', { class: 'soon-tag', style: { marginLeft: '4px' } }, `Yakında (Faz ${o.phase})`) : null)); };
          ro(); body.append(os);
        }
        const accept = kind === 'photo' ? 'image/*' : 'video/mp4,video/quicktime,video/webm,video/*';
        const inp = el('input', { type: 'file', accept, class: 'hidden' });
        const pick = el('button', { class: 'btn btn-block', style: { marginTop: '12px' }, onclick: () => inp.click() }, ic(kind === 'photo' ? 'camera' : 'reels'), kind === 'photo' ? 'Fotoğraf seç' : 'Video seç');
        const prev = el('div', { class: 'preview hidden' });
        inp.onchange = async () => {
          file = inp.files[0]; if (!file) return;
          const lim = (kind === 'photo' ? S.config.limits.imageMB : S.config.limits.videoMB) * 1048576;
          if (file.size > lim) { err.textContent = `Dosya çok büyük (en fazla ${Math.round(lim / 1048576)} MB).`; file = null; return; }
          err.textContent = ''; clear(prev).classList.remove('hidden');
          if (kind === 'photo') { prev.append(el('img', { src: URL.createObjectURL(file), alt: '' })); meta = null; }
          else {
            prev.append(el('div', { class: 'spinner' }));
            meta = await videoMeta(file);
            clear(prev).append(el('video', { src: meta.url, controls: true, playsinline: true, muted: true }));
            if (meta.width && meta.height && flag('module_vertical_video') && flag('module_horizontal_video')) { orientation = meta.width > meta.height ? 'horizontal' : 'vertical'; renderBody(); }
          }
          pick.lastChild.textContent = file.name.length > 30 ? file.name.slice(0, 28) + '…' : file.name;
        };
        body.append(inp, pick, prev);
        if (kind === 'video') body.append(el('label', { class: 'lbl' }, 'Başlık'), title);
        body.append(el('label', { class: 'lbl' }, 'Açıklama'), cap);
        if (file) { // yön değişince önizlemeyi koru
          prev.classList.remove('hidden');
          prev.append(kind === 'photo' ? el('img', { src: URL.createObjectURL(file), alt: '' }) : el('video', { src: meta && meta.url, controls: true, playsinline: true, muted: true }));
          pick.lastChild.textContent = file.name;
        }
      };
      submit.onclick = async () => {
        err.textContent = '';
        const fd = new FormData();
        fd.append('kind', kind);
        if (kind === 'text') { if (!txt.value.trim()) { err.textContent = 'Metin boş olamaz.'; return; } fd.append('text', txt.value); }
        else {
          if (!file) { err.textContent = kind === 'photo' ? 'Bir fotoğraf seçin.' : 'Bir video seçin.'; return; }
          fd.append('file', file, file.name);
          fd.append('caption', cap.value);
          if (kind === 'video') {
            fd.append('orientation', orientation); fd.append('title', title.value);
            if (meta && meta.thumb) fd.append('thumb', meta.thumb, 'thumb.jpg');
            if (meta && meta.width) { fd.append('width', meta.width); fd.append('height', meta.height); }
          }
        }
        submit.disabled = true; prog.classList.remove('hidden');
        try {
          await upload('/api/posts', fd, (f) => { prog.firstChild.style.width = Math.round(f * 100) + '%'; });
          close(); toast('Gönderi paylaşıldı.');
          if (kind === 'video' && orientation === 'vertical') S.feedFilter = 'default';
          if (kind === 'text') S.feedFilter = 'text';
          location.hash = '#/'; route();
        } catch (e) { err.textContent = e.message; submit.disabled = false; prog.classList.add('hidden'); }
      };
      renderSeg(); renderBody();
      sh.append(seg, body, prog, err, submit);
    });
  }

  // ---------- Hikâyeler ----------
  const STORY_BG = ['#2A2A35', '#1E3A5F', '#3D2B56', '#1F4D3A', '#5A2A2A', '#4A4A4A'];
  function storyCreateSheet(onDone) {
    let kind = 'text', bg = STORY_BG[0], file = null;
    sheet((sh, close) => {
      sh.append(el('h2', null, 'Hikâye ekle'));
      const seg = el('div', { class: 'seg' });
      const body = el('div'); const err = el('div', { class: 'err' });
      const rs = () => { clear(seg); [['text', 'Metin'], ['image', 'Görsel']].forEach(([k, l]) => seg.append(el('button', { class: kind === k ? 'on' : '', onclick: () => { kind = k; rs(); rb(); } }, l))); };
      const txt = el('textarea', { class: 'field', maxlength: '200', placeholder: 'Hikâyene bir şey yaz…' });
      const rb = () => {
        clear(body);
        if (kind === 'text') {
          const dots = el('div', { class: 'color-dots' });
          const rd = () => { clear(dots); STORY_BG.forEach((c) => dots.append(el('button', { class: c === bg ? 'on' : '', style: { background: c }, 'aria-label': c, onclick: () => { bg = c; rd(); } }))); };
          rd(); body.append(el('label', { class: 'lbl' }, 'Metin'), txt, el('label', { class: 'lbl' }, 'Arka plan'), dots);
        } else {
          const inp = el('input', { type: 'file', accept: 'image/*', class: 'hidden' });
          const prev = el('div', { class: 'preview hidden' });
          inp.onchange = () => { file = inp.files[0]; if (file) { clear(prev).classList.remove('hidden'); prev.append(el('img', { src: URL.createObjectURL(file), alt: '' })); } };
          body.append(inp, el('button', { class: 'btn btn-block', style: { marginTop: '12px' }, onclick: () => inp.click() }, ic('camera'), 'Görsel seç'), prev);
        }
      };
      const go = el('button', { class: 'btn btn-primary btn-block', style: { marginTop: '12px' } }, 'Paylaş');
      go.onclick = async () => {
        err.textContent = '';
        const fd = new FormData(); fd.append('kind', kind);
        if (kind === 'text') { if (!txt.value.trim()) { err.textContent = 'Metin boş olamaz.'; return; } fd.append('text', txt.value); fd.append('bg', bg); }
        else { if (!file) { err.textContent = 'Görsel seçin.'; return; } fd.append('file', file, file.name); }
        go.disabled = true;
        try { await upload('/api/stories', fd); close(); toast('Hikâye paylaşıldı (24 saat görünür).'); onDone && onDone(); }
        catch (e) { err.textContent = e.message; go.disabled = false; }
      };
      rs(); rb(); sh.append(seg, body, err, go);
    });
  }
  function storyViewer(groups, startIdx, onChange) {
    let gi = startIdx, ii = 0, t0 = 0, raf = 0, paused = false, elapsed = 0;
    const DUR = 5000;
    const root = el('div', { class: 'story-viewer' });
    const frame = el('div', { class: 'story-frame' });
    root.append(frame); document.body.append(root);
    const seen = JSON.parse(localStorage.getItem('pv_seen') || '{}');
    const close = () => { cancelAnimationFrame(raf); root.remove(); document.removeEventListener('keydown', key); localStorage.setItem('pv_seen', JSON.stringify(seen)); onChange && onChange(); };
    const key = (e) => { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') next(); if (e.key === 'ArrowLeft') prev(); };
    document.addEventListener('keydown', key);
    const next = () => { const g = groups[gi]; if (ii < g.items.length - 1) ii++; else if (gi < groups.length - 1) { gi++; ii = 0; } else return close(); show(); };
    const prev = () => { if (ii > 0) ii--; else if (gi > 0) { gi--; ii = groups[gi].items.length - 1; } show(); };
    function show() {
      cancelAnimationFrame(raf);
      const g = groups[gi], it = g.items[ii];
      seen[it.id] = 1;
      clear(frame);
      const bars = el('div', { class: 'story-bars' }, g.items.map((_, k) => el('div', null, el('i', { style: { width: k < ii ? '100%' : '0' } }))));
      const content = el('div', { class: 'content', style: { background: it.kind === 'text' ? it.bg || '#2A2A35' : '#000' } },
        it.kind === 'image' ? el('img', { src: it.mediaUrl, alt: '' }) : el('div', { class: 'stext' }, it.text));
      if (it.kind === 'image' && it.text) content.append(el('div', { class: 'stext', style: { position: 'absolute', bottom: '60px', fontSize: '18px' } }, it.text));
      const head = el('div', { class: 'story-head' }, avatar(g.user, 32), el('b', null, g.user.username), el('span', { style: { opacity: 0.8, fontSize: '13px' } }, timeAgo(it.createdAt)), el('span', { style: { flex: 1 } }),
        g.mine ? el('button', { class: 'icon-btn', 'aria-label': 'Hikâyeyi sil', html: I.trash, onclick: async (e) => {
          e.stopPropagation(); paused = true;
          try { await api('DELETE', `/api/stories/${it.id}`); g.items.splice(ii, 1); toast('Hikâye silindi.'); if (!g.items.length) { groups.splice(gi, 1); if (!groups.length) return close(); gi = Math.min(gi, groups.length - 1); ii = 0; } else ii = Math.min(ii, g.items.length - 1); paused = false; show(); }
          catch (err) { toastErr(err); paused = false; }
        } }) : null,
        el('button', { class: 'icon-btn', 'aria-label': 'Kapat', html: I.close, onclick: close }));
      const tl = el('div', { class: 'story-tap l', onclick: prev }), tr = el('div', { class: 'story-tap r', onclick: next });
      [tl, tr].forEach((t) => { t.addEventListener('pointerdown', () => { paused = true; }); t.addEventListener('pointerup', () => { paused = false; }); t.addEventListener('pointerleave', () => { paused = false; }); });
      frame.append(content, bars, head, tl, tr);
      const bar = bars.children[ii].firstChild;
      elapsed = 0; t0 = performance.now();
      const step = (now) => {
        if (paused) { t0 = now - elapsed; } else elapsed = now - t0;
        bar.style.width = Math.min(100, (elapsed / DUR) * 100) + '%';
        if (elapsed >= DUR) return next();
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }
    show();
  }
  function storiesBar() {
    const bar = el('div', { class: 'stories' }, el('div', { class: 'spinner', style: { margin: '20px' } }));
    const load = async () => {
      let groups = [];
      try { groups = (await api('GET', '/api/stories')).stories; } catch {}
      const seen = JSON.parse(localStorage.getItem('pv_seen') || '{}');
      clear(bar);
      const mine = groups.find((g) => g.mine);
      const meBtn = el('button', { class: 'story', onclick: () => (mine ? storyViewer(groups, groups.indexOf(mine), load) : storyCreateSheet(load)) },
        el('div', { class: 'ring' + (mine ? '' : ' seen') }, avatar(S.me, 64), el('span', { class: 'add', role: 'button', 'aria-label': 'Hikâye ekle', onclick: (e) => { e.stopPropagation(); storyCreateSheet(load); } }, '+')),
        el('span', { class: 'name' }, 'Hikâyen'));
      bar.append(meBtn);
      groups.forEach((g, idx) => {
        if (g.mine) return;
        const allSeen = g.items.every((it) => seen[it.id]);
        bar.append(el('button', { class: 'story', onclick: () => storyViewer(groups, idx, load) }, el('div', { class: 'ring' + (allSeen ? ' seen' : '') }, avatar(g.user, 64)), el('span', { class: 'name' }, g.user.username)));
      });
    };
    load();
    return bar;
  }

  // ---------- kabuk ----------
  function topbar(left, right) { return el('header', { class: 'topbar' }, left, el('div', { class: 'row', style: { gap: '2px' } }, right)); }
  function logoEl() { return el('a', { href: '#/', class: 'logo' }, el('span', { html: I.logo, style: { display: 'inline-grid' } }), 'Periverse'); }
  function backBar(title, right) {
    return topbar(el('div', { class: 'row', style: { gap: '4px' } }, el('button', { class: 'icon-btn', 'aria-label': 'Geri', html: I.back, onclick: () => (history.length > 1 ? history.back() : (location.hash = '#/')) }), el('h1', null, title)), right || null);
  }
  function tabbar(active) {
    const t = (key, icon, href, label, extra) => el('a', { class: 'tab' + (active === key ? ' active' : ''), href, 'aria-label': label, html: extra ? '' : I[icon] }, extra || null);
    const create = el('button', { class: 'tab', 'aria-label': 'Oluştur', html: I.plus, onclick: createSheet });
    return el('nav', { class: 'tabbar glass' },
      t('home', 'home', '#/', 'Ana sayfa'), t('explore', 'search', '#/explore', 'Keşfet'), create,
      t('watch', 'reels', '#/watch', 'Seyret'),
      t('profile', 'user', '#/u/' + encodeURIComponent(S.me.username), 'Profil', S.me.avatarUrl ? el('img', { class: 'tab-avatar', src: S.me.avatarUrl, alt: '' }) : el('span', { html: I.user, style: { display: 'inline-grid' } })));
  }
  function mount(active, ...nodes) {
    pageCleanup.forEach((f) => f()); pageCleanup = [];
    clear($app).append(...nodes, tabbar(active));
    window.scrollTo(0, 0);
  }
  function dmButton() {
    const b = el('a', { class: 'icon-btn', href: '#/messages', 'aria-label': 'Mesajlar', html: I.dm });
    if (S.unread) b.append(el('span', { class: 'dot' }, S.unread > 9 ? '9+' : S.unread));
    return b;
  }

  // ---------- sayfalar ----------
  async function pageHome() {
    const page = el('main', { class: 'page' });
    const feed = el('div');
    const chips = el('div', { class: 'chips' });
    const opts = [['default', 'Akış'], ['following', 'Takip'], ['photos', 'Fotoğraflar'], ['videos', 'Videolar'], ['text', 'Metinler']];
    const rc = () => { clear(chips); for (const [k, l] of opts) chips.append(el('button', { class: 'chip' + (S.feedFilter === k ? ' on' : ''), onclick: () => { S.feedFilter = k; rc(); load(true); } }, l, k === 'text' && !flag('module_text_stream') ? el('span', { class: 'soon-tag' }, 'Faz 4') : null)); };
    let before = null, loading = false, end = false;
    const sentinel = el('div', { style: { height: '1px' } });
    const load = async (reset) => {
      if (loading) return; if (reset) { before = null; end = false; clear(feed).append(el('div', { class: 'spinner' })); }
      if (end) return; loading = true;
      try {
        const q = new URLSearchParams({ filter: S.feedFilter }); if (before) q.set('before', before);
        const r = await api('GET', '/api/feed?' + q);
        if (reset) clear(feed);
        if (r.soon) { feed.append(soonPage('text', 'Metin akışı', 'Metin gönderileri henüz herkese açık değil. Yeterli içerik birikince açılacak.', r.phase || 4)); end = true; return; }
        if (reset && !r.posts.length) feed.append(emptyState('camera', 'Henüz gönderi yok', S.feedFilter === 'following' ? 'Takip ettiğin kişilerin gönderileri burada görünür.' : 'İlk gönderiyi paylaşmak için + butonuna dokun.'));
        r.posts.forEach((p) => feed.append(postCard(p)));
        before = r.nextBefore; end = !before;
      } catch (e) { if (reset) clear(feed).append(emptyState('info', 'Akış yüklenemedi', e.message)); }
      finally { loading = false; }
    };
    const io = new IntersectionObserver((en) => { if (en[0].isIntersecting && !loading && !end) load(false); }, { rootMargin: '600px' });
    io.observe(sentinel); pageCleanup.push(() => io.disconnect());
    rc();
    page.append(storiesBar(), chips, feed, sentinel);
    mount('home', topbar(logoEl(), [el('button', { class: 'icon-btn', 'aria-label': 'Oluştur', html: I.plus, onclick: createSheet }), dmButton()]), page);
    load(true);
  }

  function gridCell(p, onOpen) {
    const c = el('button', { class: 'cell', onclick: () => onOpen(p), 'aria-label': 'Gönderiyi aç' });
    if (p.kind === 'photo') c.append(el('img', { src: p.mediaUrl, alt: '', loading: 'lazy' }));
    else if (p.kind === 'video') {
      c.append(p.thumbUrl ? el('img', { src: p.thumbUrl, alt: '', loading: 'lazy' }) : el('video', { src: p.mediaUrl + '#t=0.1', muted: true, preload: 'metadata', playsinline: true }));
      c.append(el('span', { class: 'ic', html: I.reels }));
    } else { c.append(el('div', { class: 'txt' }, p.text.slice(0, 140))); c.append(el('span', { class: 'ic', html: I.text, style: { color: 'var(--muted)', filter: 'none' } })); }
    return c;
  }
  function postSheet(p, onRemoved) {
    sheet((sh, close) => {
      sh.append(el('div', { class: 'sheet-head' }, el('span', { style: { width: '40px' } }), el('h2', null, 'Gönderi'), el('button', { class: 'icon-btn', html: I.close, onclick: close })));
      const card = postCard(p, { onRemoved: (x) => { close(); onRemoved && onRemoved(x); } });
      card.style.margin = '0'; card.style.boxShadow = 'none';
      sh.append(card);
    }, { onClose: () => sh_pauseAll() });
  }
  const sh_pauseAll = () => document.querySelectorAll('#sheets video').forEach((v) => v.pause());

  async function pageExplore() {
    const page = el('main', { class: 'page' });
    const input = el('input', { type: 'search', placeholder: 'Ara: kişi, açıklama, #etiket', 'aria-label': 'Ara' });
    const results = el('div');
    page.append(el('div', { class: 'search-wrap' }, el('div', { class: 'search glass', style: { boxShadow: 'none' } }, el('span', { html: I.search, style: { display: 'inline-grid' } }), input)), results);
    let tmr;
    const load = async () => {
      const q = input.value.trim();
      clear(results).append(el('div', { class: 'spinner' }));
      try {
        const r = await api('GET', '/api/explore' + (q ? '?q=' + encodeURIComponent(q) : ''));
        clear(results);
        if (q && r.users.length) {
          results.append(el('div', { class: 'list-title', style: { margin: '6px 14px' } }, 'Hesaplar'));
          r.users.forEach((u) => results.append(el('a', { class: 'user-row', href: '#/u/' + encodeURIComponent(u.username) }, avatar(u, 44), el('div', null, nameLine(u, { link: false }), el('div', { class: 'sub' }, u.displayName)))));
          if (r.posts.length) results.append(el('div', { class: 'list-title', style: { margin: '14px 14px 6px' } }, 'Gönderiler'));
        }
        if (!r.posts.length && !(q && r.users.length)) { results.append(emptyState('search', q ? 'Sonuç yok' : 'Keşfedilecek bir şey yok', q ? `"${q}" için bir şey bulunamadı.` : 'Gönderiler paylaşıldıkça burada görünecek.')); return; }
        const grid = el('div', { class: 'grid' });
        r.posts.forEach((p) => grid.append(gridCell(p, (x) => postSheet(x, () => load()))));
        results.append(grid);
      } catch (e) { clear(results).append(emptyState('info', 'Yüklenemedi', e.message)); }
    };
    input.addEventListener('input', () => { clearTimeout(tmr); tmr = setTimeout(load, 300); });
    mount('explore', topbar(el('h1', null, 'Keşfet'), dmButton()), page);
    load();
  }

  async function pageWatch() {
    if (!flag('module_vertical_video')) {
      mount('watch', topbar(el('h1', null, 'Seyret'), null), el('main', { class: 'page' }, soonPage('reels', 'Seyret', 'Dikey video akışı henüz açık değil.', 3)));
      return;
    }
    const wrap = el('div', { class: 'watch' });
    const muteBtn = el('button', { class: 'icon-btn', 'aria-label': 'Ses', html: S.muted ? I.volOff : I.volOn });
    const top = el('div', { class: 'watch-top' }, el('h1', null, 'Seyret'), el('div', { class: 'row' }, muteBtn, el('button', { class: 'icon-btn', 'aria-label': 'Video paylaş', html: I.camera, onclick: createSheet })));
    muteBtn.onclick = () => { S.muted = !S.muted; muteBtn.innerHTML = S.muted ? I.volOff : I.volOn; wrap.querySelectorAll('video').forEach((v) => { v.muted = S.muted; }); };
    mount('watch', wrap, top);
    document.body.style.overflow = 'hidden';
    pageCleanup.push(() => { document.body.style.overflow = ''; wrap.querySelectorAll('video').forEach((v) => v.pause()); });
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const v = e.target.querySelector('video');
        if (e.isIntersecting && e.intersectionRatio > 0.7) { v.muted = S.muted; v.currentTime = 0; v.play().catch(() => {}); }
        else v.pause();
      }
    }, { root: wrap, threshold: [0, 0.7] });
    pageCleanup.push(() => io.disconnect());
    let before = null, loading = false;
    const reel = (p) => {
      const v = el('video', { src: p.mediaUrl, poster: p.thumbUrl || null, playsinline: true, loop: true, muted: true, preload: 'metadata' });
      v.muted = true;
      const pausedIc = el('div', { class: 'paused-ic hidden', html: I.play });
      v.addEventListener('click', () => { if (v.paused) { v.play(); pausedIc.classList.add('hidden'); } else { v.pause(); pausedIc.classList.remove('hidden'); } });
      const lc = el('span', null, fmtNum(p.likeCount));
      const cc = el('span', null, fmtNum(p.commentCount));
      const lb = likeButton(p, () => { lc.textContent = fmtNum(p.likeCount); }, true);
      lb.className = lb.className.replace('icon-btn', '');
      const lbWrap = el('div', { style: { display: 'flex', flexDirection: 'column', alignItems: 'center' } }, lb, lc);
      const r = el('section', { class: 'reel' }, v, el('div', { class: 'shade' }), pausedIc,
        el('div', { class: 'rail' }, lbWrap,
          el('button', { onclick: () => commentsSheet(p, () => { cc.textContent = fmtNum(p.commentCount); }) }, el('span', { html: I.comment, style: { display: 'inline-grid' } }), cc),
          el('button', { onclick: () => sharePost(p) }, el('span', { html: I.share, style: { display: 'inline-grid' } }), 'Paylaş'),
          (p.mine || S.me.role === 'owner') ? el('button', { onclick: () => postMenu(p, r, { onRemoved: () => {} }) }, el('span', { html: I.more, style: { display: 'inline-grid' } })) : null),
        el('div', { class: 'info' }, el('a', { href: '#/u/' + encodeURIComponent(p.author.username), class: 'row', style: { gap: '8px' } }, avatar(p.author, 34), nameLine(p.author, { link: false })),
          p.title ? el('div', { style: { fontWeight: 700, marginTop: '6px' } }, p.title) : null, p.caption ? el('div', { class: 'cap' }, p.caption) : null));
      io.observe(r);
      return r;
    };
    const load = async () => {
      if (loading) return; loading = true;
      try {
        const res = await api('GET', '/api/watch' + (before ? '?before=' + before : ''));
        if (!before && !res.posts.length) {
          wrap.append(el('section', { class: 'reel' }, el('div', { style: { color: '#fff', textAlign: 'center', padding: '30px' } }, el('div', { html: I.reels, style: { width: '56px', margin: '0 auto 10px', opacity: 0.7 } }), el('h3', null, 'Henüz dikey video yok'), el('p', { style: { opacity: 0.7 } }, 'İlk dikey videoyu sen paylaş.'), el('button', { class: 'btn btn-primary', onclick: createSheet }, 'Video paylaş'))));
          return;
        }
        res.posts.forEach((p) => wrap.append(reel(p)));
        before = res.nextBefore;
      } catch (e) { toastErr(e); } finally { loading = false; }
    };
    wrap.addEventListener('scroll', () => { if (before && wrap.scrollTop + wrap.clientHeight * 2 > wrap.scrollHeight) load(); });
    load();
  }

  async function pageProfile(username) {
    const page = el('main', { class: 'page' }, el('div', { class: 'spinner' }));
    const isMeRoute = S.me && username.toLowerCase() === S.me.username.toLowerCase();
    const right = isMeRoute ? [el('button', { class: 'icon-btn', 'aria-label': 'Oluştur', html: I.plus, onclick: createSheet }), el('a', { class: 'icon-btn', href: '#/settings', 'aria-label': 'Ayarlar', html: I.gear })] : null;
    const title = el('h1', null, username);
    mount(isMeRoute ? 'profile' : 'explore', isMeRoute ? topbar(title, right) : backBar(username), page);
    let data;
    try { data = await api('GET', '/api/users/' + encodeURIComponent(username)); }
    catch (e) { clear(page).append(emptyState('user', 'Profil bulunamadı', e.message)); return; }
    const u = data.user;
    const followersB = el('b', null, fmtNum(data.stats.followers));
    const head = el('div', { class: 'prof-head' },
      el('div', { class: 'prof-top' }, avatar(u, 86), el('div', { class: 'prof-stats' },
        el('button', null, el('b', null, fmtNum(data.stats.posts)), el('span', null, 'gönderi')),
        el('button', { onclick: () => userListSheet(u.username, 'followers', 'Takipçiler') }, followersB, el('span', null, 'takipçi')),
        el('button', { onclick: () => userListSheet(u.username, 'following', 'Takip') }, el('b', null, fmtNum(data.stats.following)), el('span', null, 'takip')))),
      el('div', { class: 'prof-name' }, u.displayName, badgesEl(u), data.isMe && S.me.premium ? el('span', { class: 'prem-tag' }, 'Premium') : null),
      u.bio ? el('div', { class: 'prof-bio' }, u.bio) : null);
    const btns = el('div', { class: 'prof-btns' });
    if (data.isMe) btns.append(el('a', { class: 'btn', href: '#/edit-profile' }, 'Profili düzenle'), el('a', { class: 'btn', href: '#/settings' }, 'Ayarlar'));
    else if (S.me) {
      let following = data.following;
      const fb = el('button', { class: following ? 'btn' : 'btn btn-primary' }, following ? 'Takiptesin' : (data.followsYou ? 'Sen de takip et' : 'Takip et'));
      fb.onclick = async () => {
        fb.disabled = true;
        try { const r = await api(following ? 'DELETE' : 'POST', `/api/users/${encodeURIComponent(u.username)}/follow`); following = r.following; followersB.textContent = fmtNum(r.followers); fb.className = following ? 'btn' : 'btn btn-primary'; fb.textContent = following ? 'Takiptesin' : 'Takip et'; }
        catch (e) { toastErr(e); } finally { fb.disabled = false; }
      };
      btns.append(fb);
      btns.append(flag('module_messages') ? el('a', { class: 'btn', href: '#/messages/' + u.id }, 'Mesaj') : el('button', { class: 'btn', disabled: true, title: 'Yakında (Faz 2)' }, 'Mesaj ', el('span', { class: 'soon-tag' }, 'Faz 2')));
    }
    head.append(btns);
    let tab = 'all';
    const tabs = el('div', { class: 'prof-tabs' });
    const grid = el('div');
    const renderGrid = () => {
      clear(tabs);
      [['all', 'grid', 'Tümü'], ['video', 'reels', 'Videolar'], ['text', 'text', 'Metinler']].forEach(([k, icn, lbl]) => {
        if (k === 'text' && !flag('module_text_stream')) return;
        tabs.append(el('button', { class: tab === k ? 'on' : '', 'aria-label': lbl, html: I[icn], onclick: () => { tab = k; renderGrid(); } }));
      });
      const list = data.posts.filter((p) => tab === 'all' || p.kind === tab);
      clear(grid);
      if (!list.length) { grid.append(emptyState(tab === 'video' ? 'reels' : 'camera', 'Henüz gönderi yok', data.isMe ? 'Paylaştıkların burada görünecek.' : '')); return; }
      const g = el('div', { class: 'grid' });
      list.forEach((p) => g.append(gridCell(p, (x) => postSheet(x, (rm) => { data.posts = data.posts.filter((q) => q.id !== rm.id); renderGrid(); }))));
      grid.append(g);
    };
    renderGrid();
    clear(page).append(head, tabs, grid);
  }
  function userListSheet(username, list, title) {
    sheet((sh, close) => {
      sh.append(el('h2', null, title));
      const box = el('div', null, el('div', { class: 'spinner' }));
      sh.append(box);
      api('GET', `/api/users/${encodeURIComponent(username)}/${list}`).then((r) => {
        clear(box);
        if (!r.users.length) box.append(el('div', { class: 'empty', style: { padding: '30px' } }, 'Henüz kimse yok.'));
        r.users.forEach((u) => box.append(el('a', { class: 'user-row', href: '#/u/' + encodeURIComponent(u.username), onclick: close }, avatar(u, 40), el('div', null, nameLine(u, { link: false }), el('div', { class: 'sub' }, u.displayName)))));
      }).catch((e) => { clear(box).append(el('div', { class: 'err' }, e.message)); });
    });
  }

  function pageEditProfile() {
    const page = el('main', { class: 'page section-pad' });
    mount('profile', backBar('Profili düzenle'), page);
    const av = el('div', { style: { display: 'grid', placeItems: 'center', margin: '10px 0' } }, avatar(S.me, 96));
    const inp = el('input', { type: 'file', accept: 'image/*', class: 'hidden' });
    inp.onchange = async () => {
      const f = inp.files[0]; if (!f) return;
      const fd = new FormData(); fd.append('avatar', f, f.name);
      try { const r = await upload('/api/me/avatar', fd); S.me = r.user; clear(av).append(avatar(S.me, 96)); toast('Profil fotoğrafı güncellendi.'); } catch (e) { toastErr(e); }
    };
    const avBtns = el('div', { class: 'row', style: { justifyContent: 'center' } }, el('button', { class: 'btn btn-sm', onclick: () => inp.click() }, 'Fotoğrafı değiştir'),
      el('button', { class: 'btn btn-sm', onclick: async () => { const fd = new FormData(); fd.append('remove', '1'); try { const r = await upload('/api/me/avatar', fd); S.me = r.user; clear(av).append(avatar(S.me, 96)); } catch (e) { toastErr(e); } } }, 'Kaldır'));
    const dn = el('input', { class: 'field', maxlength: '40', value: S.me.displayName });
    const bioMax = S.me.premium ? 300 : 150;
    const bio = el('textarea', { class: 'field', maxlength: String(bioMax) }); bio.value = S.me.bio;
    const bioCount = el('div', { class: 'muted small', style: { textAlign: 'right', marginTop: '4px' } });
    const upc = () => { bioCount.textContent = `${bio.value.length}/${bioMax}`; }; bio.oninput = upc; upc();
    const err = el('div', { class: 'err' });
    const save = el('button', { class: 'btn btn-primary btn-block', style: { marginTop: '12px' } }, 'Kaydet');
    save.onclick = async () => {
      save.disabled = true; err.textContent = '';
      try { const r = await api('PUT', '/api/me', { displayName: dn.value, bio: bio.value }); S.me = r.user; toast('Profil kaydedildi.'); location.hash = '#/u/' + encodeURIComponent(S.me.username); }
      catch (e) { err.textContent = e.message; save.disabled = false; }
    };
    const unameBox = el('div');
    if (flag('feature_username_change') && S.me.role !== 'owner') {
      const un = el('input', { class: 'field', value: S.me.username, maxlength: '24', autocapitalize: 'off' });
      const ub = el('button', { class: 'btn btn-sm', style: { marginTop: '8px' } }, 'Kullanıcı adını değiştir');
      ub.onclick = async () => { try { const r = await api('PUT', '/api/me/username', { username: un.value }); S.me = r.user; toast('Kullanıcı adı değişti.'); } catch (e) { toastErr(e); } };
      unameBox.append(el('label', { class: 'lbl' }, 'Kullanıcı adı'), un, el('div', { class: 'muted small', style: { marginTop: '4px' } }, '14 günde bir değiştirilebilir.'), ub);
    } else {
      unameBox.append(el('label', { class: 'lbl' }, 'Kullanıcı adı'), el('div', { class: 'row between field', style: { opacity: 0.8 } }, '@' + S.me.username, el('span', { class: 'soon-tag' }, S.me.role === 'owner' ? 'Kurucu adı sabit' : 'Yakında (Faz 6)')));
    }
    page.append(av, inp, avBtns, el('label', { class: 'lbl' }, 'Ad'), dn, unameBox, el('label', { class: 'lbl' }, 'Biyografi'), bio, bioCount, err, save);
  }

  function settingsItem(icon, title, sub, onclick, right) {
    return el(onclick ? 'button' : 'div', { class: 'item', onclick }, el('span', { html: I[icon], style: { display: 'inline-grid' }, class: 'ic-wrap' }), el('div', { class: 'grow' }, el('div', null, title), sub ? el('div', { class: 'sub' }, sub) : null), right || (onclick ? el('span', { class: 'chev' }, '›') : null));
  }
  function pageSettings() {
    const page = el('main', { class: 'page' });
    mount('profile', backBar('Ayarlar'), page);
    const themeSeg = el('div', { class: 'seg', style: { width: '210px' } });
    const rt = () => { clear(themeSeg); const cur = localStorage.getItem('pv_theme') || 'auto'; [['auto', 'Otomatik'], ['light', 'Gündüz'], ['dark', 'Gece']].forEach(([k, l]) => themeSeg.append(el('button', { class: cur === k ? 'on' : '', onclick: async () => { applyTheme(k); rt(); try { await api('PUT', '/api/me', { theme: k }); } catch {} } }, l))); };
    rt();
    const soon = (ph) => el('span', { class: 'soon-tag' }, `Yakında (Faz ${ph})`);
    page.append(el('div', { class: 'list-title' }, 'Görünüm'),
      el('div', { class: 'list glass' }, settingsItem('moon', 'Tema', 'Gün/gece otomatik veya elle', null, themeSeg)));
    page.append(el('div', { class: 'list-title' }, 'Hesap'),
      el('div', { class: 'list glass' },
        settingsItem('edit', 'Profili düzenle', null, () => { location.hash = '#/edit-profile'; }),
        settingsItem('key', 'Parolayı değiştir', null, passwordSheet),
        flag('feature_premium') ? settingsItem('star', 'Periverse Premium', S.me.premium ? 'Aktif' : 'Ayrıcalıkları gör', premiumSheet) : settingsItem('star', 'Periverse Premium', null, null, soon(7)),
        flag('feature_verification') ? settingsItem('shield', 'Doğrulama başvurusu', 'Kimlik, Tanınmış Kişi, AI Creator', verificationSheet) : settingsItem('shield', 'Doğrulama başvurusu', null, null, soon(8))));
    if (S.me.role === 'owner') {
      page.append(el('div', { class: 'list-title' }, 'Kurucu'),
        el('div', { class: 'list glass' },
          settingsItem('sliders', 'Yapılandırma paneli', '8 bayrak + 3 parametre', configSheet),
          settingsItem('shield', 'Rozet yönetimi', 'Kimlik · Tanınmış Kişi · AI Creator · Resmî Ekip', badgeAdminSheet),
          settingsItem('user', 'Doğrulama başvuruları', null, verifAdminSheet),
          settingsItem('star', 'Premium ver / kaldır', null, premiumAdminSheet),
          settingsItem('chart', 'İstatistikler', null, statsSheet),
          settingsItem('log', 'Denetim kaydı (audit log)', null, auditSheet)));
    }
    page.append(el('div', { class: 'list-title' }, 'Hakkında'),
      el('div', { class: 'list glass' }, settingsItem('info', 'Periverse ' + S.config.app.version, 'Your World. Your Universe.'),
        settingsItem('out', 'Çıkış yap', '@' + S.me.username, () => logout())));
  }
  function passwordSheet() {
    sheet((sh, close) => {
      const cur = el('input', { class: 'field', type: 'password', placeholder: 'Mevcut parola', autocomplete: 'current-password' });
      const nw = el('input', { class: 'field', type: 'password', placeholder: 'Yeni parola (en az 8)', autocomplete: 'new-password', style: { marginTop: '8px' } });
      const err = el('div', { class: 'err' });
      const b = el('button', { class: 'btn btn-primary btn-block' }, 'Güncelle');
      b.onclick = async () => { try { await api('PUT', '/api/me/password', { current: cur.value, password: nw.value }); close(); toast('Parola güncellendi.'); } catch (e) { err.textContent = e.message; } };
      sh.append(el('h2', null, 'Parolayı değiştir'), cur, nw, err, b);
    });
  }
  function premiumSheet() {
    sheet(async (sh) => {
      sh.append(el('h2', null, 'Periverse Premium'), el('div', { class: 'spinner' }));
      try {
        const r = await api('GET', '/api/premium');
        sh.lastChild.remove();
        sh.append(el('p', { class: 'muted', style: { textAlign: 'center' } }, 'Premium bir rozet değildir; hesabına tanımlanan ayrıcalıklardır.'),
          el('div', { class: 'notice' }, r.active ? `Premium aktif · ${new Date(r.until).toLocaleDateString('tr-TR')} tarihine kadar` : 'Premium aktif değil.'),
          el('div', { class: 'list glass', style: { margin: '0 0 12px' } }, r.entitlements.map((e) => settingsItem('star', e.label))),
          el('button', { class: 'btn btn-block', disabled: true }, 'Satın al ', el('span', { class: 'soon-tag' }, 'Yakında (Faz 7)')));
      } catch (e) { sh.lastChild.replaceWith(el('div', { class: 'err' }, e.message)); }
    });
  }
  function verificationSheet() {
    sheet(async (sh, close) => {
      sh.append(el('h2', null, 'Doğrulama başvurusu'));
      const hist = el('div');
      const defs = S.config.badges;
      let badge = 'identity';
      const seg = el('div', { class: 'seg' });
      const rs = () => { clear(seg); ['identity', 'notable', 'ai_creator'].forEach((k) => seg.append(el('button', { class: badge === k ? 'on' : '', onclick: () => { badge = k; rs(); } }, defs[k].label))); };
      rs();
      const fn = el('input', { class: 'field', placeholder: 'Ad soyad / marka adı', maxlength: '80' });
      const rs2 = el('textarea', { class: 'field', placeholder: 'Neden bu rozeti istiyorsun? Bağlantılar ekleyebilirsin.', maxlength: '1000' });
      const err = el('div', { class: 'err' });
      const b = el('button', { class: 'btn btn-primary btn-block' }, 'Başvur');
      b.onclick = async () => { err.textContent = ''; try { await api('POST', '/api/verification', { badge, fullName: fn.value, reason: rs2.value }); close(); toast('Başvurun alındı. İncelendikten sonra sonuçlanacak.'); } catch (e) { err.textContent = e.message; } };
      sh.append(hist, el('label', { class: 'lbl' }, 'Rozet'), seg, el('label', { class: 'lbl' }, 'Ad'), fn, el('label', { class: 'lbl' }, 'Açıklama'), rs2, err, b);
      try {
        const r = await api('GET', '/api/verification');
        const st = { pending: 'Beklemede', approved: 'Onaylandı', rejected: 'Reddedildi' };
        r.requests.forEach((q) => hist.append(el('div', { class: 'notice' }, `${defs[q.badge].label}: ${st[q.status]} · ${new Date(q.createdAt).toLocaleDateString('tr-TR')}`)));
      } catch {}
    });
  }
  const FLAG_INFO = {
    module_vertical_video: ['Dikey video (Seyret)', 3], module_text_stream: ['Metin akışı', 4], module_horizontal_video: ['Yatay video', 5],
    module_messages: ['Mesajlar ve notlar', 2], feature_badges: ['Rozetler', 0], feature_verification: ['Doğrulama başvurusu', 8],
    feature_premium: ['Premium', 7], feature_username_change: ['Kullanıcı adı değiştirme', 6],
  };
  function configSheet() {
    sheet(async (sh, close) => {
      sh.append(el('h2', null, 'Yapılandırma paneli'), el('div', { class: 'spinner' }));
      let cfg;
      try { cfg = await api('GET', '/api/config'); } catch (e) { sh.lastChild.replaceWith(el('div', { class: 'err' }, e.message)); return; }
      sh.lastChild.remove();
      const flags = { ...cfg.raw.flags }; const params = Object.fromEntries(Object.entries(cfg.raw.params).map(([k, v]) => [k, v.value]));
      const counts = cfg.raw.counts;
      sh.append(el('p', { class: 'muted small', style: { textAlign: 'center', marginTop: '-6px' } }, 'Sıra: owner_only → public → off. Herkese açmak eşik kontrolüne tabidir.'));
      const fl = el('div', { class: 'list glass', style: { margin: '0 0 12px' } });
      const lbl = { owner_only: 'Sadece ben', public: 'Herkes', off: 'Kapalı' };
      for (const k of Object.keys(FLAG_INFO)) {
        const seg = el('div', { class: 'seg' });
        const r = () => { clear(seg); ['owner_only', 'public', 'off'].forEach((v) => seg.append(el('button', { class: flags[k] === v ? 'on' : '', onclick: () => { flags[k] = v; r(); } }, lbl[v]))); };
        r();
        let hint = null;
        if (k === 'module_text_stream') hint = `Metin gönderisi: ${counts.text}/${params.text_public_threshold}`;
        if (k === 'module_horizontal_video') hint = `Yatay video: ${counts.horizontalVideo}/${params.video_public_threshold}`;
        if (k === 'module_vertical_video') hint = `Dikey video: ${counts.verticalVideo}`;
        fl.append(el('div', { class: 'flag-row' }, el('div', { class: 'k' }, FLAG_INFO[k][0], el('code', null, k + (hint ? ' · ' + hint : ''))), seg));
      }
      const pl = el('div', { class: 'list glass', style: { margin: '0 0 12px' } });
      for (const [k, d] of Object.entries(cfg.raw.params)) {
        const val = el('b', null, params[k]);
        pl.append(el('div', { class: 'flag-row row between' }, el('div', { class: 'k', style: { margin: 0 } }, d.label, el('code', null, `${k} · ${d.min}–${d.max}`)),
          el('div', { class: 'stepper' }, el('button', { onclick: () => { params[k] = Math.max(d.min, params[k] - 1); val.textContent = params[k]; } }, '−'), val, el('button', { onclick: () => { params[k] = Math.min(d.max, params[k] + 1); val.textContent = params[k]; } }, '+'))));
      }
      const err = el('div', { class: 'err' });
      const save = el('button', { class: 'btn btn-primary btn-block' }, 'Kaydet');
      save.onclick = async () => {
        err.textContent = ''; save.disabled = true;
        try { await api('POST', '/api/admin/config', { flags, params }); S.config = await api('GET', '/api/config'); close(); toast('Yapılandırma kaydedildi.'); route(); }
        catch (e) { err.textContent = e.message; save.disabled = false; }
      };
      sh.append(el('div', { class: 'list-title', style: { margin: '6px 4px 8px' } }, 'Bayraklar'), fl, el('div', { class: 'list-title', style: { margin: '6px 4px 8px' } }, 'Parametreler'), pl, err, save);
    });
  }
  function badgeAdminSheet() {
    sheet((sh) => {
      const defs = S.config.badges;
      sh.append(el('h2', null, 'Rozet yönetimi'));
      if (!flag('feature_badges')) sh.append(el('div', { class: 'notice' }, 'Not: Rozet gösterimi şu an kapalı/yalnızca kurucuya açık. Verilen rozetler bayrak açılınca herkese görünür.'));
      const un = el('input', { class: 'field', placeholder: 'kullanıcı adı', autocapitalize: 'off' });
      let badge = 'identity';
      const grid = el('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '10px' } });
      const rg = () => { clear(grid); Object.entries(defs).forEach(([k, d]) => grid.append(el('button', { class: 'btn' + (badge === k ? '' : ''), style: { borderColor: badge === k ? d.color : null, borderWidth: badge === k ? '2px' : null }, onclick: () => { badge = k; rg(); } }, el('span', { html: badgeSvg(d.color), style: { display: 'inline-grid' } }), d.label))); };
      rg();
      const out = el('div', { class: 'err', style: { color: 'var(--muted)' } });
      const act = (action) => async () => { try { const r = await api('POST', '/api/admin/badges', { username: un.value.trim(), badge, action }); out.textContent = `@${un.value.trim()} rozetleri: ${r.badges.map((b) => defs[b].label).join(', ') || 'yok'}`; } catch (e) { out.textContent = e.message; } };
      sh.append(un, grid, el('div', { class: 'row', style: { marginTop: '12px' } }, el('button', { class: 'btn btn-primary', style: { flex: 1 }, onclick: act('grant') }, 'Ver'), el('button', { class: 'btn btn-danger', style: { flex: 1 }, onclick: act('revoke') }, 'Geri al')), out);
    });
  }
  function verifAdminSheet() {
    sheet(async (sh) => {
      sh.append(el('h2', null, 'Doğrulama başvuruları'));
      const box = el('div', null, el('div', { class: 'spinner' })); sh.append(box);
      const load = async () => {
        try {
          const r = await api('GET', '/api/admin/verifications'); clear(box);
          if (!r.requests.length) box.append(el('div', { class: 'empty', style: { padding: '30px' } }, 'Başvuru yok.'));
          const st = { pending: 'Beklemede', approved: 'Onaylandı', rejected: 'Reddedildi' };
          r.requests.forEach((q) => {
            const row = el('div', { class: 'notice' }, el('div', { class: 'row' }, avatar(q.user, 32), el('div', { class: 'grow', style: { flex: 1 } }, el('b', null, '@' + q.user.username), ' → ', S.config.badges[q.badge].label, el('div', { class: 'muted small' }, q.fullName + ' · ' + st[q.status]))),
              q.reason ? el('div', { class: 'small', style: { margin: '8px 0', whiteSpace: 'pre-wrap' } }, q.reason) : null);
            if (q.status === 'pending') row.append(el('div', { class: 'row', style: { marginTop: '8px' } },
              el('button', { class: 'btn btn-primary btn-sm', onclick: async () => { try { await api('POST', `/api/admin/verifications/${q.id}`, { decision: 'approve' }); load(); } catch (e) { toastErr(e); } } }, 'Onayla'),
              el('button', { class: 'btn btn-sm btn-danger', onclick: async () => { try { await api('POST', `/api/admin/verifications/${q.id}`, { decision: 'reject' }); load(); } catch (e) { toastErr(e); } } }, 'Reddet')));
            box.append(row);
          });
        } catch (e) { clear(box).append(el('div', { class: 'err' }, e.message)); }
      };
      load();
    });
  }
  function premiumAdminSheet() {
    sheet((sh) => {
      const un = el('input', { class: 'field', placeholder: 'kullanıcı adı', autocapitalize: 'off' });
      const days = el('input', { class: 'field', type: 'number', min: '0', max: '3650', value: '30', style: { marginTop: '8px' } });
      const out = el('div', { class: 'err', style: { color: 'var(--muted)' } });
      sh.append(el('h2', null, 'Premium ver / kaldır'), el('p', { class: 'muted small', style: { textAlign: 'center' } }, 'Premium rozet değildir; süreli ayrıcalıktır. 0 gün = kaldır.'), un, days,
        el('button', { class: 'btn btn-primary btn-block', style: { marginTop: '10px' }, onclick: async () => { try { const r = await api('POST', '/api/admin/premium', { username: un.value.trim(), days: Number(days.value) }); out.textContent = r.premiumUntil ? `Bitiş: ${new Date(r.premiumUntil).toLocaleDateString('tr-TR')}` : 'Premium kaldırıldı.'; } catch (e) { out.textContent = e.message; } } }, 'Uygula'), out);
    });
  }
  function statsSheet() {
    sheet(async (sh) => {
      sh.append(el('h2', null, 'İstatistikler'), el('div', { class: 'spinner' }));
      try {
        const s = await api('GET', '/api/admin/stats'); sh.lastChild.remove();
        const it = [['Kullanıcı', s.users], ['Test hesabı', s.testUsers], ['Gönderi', s.posts], ['Silinmiş', s.deletedPosts], ['Yorum', s.comments], ['Beğeni', s.likes], ['Mesaj', s.messages], ['Aktif hikâye', s.stories], ['Bekleyen doğrulama', s.pendingVerifications], ['Metin', s.counts.text], ['Dikey video', s.counts.verticalVideo], ['Yatay video', s.counts.horizontalVideo]];
        sh.append(el('div', { class: 'stat-grid' }, it.map(([l, v]) => el('div', null, el('b', null, v), el('span', null, l)))));
      } catch (e) { sh.lastChild.replaceWith(el('div', { class: 'err' }, e.message)); }
    });
  }
  function auditSheet() {
    sheet(async (sh) => {
      sh.classList.add('full');
      sh.append(el('h2', null, 'Denetim kaydı'));
      const box = el('div', { style: { flex: 1, overflowY: 'auto' } }, el('div', { class: 'spinner' })); sh.append(box);
      try {
        const r = await api('GET', '/api/admin/audit?n=200'); clear(box);
        r.entries.forEach((a) => box.append(el('div', { class: 'audit' }, `${new Date(a.createdAt).toLocaleString('tr-TR')} · ${a.actor || 'sistem'} · ${a.action}${a.targetType ? ' · ' + a.targetType + '#' + (a.targetId || '') : ''}${a.meta ? ' · ' + JSON.stringify(a.meta) : ''}`)));
      } catch (e) { clear(box).append(el('div', { class: 'err' }, e.message)); }
    });
  }

  // ---------- Mesajlar ----------
  async function pageMessages() {
    const page = el('main', { class: 'page' });
    const newBtn = el('button', { class: 'icon-btn', 'aria-label': 'Yeni mesaj', html: I.edit, onclick: newMessageSheet });
    mount('home', backBar(S.me.username, flag('module_messages') ? newBtn : null), page);
    if (!flag('module_messages')) { page.append(soonPage('dm', 'Mesajlar', 'Direkt mesajlar ve notlar hazırlanıyor. Açıldığında burada sohbet edebileceksin.', 2)); return; }
    const notes = el('div', { class: 'notes' }); const threads = el('div');
    page.append(notes, el('div', { class: 'list-title', style: { margin: '4px 16px 6px' } }, 'Mesajlar'), threads);
    const loadNotes = async () => {
      try {
        const r = await api('GET', '/api/notes'); clear(notes);
        const mine = r.notes.find((n) => n.mine);
        notes.append(el('button', { class: 'note', onclick: noteSheet }, el('div', { class: 'bubble', style: { color: mine ? null : 'var(--muted)' } }, mine ? mine.text : 'Not bırak…'), avatar(S.me, 60), el('span', { class: 'name' }, 'Notun')));
        r.notes.filter((n) => !n.mine).forEach((n) => notes.append(el('button', { class: 'note', onclick: () => { location.hash = '#/messages/' + n.user.id; } }, el('div', { class: 'bubble' }, n.text), avatar(n.user, 60), el('span', { class: 'name' }, n.user.username))));
      } catch {}
    };
    const noteSheet = () => sheet((sh, close) => {
      const inp = el('input', { class: 'field', maxlength: '60', placeholder: 'Ne düşünüyorsun? (60 karakter, 24 saat)' });
      sh.append(el('h2', null, 'Not'), inp, el('div', { class: 'row', style: { marginTop: '10px' } },
        el('button', { class: 'btn', style: { flex: 1 }, onclick: async () => { await api('POST', '/api/notes', { text: '' }).catch(toastErr); close(); loadNotes(); } }, 'Notu kaldır'),
        el('button', { class: 'btn btn-primary', style: { flex: 1 }, onclick: async () => { try { await api('POST', '/api/notes', { text: inp.value }); close(); loadNotes(); } catch (e) { toastErr(e); } } }, 'Paylaş')));
    });
    try {
      const r = await api('GET', '/api/messages/threads');
      if (!r.threads.length) threads.append(emptyState('dm', 'Henüz mesaj yok', 'Bir profilden "Mesaj" diyerek veya sağ üstten yeni sohbet başlat.'));
      r.threads.forEach((t) => threads.append(el('a', { class: 'user-row thread', href: '#/messages/' + t.user.id }, avatar(t.user, 52),
        el('div', { style: { minWidth: 0, flex: 1 } }, nameLine(t.user, { link: false }), el('div', { class: 'last' + (t.unread ? ' unread' : '') }, (t.last.mine ? 'Sen: ' : '') + t.last.body + ' · ' + timeAgo(t.last.createdAt))),
        t.unread ? el('span', { class: 'badge-more' }, t.unread) : null)));
    } catch (e) { threads.append(emptyState('info', 'Yüklenemedi', e.message)); }
    loadNotes();
  }
  function newMessageSheet() {
    sheet((sh, close) => {
      const inp = el('input', { class: 'field', placeholder: 'Kişi ara…', autocapitalize: 'off' });
      const box = el('div');
      let tmr;
      inp.oninput = () => { clearTimeout(tmr); tmr = setTimeout(async () => {
        const q = inp.value.trim(); clear(box); if (!q) return;
        try { const r = await api('GET', '/api/explore?q=' + encodeURIComponent(q)); r.users.filter((u) => u.id !== S.me.id).forEach((u) => box.append(el('a', { class: 'user-row', href: '#/messages/' + u.id, onclick: close }, avatar(u, 40), el('div', null, nameLine(u, { link: false }), el('div', { class: 'sub' }, u.displayName))))); } catch {}
      }, 250); };
      sh.append(el('h2', null, 'Yeni mesaj'), inp, box);
      setTimeout(() => inp.focus(), 200);
    });
  }
  async function pageChat(userId) {
    pageCleanup.forEach((f) => f()); pageCleanup = [];
    if (!flag('module_messages')) { location.hash = '#/messages'; return; }
    const msgs = el('div', { class: 'chat-msgs' }, el('div', { class: 'spinner' }));
    const inp = el('input', { class: 'field', placeholder: 'Mesaj…', maxlength: '2000' });
    const send = el('button', { class: 'btn btn-primary' }, 'Gönder');
    const form = el('form', { class: 'chat-input' }, inp, send);
    const titleEl = el('div', { class: 'row' });
    const chat = el('div', { class: 'chat page', style: { padding: 0, maxWidth: '600px' } }, backBar(''), msgs, form);
    chat.firstChild.querySelector('h1').replaceWith(titleEl);
    clear($app).append(chat);
    let lastSig = '';
    const render = (r) => {
      const sig = r.messages.map((m) => m.id).join(',');
      if (sig === lastSig) return; lastSig = sig;
      clear(titleEl).append(el('a', { class: 'row', href: '#/u/' + encodeURIComponent(r.user.username) }, avatar(r.user, 30), nameLine(r.user, { link: false })));
      const atBottom = msgs.scrollTop + msgs.clientHeight > msgs.scrollHeight - 80;
      clear(msgs);
      if (!r.messages.length) msgs.append(el('div', { class: 'empty' }, avatar(r.user, 80), el('h3', null, r.user.displayName), 'Sohbeti başlatmak için bir mesaj yaz.'));
      let prevT = 0;
      for (const m of r.messages) {
        if (m.createdAt - prevT > 30 * 60000) msgs.append(el('div', { class: 'msg-time' }, new Date(m.createdAt).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })));
        prevT = m.createdAt;
        msgs.append(el('div', { class: 'msg ' + (m.mine ? 'mine' : 'theirs') }, m.body));
      }
      const last = r.messages[r.messages.length - 1];
      if (last && last.mine && last.readAt) msgs.append(el('div', { class: 'muted small', style: { alignSelf: 'flex-end' } }, 'Görüldü'));
      if (atBottom || !msgs.dataset.init) { msgs.scrollTop = msgs.scrollHeight; msgs.dataset.init = '1'; }
    };
    const load = async () => { try { render(await api('GET', `/api/messages/${userId}`)); } catch (e) { if (!lastSig) clear(msgs).append(emptyState('info', 'Sohbet açılamadı', e.message)); } };
    form.addEventListener('submit', async (e) => {
      e.preventDefault(); const body = inp.value.trim(); if (!body) return;
      send.disabled = true;
      try { await api('POST', `/api/messages/${userId}`, { body }); inp.value = ''; await load(); msgs.scrollTop = msgs.scrollHeight; } catch (err) { toastErr(err); } finally { send.disabled = false; inp.focus(); }
    });
    await load();
    const iv = setInterval(() => { if (!document.hidden) load(); }, 4000);
    pageCleanup.push(() => clearInterval(iv));
  }

  async function pageSinglePost(id) {
    const page = el('main', { class: 'page', style: { paddingTop: '12px' } }, el('div', { class: 'spinner' }));
    mount('home', backBar('Gönderi'), page);
    try { const r = await api('GET', '/api/posts/' + id); clear(page).append(postCard(r.post, { onRemoved: () => { location.hash = '#/'; } })); }
    catch (e) { clear(page).append(emptyState('info', 'Gönderi bulunamadı', e.message)); }
  }

  // ---------- Giriş ----------
  async function pageAuth() {
    pageCleanup.forEach((f) => f()); pageCleanup = [];
    let mode = 'login', setup = false;
    try { setup = (await api('GET', '/api/health')).setupRequired; } catch {}
    if (setup) mode = 'register';
    const card = el('div', { class: 'auth-card glass' });
    const render = () => {
      clear(card);
      const un = el('input', { class: 'field', placeholder: 'Kullanıcı adı', autocapitalize: 'off', autocomplete: 'username', required: true, value: setup ? 'periverse' : '' });
      const pw = el('input', { class: 'field', type: 'password', placeholder: 'Parola' + (mode === 'register' ? ' (en az 8 karakter)' : ''), autocomplete: mode === 'login' ? 'current-password' : 'new-password', required: true });
      const dn = el('input', { class: 'field', placeholder: 'Ad (isteğe bağlı)', maxlength: '40' });
      const err = el('div', { class: 'err' });
      const btn = el('button', { class: 'btn btn-primary btn-block', type: 'submit', style: { marginTop: '6px', padding: '13px' } }, mode === 'login' ? 'Giriş yap' : (setup ? 'Kurucu hesabını oluştur' : 'Kayıt ol'));
      const form = el('form', null, setup ? el('div', { class: 'notice' }, 'İlk kurulum: Bu hesap kurucu (owner) olur ve kullanıcı adı "periverse" olmalıdır.') : null, un, mode === 'register' ? dn : null, pw, btn, err);
      form.addEventListener('submit', async (e) => {
        e.preventDefault(); btn.disabled = true; err.textContent = '';
        try {
          const r = await api('POST', mode === 'login' ? '/api/auth/login' : '/api/auth/register', { username: un.value.trim(), password: pw.value, displayName: dn.value });
          S.token = r.token; localStorage.setItem('pv_token', r.token); S.me = r.user;
          await boot();
        } catch (ex) { err.textContent = ex.message; btn.disabled = false; }
      });
      card.append(el('div', { class: 'logo' }, el('span', { html: I.logo, style: { display: 'inline-grid' } }), 'Periverse'), el('div', { class: 'tagline' }, 'Your World. Your Universe.'), form,
        setup ? null : el('div', { class: 'auth-switch' }, mode === 'login' ? 'Hesabın yok mu? ' : 'Zaten hesabın var mı? ', el('button', { type: 'button', onclick: () => { mode = mode === 'login' ? 'register' : 'login'; render(); } }, mode === 'login' ? 'Kayıt ol' : 'Giriş yap')));
    };
    render();
    clear($app).append(el('div', { class: 'auth' }, card));
  }
  function logout(expired) {
    S.token = ''; S.me = null; localStorage.removeItem('pv_token');
    clear($sheets);
    if (expired) toast('Oturum süresi doldu. Lütfen tekrar giriş yapın.');
    location.hash = '#/';
    pageAuth();
  }

  // ---------- yönlendirme ----------
  async function route() {
    if (!S.me) return pageAuth();
    clear($sheets);
    const h = location.hash.replace(/^#/, '') || '/';
    const parts = h.split('/').filter(Boolean);
    if (!parts.length) return pageHome();
    switch (parts[0]) {
      case 'explore': return pageExplore();
      case 'watch': return pageWatch();
      case 'messages': return parts[1] ? pageChat(Number(parts[1])) : pageMessages();
      case 'u': return pageProfile(decodeURIComponent(parts[1] || S.me.username));
      case 'p': return pageSinglePost(Number(parts[1]));
      case 'settings': return pageSettings();
      case 'edit-profile': return pageEditProfile();
      default: return pageHome();
    }
  }
  async function refreshUnread() {
    if (!S.me || !flag('module_messages')) { S.unread = 0; return; }
    try { const r = await api('GET', '/api/messages/threads'); S.unread = r.threads.reduce((s, t) => s + t.unread, 0); } catch {}
  }
  async function boot() {
    try {
      S.config = await api('GET', '/api/config');
      if (S.token) {
        const r = await api('GET', '/api/me'); S.me = r.user;
        if (S.me.theme && !localStorage.getItem('pv_theme_local')) applyTheme(S.me.theme);
      }
    } catch (e) {
      if (!S.me) { if (e.status === 0) { clear($app).append(el('div', { class: 'auth' }, el('div', { class: 'auth-card glass' }, el('div', { class: 'logo' }, 'Periverse'), el('p', { class: 'muted' }, e.message), el('button', { class: 'btn btn-primary', onclick: boot }, 'Tekrar dene')))); return; } }
    }
    await refreshUnread();
    route();
  }
  window.addEventListener('hashchange', route);
  setInterval(async () => { const before = S.unread; await refreshUnread(); if (before !== S.unread) document.querySelectorAll('a[href="#/messages"]').forEach((a) => { const d = a.querySelector('.dot'); if (d) d.remove(); if (S.unread) a.append(el('span', { class: 'dot' }, S.unread > 9 ? '9+' : S.unread)); }); }, 30000);
  boot();
})();
