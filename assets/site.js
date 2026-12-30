(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], root = document.documentElement, X = JSON.parse($('#x').textContent), up = X.up;
  const mem = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  root.classList.add('js');

  /* الوضع الليلي */
  $('#th').onclick = () => { const d = root.dataset.theme === 'dark' ? 'light' : 'dark'; root.dataset.theme = d; mem.set('site-theme', d); };

  /* الخادم: من ملف التطبيق إن وُجد، فيبقى الموقع يعمل إذا تغير مكانه */
  const DEF = 'https://uhzolxycozqteccnhydh.supabase.co/functions/v1/api';
  let srv; const api = () => srv = srv || fetch(up + 'app/server.json').then(r => r.json()).then(j => String(j.api).startsWith('https://') ? j.api : DEF).catch(() => DEF);
  const post = async (fn, body) => fetch((await api()).replace(/\/api$/, '/' + fn), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

  /* التجربة الحية داخل الصفحة: لا تُحمَّل قبل الضغط */
  const sec = $('#demo'), fr = $('.fr'), stage = $('.stage'), small = () => innerWidth <= 860, dark = () => root.dataset.theme === 'dark' ? '&theme=dark' : '';
  const fit = () => {
    if (small()) return stage.style.removeProperty('--k');
    const pc = sec.classList.contains('pc'), W = pc ? 1280 : 384, H = pc ? 760 : 780;
    stage.style.setProperty('--k', Math.min(1, (innerHeight - 150) / H, ($('#demo .w').clientWidth - 60) / W).toFixed(3));
  };
  const start = page => {
    if (small()) return location.href = up + 'demo/?lang=' + root.lang + dark();
    fr.innerHTML = `<iframe title="${X.demo}" allow="camera" src="${up}demo/app.html?lang=${root.lang}${dark()}${page ? '&page=' + page : ''}"></iframe>`;
  };
  $('.play').onclick = () => start();
  $$('.seg button').forEach(b => b.onclick = () => {
    $$('.seg button').forEach(x => x.setAttribute('aria-pressed', x === b)); sec.classList.toggle('pc', b.dataset.k === 'pc');
    const im = fr.querySelector('img'); if (im) im.src = im.dataset[b.dataset.k]; fit(); if (!im) fr.querySelector('iframe').contentWindow.location.reload();
  });
  addEventListener('resize', fit); fit();
  addEventListener('message', e => {
    if (e.origin !== location.origin || !e.data?.demo) return;
    if (e.data.demo === 'go' && /^#[a-z]+$/.test(e.data.to)) location.hash = e.data.to;
    if (e.data.demo === 'done') { for (const k of e.data.list) $(`.todo [data-t="${k}"]`)?.classList.add('ok'); if ($$('.todo .ok').length === $$('.todo li').length) sec.classList.add('all'); }
  });

  /* جهاز الزائر: نبرز التنزيل المناسب له */
  const ua = navigator.userAgent, me = /android/i.test(ua) ? 'android' : /iphone|ipad|ipod/i.test(ua) || (/mac/i.test(ua) && navigator.maxTouchPoints > 1) ? 'ios' : /windows/i.test(ua) ? 'windows' : '';
  if (me) { const c = $(`.dl[data-os="${me}"]`); c.classList.add('me'); $$('[data-dl]').forEach(a => { a.lastChild.data = ' ' + X.get[me]; }); }

  /* البحث في الأسئلة */
  const norm = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0655\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
  const qs = $$('.q').map(d => [d, norm(d.textContent)]);
  $('#qf').oninput = e => {
    const w = norm(e.target.value).split(/\s+/).filter(Boolean); let n = 0;
    for (const [d, t] of qs) { const on = w.every(x => t.includes(x)); d.hidden = !on; if (w.length && on && n < 2) d.open = true; else d.open = false; n += on; }
    $('.nores').style.display = n ? 'none' : 'block';
  };

  /* الأسعار كما هي الآن في لوحة المطور. fill هي نفسها في site.py */
  let N = X.n; const fm = n => Number(n).toLocaleString('fr-FR'), word = (n, w) => w.length === 1 || n % 100 >= 3 && n % 100 <= 10 ? w[0] : n % 100 >= 11 ? w[1] : w[2];
  const fill = s => s.replace(/\[\[(\w+)\|(.*?)\]\]/g, (m, k, t) => N[k] > 0 ? t.replace('#', fm(N[k])) : '').replace(/\{(\w+)(?:\|(.*?))?\}/g, (m, k, w) => fm(N[k]) + (w ? ' ' + word(N[k], w.split('|')) : ''));
  const seen = new IntersectionObserver(l => {
    if (!l.some(x => x.isIntersecting)) return; seen.disconnect();
    post('api', { action: 'hello' }).then(r => r.json()).then(({ plans: p }) => {
      if (!p) return; N = { ...N }; for (const k in N) if (Number.isFinite(p[k])) N[k] = p[k]; N.custom_from = Math.round(N.custom_min * N.custom_per100 / 100);
      $$('.pl').forEach((c, i) => { const [a, b, d, t] = X.plans[i].map(fill), q = c.querySelector('a'); c.querySelector('h3').textContent = a; c.querySelector('b bdi').textContent = b; c.querySelector('p').innerHTML = d; if (t) q.dataset.text = t; });
    }).catch(() => {});
  }, { rootMargin: '900px' });
  seen.observe($('#price'));

  /* سجل الإصدارات من الخادم */
  const log = $('.log');
  if (log) log.ontoggle = async () => {
    const box = log.querySelector('div'); if (!log.open || box.dataset.ok) return; box.dataset.ok = 1;
    try {
      const { releases } = await (await post('api', { action: 'releases' })).json(), seen = new Set(); box.textContent = '';
      for (const r of releases) {
        if (seen.has(r.name)) continue; seen.add(r.name);
        const a = document.createElement('article'), h = document.createElement('b'), t = document.createElement('time'), p = document.createElement('p');
        h.textContent = X.ver + ' ' + r.name; t.textContent = String(r.created_at).slice(0, 10).split('-').reverse().join('/'); p.textContent = r.notes; p.dir = 'auto'; a.append(h, t, p); box.append(a);
      }
    } catch { box.textContent = X.nolog; delete box.dataset.ok; }
  };

  /* التواصل */
  const f = $('form'), st = $('#st'), msg = (t, c) => { st.textContent = t; st.className = c || ''; };
  $$('[data-ask]').forEach(a => a.addEventListener('click', () => { f.kind.value = a.dataset.ask; if (a.dataset.text && !f.body.value) f.body.value = a.dataset.text; }));
  let id = mem.get('site-id'); if (!id) { id = crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random(); mem.set('site-id', id); }
  f.onsubmit = async e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(f)), b = f.querySelector('button');
    if (d.phone.replace(/\D/g, '').length < 8) { f.phone.focus(); return msg(X.phone, 'er'); }
    b.disabled = true; msg(X.wait);
    try {
      const r = await post('messages', { action: 'send', first: d.first, last: d.last, phone: d.phone, body: `[${f.kind.selectedOptions[0].dataset.ar}] ${d.body}`.slice(0, 1000), shop: 'من الموقع', device: id, nowa: !!d.nowa });
      if (!r.ok) throw r.status; f.reset(); msg(X.sent, 'ok');
    } catch (x) { msg(x === 429 ? X.many : X.fail, 'er'); }
    b.disabled = false;
  };

  /* شريط الهاتف السفلي، والظهور عند التمرير */
  const bar = $('.mbar'), io = new IntersectionObserver(l => { for (const x of l) if (x.isIntersecting) { x.target.classList.add('on'); io.unobserve(x.target); } }, { rootMargin: '0px 0px -8% 0px' });
  $$('.rv').forEach(e => io.observe(e));
  const hide = new Set(), io2 = new IntersectionObserver(l => { for (const x of l) hide[x.isIntersecting ? 'add' : 'delete'](x.target); bar.classList.toggle('on', !hide.size); });
  [$('.hero .cta'), $('#dl'), $('#contact')].forEach(e => io2.observe(e));
  $$('video').forEach(v => v.addEventListener('play', () => $$('video').forEach(o => o !== v && o.pause())));
})();
