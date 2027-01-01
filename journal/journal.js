/* PT ALISH – FITNESS JOURNAL: search, filter, cards, related articles, sharing, video embeds. No tracking, no backend. */
(() => {
  const BASE = document.body.dataset.base || '';           // '' on the journal home, '../' inside an article
  const POSTS = (window.JOURNAL_POSTS || []);
  const PUB = POSTS.filter(p => p.published);
  const SOON = POSTS.filter(p => !p.published);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt = d => new Date(d + 'T12:00:00').toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'});
  const meta = p => `<div class="meta"><span class="cat">${esc(p.category)}</span><span>${p.minutes} min read</span><span>${fmt(p.date)}</span></div>`;
  const card = p => `<a class="card" href="${BASE}${p.slug}/"><div class="cv"><img src="${BASE}${p.cover}" alt="" loading="lazy" width="1600" height="900"></div><div class="ct">${meta(p)}<h3>${esc(p.title)}</h3><p>${esc(p.excerpt)}</p></div></a>`;

  // reveal on scroll
  const io = 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches
    ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), {rootMargin: '0px 0px -8% 0px'}) : null;
  const reveal = root => root.querySelectorAll('.rv:not(.in)').forEach(el => io ? io.observe(el) : el.classList.add('in'));

  // ---- journal home ----
  const list = document.getElementById('latest');
  if (list) {
    const feat = PUB.find(p => p.featured) || PUB[0];
    const fe = document.getElementById('featured');
    fe.innerHTML = `<a class="feat rv" href="${feat.slug}/"><div class="cv"><img src="${feat.cover}" alt="" width="1600" height="900"></div><div class="ct">${meta(feat)}<h3>${esc(feat.title)}</h3><p>${esc(feat.excerpt)}</p><span style="font-weight:800">Read article →</span></div></a>`;
    const chips = document.getElementById('chips');
    chips.innerHTML = ['All', ...window.JOURNAL_CATEGORIES].map((c, i) => `<button class="chip" type="button" aria-pressed="${i === 0}" data-cat="${esc(c)}">${esc(c)}</button>`).join('');
    const q = document.getElementById('q'), soon = document.getElementById('soon'), count = document.getElementById('count'), featWrap = document.getElementById('featwrap');
    let cat = 'All';
    const render = () => {
      const t = q.value.trim().toLowerCase();
      const match = p => (cat === 'All' || p.category === cat) && (!t || (p.title + ' ' + (p.excerpt || '') + ' ' + p.category).toLowerCase().includes(t));
      const pubs = PUB.filter(match), soons = SOON.filter(match);
      featWrap.hidden = !!t || cat !== 'All';
      list.innerHTML = pubs.length ? pubs.map(card).join('') : `<p class="empty">No published articles match yet${soons.length ? ', but some are coming soon below' : ''}.</p>`;
      count.textContent = `${pubs.length} article${pubs.length === 1 ? '' : 's'}`;
      soon.innerHTML = soons.map(p => `<li><small>${esc(p.category)} · Coming soon</small><b>${esc(p.title)}</b>${p.requestedBy ? `<em class="req">Suggested by: <strong>${esc(p.requestedBy)}</strong></em>` : ''}</li>`).join('') || '<li class="empty">Nothing else in this category yet.</li>';
      if (!SOON.length) soon.closest('section').hidden = true;   // nothing planned: hide "Coming soon"
      reveal(document);
    };
    chips.addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; cat = b.dataset.cat; chips.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', c === b)); render(); });
    q.addEventListener('input', render);
    const pc = new URLSearchParams(location.search).get('category');
    if (pc && window.JOURNAL_CATEGORIES.includes(pc)) chips.querySelector(`[data-cat="${CSS.escape(pc)}"]`)?.click(); else render();
  }

  // ---- article page ----
  const art = document.querySelector('article.prose');
  if (art) {
    const slug = document.body.dataset.slug, me = PUB.find(p => p.slug === slug);
    // reading time from the article text (about 220 words a minute)
    const mins = Math.max(1, Math.round(art.innerText.trim().split(/\s+/).length / 220));
    // tables: label each cell with its column heading (used by the stacked mobile layout)
    document.querySelectorAll('.prose table').forEach(t => {
      const heads = [...t.querySelectorAll('thead th')].map(th => th.textContent.trim());
      t.querySelectorAll('tbody tr').forEach(tr => [...tr.children].forEach((td, i) => { if (heads[i]) td.setAttribute('data-label', heads[i]); }));
    });
    document.querySelectorAll('[data-rt]').forEach(el => el.textContent = `${mins} min read`);
    // table of contents + highlight
    const toc = document.getElementById('toc');
    if (toc) {
      const hs = [...art.querySelectorAll('h2[id]')];
      toc.innerHTML = hs.map(h => `<li><a href="#${h.id}">${esc(h.textContent)}</a></li>`).join('');
      const links = [...toc.querySelectorAll('a')];
      const spy = () => { let cur = hs[0]; for (const h of hs) if (h.getBoundingClientRect().top < 140) cur = h; links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + cur.id)); };
      addEventListener('scroll', spy, {passive: true}); spy();
    }
    // related: same category first, then the rest
    const rel = document.getElementById('related');
    if (rel) {
      const others = PUB.filter(p => p.slug !== slug).sort((a, b) => (b.category === me?.category) - (a.category === me?.category)).slice(0, 3);
      rel.innerHTML = others.map(card).join('');
      const nextSoon = SOON.filter(p => p.category === me?.category).slice(0, 2);
      const ns = document.getElementById('related-soon');
      if (ns && nextSoon.length) ns.innerHTML = nextSoon.map(p => `<li><small>${esc(p.category)} · Coming soon</small><b>${esc(p.title)}</b>${p.requestedBy ? `<em class="req">Suggested by: <strong>${esc(p.requestedBy)}</strong></em>` : ''}</li>`).join('');
    }
    // sharing
    const url = location.href.split('#')[0], title = document.title;
    const toast = m => { let t = document.querySelector('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); } t.textContent = m; t.classList.add('on'); setTimeout(() => t.classList.remove('on'), 1800); };
    document.querySelectorAll('[data-share]').forEach(el => {
      const k = el.dataset.share;
      if (k === 'wa') el.href = 'https://wa.me/?text=' + encodeURIComponent(title + ' ' + url);
      if (k === 'fb') el.href = 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url);
      if (k === 'x') el.href = 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(title) + '&url=' + encodeURIComponent(url);
      if (k === 'native') { if (!navigator.share) el.hidden = true; else el.addEventListener('click', () => navigator.share({title, url}).catch(() => {})); }
      if (k === 'copy') el.addEventListener('click', async () => { try { await navigator.clipboard.writeText(url); toast('Link copied'); } catch { prompt('Copy this link:', url); } });
    });
  }

  // click-to-load videos: <div class="video" data-youtube="VIDEO_ID" data-title="..."></div> or data-src="file.mp4"
  document.querySelectorAll('.video').forEach(v => {
    const label = v.dataset.title || 'Play video';
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', label); v.append(b);
    b.addEventListener('click', () => {
      if (v.dataset.youtube) v.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.dataset.youtube)}?autoplay=1&rel=0" title="${esc(label)}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
      else if (v.dataset.src) v.innerHTML = `<video src="${esc(v.dataset.src)}" controls autoplay playsinline></video>`;
    }, {once: true});
  });

  // ---------- Newsletter (Brevo) + article suggestions (Formspree) ----------
  (function forms() {
    const box = document.getElementById('jforms'), cfg = window.JOURNAL_FORMS || {};
    if (!box) return;
    const brevo = (cfg.brevoFormUrl || '').trim(), fs = (cfg.formspreeId || '').trim();
    const hasNl = /^https:\/\/[a-z0-9-]+\.sibforms\.com\/serve\//i.test(brevo), hasSg = /^[A-Za-z0-9]{6,12}$/.test(fs);
    if (!hasNl && !hasSg) return; // not connected yet: stay hidden
    box.hidden = false;
    // each section only shows once its own provider is connected
    document.getElementById('newsletter').hidden = !hasNl;
    document.getElementById('suggest').hidden = !hasSg;
    const emailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
    const say = (el, msg, ok) => { el.textContent = msg; el.className = 'fmsg ' + (ok ? 'ok' : 'err'); };
    const busy = (f, on, label) => { const b = f.querySelector('button[type=submit]'); b.disabled = on; if (label) b.textContent = label; };

    const nl = document.getElementById('nl-form'), nlMsg = document.getElementById('nl-msg');
    if (hasNl) nl.addEventListener('submit', async e => {
      e.preventDefault();
      const email = nl.EMAIL.value.trim();
      nl.EMAIL.setAttribute('aria-invalid', !emailOk(email));
      if (!emailOk(email)) { say(nlMsg, 'Please enter a valid email address.'); nl.EMAIL.focus(); return; }
      if (!nl.OPT_IN.checked) { say(nlMsg, 'Please tick the box to agree to receive the newsletter.'); nl.OPT_IN.focus(); return; }
      if (nl.email_address_check.value) return; // bot
      busy(nl, true, 'Sending…');
      const data = new FormData(); data.append('EMAIL', email); data.append('OPT_IN', '1'); data.append('email_address_check', ''); data.append('locale', 'en');
      try {
        const r = await fetch(brevo + (brevo.includes('?') ? '&' : '?') + 'isAjax=1', { method: 'POST', body: data });
        const j = await r.json().catch(() => ({}));
        if (r.ok && j.success !== false) { nl.reset(); say(nlMsg, 'Almost done! Check your inbox and click the confirmation link to start receiving new articles.', true); const n = document.createElement('small'); n.className = 'fnote'; n.textContent = 'If you don\'t see our confirmation email, please check your spam or junk folder.'; nlMsg.appendChild(n); }
        else say(nlMsg, (j.message || 'Something went wrong. Please try again in a moment.'));
      } catch (err) { say(nlMsg, 'Could not connect. Please check your internet connection and try again.'); }
      busy(nl, false, 'Subscribe');
    });

    // ---- phone only: two floating buttons open the same forms as small popups ----
    (function popups() {
      const fab = document.getElementById('jfab'), bg = document.getElementById('jpop-bg');
      if (!fab || !bg) return;
      const mq = window.matchMedia('(max-width:767px)');
      const btns = { suggest: fab.querySelector('.jfab-sg'), newsletter: fab.querySelector('.jfab-nl') };
      btns.newsletter.hidden = !hasNl; btns.suggest.hidden = !hasSg;
      fab.hidden = false; document.body.classList.add('has-jfab');
      let openId = null, last = null;
      const close = () => {
        if (!openId) return;
        document.getElementById(openId).classList.remove('open');
        btns[openId].setAttribute('aria-expanded', 'false');
        bg.classList.remove('on'); setTimeout(() => { if (!openId) bg.hidden = true; }, 230);
        openId = null; if (last) last.focus();
      };
      const open = id => {
        if (openId === id) return close();
        close();
        const sec = document.getElementById(id);
        if (id === 'suggest') { const d = sec.querySelector('.jf-more'); if (d) d.open = true; }
        bg.hidden = false; requestAnimationFrame(() => bg.classList.add('on'));
        sec.classList.add('open'); btns[id].setAttribute('aria-expanded', 'true');
        openId = id; last = btns[id];
        setTimeout(() => { const f = sec.querySelector(id === 'suggest' ? '#sg-topic' : '#nl-email'); if (f) f.focus({ preventScroll: true }); }, 240);
      };
      Object.entries(btns).forEach(([id, b]) => b.addEventListener('click', () => open(id)));
      document.querySelectorAll('.jpop-x').forEach(x => x.addEventListener('click', close));
      bg.addEventListener('click', close);
      document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
      mq.addEventListener('change', () => { if (!mq.matches) close(); });
    })();

    const sg = document.getElementById('sg-form'), sgMsg = document.getElementById('sg-msg');
    // side by side: opening "Add details" grows only the suggestion box, the newsletter box keeps its size
    const more = sg.querySelector('.jf-more'), nlBox = document.querySelector('#newsletter .jform-box');
    if (more && nlBox) {
      more.querySelector('summary').addEventListener('click', () => { // runs before the box opens
        if (!more.open) { nlBox.style.height = nlBox.offsetHeight + 'px'; box.classList.add('more-open'); }
      });
      more.addEventListener('toggle', () => { if (!more.open) { box.classList.remove('more-open'); nlBox.style.height = ''; } });
    }
    if (hasSg) sg.addEventListener('submit', async e => {
      e.preventDefault();
      const topic = sg.topic.value.trim(), email = sg.email.value.trim();
      sg.topic.setAttribute('aria-invalid', topic.length < 3);
      if (topic.length < 3) { say(sgMsg, 'Please add the topic you would like me to write about.'); sg.topic.focus(); return; }
      if (email && !emailOk(email)) { say(sgMsg, 'That email address does not look right. Fix it or leave it empty.'); sg.email.focus(); return; }
      if (sg._gotcha.value) return; // bot
      busy(sg, true, 'Sending…');
      const body = new FormData();
      body.append('topic', topic); body.append('details', sg.details.value.trim()); body.append('name', sg.name.value.trim());
      if (email) { body.append('email', email); body.append('_replyto', email); }
      const cr = (sg.querySelector('input[name=credit]:checked') || {}).value, nm = sg.name.value.trim();
      const credited = cr === 'credit';
      body.append('credit_preference', credited ? (nm ? 'Happy to be credited as: ' + nm : 'Happy to be credited (no name given)') : (cr === 'anonymous' ? 'Anonymous (chosen)' : 'Anonymous (no choice made)'));
      body.append('_subject', 'Fitness Journal article idea: ' + topic.slice(0, 80) + (credited && nm ? ' (credit: ' + nm + ')' : ' (anonymous)'));
      body.append('_gotcha', '');
      try {
        const r = await fetch('https://formspree.io/f/' + fs, { method: 'POST', body, headers: { Accept: 'application/json' } });
        const j = await r.json().catch(() => ({}));
        if (r.ok) {
          sg.reset(); say(sgMsg, '', true);
          [['strong', 'Thank you for your suggestion!'], ['span', 'Your article idea has been successfully submitted.'],
           ['span', 'I\'ll review your suggestion and, if selected, aim to publish your preferred article within 24–48 hours.'],
           ['span', 'Thank you for helping make the PT Alish Fitness Journal better!']].forEach(([t, x]) => { const e = document.createElement(t); e.textContent = x; sgMsg.appendChild(e); });
          sgMsg.classList.add('thanks');
        }
        else say(sgMsg, (j.errors && j.errors[0] && j.errors[0].message) || 'Something went wrong. Please try again in a moment.');
      } catch (err) { say(sgMsg, 'Could not connect. Please check your internet connection and try again.'); }
      busy(sg, false, 'Submit your idea');
    });
  })();

  reveal(document);
})();
