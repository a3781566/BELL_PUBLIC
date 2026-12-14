(() => {
  'use strict';

  // 首次操作后才启动音频，不需要加载音频文件。
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  let ctx, grit, effects, music, timer, nextBeat, beat;
  let soundOn = true, musicOn = false, away = false, foot = 0;
  const hidden = () => away || document.hidden;
  const hz = note => 440 * Math.pow(2, (note - 69) / 12);

  function channel() {
    const gain = ctx.createGain();
    gain.connect(ctx.destination);
    return gain;
  }

  function fade(bus) {
    if (!bus) return;
    bus.gain.setTargetAtTime(0, ctx.currentTime, 0.014);
    setTimeout(() => bus.disconnect(), 110);
  }

  function tone(bus, freq, at, length, level, type = 'sine', to = freq, attack = .007) {
    const osc = ctx.createOscillator();
    const vol = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    if (freq !== to) osc.frequency.exponentialRampToValueAtTime(to, at + length * .75);
    vol.gain.setValueAtTime(0, at);
    vol.gain.linearRampToValueAtTime(level, at + attack);
    vol.gain.exponentialRampToValueAtTime(.0001, at + length);
    osc.connect(vol);
    vol.connect(bus);
    osc.start(at);
    osc.stop(at + length + .01);
  }

  function bell(bus, pitch, at, length, level) {
    const f = hz(pitch);
    tone(bus, f, at, length, level);
    tone(bus, f * 2.002, at, length * .54, level * .27);
    tone(bus, f * 4.04, at, length * .23, level * .067);
  }

  function crunch(at, freq, level) {
    if (!grit) {
      grit = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .1), ctx.sampleRate);
      const data = grit.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 4);
      }
    }
    const noise = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    noise.buffer = grit;
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    gain.gain.value = level;
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(effects);
    noise.start(at);
  }

  const sounds = {
    click(t) {
      tone(effects, 610, t, .093, .084, 'sine', 850);
      tone(effects, 890, t, .042, .026, 'triangle', 1300);
    },
    step(t) {
      const f = ++foot % 2 ? 230 : 195;
      tone(effects, f, t, .114, .071, 'triangle', 78);
      crunch(t, f * 4, .078);
    },
    splash(t) {
      crunch(t, 2100, .09);
      tone(effects, 395, t, .14, .089, 'sine', 1020, .02);
      tone(effects, 599, t + .053, .17, .064, 'sine', 1300, .023);
      tone(effects, 808, t + .122, .12, .038, 'sine', 1650);
    },
    mine(t) {
      crunch(t, 1750, .19);
      tone(effects, 375, t, .19, .13, 'triangle', 94);
      bell(effects, 81, t + .015, .43, .061);
      crunch(t + .092, 820, .09);
    },
    danger(t) {
      tone(effects, 440, t, .24, .093, 'triangle', 262);
      tone(effects, 330, t + .16, .4, .093, 'triangle', 165);
    },
    error(t) {
      tone(effects, 370, t, .18, .075, 'triangle', 312);
      tone(effects, 294, t + .09, .21, .075, 'triangle', 247);
    },
    open: t => chime(t, [67, 74], .064, .38),
    coin: t => chime(t, [83, 88], .085, .5),
    buy: t => chime(t, [76, 81, 85], .07, .47),
    success: t => chime(t, [74, 78, 81, 86], .097, .67),
    heal: t => chime(t, [69, 73, 76, 81, 85], .105, .83),
    shield(t) {
      tone(effects, 294, t, .37, .064, 'sine', 1175, .055);
      chime(t + .05, [74, 81, 86], .079, .93);
    },
    win(t) {
      chime(t, [62, 66, 69, 74, 0, 73, 74, 78, 0, 81], .13, 1);
      chime(t + 1.17, [62, 69, 74, 78, 86], .05, 1.45);
    }
  };

  function chime(t, notes, step, length) {
    notes.forEach((n, i) => {
      if (n) bell(effects, n, t + i * step, length, .082);
    });
  }

  // D 大调。每行一个小节，前四个音是分解和弦，后面是八分音符旋律。
  const tune = [
    [50, 57, 62, 66,  0, 69, 74,  0, 78,  0, 76, 74],
    [49, 57, 61, 64, 76,  0,  0, 69,  0,  0, 73,  0],
    [47, 54, 57, 62, 74,  0, 78,  0, 81,  0, 78,  0],
    [43, 50, 59, 62,  0, 76, 74,  0,  0,  0,  0,  0],
    [52, 59, 62, 67, 71,  0, 74,  0, 76,  0, 78, 76],
    [54, 57, 61, 64, 73,  0,  0, 69,  0,  0,  0,  0],
    [43, 50, 59, 62,  0, 71, 74,  0, 78,  0, 74,  0],
    [45, 52, 57, 61, 76,  0,  0,  0,  0,  0, 69,  0],
    [50, 57, 62, 66, 78,  0,  0, 76, 74,  0, 69,  0],
    [54, 57, 61, 64, 73,  0,  0,  0, 76,  0,  0,  0],
    [43, 50, 59, 62,  0, 71, 74,  0, 79,  0, 78, 76],
    [54, 57, 62, 66, 78,  0,  0, 74,  0,  0,  0,  0],
    [52, 59, 62, 67,  0, 69, 71,  0, 74,  0, 76,  0],
    [47, 54, 57, 62, 78,  0,  0, 81,  0,  0, 78,  0],
    [45, 52, 55, 61, 76,  0, 74,  0, 73,  0, 69,  0],
    [50, 57, 62, 66, 74,  0,  0,  0,  0,  0,  0,  0]
  ];

  function schedule() {
    if (!music || ctx.state !== 'running' || hidden()) return;
    const now = ctx.currentTime;
    if (nextBeat < now) nextBeat = now + .025;
    while (nextBeat <= now + .3) {
      const bar = tune[Math.floor(beat / 8)];
      const i = beat % 8;
      const t = nextBeat + (i % 2 ? .024 : 0);
      const strum = [0, 1, 2, -1, 3, 1, 2, -1][i];
      if (strum >= 0) {
        const f = hz(bar[strum]);
        tone(music, f, t, i ? .86 : 1.85, i ? .026 : .05, 'triangle', f, .019);
        tone(music, f * 2, t, .31, .008);
      }
      if (bar[4 + i]) bell(music, bar[4 + i], t, 1.32, i % 2 ? .03 : .039);
      nextBeat += 30 / 88;
      beat = (beat + 1) % (8 * tune.length);
    }
  }

  function syncMusic() {
    if (ctx && ctx.state === 'running' && musicOn && !hidden()) {
      if (music) return;
      music = channel();
      beat = 0;
      nextBeat = ctx.currentTime + .05;
      schedule();
      timer = setInterval(schedule, 110);
    } else {
      clearInterval(timer);
      fade(music);
      music = null;
    }
  }

  function unlock() {
    if (!AudioContext || hidden() || (!soundOn && !musicOn)) return;
    try {
      if (!ctx) {
        ctx = new AudioContext();
        ctx.onstatechange = syncMusic;
      }
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      syncMusic();
    } catch { /* 浏览器禁止音频时保留静音游戏。 */ }
  }

  function play(name) {
    if (!soundOn || hidden() || !Object.hasOwn(sounds, name)) return;
    unlock();
    if (!ctx || ctx.state === 'closed') return;
    effects ||= channel();
    sounds[name](ctx.currentTime + .003);
  }

  function setSound(enabled) {
    soundOn = !!enabled;
    if (!soundOn) {
      fade(effects);
      effects = null;
    }
  }

  function setMusic(enabled) {
    musicOn = !!enabled;
    if (musicOn) unlock();
    else syncMusic();
  }

  function visibility() {
    if (!ctx) return;
    if (hidden()) {
      syncMusic();
      if (effects) effects.disconnect();
      effects = null;
      ctx.suspend().catch(() => {});
    } else unlock();
  }

  document.addEventListener('visibilitychange', visibility);
  window.addEventListener('pagehide', () => { away = true; visibility(); });
  window.addEventListener('pageshow', () => { away = false; visibility(); });
  window.GameAudio = { unlock, play, setSound, setMusic };
})();
