(() => {
  'use strict';
  const gear = {
    gloves: ['星星手套', 3000, 'gloves', '战斗攻击 +2，买下自动穿戴。'],
    vest: ['橡果背心', 5000, 'vest', '每场战斗的体力 +5。'],
    charm: ['月光吊坠', 8000, 'charm', '获得的经验增加 50%。']
  };
  const monsters = [
    {name:'芽芽团', pic:'sprout', hp:12, power:2, xp:50, coins:2000, level:1},
    {name:'熔岩仔', pic:'magma', hp:24, power:3, xp:90, coins:4000, level:3},
    {name:'紫晶兽', pic:'crystal', hp:45, power:5, xp:140, coins:7500, level:6}
  ];
  // 关闭随机性时，每次小游戏使用相同的排列，不受其他游戏和动画影响。
  function generator(enabled) {
    if (enabled) return Math.random;
    let seed = 12345;
    return () => (seed = seed * 16807 % 2147483647) / 2147483647;
  }
  const cap = 900;
  const level = p => 1 + Math.floor(p.xp / 100);
  const stats = p => ({
    attack: 2 + level(p) + (p.bag.gloves ? 2 : 0),
    hp: 6 + level(p) * 2 + (p.bag.vest ? 5 : 0)
  });
  function restore(p, fallback) {
    p.xp = Number.isSafeInteger(p.xp) && p.xp >= 0 ? Math.min(cap, p.xp) : Math.min(cap, fallback);
  }
  function gain(p, amount) {
    const before = level(p);
    const earned = Math.min(cap - p.xp, Math.floor(amount * (p.bag.charm ? 1.5 : 1)));
    if (!earned) return '';
    p.xp += earned;
    return '经验 +' + earned + (level(p) > before ? '，升到 Lv.' + level(p) + '！' : '。');
  }
  function mining(p, hits, random) {
    const lucky = hits > 0 && p.xp < cap && random && Math.random() < .25;
    return (lucky ? '挖到经验宝石！' : '') + gain(p, hits * 5 + (lucky ? 20 : 0));
  }
  function profile(p) {
    const {attack,hp} = stats(p);
    const progress = p.xp === cap ? '已满级' : '经验 ' + p.xp % 100 + ' / 100';
    const worn = Object.keys(gear).filter(id=>p.bag[id]).map(id=>gear[id][0]);
    return `<div class="fighter"><b>Lv.${level(p)}　${progress}</b>
      <div class="experience"><i style="width:${p.xp === cap ? 100 : p.xp%100}%"></i></div>
      攻击 ${attack}　体力 ${hp}　击败 ${p.kills||0} 只
      <small>${worn.join(' · ') || '尚未穿戴个人装备'}</small></div>`;
  }
  function encounter(p, monster, random) {
    return {...stats(p), monster, left:monster.hp, round:1, heavy:false, random};
  }
  function strike(b, defend) {
    const counter = defend && b.heavy;
    const crit = !defend && b.random && Math.random() < .2;
    const damage = counter || crit ? 2*b.attack : defend ? 1 : b.attack;
    b.left = Math.max(0,b.left-damage);
    const loss = !b.left || counter ? 0 : defend ? 1 : b.monster.power + (b.heavy ? 3 : 0);
    b.hp = Math.max(0,b.hp-loss);
    b.round++;
    b.heavy = b.random ? Math.random() < .4 : b.round % 3 === 2;
    return (counter?'完美反击':crit?'幸运暴击':defend?'格挡':'进攻')+'！怪物 −'+damage+(loss?'，你 −'+loss:'，你没有受伤');
  }
  function reward(p, b, wallet) {
    const bonus = b.random && Math.random() < .25;
    const money = b.monster.coins * (bonus ? 1.5 : 1);
    p[wallet] += money;
    p.kills = (p.kills || 0) + 1;
    return {money,bonus,exp:gain(p,b.monster.xp)};
  }

  // 只在选定怪物时消耗对战行动。每场的体力独立于地图爱心。
  function open(p, ui) {
    const {modal,actions,coin,random,sound,stars,begin,finish,again,back,shop} = ui;
    const choices = monsters.map((m,i)=>`<button class="opponent" data-monster="${i}">
      ${icon(m.pic)}<span><b>${m.name}</b>　建议 Lv.${m.level}<small>体力 ${m.hp} · 攻击 ${m.power} · ${m.xp} 基础经验</small></span>${coin(m.coins)}</button>`).join('');
    modal(icon('sprout')+'打怪练级',profile(p)+`<div class="opponentList">${choices}</div>
      <p class="tip">选一只开战。每升一级，攻击 +1，体力 +2。<br>战败扣 1 颗心。${begin?'开战消耗本回合行动，退出也算。':'每场开始时战斗体力全满。'}</p>`+
      actions(back,shop),'arena');
    const root = document.querySelector('#content');
    root.querySelectorAll('[data-monster]').forEach(button => button.onclick = () => {
      if (begin) begin();
      const b = encounter(p, monsters[button.dataset.monster], random);
      const m = b.monster;
      modal(icon(m.pic)+m.name,'<div id="battle"></div>','trial arena');
      const container = root.querySelector('#battle');
      const scenery = document.createElement('img');
      scenery.className='battleScenery';
      scenery.alt='';
      scenery.src=document.querySelector('#island').src;
      function bar(name,left,max) {
        return `<div>${name}　${left}/${max}<div class="battleHp"><i style="width:${100*left/max}%"></i></div></div>`;
      }
      function draw(note) {
        container.innerHTML = `<div class="lifeBars">${bar(p.name,b.hp,stats(p).hp)}${bar(m.name,b.left,m.hp)}</div>
          <div class="battleField${b.round>1?' clash':''}"><span>第 ${b.round} 招</span>${icon('hero')}${icon(m.pic)}</div>
          <p aria-live="polite">${note}</p>
          <div class="intent ${b.heavy?'heavy':''}">${b.heavy?'猛扑来了！点反击可挡住伤害，打出双倍攻击':'怪物将轻撞 · 伤害 '+m.power+'，建议进攻'}</div>
          <div class="actions"><button class="btn" data-strike>进攻 · ${b.attack}</button>
          <button class="btn gold" data-defend>${icon('shield')}${b.heavy?'反击 · '+2*b.attack:'格挡 · 1'}</button></div>`;
        container.querySelector('.battleField').prepend(scenery);
        container.querySelector('[data-strike]').onclick = () => turn(false);
        container.querySelector('[data-defend]').onclick = () => turn(true);
      }
      function turn(defend) {
        if (!b.hp || !b.left) return;
        const note = strike(b,defend);
        if (b.hp && b.left) {
          sound(defend?'shield':'step');
          return draw(note);
        }
        const win = !b.left;
        const prize = win ? reward(p,b,begin?'cash':'coins') : null;
        const detail = finish(win);
        if (detail === null) return; // 棋局结束，保留胜负面板。
        sound(win?'success':'danger');
        if (win) stars();
        const text = win ? (prize.bonus?'幸运宝箱！奖励多一半<br>':'')+'获得 '+coin(prize.money)+'　'+prize.exp : detail;
        modal(win?'打怪成功':'再练练吧',ui.big(win?'star':m.pic,win?'击败了'+m.name:'体力耗尽了',text)+profile(p)+actions(back,again));
      }
      draw(random?'有机会打出双倍暴击，获胜还可能发现宝箱！':'轻撞时进攻，猛扑时反击。');
    });
  }
  window.Adventure = {gear,monsters,generator,level,restore,gain,mining,profile,encounter,strike,reward,open};
})();
