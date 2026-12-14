'use strict';
const assert = require('node:assert/strict');
global.window = {};
require('../src/adventure.js');
require('../src/market.js');
require('../src/rival.js');
const {Rival, BoardMarket: market} = window;
const roads = ('home-silver home-gold home-flood silver-fire silver-gold fire-wind wind-gold ' +
  'wind-dry gold-flood gold-dry dry-poison poison-grove grove-safe safe-flood').split(' ').map(s => s.split('-'));
const bases = ['home', 'safe', 'grove', 'wind'];

function route(from, to) {
  const queue = [[from]], seen = new Set([from]);
  for (const path of queue) {
    const end = path.at(-1);
    if (end === to) return path;
    for (const road of roads) {
      if (!road.includes(end)) continue;
      const next = road.find(id => id !== end);
      if (seen.has(next)) continue;
      seen.add(next);
      queue.push([...path, next]);
    }
  }
  assert.fail('路线不在陆地上 ' + from + ' → ' + to);
}
function match(base = 'safe', enemy = 'home', goal = 'rescue') {
  const p = {base, place:base, life:10, cash:20000, active:{}, bag:{}, clear:[]};
  return {turn:2, goal, players:[{base:enemy},p], stock:market.initial(), claims:{[base]:1, [enemy]:0}};
}
function plan(d) {
  const before = structuredClone(d);
  const result = Rival.plan(d, id => route(d.players[1].place, id));
  assert.deepEqual(d, before);
  assert.deepEqual(result, Rival.plan(d, id => route(d.players[1].place, id)));
  assert.ok(!result.buy.some(id => ['boat','magic','key'].includes(id)));
  return result;
}
function simulate(base, enemy, goal, miss) {
  const d = match(base, enemy, goal), p = d.players[1];
  let trials = 0, previous;
  for (let round = 1; round <= 24; round++) {
    d.turn = round * 2;
    const {buy,dest,action} = plan(d);
    if (round === 1) assert.equal(dest,'gold');
    for (const id of buy) {
      assert.equal(market.buy(p,d.stock,id),'');
      assert.equal(market.use(p,id),'');
    }
    assert.ok(p.active.bike && p.cash > 0);
    const path = route(p.place, dest).slice(1,p.active.speed ? 4 : 3);
    if (round > 8 && goal === 'survive') assert.ok(path.length);
    for (const id of path) {
      market.damage(p,1);
      if (!p.life) {
        assert.equal(goal,'survive', '救援赛不应在途中耗尽生命');
        return round;
      }
      p.place = id;
    }
    if (round === 1) assert.equal(p.place, 'gold');
    if (action === 'mine') {
      assert.ok(['silver','gold'].includes(p.place));
      assert.notEqual(previous,p.place);
      p.cash += p.place === 'gold' ? 30000 : 6000;
    } else if (action === 'hunt') {
      assert.equal(round,2);
      assert.ok(p.active.gloves);
      p.cash += 2000;
    } else if (action === 'trial') {
      assert.ok(['fire','flood','poison','dry'].includes(p.place));
      if (++trials === miss) market.damage(p,1);
      else if (p.clear.includes(p.place)) p.cash += 1000;
      else { p.clear.push(p.place); p.cash += 3000; }
    } else if (action === 'claim') {
      assert.ok(bases.includes(p.place) && p.place !== enemy && d.claims[p.place] !== 1);
      d.claims[p.place] = 1;
      p.cash -= 3000;
    } else if (action === 'heal') {
      assert.equal(d.claims[p.place],1);
      assert.ok(p.life < 10);
      p.cash -= 1000;
      p.life++;
    } else assert.equal(action, 'wait');
    previous = p.place;
    assert.ok(p.cash > 0);
    if (goal === 'rescue' && p.clear.length === 4) {
      assert.ok(round >= 5 && round <= 12);
      return round;
    }
  }
  assert.fail('电脑停滞或无限循环');
}

const d = match(), p = d.players[1];
d.stock.bike = 0;
assert.deepEqual(plan(d), {buy:[],dest:'safe',action:'wait'});
d.stock.bike = 1;
p.cash = 3000;
assert.deepEqual(plan(d), {buy:[],dest:'safe',action:'wait'});
d.turn = 8;
p.active.bike = true;
p.life = 1;
assert.equal(plan(d).action,'heal');
p.place = 'dry';
p.cash = 20000;
p.clear = ['flood','dry'];
d.stock.shield = 0;
assert.deepEqual(plan(d), {buy:['seal'],dest:'poison',action:'trial'});
p.active.guard = 2;
assert.deepEqual(plan(d).buy, []);

for (const goal of ['rescue','survive']) {
  const rounds = [];
  for (const base of bases) for (const enemy of bases) if (base !== enemy) {
    for (let miss = 0; miss <= 4; miss++) rounds.push(simulate(base, enemy, goal, miss));
  }
  console.log(goal, rounds.length, '局通过，电脑行动', Math.min(...rounds), '至', Math.max(...rounds), '次');
}
