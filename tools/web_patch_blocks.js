//@@ICONS
    repost: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12"/><path d="M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/></svg>',
    bookmark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 3h12v18l-6-4.5L6 21z"/></svg>',
    bookmarkFill: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 3h12v18l-6-4.5L6 21z"/></svg>',
    menu2: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 9h16M8 15h12"/></svg>',
    burger: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    chevDown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/></svg>',
    plusThin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 4v16M4 12h16"/></svg>',
    filter: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>',
//@@ACTIONS
  async function toggleApi(p, key, countKey, url, onUpd) {
    const was = !!p[key];
    p[key] = !was; if (countKey) p[countKey] = Math.max(0, (p[countKey] || 0) + (was ? -1 : 1)); onUpd();
    try {
      const r = await api(was ? 'DELETE' : 'POST', url);
      if (r.likeCount !== undefined) p.likeCount = r.likeCount;
      if (countKey && r.count !== undefined) p[countKey] = r.count;
      onUpd();
    } catch (e) { p[key] = was; if (countKey) p[countKey] = Math.max(0, (p[countKey] || 0) + (was ? 1 : -1)); onUpd(); toastErr(e); }
  }
  const likeToggle = (p, onUpd) => toggleApi(p, 'liked', 'likeCount', `/api/posts/${p.id}/like`, onUpd);
  const repostToggle = (p, onUpd) => {
    if (p.mine) { toast('Kendi gönderini yeniden paylaşamazsın.'); return; }
    toggleApi(p, 'reposted', 'repostCount', `/api/posts/${p.id}/repost`, () => { onUpd(); }).then(() => { if (p.reposted) toast('Profilinde yeniden paylaşıldı.'); });
  };
  const saveToggle = (p, onUpd) => toggleApi(p, 'saved', null, `/api/posts/${p.id}/save`, onUpd).then(() => toast(p.saved ? 'Kaydedildi.' : 'Kaydedilenlerden çıkarıldı.'));
  function actBtn(icon, label) {
    return el('button', { class: 'act', 'aria-label': label }, el('span', { class: 'ai', html: I[icon] }), el('span', { class: 'ac' }));
  }
  function setAct(b, n, on, iconOn, iconOff) {
    if (iconOn) b.firstChild.innerHTML = I[on ? iconOn : iconOff];
    b.classList.toggle('on', !!on);
    b.lastChild.textContent = n ? fmtNum(n) : '';
  }
  async function sharePost(p) {
    const url = `${location.origin}/#/p/${p.id}`;
    try {
      if (navigator.share) await navigator.share({ title: 'Periverse', text: p.caption || p.title || p.text || '', url });
      else { await navigator.clipboard.writeText(url); toast('Bağlantı kopyalandı.'); }
    } catch {}
  }
  function captionEl(p, limit = 110) {
    const text = p.caption || '';
    if (!text) return null;
    const box = el('div', { class: 'cap' }, el('b', null, p.author.username), ' ');
    if (text.length <= limit) { box.append(text); return box; }
    const more = el('button', { class: 'link-btn inline' }, 'devamı');
    box.append(text.slice(0, limit).trimEnd() + '… ', more);
    more.onclick = () => { clear(box).append(el('b', null, p.author.username), ' ', text); };
    return box;
  }
  function likesLineEl(p) {
    const n = p.likeCount || 0;
    if (!n) return null;
    if (p.likedBy) return el('div', { class: 'likes' }, el('b', null, p.likedBy), n > 1 ? ' ve diğer kişiler beğendi' : ' beğendi');
    return el('div', { class: 'likes' }, p.liked ? 'Beğendin' : `${fmtNum(n)} beğenme`);
  }

  function postCard(p, { onRemoved } = {}) {
    const card = el('article', { class: 'post' });
    const head = el('div', { class: 'post-head' },
      el('a', { href: '#/u/' + encodeURIComponent(p.author.username) }, avatar(p.author, 40)),
      el('div', { class: 'meta' }, nameLine(p.author), el('div', { class: 't' }, timeAgoLong(p.createdAt) + (p.updatedAt ? ' · düzenlendi' : ''))),
      el('button', { class: 'icon-btn', 'aria-label': 'Seçenekler', html: I.menu2, onclick: () => postMenu(p, card, { onRemoved, onUpd: () => upd() }) }));
    card.append(head);
    if (p.kind === 'photo') {
      const img = el('img', { src: p.mediaUrl, alt: p.caption || 'Fotoğraf', loading: 'lazy' });
      img.addEventListener('dblclick', () => { if (!p.liked) likeToggle(p, upd); });
      card.append(el('div', { class: 'post-media' }, img));
    } else if (p.kind === 'video') {
      const v = el('video', { src: p.mediaUrl, poster: p.thumbUrl || null, playsinline: true, loop: true, muted: true, preload: 'metadata' });
      v.muted = true;
      const mb = el('button', { class: 'mute-btn', 'aria-label': 'Ses', html: S.muted ? I.volOff : I.volOn });
      mb.onclick = (e) => { e.stopPropagation(); S.muted = !S.muted; v.muted = S.muted; mb.innerHTML = S.muted ? I.volOff : I.volOn; };
      v.addEventListener('click', () => (v.paused ? v.play() : v.pause()));
      v.addEventListener('play', () => { if (!v.dataset.viewed) { v.dataset.viewed = '1'; api('POST', `/api/posts/${p.id}/view`).catch(() => {}); } }, { once: true });
      vidObserver.observe(v);
      card.append(el('div', { class: 'post-media ' + (p.orientation || 'vertical') }, v, mb));
    } else {
      card.append(el('div', { class: 'post-text' }, p.text));
    }
    const likeB = actBtn('heart', 'Beğen'), comB = actBtn('comment', 'Yorumlar'), repB = actBtn('repost', 'Yeniden paylaş'), shB = actBtn('share', 'Paylaş'), saveB = actBtn('bookmark', 'Kaydet');
    saveB.classList.add('save');
    likeB.onclick = () => likeToggle(p, upd);
    comB.onclick = () => commentsSheet(p, upd);
    repB.onclick = () => repostToggle(p, upd);
    shB.onclick = () => sharePost(p);
    saveB.onclick = () => saveToggle(p, upd);
    const body = el('div', { class: 'post-body' });
    function upd() {
      likeB.classList.toggle('liked', !!p.liked);
      setAct(likeB, p.likeCount, p.liked);
      setAct(comB, p.commentCount);
      setAct(repB, p.repostCount, p.reposted);
      setAct(shB, 0);
      setAct(saveB, 0, p.saved, 'bookmarkFill', 'bookmark');
      clear(body);
      const ll = likesLineEl(p); if (ll) body.append(ll);
      if (p.title) body.append(el('div', { class: 'title' }, p.title));
      const cap = captionEl(p); if (cap) body.append(cap);
    }
    upd();
    card.append(el('div', { class: 'post-actions' }, likeB, comB, repB, shB, saveB), body);
    return card;
  }

  function postMenu(p, card, { onRemoved, onUpd } = {}) {
    sheet((sh, close) => {
      const item = (label, fn, cls) => el('button', { class: 'menu-item ' + (cls || ''), onclick: () => { close(); fn && fn(); } }, label);
      sh.append(item(p.saved ? 'Kaydedilenlerden çıkar' : 'Kaydet', () => saveToggle(p, onUpd || (() => {}))));
      if (!p.mine) sh.append(item(p.reposted ? 'Yeniden paylaşımı geri al' : 'Yeniden paylaş', () => repostToggle(p, onUpd || (() => {}))));
      sh.append(item('Bağlantıyı paylaş', () => sharePost(p)));
      if (p.mine) sh.append(item('Düzenle', () => editPostSheet(p, card)));
      if (p.mine || (S.me && S.me.role === 'owner')) sh.append(item(p.mine ? 'Sil' : 'Sil (moderasyon)', () => deletePost(p, card, onRemoved), 'btn-danger'));
      sh.append(item('Vazgeç', null, 'muted'));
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
//@@SHELL
  // ---------- kabuk ----------
  function topbar(left, right) { return el('header', { class: 'topbar' }, left, el('div', { class: 'row', style: { gap: '2px' } }, right)); }
  function topbar3(left, center, right) {
    return el('header', { class: 'topbar three' }, el('div', { class: 'tb-l' }, left), el('div', { class: 'tb-c' }, center), el('div', { class: 'tb-r' }, right));
  }
  function logoEl() { return el('a', { href: '#/', class: 'logo' }, el('span', { html: I.logo, style: { display: 'inline-grid' } }), 'Periverse'); }
  function backBar(title, right) {
    return topbar(el('div', { class: 'row', style: { gap: '4px' } }, el('button', { class: 'icon-btn', 'aria-label': 'Geri', html: I.back, onclick: () => (history.length > 1 ? history.back() : (location.hash = '#/')) }), el('h1', null, title)), right || null);
  }
  function tabbar(active) {
    const t = (key, icon, href, label, extra) => {
      const a = el('a', { class: 'tab' + (active === key ? ' active' : ''), href, 'aria-label': label, html: extra ? '' : I[icon] }, extra || null);
      return a;
    };
    const dm = t('messages', 'dm', '#/messages', 'Mesajlar');
    if (S.unread) dm.append(el('span', { class: 'tab-dot' }));
    return el('nav', { class: 'tabbar glass' },
      t('home', 'home', '#/', 'Ana sayfa'), t('watch', 'reels', '#/watch', 'Seyret'), dm, t('explore', 'search', '#/explore', 'Ara'),
      t('profile', 'user', '#/u/' + encodeURIComponent(S.me.username), 'Profil', S.me.avatarUrl ? el('img', { class: 'tab-avatar', src: S.me.avatarUrl, alt: '' }) : el('span', { html: I.user, style: { display: 'inline-grid' } })));
  }
  function mount(active, ...nodes) {
    pageCleanup.forEach((f) => f()); pageCleanup = [];
    clear($app).append(...nodes, tabbar(active));
    window.scrollTo(0, 0);
  }
  function activityButton() {
    const b = el('a', { class: 'icon-btn', href: '#/activity', 'aria-label': 'Bildirimler', html: I.heart });
    if (S.activityNew) b.append(el('span', { class: 'mini-dot' }));
    return b;
  }

  // ---------- sayfalar ----------
  const FEEDS = { default: 'Senin için', following: 'Takip ettiklerin', photos: 'Fotoğraflar', videos: 'Videolar', text: 'Metinler' };
  async function pageHome() {
    const page = el('main', { class: 'page' });
    const feed = el('div');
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
        if (reset && !r.posts.length) feed.append(emptyState('camera', 'Henüz gönderi yok', S.feedFilter === 'following' ? 'Takip ettiğin kişilerin gönderileri burada görünür.' : 'İlk gönderiyi paylaşmak için sol üstteki + butonuna dokun.'));
        r.posts.forEach((p) => feed.append(postCard(p)));
        before = r.nextBefore; end = !before;
      } catch (e) { if (reset) clear(feed).append(emptyState('info', 'Akış yüklenemedi', e.message)); }
      finally { loading = false; }
    };
    const io = new IntersectionObserver((en) => { if (en[0].isIntersecting && !loading && !end) load(false); }, { rootMargin: '600px' });
    io.observe(sentinel); pageCleanup.push(() => io.disconnect());
    const title = el('button', { class: 'feed-title' }, FEEDS[S.feedFilter], el('span', { html: I.chevDown, class: 'chev' }));
    title.onclick = () => sheet((sh, close) => {
      sh.append(el('h2', null, 'Akış'));
      for (const [k, l] of Object.entries(FEEDS)) {
        const locked = k === 'text' && !flag('module_text_stream');
        sh.append(el('button', { class: 'menu-item row between', disabled: locked, style: { textAlign: 'left', opacity: locked ? 0.5 : 1 }, onclick: () => { close(); S.feedFilter = k; title.firstChild.textContent = l; load(true); } },
          el('span', null, l), locked ? el('span', { class: 'soon-tag' }, 'Yakında (Faz 4)') : S.feedFilter === k ? el('span', { html: '✓' }) : null));
      }
    });
    page.append(storiesBar(), feed, sentinel);
    mount('home', topbar3(el('button', { class: 'icon-btn', 'aria-label': 'Oluştur', html: I.plusThin, onclick: createSheet }), title, activityButton()), page);
    load(true);
  }

  async function pageActivity() {
    const page = el('main', { class: 'page' }, el('div', { class: 'spinner' }));
    mount('home', backBar('Bildirimler'), page);
    try {
      const r = await api('GET', '/api/activity');
      clear(page);
      localStorage.setItem('pv_act_seen', String(Date.now())); S.activityNew = 0;
      if (!r.items.length) { page.append(emptyState('heart', 'Henüz bildirim yok', 'Beğeniler, yorumlar, yeniden paylaşımlar ve yeni takipçiler burada görünür.')); return; }
      const label = { like: 'gönderini beğendi.', comment: 'yorum yaptı:', repost: 'gönderini yeniden paylaştı.', follow: 'seni takip etmeye başladı.' };
      for (const a of r.items) {
        const right = a.type === 'follow'
          ? (a.following ? el('span', { class: 'muted small' }, 'Takiptesin') : el('button', { class: 'btn btn-primary btn-sm', onclick: async (e) => { const b = e.currentTarget; b.disabled = true; try { await api('POST', `/api/users/${encodeURIComponent(a.user.username)}/follow`); b.replaceWith(el('span', { class: 'muted small' }, 'Takiptesin')); } catch (err) { toastErr(err); b.disabled = false; } } }, 'Takip et'))
          : a.post ? (a.post.thumbUrl ? el('img', { class: 'act-thumb', src: a.post.thumbUrl, alt: '' }) : el('div', { class: 'act-thumb txt' }, (a.post.text || '').slice(0, 30))) : null;
        const row = el('div', { class: 'act-row', onclick: () => { location.hash = a.post ? '#/p/' + a.post.id : '#/u/' + encodeURIComponent(a.user.username); } },
          avatar(a.user, 44),
          el('div', { class: 'grow' }, el('b', null, a.user.username), ' ', label[a.type], a.body ? ' ' + a.body : '', el('span', { class: 'muted' }, ' ' + timeAgo(a.createdAt))),
          right);
        if (right && right.tagName === 'BUTTON') right.addEventListener('click', (e) => e.stopPropagation());
        page.append(row);
      }
    } catch (e) { clear(page).append(emptyState('info', 'Yüklenemedi', e.message)); }
  }

//@@PAGES
  function gridCell(p, onOpen) {
    const c = el('button', { class: 'cell', onclick: () => onOpen(p), 'aria-label': 'Gönderiyi aç' });
    if (p.kind === 'photo') c.append(el('img', { src: p.mediaUrl, alt: '', loading: 'lazy' }));
    else if (p.kind === 'video') {
      c.append(p.thumbUrl ? el('img', { src: p.thumbUrl, alt: '', loading: 'lazy' }) : el('video', { src: p.mediaUrl + '#t=0.1', muted: true, preload: 'metadata', playsinline: true }));
      c.append(el('span', { class: 'ic', html: I.reels }));
      c.append(el('span', { class: 'views' }, el('span', { html: I.eye, style: { display: 'inline-grid' } }), fmtNum(p.viewCount || 0)));
    } else { c.append(el('div', { class: 'txt' }, p.text.slice(0, 160))); c.append(el('span', { class: 'ic', html: I.text, style: { color: 'var(--muted)', filter: 'none' } })); }
    return c;
  }
  function postSheet(p, onRemoved) {
    sheet((sh, close) => {
      sh.append(el('div', { class: 'sheet-head' }, el('span', { style: { width: '40px' } }), el('h2', null, 'Gönderi'), el('button', { class: 'icon-btn', html: I.close, onclick: close })));
      const card = postCard(p, { onRemoved: (x) => { close(); onRemoved && onRemoved(x); } });
      card.style.margin = '0 -18px';
      sh.append(card);
    }, { onClose: () => sh_pauseAll() });
  }
  const sh_pauseAll = () => document.querySelectorAll('#sheets video').forEach((v) => v.pause());
  function gridSheet(title, url) {
    sheet(async (sh, close) => {
      sh.classList.add('full');
      sh.append(el('div', { class: 'sheet-head' }, el('span', { style: { width: '40px' } }), el('h2', null, title), el('button', { class: 'icon-btn', html: I.close, onclick: close })));
      const box = el('div', { style: { flex: 1, overflowY: 'auto', margin: '0 -18px' } }, el('div', { class: 'spinner' }));
      sh.append(box);
      try {
        const r = await api('GET', url); clear(box);
        if (!r.posts.length) { box.append(emptyState('bookmark', 'Henüz bir şey yok', 'Kaydettiğin gönderiler yalnızca sana görünür.')); return; }
        const g = el('div', { class: 'grid' }); r.posts.forEach((p) => g.append(gridCell(p, (x) => postSheet(x)))); box.append(g);
      } catch (e) { clear(box).append(emptyState('info', 'Yüklenemedi', e.message)); }
    });
  }

  async function pageExplore() {
    const page = el('main', { class: 'page' });
    const input = el('input', { type: 'search', placeholder: 'Ara', 'aria-label': 'Ara' });
    const results = el('div');
    const head = el('header', { class: 'topbar search-top' },
      el('div', { class: 'search', style: { flex: 1 } }, el('span', { html: I.search, style: { display: 'inline-grid' } }), input),
      el('button', { class: 'icon-btn', 'aria-label': 'Kaydedilenler', html: I.bookmark, onclick: () => gridSheet('Kaydedilenler', '/api/me/saved') }));
    page.append(results);
    let tmr;
    const load = async () => {
      const q = input.value.trim();
      clear(results).append(el('div', { class: 'spinner' }));
      try {
        const r = await api('GET', '/api/explore' + (q ? '?q=' + encodeURIComponent(q) : ''));
        clear(results);
        if (q && r.users.length) {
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
    mount('explore', head, page);
    load();
  }

  async function pageWatch() {
    if (!flag('module_vertical_video')) {
      mount('watch', topbar(el('h1', null, 'Seyret'), null), el('main', { class: 'page' }, soonPage('reels', 'Seyret', 'Dikey video akışı henüz açık değil.', 3)));
      return;
    }
    const wrap = el('div', { class: 'watch' });
    const muteBtn = el('button', { class: 'icon-btn', 'aria-label': 'Ses', html: S.muted ? I.volOff : I.volOn });
    const tabFor = el('button', { class: 'wt' + (S.watchFilter !== 'following' ? ' on' : '') }, 'Senin için');
    const tabFr = el('button', { class: 'wt' + (S.watchFilter === 'following' ? ' on' : '') }, 'Arkadaşlar');
    tabFor.onclick = () => { if (S.watchFilter !== 'following') return; S.watchFilter = 'default'; pageWatch(); };
    tabFr.onclick = () => { if (S.watchFilter === 'following') return; S.watchFilter = 'following'; pageWatch(); };
    const top = el('div', { class: 'watch-top' }, el('button', { class: 'icon-btn', 'aria-label': 'Video paylaş', html: I.plusThin, onclick: createSheet }), el('div', { class: 'wtabs' }, tabFor, tabFr), muteBtn);
    muteBtn.onclick = () => { S.muted = !S.muted; muteBtn.innerHTML = S.muted ? I.volOff : I.volOn; wrap.querySelectorAll('video').forEach((v) => { v.muted = S.muted; }); };
    mount('watch', wrap, top);
    document.body.style.overflow = 'hidden';
    pageCleanup.push(() => { document.body.style.overflow = ''; wrap.querySelectorAll('video').forEach((v) => v.pause()); });
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const v = e.target.querySelector('video');
        if (e.isIntersecting && e.intersectionRatio > 0.7) {
          v.muted = S.muted; v.currentTime = 0; v.play().catch(() => {});
          if (!e.target.dataset.viewed) { e.target.dataset.viewed = '1'; api('POST', `/api/posts/${e.target.dataset.id}/view`).catch(() => {}); }
        } else v.pause();
      }
    }, { root: wrap, threshold: [0, 0.7] });
    pageCleanup.push(() => io.disconnect());
    let before = null, loading = false;
    const railBtn = (icon, label) => el('button', { 'aria-label': label }, el('span', { class: 'ri', html: I[icon] }), el('span', { class: 'rc' }));
    const reel = (p) => {
      const v = el('video', { src: p.mediaUrl, poster: p.thumbUrl || null, playsinline: true, loop: true, muted: true, preload: 'metadata' });
      v.muted = true;
      const pausedIc = el('div', { class: 'paused-ic hidden', html: I.play });
      v.addEventListener('click', () => { if (v.paused) { v.play(); pausedIc.classList.add('hidden'); } else { v.pause(); pausedIc.classList.remove('hidden'); } });
      const bar = el('i');
      v.addEventListener('timeupdate', () => { if (v.duration) bar.style.width = (v.currentTime / v.duration) * 100 + '%'; });
      const lb = railBtn('heart', 'Beğen'), cb = railBtn('comment', 'Yorumlar'), rb = railBtn('repost', 'Yeniden paylaş'), shb = railBtn('share', 'Paylaş'), sb = railBtn('bookmark', 'Kaydet');
      const upd = () => {
        lb.classList.toggle('liked', !!p.liked);
        lb.lastChild.textContent = p.likeCount ? fmtNum(p.likeCount) : 'Beğen';
        cb.lastChild.textContent = fmtNum(p.commentCount || 0);
        rb.lastChild.textContent = fmtNum(p.repostCount || 0); rb.classList.toggle('on', !!p.reposted);
        sb.firstChild.innerHTML = I[p.saved ? 'bookmarkFill' : 'bookmark'];
      };
      lb.onclick = () => likeToggle(p, upd); cb.onclick = () => commentsSheet(p, upd); rb.onclick = () => repostToggle(p, upd); shb.onclick = () => sharePost(p); sb.onclick = () => saveToggle(p, upd);
      const menuB = el('button', { 'aria-label': 'Seçenekler' }, el('span', { class: 'ri', html: I.menu2 }));
      upd();
      let followB = null;
      if (!p.mine && !p.followingAuthor) {
        followB = el('button', { class: 'follow-btn' }, 'Takip et');
        followB.onclick = async () => { followB.disabled = true; try { await api('POST', `/api/users/${encodeURIComponent(p.author.username)}/follow`); p.followingAuthor = true; followB.remove(); toast(`@${p.author.username} takip ediliyor.`); } catch (e) { toastErr(e); followB.disabled = false; } };
      }
      const capText = [p.title, p.caption].filter(Boolean).join(' · ');
      const cap = capText ? el('div', { class: 'cap clamp' }, capText) : null;
      const moreB = capText && capText.length > 60 ? el('button', { class: 'more' }, 'Devamını gör') : null;
      if (moreB) moreB.onclick = () => { cap.classList.toggle('clamp'); moreB.textContent = cap.classList.contains('clamp') ? 'Devamını gör' : 'Daha az'; };
      const r = el('section', { class: 'reel', 'data-id': p.id }, v, el('div', { class: 'shade' }), pausedIc,
        el('div', { class: 'rail' }, lb, cb, rb, shb, sb, menuB),
        el('div', { class: 'info' },
          el('div', { class: 'row', style: { gap: '10px' } }, el('a', { href: '#/u/' + encodeURIComponent(p.author.username), class: 'row', style: { gap: '10px' } }, avatar(p.author, 38), el('b', null, p.author.username)), followB),
          cap, moreB),
        el('div', { class: 'reel-progress' }, bar));
      menuB.onclick = () => postMenu(p, r, { onRemoved: () => {}, onUpd: upd });
      io.observe(r);
      return r;
    };
    const load = async () => {
      if (loading) return; loading = true;
      try {
        const q = new URLSearchParams(); if (before) q.set('before', before); if (S.watchFilter === 'following') q.set('filter', 'following');
        const res = await api('GET', '/api/watch?' + q);
        if (!before && !res.posts.length) {
          wrap.append(el('section', { class: 'reel' }, el('div', { style: { color: '#fff', textAlign: 'center', padding: '30px' } }, el('div', { html: I.reels, style: { width: '56px', margin: '0 auto 10px', opacity: 0.7 } }),
            el('h3', null, S.watchFilter === 'following' ? 'Takip ettiklerinden video yok' : 'Henüz dikey video yok'),
            el('p', { style: { opacity: 0.7 } }, S.watchFilter === 'following' ? 'Takip ettiğin kişiler dikey video paylaşınca burada görünür.' : 'İlk dikey videoyu sen paylaş.'),
            el('button', { class: 'btn btn-primary', onclick: createSheet }, 'Video paylaş'))));
          return;
        }
        res.posts.forEach((p) => wrap.append(reel(p)));
        before = res.nextBefore;
      } catch (e) { toastErr(e); } finally { loading = false; }
    };
    wrap.addEventListener('scroll', () => { if (before && wrap.scrollTop + wrap.clientHeight * 2 > wrap.scrollHeight) load(); });
    load();
  }

  async function openUserStory(username) {
    try {
      const r = await api('GET', '/api/stories');
      const idx = r.stories.findIndex((g) => g.user.username.toLowerCase() === username.toLowerCase());
      if (idx >= 0) storyViewer(r.stories, idx, () => route());
    } catch (e) { toastErr(e); }
  }
  function noteSheet(current, onDone) {
    sheet((sh, close) => {
      const inp = el('input', { class: 'field', maxlength: '60', placeholder: 'Ne düşünüyorsun? (60 karakter, 24 saat)', value: current || '' });
      sh.append(el('h2', null, 'Not'), inp, el('div', { class: 'row', style: { marginTop: '10px' } },
        el('button', { class: 'btn', style: { flex: 1 }, onclick: async () => { await api('POST', '/api/notes', { text: '' }).catch(toastErr); close(); onDone && onDone(); } }, 'Notu kaldır'),
        el('button', { class: 'btn btn-primary', style: { flex: 1 }, onclick: async () => { try { await api('POST', '/api/notes', { text: inp.value }); close(); onDone && onDone(); } catch (e) { toastErr(e); } } }, 'Paylaş')));
      setTimeout(() => inp.focus(), 200);
    });
  }
  async function shareProfile(u) {
    const url = `${location.origin}/#/u/${encodeURIComponent(u.username)}`;
    try { if (navigator.share) await navigator.share({ title: `${u.displayName} (@${u.username}) · Periverse`, url }); else { await navigator.clipboard.writeText(url); toast('Profil bağlantısı kopyalandı.'); } } catch {}
  }

  async function pageProfile(username) {
    const page = el('main', { class: 'page' }, el('div', { class: 'spinner' }));
    const isMeRoute = S.me && username.toLowerCase() === S.me.username.toLowerCase();
    const titleEl = el('div', { class: 'feed-title static' }, username);
    const bar = isMeRoute
      ? topbar3(el('button', { class: 'icon-btn', 'aria-label': 'Oluştur', html: I.plusThin, onclick: createSheet }), titleEl, el('a', { class: 'icon-btn', href: '#/settings', 'aria-label': 'Ayarlar', html: I.burger }))
      : backBar(username);
    mount(isMeRoute ? 'profile' : 'explore', bar, page);
    let data;
    try { data = await api('GET', '/api/users/' + encodeURIComponent(username)); }
    catch (e) { clear(page).append(emptyState('user', 'Profil bulunamadı', e.message)); return; }
    const u = data.user;
    if (isMeRoute) titleEl.append(badgesEl(u) || '');
    const followersB = el('b', null, fmtNum(data.stats.followers));
    const av = el('div', { class: 'prof-av' + (data.hasStory ? ' has-story' : '') }, avatar(u, 92));
    av.onclick = () => { if (data.hasStory) openUserStory(u.username); else if (data.isMe) storyCreateSheet(() => route()); };
    if (data.isMe) av.append(el('span', { class: 'av-plus', role: 'button', 'aria-label': 'Hikâye ekle', onclick: (e) => { e.stopPropagation(); storyCreateSheet(() => route()); } }, '+'));
    if (data.note || (data.isMe && flag('module_messages'))) {
      const nb = el('button', { class: 'prof-note' + (data.note ? '' : ' empty') }, data.note || 'Not bırak…');
      if (data.isMe) nb.onclick = (e) => { e.stopPropagation(); noteSheet(data.note, () => route()); };
      av.append(nb);
    }
    const head = el('div', { class: 'prof-head' },
      el('div', { class: 'prof-top' }, av,
        el('div', { class: 'prof-right' },
          el('div', { class: 'prof-name' }, u.displayName, badgesEl(u), u.pronouns ? el('span', { class: 'muted pron' }, u.pronouns) : null, data.isMe && S.me.premium ? el('span', { class: 'prem-tag' }, 'Premium') : null),
          el('div', { class: 'prof-stats' },
            el('button', null, el('b', null, fmtNum(data.stats.posts)), el('span', null, 'gönderi')),
            el('button', { onclick: () => userListSheet(u.username, 'followers', 'Takipçiler') }, followersB, el('span', null, 'takipçi')),
            el('button', { onclick: () => userListSheet(u.username, 'following', 'Takip edilenler') }, el('b', null, fmtNum(data.stats.following)), el('span', null, data.isMe ? 'takip ettiklerin' : 'takip'))))),
      u.bio ? el('div', { class: 'prof-bio' }, u.bio) : null,
      u.website ? el('a', { class: 'prof-link', href: u.website, target: '_blank', rel: 'noopener nofollow' }, el('span', { html: I.link, style: { display: 'inline-grid' } }), u.website.replace(/^https?:\/\//, '').slice(0, 40)) : null);
    const btns = el('div', { class: 'prof-btns' });
    if (data.isMe) btns.append(el('a', { class: 'btn', href: '#/edit-profile' }, 'Profili düzenle'), el('button', { class: 'btn', onclick: () => shareProfile(u) }, 'Profili paylaş'));
    else if (S.me) {
      let following = data.following;
      const fb = el('button', { class: following ? 'btn' : 'btn btn-primary' }, following ? 'Takiptesin' : (data.followsYou ? 'Sen de takip et' : 'Takip et'));
      fb.onclick = async () => {
        fb.disabled = true;
        try { const r = await api(following ? 'DELETE' : 'POST', `/api/users/${encodeURIComponent(u.username)}/follow`); following = r.following; followersB.textContent = fmtNum(r.followers); fb.className = following ? 'btn' : 'btn btn-primary'; fb.textContent = following ? 'Takiptesin' : 'Takip et'; }
        catch (e) { toastErr(e); } finally { fb.disabled = false; }
      };
      btns.append(fb, flag('module_messages') ? el('a', { class: 'btn', href: '#/messages/' + u.id }, 'Mesaj') : el('button', { class: 'btn', disabled: true, title: 'Yakında (Faz 2)' }, 'Mesaj ', el('span', { class: 'soon-tag' }, 'Faz 2')),
        el('button', { class: 'btn', onclick: () => shareProfile(u) }, 'Paylaş'));
    }
    head.append(btns);
    let tab = 'all';
    const tabs = el('div', { class: 'prof-tabs' });
    const grid = el('div');
    const cache = {};
    const renderGrid = async () => {
      clear(tabs);
      const defs = [['all', 'grid', 'Gönderiler'], ['video', 'reels', 'Videolar'], ['reposts', 'repost', 'Yeniden paylaşılanlar']];
      if (data.isMe) defs.push(['saved', 'bookmark', 'Kaydedilenler']);
      defs.forEach(([k, icn, lbl]) => tabs.append(el('button', { class: tab === k ? 'on' : '', 'aria-label': lbl, title: lbl, html: I[icn], onclick: () => { tab = k; renderGrid(); } })));
      let list;
      if (tab === 'all' || tab === 'video') list = data.posts.filter((p) => tab === 'all' || p.kind === 'video');
      else {
        clear(grid).append(el('div', { class: 'spinner' }));
        try { if (!cache[tab]) cache[tab] = (await api('GET', tab === 'saved' ? '/api/me/saved' : `/api/users/${encodeURIComponent(u.username)}/reposts`)).posts; list = cache[tab]; }
        catch (e) { clear(grid).append(emptyState('info', 'Yüklenemedi', e.message)); return; }
      }
      clear(grid);
      if (!list.length) {
        const msg = { all: ['camera', 'Henüz gönderi yok', data.isMe ? 'Paylaştıkların burada görünecek.' : ''], video: ['reels', 'Henüz video yok', ''], reposts: ['repost', 'Yeniden paylaşım yok', 'Yeniden paylaşılan gönderiler burada görünür.'], saved: ['bookmark', 'Kaydedilen yok', 'Kaydettiklerin yalnızca sana görünür.'] }[tab];
        grid.append(emptyState(...msg)); return;
      }
      const g = el('div', { class: 'grid' });
      list.forEach((p) => g.append(gridCell(p, (x) => postSheet(x, (rm) => { data.posts = data.posts.filter((q) => q.id !== rm.id); delete cache.saved; delete cache.reposts; renderGrid(); }))));
      grid.append(g);
    };
    renderGrid();
    clear(page).append(head, tabs, grid);
  }
//@@MESSAGES
  // ---------- Mesajlar ----------
  async function pageMessages() {
    const page = el('main', { class: 'page' });
    const newBtn = el('button', { class: 'icon-btn', 'aria-label': 'Yeni mesaj', html: I.edit, onclick: newMessageSheet });
    mount('messages', topbar3(el('span'), el('div', { class: 'feed-title static' }, S.me.username), flag('module_messages') ? newBtn : el('span')), page);
    if (!flag('module_messages')) { page.append(soonPage('dm', 'Mesajlar', 'Direkt mesajlar ve notlar hazırlanıyor. Açıldığında burada sohbet edebileceksin.', 2)); return; }
    const input = el('input', { type: 'search', placeholder: 'Ara', 'aria-label': 'Mesajlarda ara' });
    const notes = el('div', { class: 'notes' });
    const chips = el('div', { class: 'chips' });
    const list = el('div');
    page.append(el('div', { style: { padding: '10px 14px 0' } }, el('div', { class: 'search' }, el('span', { html: I.search, style: { display: 'inline-grid' } }), input)), notes, chips, list);
    let threads = [], filter = 'primary', userHits = [];
    const loadNotes = async () => {
      try {
        const r = await api('GET', '/api/notes'); clear(notes);
        const mine = r.notes.find((n) => n.mine);
        notes.append(el('button', { class: 'note', onclick: () => noteSheet(mine && mine.text, loadNotes) }, el('div', { class: 'bubble', style: { color: mine ? null : 'var(--muted)' } }, mine ? mine.text : 'Not bırak…'), avatar(S.me, 64), el('span', { class: 'name' }, 'Notun')));
        r.notes.filter((n) => !n.mine).forEach((n) => notes.append(el('button', { class: 'note', onclick: () => { location.hash = '#/messages/' + n.user.id; } }, el('div', { class: 'bubble' }, n.text), avatar(n.user, 64), el('span', { class: 'name' }, n.user.username))));
      } catch {}
    };
    const renderChips = () => {
      clear(chips);
      const unreadPrimary = threads.filter((t) => !t.isRequest && t.unread).length;
      const reqCount = threads.filter((t) => t.isRequest).length;
      const unreadAll = threads.filter((t) => t.unread).length;
      [['primary', 'Birincil', unreadPrimary], ['requests', 'İstekler', reqCount], ['unread', 'Okunmamış', unreadAll]].forEach(([k, l, n]) =>
        chips.append(el('button', { class: 'chip' + (filter === k ? ' on' : ''), onclick: () => { filter = k; renderChips(); renderList(); } }, l, n ? el('span', { class: 'chip-count' }, n) : null)));
    };
    const renderList = () => {
      clear(list);
      const q = input.value.trim().toLowerCase();
      let rows = threads.filter((t) => filter === 'primary' ? !t.isRequest : filter === 'requests' ? t.isRequest : t.unread > 0);
      if (q) rows = threads.filter((t) => t.user.username.toLowerCase().includes(q) || t.user.displayName.toLowerCase().includes(q));
      if (filter === 'requests' && !q) list.append(el('div', { class: 'muted small', style: { padding: '4px 16px 8px' } }, 'Takip etmediğin ve henüz yanıt vermediğin kişilerden gelen mesajlar.'));
      rows.forEach((t) => {
        const sub = t.last.mine ? (t.last.read ? 'Görüldü' : 'Gönderildi') : t.last.body;
        list.append(el('a', { class: 'user-row thread', href: '#/messages/' + t.user.id }, avatar(t.user, 56),
          el('div', { style: { minWidth: 0, flex: 1 } }, el('div', { class: t.unread ? 'tname unread' : 'tname' }, t.user.displayName || t.user.username, badgesEl(t.user)),
            el('div', { class: 'last' + (t.unread ? ' unread' : '') }, sub + ' · ' + timeAgo(t.last.createdAt))),
          t.unread ? el('span', { class: 'unread-dot' }) : null));
      });
      if (q) {
        const known = new Set(threads.map((t) => t.user.id));
        const extra = userHits.filter((u) => !known.has(u.id) && u.id !== S.me.id);
        if (extra.length) list.append(el('div', { class: 'list-title', style: { margin: '14px 16px 6px' } }, 'Kişiler'));
        extra.forEach((u) => list.append(el('a', { class: 'user-row', href: '#/messages/' + u.id }, avatar(u, 44), el('div', null, nameLine(u, { link: false }), el('div', { class: 'sub' }, u.displayName)))));
      }
      if (!list.childNodes.length) list.append(emptyState('dm', q ? 'Sonuç yok' : filter === 'requests' ? 'Mesaj isteği yok' : 'Henüz mesaj yok', q ? '' : 'Bir profilden "Mesaj" diyerek veya sağ üstten yeni sohbet başlat.'));
    };
    let tmr;
    input.addEventListener('input', () => {
      renderList(); clearTimeout(tmr);
      const q = input.value.trim();
      if (!q) { userHits = []; return; }
      tmr = setTimeout(async () => { try { userHits = (await api('GET', '/api/explore?q=' + encodeURIComponent(q))).users; renderList(); } catch {} }, 300);
    });
    try { threads = (await api('GET', '/api/messages/threads')).threads; } catch (e) { list.append(emptyState('info', 'Yüklenemedi', e.message)); }
    renderChips(); renderList(); loadNotes();
  }
