'use strict';

const assert = require('node:assert/strict');
global.window = {};
require('../src/adventure.js');
require('../src/market.js');
const {catalog, initial, price, buy, use, restock, damage, sell} = window.BoardMarket;
const player = cash => ({cash, life: 3, bag: {}, active: {}, gold: 150, silver: 200});
const stock = initial(), a = player(3000), b = player(1000000);

assert.equal(Object.keys(catalog).length, 14);
assert.ok(Object.values(stock).every(n => n === 5));
assert.equal(restock(stock), 0);
assert.ok(buy(a, stock, 'boat'));
assert.ok(buy(a, stock, 'constructor'));
assert.ok(use(a, 'bike'));
assert.equal(buy(a, stock, 'bike'), '');
assert.equal(a.cash, 0);
assert.equal(stock.bike, 4);
assert.equal(initial().bike, 5);
assert.deepEqual(a.active, {});
assert.deepEqual(b.bag, {});
assert.equal(use(a, 'bike'), '');
assert.equal(a.active.bike, true);
assert.equal(use(a, 'bike'), '');
assert.equal(a.active.bike, false);

for (const id of ['half', 'free', 'boat', 'speed']) {
  assert.equal(buy(b, stock, id), '');
  assert.ok(buy(b, stock, id));
  assert.equal(stock[id], 4);
  if (id === 'half') assert.equal(price(b, 'speed'), 5000);
  assert.equal(use(b, id), '');
  assert.equal(b.active[id], true);
  assert.equal(b.bag[id], 1);
  assert.ok(buy(b, stock, id));
  if (id !== 'boat') assert.ok(use(b, id));
}
assert.equal(price(b, 'speed'), 2500);
assert.equal(price(a, 'speed'), 5000);
assert.equal(b.cash, 875000);
assert.equal(use(b, 'boat'), '');
assert.equal(b.active.boat, false);

for (let i = 0; i < 5; i++) assert.equal(buy(b, stock, 'cards'), '');
assert.equal(stock.cards, 0);
assert.equal(b.bag.cards, 25);
const balance = b.cash;
assert.ok(buy(b, stock, 'cards'));
assert.equal(b.cash, balance);
assert.equal(restock(stock), 7);
assert.equal(stock.cards, 2);
assert.equal(restock(stock), 2);
assert.equal(restock(stock), 1);
assert.deepEqual(stock, initial());

for (const id of ['seal', 'shield', 'triple', 'key', 'key']) {
  assert.equal(buy(b, stock, id), '');
  assert.equal(use(b, id), '');
  assert.equal(b.bag[id], 0);
  assert.ok(use(b, id));
}
assert.equal(use(b, 'cards'), '');
assert.equal(b.bag.cards, 24);
assert.equal(b.active.key, 2);
assert.equal(b.active.guard, 6);
damage(b, 0);
damage(b, 2);
assert.deepEqual([b.life, b.active.guard], [3, 5]);
assert.equal(buy(b, stock, 'magic'), '');
assert.equal(use(b, 'magic'), '');
damage(b, 10);
assert.deepEqual([b.life, b.active.guard], [3, 5]);
damage(a, 2);
assert.equal(a.life, 1);
damage(a, 3);
assert.equal(a.life, 0);

for (const grams of [0, -1, 1.1, 151, '50', NaN, Infinity, undefined]) {
  assert.equal(sell(a, 'gold', grams), 0);
}
assert.equal(sell(a, 'life', 1), 0);
assert.deepEqual([a.cash, a.gold, a.silver], [0, 150, 200]);
assert.equal(sell(a, 'gold', 100), 5000);
assert.equal(sell(a, 'gold', 50), 2500);
assert.equal(sell(a, 'silver', 100), 1000);
assert.deepEqual([a.cash, a.gold, a.silver], [8500, 0, 100]);
console.log('通过：14 件道具、独立背包、共享库存、补货、半价、护盾、免伤、卖矿与无效交易。');
