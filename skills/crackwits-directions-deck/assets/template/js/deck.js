// Deck controller: Crackwits greeting preloader, chapter navigation (keys, wheel, swipe, hash),
// marker rail, and the screenshot stages on each direction slide.

(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  const slides = $$('.slide');
  // every numeral in the deck is Roman; the counter reads from I (the cover)
  const roman = n => [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]
    .reduce((s, [v, r]) => { while (n >= v) { s += r; n -= v; } return s; }, '');
  const total = slides.length - 1;
  // grids and the comparison table size their columns to the number of directions
  document.documentElement.style.setProperty('--n', $$('.slide.dir').length);
  const flow = matchMedia('(max-width: 900px)');   // narrow screens scroll instead of paging
  let current = -1;
  let locked = false;

  if (new URLSearchParams(location.search).has('review')) document.documentElement.classList.add('is-review');

  // ---------- Stagger reveals in reading order ----------
  slides.forEach(s => {
    $$('.ln', s).forEach((el, i) => el.style.setProperty('--i', i));
    $$('.reveal', s).forEach((el, i) => el.style.setProperty('--i', i));
  });

  // ---------- Direction stages ----------
  const SHOT_COUNT = { desktop: 6, mobile: 2 };
  $$('.slide.dir').forEach(slide => {
    const key = slide.dataset.shots;
    const host = new URL(slide.dataset.url).host;
    const stage = $('.dir-stage', slide);
    const desk = Array.from({ length: SHOT_COUNT.desktop }, (_, i) => `assets/shots/${key}-desktop-${i + 1}.jpg`);
    const mob = Array.from({ length: SHOT_COUNT.mobile }, (_, i) => `assets/shots/${key}-mobile-${i + 1}.jpg`);
    stage.innerHTML = `
      <div class="browser">
        <div class="browser-bar"><i></i><i></i><i></i><span>${host}</span></div>
        <div class="browser-view" role="button" tabindex="0" aria-label="Enlarge desktop screenshot">
          ${desk.map((src, i) => `<img src="${src}" alt="${slide.dataset.label}, desktop view ${i + 1}" ${i ? 'loading="lazy"' : ''} class="${i ? '' : 'is-on'}">`).join('')}
        </div>
      </div>
      <div class="phone">
        <div class="phone-view" role="button" tabindex="0" aria-label="Enlarge mobile screenshot">
          ${mob.map((src, i) => `<img src="${src}" alt="${slide.dataset.label}, mobile view ${i + 1}" loading="lazy" class="${i ? '' : 'is-on'}">`).join('')}
        </div>
      </div>
      <div class="thumbs" role="tablist" aria-label="Screens">
        ${desk.map((src, i) => `<button type="button" role="tab" aria-label="Screen ${i + 1}" class="${i ? '' : 'is-on'}"><img src="${src}" alt="" loading="lazy"></button>`).join('')}
      </div>
      <div class="stage-meta"><span class="stage-count">Screen I / ${roman(desk.length)}</span><span>Click a screen to enlarge</span></div>`;

    const big = $$('.browser-view img', stage), thumbs = $$('.thumbs button', stage), phones = $$('.phone-view img', stage);
    const count = $('.stage-count', stage);
    let on = 0;
    const show = i => {
      on = (i + big.length) % big.length;
      big.forEach((im, k) => im.classList.toggle('is-on', k === on));
      thumbs.forEach((b, k) => { b.classList.toggle('is-on', k === on); b.setAttribute('aria-selected', k === on); });
      // the phone follows along, alternating between its two shots
      phones.forEach((im, k) => im.classList.toggle('is-on', k === (on >= big.length / 2 ? 1 : 0)));
      count.textContent = `Screen ${roman(on + 1)} / ${roman(big.length)}`;
    };
    thumbs.forEach((b, i) => b.addEventListener('click', () => show(i)));
    slide._shots = { next: () => show(on + 1), prev: () => show(on - 1) };

    const enlarge = sel => () => openLightbox($(`${sel} img.is-on`, stage));
    for (const sel of ['.browser-view', '.phone-view']) {
      const el = $(sel, stage);
      el.addEventListener('click', enlarge(sel));
      el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); enlarge(sel)(); } });
    }
  });

  // ---------- Rating ----------
  // One anonymous vote per browser: scores for each direction, a favourite and a comment.
  // Kept in localStorage until sent; sending again replaces this browser's earlier vote.
  const DECK = document.querySelector('meta[name="deck-id"]')?.content || 'directions-deck';
  const VOTE_KEY = `${DECK}-vote`;
  const WORDS_FOR = ['', 'Not for us', 'Not quite', 'Promising', 'Strong', 'Love it'];
  const vote = Object.assign(
    { voter: '', ratings: Object.fromEntries($$('.slide.dir').map(s => [s.dataset.shots, 0])), favourite: null, comment: '', sentAt: null },
    storeGet(VOTE_KEY)
  );
  vote.ratings = Object.assign(Object.fromEntries($$('.slide.dir').map(s => [s.dataset.shots, 0])), vote.ratings);
  if (!vote.voter) vote.voter = (crypto.randomUUID ? crypto.randomUUID() : `v-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);
  storeSet(VOTE_KEY, vote);

  function storeGet(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  function storeSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }

  const rateEls = $$('.rate');
  rateEls.forEach(el => {
    const d = el.dataset.dir;
    const name = $(`#${d}`).dataset.label;
    el.innerHTML = `<span class="rate-label">Your rating</span>
      <div class="rate-px" role="radiogroup" aria-label="Rate ${name} out of 5">
        ${[1, 2, 3, 4, 5].map(n => `<button type="button" role="radio" data-n="${n}" aria-label="${n} of 5: ${WORDS_FOR[n]}"></button>`).join('')}
      </div>
      <span class="rate-val"></span>`;
    const px = $('.rate-px', el);
    $$('button', px).forEach(b => {
      b.addEventListener('click', () => rate(d, vote.ratings[d] === +b.dataset.n ? 0 : +b.dataset.n));
      b.addEventListener('mouseenter', () => {
        px.classList.add('is-previewing');
        $$('button', px).forEach(x => x.classList.toggle('is-preview', +x.dataset.n <= +b.dataset.n));
      });
    });
    px.addEventListener('mouseleave', () => px.classList.remove('is-previewing'));
  });

  function paintRatings() {
    rateEls.forEach(el => {
      const r = vote.ratings[el.dataset.dir];
      $$('.rate-px button', el).forEach(b => {
        b.classList.toggle('is-on', +b.dataset.n <= r);
        b.setAttribute('aria-checked', +b.dataset.n === r);
      });
      const val = $('.rate-val', el);
      val.textContent = r ? (el.classList.contains('rate--sm') ? `${roman(r)} / V` : WORDS_FOR[r]) : (el.classList.contains('rate--sm') ? '—' : 'Not rated');
      val.classList.toggle('is-empty', !r);
    });
  }

  function rate(d, n) {
    vote.ratings[d] = n;
    changed();
    paintRatings();
  }

  const form = $('#voteForm'), status = $('#voteStatus'), send = $('#voteSend');
  const comment = $('#voteComment');
  function setStatus(text, kind = '') { status.textContent = text; status.className = `vote-status${kind ? ` is-${kind}` : ''}`; }
  function changed() {
    storeSet(VOTE_KEY, vote);
    if (vote.sentAt) setStatus('You’ve made changes. Send again to update your vote.');
  }

  if (vote.favourite) { const r = $(`input[name="favourite"][value="${vote.favourite}"]`, form); if (r) r.checked = true; }
  comment.value = vote.comment || '';
  if (vote.sentAt) setStatus('Your vote is in. Change anything and send again to update it.', 'ok');
  form.addEventListener('change', e => { if (e.target.name === 'favourite') { vote.favourite = e.target.value; changed(); } });
  comment.addEventListener('input', () => { vote.comment = comment.value; changed(); });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!vote.favourite && !Object.values(vote.ratings).some(Boolean)) {
      setStatus('Rate at least one direction or pick a favourite first.', 'error');
      return;
    }
    send.disabled = true;
    setStatus('Sending…');
    try {
      const res = await fetch('/api/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ voter: vote.voter, ratings: vote.ratings, favourite: vote.favourite, comment: vote.comment }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(out.error || `Error ${res.status}`);
      vote.sentAt = new Date().toISOString();
      storeSet(VOTE_KEY, vote);
      setStatus('Thank you. Your vote is in.', 'ok');
    } catch (err) {
      setStatus(`That didn’t go through (${err.message}). Please try again.`, 'error');
    } finally {
      send.disabled = false;
    }
  });
  paintRatings();

  // ---------- Lightbox ----------
  const lb = $('#lightbox'), lbImg = $('img', lb);
  function openLightbox(img) {
    if (!img) return;
    lbImg.src = img.src; lbImg.alt = img.alt;
    lb.hidden = false;
    requestAnimationFrame(() => lb.classList.add('is-open'));
    $('.lightbox-close', lb).focus();
  }
  function closeLightbox() {
    lb.classList.remove('is-open');
    setTimeout(() => { lb.hidden = true; }, 300);
  }
  lb.addEventListener('click', closeLightbox);

  // ---------- Rail ----------
  const rail = $('#rail');
  rail.innerHTML = '<div class="rail-track"><span class="rail-fill"></span>' + slides.map(s =>
    `<a href="#${s.id}" aria-label="${s.dataset.label}"><span>${s.dataset.marker}</span><i></i></a>`).join('') + '</div>';
  const railTrack = $('.rail-track', rail), railLinks = $$('a', rail), railFill = $('.rail-fill', rail);

  // the stops share the band between header and pager; measure them after every move and resize
  const MIN_STOP = 16;
  function layoutRail() {
    const a0 = railLinks[0], ai = railLinks[Math.max(0, current)];
    const room = rail.clientHeight;
    if (!a0 || !room) return;
    // too many stops for the band at 16px each: scroll the track instead of shrinking the stops further
    const overflow = railLinks.length * MIN_STOP > room;
    rail.classList.toggle('is-overflow', overflow);
    if (!a0.offsetHeight) return;
    const step = railLinks.length > 1 ? railLinks[1].offsetTop - a0.offsetTop : a0.offsetHeight;
    rail.classList.toggle('is-dense', step < 24);
    railTrack.style.setProperty('--half', `${a0.offsetHeight / 2}px`);
    railFill.style.height = `${ai.offsetTop - a0.offsetTop}px`;
    // always centred, so the current stop never sits in the fade
    railTrack.style.transform = overflow ? `translateY(${room / 2 - (ai.offsetTop + ai.offsetHeight / 2)}px)` : '';
  }
  addEventListener('resize', layoutRail);

  // ---------- Navigation ----------
  $('#cTotal').textContent = roman(total + 1);

  function go(i, { push = true } = {}) {
    i = Math.max(0, Math.min(total, i));
    if (i === current) return;
    const dir = i > current ? 1 : -1;
    const prev = slides[current];
    const next = slides[i];

    if (prev) {
      prev.style.setProperty('--leave', `${-40 * dir}px`);
      prev.classList.add('is-leaving');
      prev.classList.remove('is-active');
      prev.setAttribute('aria-hidden', 'true');
      setTimeout(() => prev.classList.remove('is-leaving'), 800);
    }
    next.style.setProperty('--enter', `${40 * dir}px`);
    next.classList.remove('is-leaving');
    // force the start position before activating, so the entrance direction is right
    void next.offsetWidth;
    next.classList.add('is-active');
    next.removeAttribute('aria-hidden');
    current = i;

    document.body.dataset.theme = next.dataset.theme;
    document.body.dataset.slide = next.id;
    $('#cNum').textContent = roman(i + 1);
    $('#cLabel').textContent = `${next.dataset.label} · ${next.dataset.marker}`;
    railLinks.forEach((a, k) => { a.classList.toggle('is-active', k === i); a.classList.toggle('is-past', k < i); });
    layoutRail();
    window.Field && Field.set(+next.dataset.level, next.dataset.theme);

    if (push && location.hash !== `#${next.id}`) history.pushState(null, '', `#${next.id}`);
  }

  const indexOf = id => slides.findIndex(s => s.id === id);
  const fromHash = () => Math.max(0, indexOf(location.hash.slice(1)));

  function step(d) {
    if (locked) return;
    locked = true;
    setTimeout(() => { locked = false; }, 650);
    go(current + d);
  }

  $$('[data-go]').forEach(b => b.addEventListener('click', () => step(b.dataset.go === 'next' ? 1 : -1)));

  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || flow.matches) return;
    const i = indexOf(a.getAttribute('href').slice(1));
    if (i < 0) return;
    e.preventDefault();
    go(i);
  });

  addEventListener('popstate', () => { if (!flow.matches) go(fromHash(), { push: false }); });

  document.addEventListener('keydown', e => {
    if (!lb.hidden) { if (e.key === 'Escape') closeLightbox(); return; }
    if (flow.matches || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest('input, textarea, select')) return;
    const k = e.key;
    if (['ArrowRight', 'ArrowDown', 'PageDown', ' '].includes(k)) { e.preventDefault(); step(1); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(k)) { e.preventDefault(); step(-1); }
    else if (k === 'Home') { e.preventDefault(); go(0); }
    else if (k === 'End') { e.preventDefault(); go(total); }
    else if (k === ']' || k === '.') slides[current]._shots?.next();
    else if (k === '[' || k === ',') slides[current]._shots?.prev();
    else if (k === 'f') toggleFullscreen();
    else if (/^[0-5]$/.test(k) && slides[current].dataset.shots) rate(slides[current].dataset.shots, +k);
  });

  // wheel: one gesture = one slide. A trackpad keeps firing momentum events for a second or more after
  // the fingers lift, so once a gesture has moved the deck it is spent until the wheel goes quiet.
  let wheelAcc = 0, wheelQuiet = 0, wheelSpent = false;
  addEventListener('wheel', e => {
    if (flow.matches || !lb.hidden) return;
    e.preventDefault();
    clearTimeout(wheelQuiet);
    wheelQuiet = setTimeout(() => { wheelAcc = 0; wheelSpent = false; }, 260);
    if (wheelSpent) return;
    wheelAcc += e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    if (Math.abs(wheelAcc) > 60) { step(wheelAcc > 0 ? 1 : -1); wheelAcc = 0; wheelSpent = true; }
  }, { passive: false });

  // swipe, for tablets in landscape
  let touchY = null, touchX = null;
  addEventListener('touchstart', e => { touchX = e.touches[0].clientX; touchY = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchend', e => {
    if (flow.matches || touchY === null) return;
    const dx = e.changedTouches[0].clientX - touchX, dy = e.changedTouches[0].clientY - touchY;
    const d = Math.abs(dx) > Math.abs(dy) ? -dx : -dy;
    if (Math.abs(d) > 50) step(d > 0 ? 1 : -1);
    touchY = touchX = null;
  });

  // ---------- Full screen ----------
  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
  }
  $('#fsBtn').addEventListener('click', toggleFullscreen);

  // ---------- Narrow screens: plain scrolling page ----------
  // the header takes the theme of whichever slide sits under it
  const underHeader = new IntersectionObserver(entries => {
    if (!flow.matches) return;
    entries.forEach(e => { if (e.isIntersecting) document.body.dataset.theme = e.target.dataset.theme; });
  }, { rootMargin: '0px 0px -92% 0px' });
  slides.forEach(s => underHeader.observe(s));

  function setMode() {
    if (flow.matches) {
      slides.forEach(s => { s.classList.add('is-active'); s.removeAttribute('aria-hidden'); });
      const top = slides.find(s => s.getBoundingClientRect().bottom > 40) || slides[0];
      document.body.dataset.theme = top.dataset.theme;
    } else {
      slides.forEach(s => s.classList.remove('is-active'));
      current = -1;
      go(fromHash(), { push: false });
    }
  }
  flow.addEventListener('change', setMode);

  // ---------- Preloader: the Crackwits greeting ----------
  const WORDS = ['Hello', 'مرحباً', 'Bonjour', 'Hola', 'Ciao', 'Hallo', 'Olá', '你好', 'こんにちは', 'হ্যালো'];
  const greet = $('#loaderGreeting');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const seen = sessionStorageGet(`${DECK}-greeted`);

  function sessionStorageGet(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function sessionStorageSet(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* private mode */ } }

  function finish() {
    document.body.classList.remove('is-loading');
    sessionStorageSet(`${DECK}-greeted`, '1');
    setMode();
  }

  const words = (reduced || seen) ? ['Hello'] : WORDS;
  greet.innerHTML = words.map(w => `<div class="loader-word"><span>${w}</span><i></i></div>`).join('');
  const els = $$('.loader-word', greet);
  let w = 0;
  const firstHold = 900, hold = 170;
  function tick() {
    if (w > 0) { els[w - 1].classList.remove('is-active'); els[w - 1].classList.add('is-leaving'); }
    if (w >= els.length) { setTimeout(finish, 120); return; }
    els[w].classList.add('is-active');
    setTimeout(tick, w === 0 ? (els.length === 1 ? 700 : firstHold) : hold);
    w++;
  }
  // wait for the typeface so the first word doesn't jump
  (document.fonts ? document.fonts.load('400 64px "URW Geometric"').catch(() => {}) : Promise.resolve())
    .then(() => setTimeout(tick, 150));
})();
