(() => {
  'use strict';

  const limit = 10000;
  const count = 6;
  const comboDelay = 1800;
  let game;

  // 洞口的木架和岩层固定，六块矿脉按行排列在岩层上方。
  const side = `
    <path fill="#543950" d="M0 8 73 6 114 42 88 81 39 103 51 131 27 179 96 236 52 302 0 307Z"/>
    <path fill="#392c47" d="m0 63 39 40 36-17-5 38-28 32 14 34 46 25-32 13L0 190Z"/>
    <g stroke="#352133" stroke-width="5" stroke-linejoin="round">
      <path fill="#7e4434" d="M6 60 132 6l25 16L26 87Z"/>
      <path fill="#b7683d" d="M13 10 44 13 35 308 7 314Z"/>
      <path fill="#394154" d="M10 49 43 51 42 70 10 68ZM5 244 38 243 37 265 5 265Z"/>
      <path fill="#83503d" d="M-5 4 273 -4 273 28-5 37Z"/>
    </g>
    <path stroke="#e99951" d="M-3 8 256 3M18 75 13 239M30 92 26 167" stroke-width="4"/>
    <path stroke="#633537" d="m0 20 141-5 24-5m-70 17 142-11M29 136l-7 89" stroke-width="3" fill="none"/>
    <path fill="#c1a7a0" d="M21 55h8v7h-8zM16 249h7v8h-7z"/>
    <path fill="#34243d" d="M0 278 43 257 66 264 80 279 149 266 205 283 270 278 270 320H0Z"/>
    <path fill="#725064" d="m1 284 34-26 29 7 12 18-48 17ZM74 297l15-19 40 6 12 13ZM156 291l25-19 17 6 10 17Z"/>
    <path fill="#4d3751" d="m26 272 33 2 16 10-48 14ZM91 281l36 8 12 8H89ZM155 291l16-5 26-8 10 17Z"/>
    <path fill="#1f1e33" d="M0 306 87 291 112 306 145 295 222 310 266 301V320H0Z"/>`;
  const cave = `
    <svg viewBox="0 0 520 320" preserveAspectRatio="none" aria-hidden="true" class="mine-cave">
      <rect width="520" height="320" fill="#2d2541"/>
      <path fill="#4d3a56" d="M30 10h423l18 96-89-34-62 23-42-24-67-6-43 25-76-24-50 54ZM42 136l61 25 110-35 108 22 33-42 124 40v91l-63-49-100 8-48-23-42 27-136-15-55 28Z"/>
      <path fill="#392e49" d="m87 48 124 12-41 28ZM214 40l66 37 42 19 41-49-50 18ZM26 180l68-14 112-30-26 39-65 12ZM243 161l137-10 42-20 42 65-70-16-41 11-59-15Z"/>
      ${side}
      <g transform="translate(520 0) scale(-1 1)">${side}</g>
    </svg>
    <div class="mine-lamp" aria-hidden="true">
      <svg viewBox="0 0 48 86">
        <g stroke-linejoin="round" stroke="#442231" stroke-width="3.5">
          <path stroke-width="5" d="M24 0v23"/>
          <circle cx="24" cy="30" r="8" fill="none"/>
          <path fill="#ffb325" d="m7 43 3 28h28l3-28Z"/>
          <path fill="#ffff95" stroke="#ffe248" d="M15 62q0-6 9-16 14 21 0 22-9 0-9-6Z"/>
          <path fill="#b96039" d="M5 44 16 32h16l11 12ZM10 71h28l3 7H7Z"/>
        </g>
      </svg>
    </div>`;
  const rock = `<svg class="mine-rock" viewBox="0 0 110 88" aria-hidden="true">
    <ellipse cx="55" cy="76" rx="54" ry="10" fill="#181426" opacity=".76"/>
    <path fill="#655467" stroke="#24192e" stroke-width="4" stroke-linejoin="round" d="M5 62 17 41 30 36 42 18 62 12 81 21 94 46 104 53 107 72 80 78 39 80 11 76Z"/>
    <path fill="#40354e" d="M9 61 30 50 46 54 69 36 77 22 91 46 75 50 103 55 105 71 34 78 12 74Z"/>
    <path fill="#8a7079" d="m17 43 13-4 10 7-30 14ZM35 34l9-14 18-6 14 8-21 1Z"/>
    <path fill="#30253e" d="M21 64 46 54 42 73ZM72 70l6-18 17 3Z"/>
  </svg>`;

  function stop() {
    if (!game) return;
    game.abort.abort();
    cancelAnimationFrame(game.frame);
    clearTimeout(game.timeout);
    game.panel.remove();
    game = null;
  }

  function start(root, {kind, onDone, onCancel, random}) {
    stop();
    const silver = kind === 'silver';
    const panel = document.createElement('div');
    panel.className = 'mine-panel' + (silver ? ' mine-silver' : '');
    panel.innerHTML = `
      <div class="mine-score">
        <svg viewBox="0 0 28 28" width="22" height="22" aria-hidden="true">
          <g stroke="#673921" stroke-width="2.6" stroke-linecap="round">
            <path d="M11 2h6m4 6 2-2M14 2v4"/>
            <circle cx="14" cy="16" r="10" fill="#ffc559"/>
            <path d="M14 10v6l4 2" fill="none"/>
          </g>
        </svg>
        <span class="mine-time">10 秒</span>
        <div class="mine-track"><div class="mine-fill"></div></div>
        <span class="mine-tally" aria-live="polite">0 / 6</span>
      </div>
      <div class="mine-field">
        ${cave}
        <div class="mine-spots"></div>
      </div>
      <div class="mine-tip" aria-live="polite">点发光的矿石，敲中第一块才计时</div>`;
    root.replaceChildren(panel);
    const g = game = {panel, abort: new AbortController()};
    const events = {signal:g.abort.signal};
    const field = panel.querySelector('.mine-spots');
    const tip = panel.querySelector('.mine-tip');
    const tally = panel.querySelector('.mine-tally');
    const timer = panel.querySelector('.mine-time');
    const fill = panel.querySelector('.mine-fill');
    const order = Array.from({length:count}, (_, i) => i);
    for (let i=count-1; i>0; i--) {
      const j = Math.floor(random() * (i+1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    let hits = 0, streak = 0, best = 0, end = 0, paused = null;
    let lastHit = 0, finished = false;
    const spots = order.map((_, i) => {
      const spot = document.createElement('button');
      spot.type = 'button';
      spot.className = 'mine-spot';
      spot.innerHTML = `${rock}<img class="mine-ore" alt="" draggable="false"><span class="mine-key">${i+1}</span>`;
      spot.querySelector('img').src = silver ? window.GameArt.silver : window.GameArt.gold;
      spot.addEventListener('click', e => strike(i, e.detail === 0), events);
      field.append(spot);
      return spot;
    });

    function lightNext(focus) {
      spots.forEach((spot, i) => {
        const active = i === order[hits];
        spot.classList.toggle('mine-lit', active);
        spot.tabIndex = active ? 0 : -1;
        spot.setAttribute('aria-disabled', String(!active));
        spot.setAttribute('aria-label', (i + 1) + ' 号矿位' + (active ? '，发光了，点击采集' : ''));
        if (active && focus) spot.focus({preventScroll:true});
      });
    }

    function finish() {
      if (finished || game !== g) return;
      finished = true;
      cancelAnimationFrame(g.frame);
      tip.textContent = hits === count ? '全部采到了！' : '时间到！';
      g.timeout = setTimeout(() => {
        if (game !== g) return;
        stop();
        onDone(hits, best);
      }, 460);
    }

    function tick() {
      if (game !== g || finished || paused !== null) return;
      if (!panel.isConnected) return stop();
      const remaining = Math.max(0, end - performance.now());
      const label = Math.ceil(remaining / 1000) + ' 秒';
      if (timer.textContent !== label) timer.textContent = label;
      fill.style.transform = 'scaleX(' + (remaining / limit) + ')';
      if (remaining < 3000) fill.classList.add('mine-low');
      if (!remaining) return finish();
      g.frame = requestAnimationFrame(tick);
    }

    function strike(i, keyboard) {
      if (finished || paused !== null || game !== g) return;
      const now = performance.now();
      if (hits && now >= end) return finish();
      const spot = spots[i];
      if (i !== order[hits]) {
        spot.querySelector('.mine-rock').animate?.([
          {translate:'0 0'}, {translate:'-4px 0'}, {translate:'4px 0'}, {translate:'0 0'}
        ], {duration:185});
        return;
      }
      if (!hits) {
        end = now + limit;
        g.frame = requestAnimationFrame(tick);
        tip.textContent = '继续点发光的矿石，或按对应数字键';
      }
      streak = hits && now - lastHit <= comboDelay ? streak + 1 : 1;
      best = Math.max(streak, best);
      lastHit = now;
      hits++;
      window.GameAudio?.play('mine');
      spot.classList.add('mine-dug');
      tally.textContent = hits + ' / ' + count;
      spot.insertAdjacentHTML('beforeend', `<span class="mine-pop" aria-hidden="true">${streak > 1 ? streak+' 连击' : '+1'}</span>`);
      for (let n=0; n<9; n++) {
        const chip = document.createElement('i');
        chip.className = 'mine-chip';
        chip.style.setProperty('--mine-angle', (n * 40 + 10) + 'deg');
        spot.append(chip);
      }
      lightNext(keyboard);
      if (hits === count) finish();
    }
    function pause() {
      if (paused !== null || finished) return;
      paused = performance.now();
      cancelAnimationFrame(g.frame);
    }
    function resume() {
      if (paused === null || document.hidden || finished) return;
      const delay = performance.now() - paused;
      paused = null;
      if (!hits) return;
      end += delay;
      lastHit += delay;
      tick();
    }
    document.addEventListener('visibilitychange', () => document.hidden ? pause() : resume(), events);
    window.addEventListener('pagehide', pause, events);
    window.addEventListener('pageshow', resume, events);
    window.addEventListener('blur', pause, events);
    window.addEventListener('focus', resume, events);
    document.addEventListener('keydown', e => {
      if (!panel.isConnected) return stop();
      if (e.defaultPrevented || e.repeat || e.altKey || e.ctrlKey || e.metaKey || finished) return;
      if (/^[1-6]$/.test(e.key)) {
        e.preventDefault();
        strike(Number(e.key)-1, true);
      } else if (e.key === 'Escape' && onCancel) {
        e.preventDefault();
        stop();
        onCancel();
      }
    }, events);
    lightNext(false);
    if (document.hidden) pause();
  }
  window.Mining = {start, stop};
})();
