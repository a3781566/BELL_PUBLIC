(() => {
  'use strict';

  const goal = 8;
  let game;

  // 远山与栅栏在火苗后面，近处的草丛和花朵沿边缘摆放。
  const meadow = `
    <svg class="fire-meadow" viewBox="0 0 520 324" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="fire-lawn" x2="0" y2="1">
          <stop stop-color="#90ce68"/><stop offset=".25" stop-color="#deeb86"/>
          <stop offset=".72" stop-color="#bce169"/><stop offset="1" stop-color="#7fc45d"/>
        </linearGradient>
        <g id="fire-bush">
          <path fill="#43966a" stroke="#3d7452" stroke-width="2.8" d="M-58 7q-19-26 13-32-1-35 30-25 19-30 40 0 19-2 19 18 30 3 24 23Q62 22 5 15T-58 7Z"/>
          <path fill="#73c954" d="M-59-6q-4-15 18-14-7-32 28-26 14-29 36 0 19-2 16 20 22-3 25 15-12-7-19 1T19-9Q6 8-8-9q-16 11-24-4-16 0-27 7Z"/>
          <path fill="none" stroke="#bae76c" stroke-width="7" stroke-linecap="round" d="M-28-33q2-5 12-5m14-9q6-10 17-1M30-29l-5-4M5-19l6-2"/>
          <path fill="#338559" d="m-15 4-14-15 19 11 4-16 4 14 19-11L5 7Z"/>
        </g>
        <g id="fire-post" stroke="#76422b" stroke-width="2.6" stroke-linejoin="round">
          <path fill="#ac603b" d="M-11 0v-54l10-9 12 8v55Q1 4-11 0Z"/>
          <path fill="#e5a95e" stroke="none" d="M-9-3v-50l8-8 6 6 1 51Z"/>
          <path fill="none" stroke="#ffe398" d="M-7-16v-36l5-5"/>
          <circle cx="1" cy="-39" r="2.3" fill="#dae3c9"/>
          <circle cx="0" cy="-14" r="2.3" fill="#dae3c9"/>
        </g>
        <g id="fire-flower">
          <path d="M0 0q-10-17-15-11Q-13 1 0 0T14-9Q8-14 0 0" fill="#4a9b44"/>
          <g fill="currentColor" stroke="#846444" stroke-width="1.4" transform="translate(0 -13)">
            <path d="M0-6c-7-12-15 0-8 4-13 1-7 13 2 9 0 13 13 9 11 0 9 6 15-7 3-9 9-9-4-14-8-4Z"/>
            <circle r="5" fill="#ffbf2e"/>
          </g>
        </g>
        <path id="fire-tuft" fill="#68ae51" d="M-16-11Q-3-7 0 0q-4-6-3-17 6 5 7 13 4-8 13-9L8 0H-5Z"/>
      </defs>
      <rect width="520" height="100" fill="#94ddec"/>
      <path d="M0 14Q99-26 210 35 308-25 431 16L520 0V90H0Z" fill="#76ba9b"/>
      <path d="M0 0Q82 26 163 13T348 26Q437 4 520 16V90H0Z" fill="#61aa73"/>
      <path d="M0 69Q269 40 520 73V324H0Z" fill="url(#fire-lawn)"/>
      ${[0,101,179,276,383,460,527].map((x,i) =>
        `<use href="#fire-bush" transform="translate(${x} ${50 + (i % 3) * 7}) scale(${1 + i%2 * .25})"/>`).join('')}
      <g transform="rotate(-1.5 260 50)">
        <path fill="#c17e46" stroke="#75422a" stroke-width="3" d="M0 29H520V44H0ZM0 57 520 53V69L0 71Z"/>
        <path fill="none" stroke="#ffcf79" stroke-width="4" d="M0 33H520M0 61 520 57"/>
        ${[38,124,211,304,388,481].map((x,i) =>
          `<use href="#fire-post" transform="translate(${x} 76) rotate(${i%2 ? 3 : -4})"/>`).join('')}
      </g>
      <path fill="#97cd59" d="M0 77Q126 82 202 76T520 71V83L382 91 402 85 256 88 214 85 281 81 134 87 130 83 0 91Z"/>
      <path fill="#fff7ab" opacity=".5" d="M0 102 131 90 86 98 220 97 87 107ZM520 168l-184 12 60 1-161 13 169-1 116-15ZM8 215l147-17-109 17 48 2-64 9ZM165 271l174-16-69 14 74-3-107 11Z"/>
      ${[[15,111],[111,83],[356,77],[513,104],[18,235],[510,252],[61,372],[180,389],[369,388],[490,370]].map(([x,y]) =>
        `<use href="#fire-bush" transform="translate(${x} ${y}) scale(${y>300 ? 1.55 : .58})"/>`).join('')}
      ${[[70,89],[175,98],[296,89],[424,79],[121,164],[207,188],[408,155],[66,210],[326,202],[424,239],[89,299],[223,296],[375,302]].map(([x,y],i) =>
        `<use href="#fire-tuft" transform="translate(${x} ${y}) scale(${i%2 ? .66 : .9})"/>`).join('')}
      ${[[35,90],[50,85],[107,73],[145,85],[240,89],[347,69],[365,77],[489,90],[15,209],[117,185],[260,182],[402,175],[494,216],[21,300],[50,310],[168,317],[349,310],[469,302],[490,288]].map(([x,y],i) =>
        `<use href="#fire-flower" color="${['#fffce1','#ff9683','#fffce1','#ffe57a'][i%4]}" transform="translate(${x} ${y}) scale(${.42 + i%3 * .1 + (y>280 ? .3 : 0)})"/>`).join('')}
    </svg>`;

  const flame = `<svg class="fire-flame" viewBox="0 0 100 108" aria-hidden="true">
    <ellipse cx="50" cy="97" rx="37" ry="8" fill="#965334" opacity=".36"/>
    <g class="fire-flicker" stroke-linejoin="round">
      <path fill="#ff602a" stroke="#783023" stroke-width="4" d="M16 47Q22 57 28 56C20 29 49 29 44 5Q69 17 67 42Q79 39 77 25C109 67 87 98 52 98Q4 99 16 47Z"/>
      <path fill="#ffb220" d="M25 62Q36 72 34 57C33 40 53 33 51 23C65 42 54 60 65 56Q78 54 80 45Q100 88 54 96Q23 98 25 62Z"/>
      <path fill="#ffea61" d="M25 73Q36 79 42 65T49 46Q63 56 59 74Q69 68 71 61C83 86 68 96 51 96Q32 96 25 73Z"/>
      <path fill="#fffaad" d="M41 92Q39 84 48 77Q61 88 63 93Q49 98 41 92"/>
      <g stroke="#6f3428" stroke-width="4.7" stroke-linecap="round" fill="none">
        <path d="M36 64v5m29-5v5m-21 3q6 7 13 0"/>
        <path stroke="#f17935" d="M27 74h5m36 0h5"/>
        <path stroke="#ffdeb0" d="M34 45q1-5 7-10"/>
      </g>
    </g>
    <g fill="#ffc833" stroke="#c14729" stroke-width="1.7">
      <path class="fire-ember" d="M22 40q-10 1-5-12 13 8 5 12Z"/>
      <path class="fire-ember" d="M67 17q-6-3 1-11 6 9-1 11Z"/>
    </g>
  </svg>`;

  const splash = `<svg class="fire-sprout" viewBox="0 0 100 108" aria-hidden="true">
    <ellipse cx="50" cy="95" rx="27" ry="6" fill="#509641" opacity=".46"/>
    <use href="#fire-flower" transform="translate(52 94) scale(1.45)" color="#fffefa"/>
    <use href="#fire-flower" transform="translate(33 96) scale(.82)" color="#ff98ab"/>
  </svg>
  <span class="fire-ring"></span>
  ${Array.from({length:10}, (_, i) => `<i class="fire-spray" style="--fire-a:${i*36}deg;--fire-d:${i%2 ? 48 : 63}%"></i>`).join('')}`;

  function stop() {
    if (!game) return;
    game.events.abort();
    cancelAnimationFrame(game.frame);
    clearTimeout(game.timeout);
    game.panel.remove();
    game = null;
  }

  function start(root, {onDone, onFail, extra=0, random}) {
    const limit = 15000 + extra*1000;
    stop();
    const panel = document.createElement('div');
    panel.className = 'fire-panel';
    panel.innerHTML = `
      <div class="fire-score">
        <svg width="22" height="22" viewBox="0 0 28 28" aria-hidden="true">
          <g stroke="#673921" stroke-width="2.6" stroke-linecap="round">
            <path d="M11 2h6m4 6 2-2M14 2v4"/>
            <circle cx="14" cy="16" r="10" fill="#ffc559"/>
            <path d="M14 10v6l4 2" fill="none"/>
          </g>
        </svg>
        <span class="fire-time">${limit/1000} 秒</span>
        <div class="fire-track"><div class="fire-fill"></div></div>
        <span class="fire-tally" aria-live="polite">0 / 8</span>
      </div>
      <div class="fire-field">${meadow}</div>
      <div class="fire-tip" aria-live="polite">点灭 8 朵小火苗，点中第一朵才计时</div>`;
    root.replaceChildren(panel);
    const g = game = {panel, events:new AbortController()};
    const options = {signal: g.events.signal};
    const field = panel.querySelector('.fire-field');
    const tip = panel.querySelector('.fire-tip');
    const tally = panel.querySelector('.fire-tally');
    const time = panel.querySelector('.fire-time');
    const fill = panel.querySelector('.fire-fill');
    const order = Array.from({length:goal}, (_,i) => i);
    for (let i = goal - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    let shown = 0, hits = 0, end = 0, next = 0, paused = null, finished = false;

    // 每个位置只用一次。扑灭后留下小花，直到满地开花。
    function spawn(delay = 0) {
      const i = order[shown++];
      const slot = document.createElement('div');
      slot.className = 'fire-slot';
      slot.style.left = (14 + i%4 * 24) + '%';
      slot.style.top = ((i < 4 ? 41 : 76) + (i%2 ? -2 : 1)) + '%';
      const button = document.createElement('button');
      button.className = 'fire-target';
      button.type = 'button';
      button.setAttribute('aria-label', '扑灭第 ' + (i+1) + ' 号火苗');
      button.innerHTML = flame;
      button.style.animationDelay = delay + 'ms';
      button.addEventListener('click', e => {
        const now = performance.now();
        if (paused !== null || finished || game !== g || !button.isConnected) return;
        if (hits && now >= end) return finish();
        if (!hits) {
          end = now + limit;
          tip.textContent = '继续点火苗，让草地开满花！';
          g.frame = requestAnimationFrame(tick);
        }
        if (shown - hits === 3) next = now + 460;
        hits++;
        tally.textContent = hits + ' / ' + goal;
        slot.innerHTML = splash;
        window.GameAudio?.play('splash');
        if (hits === goal) return finish();
        if (!e.detail) field.querySelector('button')?.focus({preventScroll:true});
      }, options);
      slot.append(button);
      field.append(slot);
    }

    function finish() {
      finished = true;
      cancelAnimationFrame(g.frame);
      const won = hits === goal;
      tip.textContent = won ? '火苗都灭了，花儿又开啦！' : '时间到啦！';
      g.timeout = setTimeout(() => {
        if (game !== g) return;
        const connected = panel.isConnected;
        stop();
        if (connected) (won ? onDone : onFail)();
      }, won ? 650 : 350);
    }

    function tick() {
      if (game !== g || finished || paused !== null) return;
      if (!panel.isConnected) return stop();
      const now = performance.now();
      const remaining = Math.max(0, end - now);
      const label = Math.ceil(remaining/1000) + ' 秒';
      if (time.textContent !== label) time.textContent = label;
      fill.style.transform = 'scaleX(' + (remaining / limit) + ')';
      if (remaining < 3000) fill.classList.add('fire-low');
      if (!remaining) return finish();
      if (shown < goal && shown - hits < 3 && now >= next) {
        spawn();
        next = now + 460;
      }
      g.frame = requestAnimationFrame(tick);
    }

    function pause() {
      if (paused !== null || finished) return;
      paused = performance.now();
      cancelAnimationFrame(g.frame);
      panel.classList.add('fire-paused');
    }
    function resume() {
      if (paused === null || document.hidden || finished) return;
      const delay = performance.now() - paused;
      paused = null;
      panel.classList.remove('fire-paused');
      if (!hits) return;
      end += delay;
      next += delay;
      tick();
    }
    document.addEventListener('visibilitychange', () => document.hidden ? pause() : resume(), options);
    window.addEventListener('pagehide', pause, options);
    window.addEventListener('pageshow', resume, options);
    window.addEventListener('blur', pause, options);
    window.addEventListener('focus', resume, options);
    for (let i=0; i<3; i++) spawn(i*150);
    if (document.hidden) pause();
  }
  window.FireRescue = {start, stop};
})();
