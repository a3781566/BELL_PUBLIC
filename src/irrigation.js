(() => {
  'use strict';

  // I 是直渠，L 是弯渠。每种棋盘都能从两条不同的路线引水。
  const boards = ['ILLLILLILLLL', 'LLILLIILLLIL', 'LIILLILLLIIL'];
  const sides = ['左', '上', '右', '下'];
  let game;

  // 编号 0、1、2、3 顺时针指向左、上、右、下。
  function advance(i, side) {
    if ((side === 0 && i % 4 === 0) || (side === 2 && i % 4 === 3)) return -1;
    return i + [-1, -4, 1, 4][side];
  }

  // 只用于提示。枚举水源到花苗的所有路线，优先保留玩家已连通的部分。
  function routes(tiles) {
    const paths = [];
    function visit(i, enter, route) {
      if (!tiles[i] || route.some(([n]) => n === i)) return;
      const bend = tiles[i] === 'L';
      for (const turn of bend ? [1, 3] : [2]) {
        const exit = (enter + turn) % 4;
        const angle = bend ? (turn === 1 ? enter : exit) : enter % 2;
        const path = route.concat([[i, angle]]);
        if (i === 7 && exit === 2) paths.push(path);
        else visit(advance(i, exit), (exit + 2) % 4, path);
      }
    }
    visit(4, 0, []);
    return paths;
  }

  function makePuzzle(tiles, random) {
    const paths = routes(tiles);
    const angles = Array.from(tiles, () => Math.floor(random() * 4));
    const turns = ([i, target]) => (target + 4 - angles[i] % 4) % (tiles[i] === 'L' ? 4 : 2);
    function nextHint() {
      const score = p => p.findIndex(turns) * 20 - p.filter(turns).length;
      const best = paths.reduce((a, b) => score(a) >= score(b) ? a : b);
      return best.find(turns);
    }

    // 先让第一段亮起来。给两条路线都留出几处需要动手的地方。
    angles[4] = paths[Math.floor(random() * paths.length)][0][1];
    for (const path of paths) {
      let missing = path.filter(turns).length;
      for (const pair of path.slice(1)) {
        if (missing >= 3) break;
        if (!turns(pair)) {
          angles[pair[0]]++;
          missing++;
        }
      }
    }
    return { angles, nextHint, turns };
  }

  const grass = `<g stroke="#86602b" stroke-linejoin="round" stroke-width="2.8">
    <ellipse cx="0" cy="2" rx="21" ry="6" fill="#d7a25e" stroke="none"/>
    <path fill="#95c846" d="M0 1Q-17 2-21-18-9-17-5-9-9-23-1-32 8-24 6-11 13-20 22-17 15 1 0 1Z"/>
    <path fill="#b8dc5d" d="M-1-1Q-4-12 3-17 7-7-1-1Z"/>
  </g>`;
  const stone = `<path stroke-width="2.4" stroke="#b47744" stroke-linejoin="round" fill="#ebad65"
    d="M-13 3-9-6 2-10 9-5 12 3 4 7-8 6Z"/><path fill="#ffe197" d="M-10 0-8-5 2-8 6-5-3-4Z"/>`;

  function trough(d, wet = false) {
    return `<g fill="none" stroke-linejoin="round" class="${wet ? 'irr-full' : ''}">
      <path d="${d}" stroke="#784023" stroke-width="46"/>
      <path d="${d}" stroke="#e29345" stroke-width="40"/>
      <path d="${d}" stroke="#ffd688" stroke-width="36"/>
      <path d="${d}" stroke="#894520" stroke-width="30"/>
      <path d="${d}" stroke="#bd713c" stroke-width="24"/>
      <path d="${d}" stroke="#cd8145" stroke-width="18"/>
      <g class="irr-water">
        <path d="${d}" stroke="#1687c3" stroke-width="26"/>
        <path d="${d}" stroke="#39d7fc" stroke-width="20"/>
        <path d="${d}" stroke="#b8faff" stroke-width="4" stroke-linecap="round" stroke-dasharray="10 24" class="irr-ripple"/>
      </g>
    </g>`;
  }

  function tile(shape, i) {
    const bend = shape === 'L';
    const d = bend ? 'M0 50H15Q50 50 50 15V0' : 'M0 50H100';
    const joint = `<path d="M3 31h9m-9 38h9" stroke="#ae642f" stroke-width="5" stroke-linecap="round"/>
      <path d="M3 30h8m-8 38h8" stroke="#ffd993" stroke-width="2" stroke-linecap="round"/>
      <path d="M5 30v2m0 36v2" stroke="#713c24" stroke-width="3" stroke-linecap="round"/>`;
    return `<button type="button" class="irr-tile" data-tile="${i}">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <rect x="2" y="3" width="96" height="96" rx="14" fill="#d78e46" stroke="#b4733b" stroke-width="2"/>
        <rect x="2" y="1" width="96" height="93" rx="14" fill="#f8cc7b" stroke="#b4733b" stroke-width="2"/>
        <rect x="5" y="4" width="90" height="86" rx="11" fill="${i % 3 ? '#ffdc93' : '#ffd889'}"/>
        <path d="M8 20Q8 7 19 7h62" stroke="#fff0b2" stroke-width="5" fill="none" stroke-linecap="round"/>
        <g fill="#eeb866"><circle cx="18" cy="18" r="3"/><circle cx="25" cy="16" r="2"/>
          <circle cx="78" cy="80" r="3"/><circle cx="69" cy="78" r="2"/></g>
        <g class="irr-rotor">
          ${trough(d)}${joint}<g transform="rotate(${bend ? 90 : 180} 50 50)">${joint}</g>
        </g>
      </svg>
    </button>`;
  }

  const flower = `<g stroke="#794325" stroke-linejoin="round" stroke-linecap="round">
    <path d="M497 183Q506 164 530 163L546 175 549 187Q526 198 497 183Z" stroke-width="3.5" fill="#b3723b"/>
    <path d="M507 177q11-10 25-7" fill="none" stroke="#e3a05d" stroke-width="4"/>
    <g class="irr-bud" stroke-width="3.8">
      <path d="M523 175Q511 120 540 142" stroke-width="8" fill="none"/>
      <path d="M523 175Q511 120 540 142" stroke="#a3b44c" stroke-width="3.2" fill="none"/>
      <path fill="#eab14b" d="M518 155Q502 131 493 156 504 163 518 155Z"/>
      <path fill="#ffb142" d="M531 155Q525 141 538 137 554 139 548 156L541 152 537 160Z"/>
    </g>
    <g class="irr-flower" stroke-width="3.4">
      <path d="M522 175Q530 148 518 109" stroke-width="10" fill="none"/>
      <path d="M522 175Q530 148 518 109" stroke="#99c82b" stroke-width="4" fill="none"/>
      <path fill="#79c444" d="M521 159Q498 163 491 134 519 129 521 159Z"/>
      <path fill="#b2dc3f" d="M526 145Q529 118 549 122 554 145 526 145Z"/>
      <path fill="#ff7b65" d="M510 80C512 59 535 66 532 83 554 73 559 98 542 102 558 120 534 132 525 116 515 137 495 121 504 108 481 109 481 84 501 89 488 76 503 69 510 80Z"/>
      <circle cx="519" cy="98" r="15" fill="#ffe556"/>
      <path d="M512 95v2m14-2v2m-11 5q4 4 8 0" fill="none" stroke-width="2.7"/>
      <path d="m507 53 4 8m29-1 6-7m-22 4 2-11" stroke="#ff920f" stroke-width="5"/>
    </g>
  </g>`;

  const backdrop = `<svg viewBox="0 0 560 340" class="irr-scene" aria-hidden="true">
    <rect x="2" y="2" width="556" height="336" rx="24" fill="#eab76e" stroke="#844826" stroke-width="4"/>
    <rect x="6" y="6" width="548" height="323" rx="20" fill="#ffdf99" stroke="#ffeeb6" stroke-width="4"/>
    <path d="M8 230Q31 206 68 217T119 282L94 325H25Q7 325 7 303ZM553 245Q525 231 474 256L460 325H530Q553 325 553 300" fill="#f6c87a"/>
    <g stroke="#ebb76b" stroke-linecap="round" stroke-width="4" fill="none">
      <path d="M17 92q15-8 37 0M31 99h8M20 212h22M505 210q14-6 35-3M528 214h8M493 45h17M46 295h16"/>
    </g>
    <g transform="translate(35 70)">${grass}</g><g transform="translate(520 280) scale(1.2)">${grass}</g>
    <g transform="translate(48 263)">${stone}</g><g transform="translate(25 268) scale(.65)">${stone}</g>
    <g transform="translate(523 296) scale(.58)">${stone}</g><g transform="translate(53 66) scale(.6)">${stone}</g>
    <g fill="#e6ae61"><circle cx="41" cy="239" r="4"/><circle cx="49" cy="232" r="2.5"/>
      <circle cx="24" cy="285" r="2.5"/><circle cx="541" cy="236" r="3"/><circle cx="531" cy="231" r="2"/></g>
    ${trough('M33 170H81', true)}${trough('M479 170H524')}
    <ellipse cx="39" cy="174" rx="29" ry="23" fill="#42cff7" stroke="#774629" stroke-width="4"/>
    <path d="M19 179q10 11 25 6M21 168l32-3" stroke="#b2fcff" stroke-width="4" stroke-linecap="round" fill="none"/>
    <g class="irr-drop">
      <path d="M37 111Q17 135 17 147a21 21 0 0 0 42 0Q58 132 37 111Z" stroke="#2d6080" stroke-width="4" fill="#24caff" stroke-linejoin="round"/>
      <path d="M34 129Q26 139 26 144" stroke="#e2ffff" stroke-width="6" stroke-linecap="round"/>
      <path d="M39 154l12 7-12 7Z" fill="#fff"/>
    </g>
    ${flower}
  </svg>`;

  const bulb = `<svg viewBox="0 0 30 32" aria-hidden="true">
    <g stroke="#864117" stroke-width="2.6" stroke-linecap="round">
      <path d="M11 25C11 19 5 19 5 12A10 10 0 0 1 25 12C25 19 19 20 19 25Z" fill="#ffe940"/>
      <path d="M10 24h10m-8 5h6M15 23v-6l-3-3m3 3 3-3" fill="none"/>
      <path d="M10 11q0-4 5-4" stroke="#fff"/>
    </g>
  </svg>`;

  function stop() {
    if (!game) return;
    clearTimeout(game.timer);
    game.panel.remove();
    game = null;
  }

  function start(root, { onDone, random } = {}) {
    stop();
    const tiles = boards[Math.floor(random() * boards.length)];
    const {angles, nextHint, turns} = makePuzzle(tiles, random);
    const panel = document.createElement('div');
    const round = game = {panel};
    panel.className = 'irr-panel';
    panel.innerHTML = `<div class="irr-board">${backdrop}
      <div class="irr-grid">${Array.from(tiles, tile).join('')}</div>
    </div>
    <div class="irr-footer">
      <span aria-live="polite">点方块转水渠，给花苗浇水</span>
      <button type="button" class="irr-hint">${bulb}提示</button>
    </div>`;
    root.replaceChildren(panel);
    const buttons = panel.querySelectorAll('.irr-tile');
    const tip = panel.querySelector('.irr-footer span');
    const hint = panel.querySelector('.irr-hint');
    let wetCount = 0;
    let won = false;

    // 按实际开口逐格追踪，拐错方向、出界和环路都不能把水送到花苗。
    function refresh(initial = false) {
      const ports = angles.map((angle, n) => [angle % 4, (angle + (tiles[n] === 'L' ? 1 : 2)) % 4]);
      const wet = new Set();
      let i = 4, enter = 0;
      while (ports[i]?.includes(enter) && !wet.has(i)) {
        wet.add(i);
        const [a, b] = ports[i];
        const exit = a === enter ? b : a;
        buttons[i].classList.toggle('irr-reverse', enter === b);
        if (i === 7 && exit === 2) {
          won = true;
          break;
        }
        i = advance(i, exit);
        enter = (exit + 2) % 4;
      }
      buttons.forEach((button, n) => {
        button.classList.toggle('irr-wet', wet.has(n));
        button.style.setProperty('--irr-angle', angles[n] * 90 + 'deg');
        button.setAttribute('aria-label', `第${1 + Math.floor(n / 4)}行第${1 + n % 4}列，${ports[n].map(d => sides[d]).join('通')}${wet.has(n) ? '，有水' : ''}`);
      });
      if (won) {
        panel.classList.add('irr-won');
        tip.textContent = '水流过来啦，花儿开了！';
        buttons.forEach(b => b.disabled = true);
        hint.disabled = true;
        window.GameAudio?.play('success');
        round.timer = setTimeout(() => {
          if (round === game) onDone?.();
        }, 1300);
      } else if (!initial) {
        window.GameAudio?.play(wet.size > wetCount ? 'splash' : 'click');
      }
      wetCount = wet.size;
    }

    refresh(true);
    panel.addEventListener('click', event => {
      if (game !== round || won) return;
      const tile = event.target.closest('.irr-tile');
      if (tile) {
        angles[Number(tile.dataset.tile)]++;
      } else if (event.target.closest('.irr-hint')) {
        const pair = nextHint();
        if (!pair) return;
        angles[pair[0]] += turns(pair);
        buttons[pair[0]].classList.add('irr-help');
      } else return;
      refresh();
    });
    panel.addEventListener('animationend', event => event.target.classList.remove('irr-help'));
  }

  window.Irrigation = { start, stop };
})();
