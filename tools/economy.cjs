'use strict';

const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const url = pathToFileURL(resolve(__dirname, '..', '涵涵的冒险岛.html')).href;
const saveKey = 'hanhan.island.v1';

async function test(page) {
  const errors = [];
  page.on('pageerror', err => {
    errors.push(err.message);
    console.error(err.stack);
  });
  const read = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), saveKey);
  const seed = async overrides => {
    await page.evaluate(([k, fields]) => {
      const state = { v: 1, place: 'home', coins: 50000, camps: ['home'], clear: [], bag: {}, ...fields };
      localStorage.setItem(k, JSON.stringify(state));
    }, [saveKey, overrides]);
    await page.reload();
  };
  const click = selector => page.locator(selector).click();
  const act = id => click('#content [data-act="' + id + '"]');
  const go = id => click('#locations [data-id="' + id + '"]');
  const shop = () => click('#dock [data-act="shop"]');
  const settings = () => click('#controls [data-act="settings"]');
  const close = () => click('#close');
  const text = selector => page.locator(selector).innerText();
  const failBridge = async n => {
    await act('trial-flood');
    assert.equal(await text('#bridgeTry'), '还能错 ' + n + ' 次');
    for (let i = 0; i < n; i++) {
      await page.waitForFunction(() => {
        const b = document.querySelector('#bridgePlace');
        const pos = parseFloat(document.querySelector('#cursor')?.style.left);
        if (!b || b.disabled || pos > 15) return false;
        b.click();
        return true;
      });
    }
    await page.locator('#title').filter({hasText:'再试一次吧'}).waitFor();
  };

  await page.goto(url);
  await click('[data-d="classic"]');
  await shop();
  assert.equal(await page.locator('#content .item').count(), 12);
  await act('buy-shield');
  assert.equal(await text('#title'), '金币不够');
  await act('shop');
  await act('buy-speed');
  assert.equal((await read()).coins, 0);
  assert.equal(await page.locator('[data-act="buy-speed"]').count(), 0);
  console.log('通过：余额不足、用完金币、永久道具防重复购买');

  await seed({life:2});
  for (const [id, expected] of [['flood',1], ['flood',1], ['home',1], ['flood',3]]) {
    await go(id);
    await page.locator('#overlay').waitFor();
    const state = await read();
    assert.deepEqual([state.place, state.life], [id, expected], '到达 ' + id + ' 后的爱心');
    await close();
  }
  console.log('通过：移动扣心、原地和回家不扣心、路上爱心用尽后补满');

  // 直接从挑战区或恢复站开始，单独验证道具、挑战失败和恢复费用。
  await seed({place:'flood'});
  await shop();
  await act('buy-shield');
  await act('bag');
  assert.match(await text('#content'), /多功能护盾/);
  await close();
  assert.equal(await text('#shields'), '1');
  await go('flood');
  await failBridge(5);
  let s = await read();
  assert.deepEqual([s.coins, s.life, s.bag.shield], [40000, 3, 0]);
  await failBridge(4);
  assert.equal((await read()).life, 2);
  await close();
  await go('home');
  await act('heal-home');
  s = await read();
  assert.deepEqual([s.coins, s.life], [40000, 3]);
  console.log('通过：护盾加一次机会、抵挡一次伤害、再次失败掉心、回家免费恢复');

  await seed({place:'flood', life:1, coins:6000, bag:{speed:1}});
  await go('flood');
  await failBridge(4);
  s = await read();
  assert.deepEqual([s.place, s.coins, s.life, s.bag.speed], ['home', 6000, 3, 1]);
  await seed({place:'safe', life:1, coins:1000, camps:['home','safe'], clear:['flood']});
  await go('safe');
  await act('heal-safe');
  await act('heal-safe');
  s = await read();
  assert.deepEqual([s.coins, s.life], [0, 2]);
  await seed({place:'safe', life:1, coins:0, camps:['home','safe'], clear:['flood'], bag:{free:1}});
  await go('safe');
  await act('heal-safe');
  s = await read();
  assert.deepEqual([s.coins, s.life], [0, 3]);
  console.log('通过：爱心用尽后回家、恢复站扣费、余额不足保护、无限免费卡');

  await seed({coins:200000});
  await shop();
  await act('buy-half');
  await act('buy-cards');
  await act('buy-key');
  s = await read();
  assert.deepEqual([s.coins, s.bag.cards, s.bag.key], [30000, 5, 1]);
  await act('bag');
  await act('keys');
  await act('use-wind');
  s = await read();
  assert.deepEqual([s.coins, s.bag.key, s.camps], [40000, 0, ['home', 'wind']]);
  await close();
  console.log('通过：半价优惠、防护卡数量、解锁卡免建造条件和费用');

  await settings();
  await act('sound');
  await act('music');
  await page.reload();
  await settings();
  assert.equal(await page.locator('#content [data-act="sound"]').getAttribute('aria-checked'), 'false');
  assert.equal(await page.locator('#content [data-act="music"]').getAttribute('aria-checked'), 'true');
  const previous = await read();
  await act('reset');
  await act('close');
  assert.deepEqual(await read(), previous);
  await settings();
  await act('reset');
  await act('restart');
  await page.reload();
  s = await read();
  assert.deepEqual([s.sound, s.music, s.coins, s.life, s.camps, s.clear, s.bag, s.place],
    [false, true, 5000, 3, ['home'], [], {}, 'home']);
  assert.equal(await text('#task'), '去金矿区采矿');
  assert.deepEqual(errors, []);
  console.log('通过：设置保存、取消重开、确认重开且保留声音偏好，pageerror 为 0');
}

(async () => {
  // 不加载任何现有浏览器配置。测试存档随临时上下文一起销毁。
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    page.setDefaultTimeout(6000);
    await test(page);
  } finally {
    await browser.close();
  }
})().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
