(() => {
  'use strict';

  const trials = ['flood', 'dry', 'poison', 'fire'];
  const villages = ['home', 'wind', 'safe', 'grove'];
  // 生存赛拿齐四枚章后，沿陆路巡岛。每站都去下一个地点。
  const patrol = {
    home: 'silver', flood: 'silver', silver: 'fire', fire: 'dry', wind: 'dry',
    dry: 'poison', poison: 'flood', grove: 'flood', safe: 'flood', gold: 'flood'
  };

  function plan(d, pathTo) {
    const p = d.players[1], round = Math.ceil(d.turn / 2);
    const buy = [], here = p.place;
    let cash = p.cash, guard = p.active.guard || 0;
    const lives = () => p.active.magic ? Infinity : p.life + guard;
    const distance = id => pathTo(id).length - 1;
    const nearest = ids => ids.sort((a, b) => distance(a) - distance(b))[0];
    function order(id, reserve = 0) {
      const cost = window.BoardMarket.price(p, id);
      if (!d.stock[id] || cash <= cost + reserve) return false;
      buy.push(id);
      cash -= cost;
      return true;
    }

    // 保留最后一枚金币。没有自行车时只在本站行动。
    const bike = p.active.bike || p.bag.bike || order('bike');
    if (round === 2 && bike && p.life >= 3 && !p.bag.gloves && order('gloves', 10000)) {
      return {buy, dest:here, action:'hunt'};
    }
    const opening = round === 1 && !p.clear.length;
    const pending = trials.filter(id => !p.clear.includes(id));
    let dest = opening ? 'gold' : nearest(pending) || patrol[here];
    if (d.goal === 'survive' && round > 8 && dest === here) dest = patrol[here];
    if (!bike) dest = here;
    const speed = p.active.speed || (opening && distance(dest) > 2 && order('speed', 3000));
    const steps = speed ? 3 : 2;

    // 生存赛后半程靠已有装备继续前进，避免通过反复补给无限延长比赛。
    const prepare = d.goal !== 'survive' || round <= 8;
    const healCost = p.active.free ? 0 : 1000;
    if (prepare && lives() <= 2 && d.claims[here] === 1 && cash > healCost) {
      return {buy, dest: here, action: 'heal'};
    }
    if (prepare && bike && distance(dest) && lives() - Math.min(steps, distance(dest)) <= 1) {
      if (!guard && (order('shield', 1000) || order('seal', 1000))) guard++;
      if (lives() <= distance(dest)) {
        const shelter = nearest(villages.filter(id => d.claims[id] === 1 && distance(id) < lives()));
        if (shelter && cash > healCost) dest = shelter;
      }
    }
    const path = pathTo(dest);
    const move = Math.min(steps, path.length - 1);
    const stop = path[move];
    let action = 'wait';
    if (trials.includes(stop)) action = 'trial';
    else if (stop === 'gold' || stop === 'silver') action = 'mine';
    else if (villages.includes(stop)) {
      if (d.claims[stop] === 1) {
        if (prepare && p.life - Math.max(0, move - guard) < 10 && cash > healCost) action = 'heal';
      } else if (stop !== d.players[0].base && cash > 3000) action = 'claim';
    }
    return {buy, dest, action};
  }

  window.Rival = {plan};
})();
