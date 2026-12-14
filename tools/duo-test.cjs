'use strict';

// 先运行 node tools/build.cjs，再运行 node tools/duo-test.cjs。
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const gameURL = pathToFileURL(resolve(__dirname, '..', '涵涵的冒险岛.html')).href;
const saveKey = 'hanhan.duo.v1';

async function play(page) {
  const errors = [];
  page.on('pageerror', error => {
    errors.push(error.message);
    console.error('pageerror', error.stack || error.message);
  });
  const saved = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), saveKey);
  const entry = page.locator('[data-act="duo"]');
  const action = name => page.locator('[data-d="' + name + '"]:visible');
  const click = name => action(name).click();
  const overlay = page.locator('#overlay');
  async function close() {
    if (await overlay.isVisible()) {
      await page.locator('#close').click();
      await overlay.waitFor({ state: 'hidden' });
    }
  }
  async function checkPlayer(index, expected) {
    const player = (await saved()).players[index];
    for (const [key, value] of Object.entries(expected)) {
      assert.deepEqual(player[key], value, '玩家 ' + (index + 1) + ' 的 ' + key);
    }
  }
  async function ride(index) {
    await close();
    await click('shop');
    await click('buy-bike');
    await checkPlayer(index, {cash: 17000, bag: {bike: 1}, active: {}});
    assert.equal((await saved()).stock.bike, 4 - index);
    await close();
    await click('bag');
    await click('use-bike');
    await checkPlayer(index, {cash: 17000, active: {bike: true}});
    await close();
  }
  async function endTurn(turn) {
    await close();
    await click('end');
    await overlay.waitFor();
    assert.equal((await saved()).turn, turn);
    await close();
  }
  async function verifySave(before) {
    await action('end').waitFor();
    const after = await saved();
    assert.equal(after.turn, before.turn);
    assert.deepEqual(after.players, before.players);
    assert.deepEqual(after.stock, before.stock);
    await close();
  }

  try {
    await page.goto(gameURL);
    assert.equal(await saved(), null, '独立浏览器中不应有旧棋局');
    await click('friend');
    await click('start');
    await action('end').waitFor();
    await close();
    const initial = await saved();
    assert.equal(initial.turn, 1);
    assert.equal(initial.players.length, 2);
    assert.equal(initial.stock.bike, 5);
    assert.ok(Object.values(initial.stock).every(n => n === 5));
    for (const [index, base] of ['home', 'safe'].entries()) {
      await checkPlayer(index, {base, place: base, cash: 20000, life: 10, gold: 0,
        silver: 0, clear: [], bag: {}, active: {}, target: null});
    }

    await click('go-gold');
    const move = action('move-gold');
    if (await move.isVisible() && await move.isEnabled()) await move.click();
    await close();
    await checkPlayer(0, {place: 'home', target: null, cash: 20000, life: 10});
    await ride(0);
    await click('go-gold');
    await click('move-gold');
    await click('play-gold');
    for (let i = 0; i < 6; i++) await page.locator('.mine-lit').click();
    await page.locator('.mine-panel').waitFor({state: 'hidden'});
    await checkPlayer(0, {place: 'gold', gold: 600, cash: 17000, life: 9});
    await close();
    await click('bag');
    await click('sell-gold');
    await checkPlayer(0, {gold: 0, cash: 47000});
    assert.deepEqual((await saved()).players[1], initial.players[1], '两位玩家的资产应独立');

    await endTurn(2);
    await ride(1);
    await click('go-fire');
    await click('move-fire');
    await page.waitForFunction(key => JSON.parse(localStorage.getItem(key)).players[1].target === 'fire', saveKey);
    await close();
    const midway = await saved();
    assert.equal(midway.turn, 2);
    assert.ok(!['safe', 'fire'].includes(midway.players[1].place), '远途应停在中间站');
    assert.equal(midway.players[1].life, 8, '蓝队走过两段路应扣两颗心');
    assert.equal(midway.players[0].life, 9, '蓝队移动不消耗红队的爱心');
    await page.reload();
    await verifySave(midway);

    for (let turn = 3; turn <= 6; turn++) {
      await endTurn(turn);
      assert.equal((await saved()).stock.bike, turn < 6 ? 3 : 5, '每五回合补货两辆');
    }
    const before = await saved();
    assert.deepEqual(before.stock, initial.stock);
    await click('solo');
    await entry.click();
    await click('resume');
    await verifySave(before);
    assert.deepEqual(errors, []);
    console.log('通过：好友同屏开局、交通工具、沿途扣心、采矿换钱、背包独立、远途读档、换人补货、单双人切换，pageerror 为 0');
  } catch (error) {
    console.error('失败时页面文字', await page.locator('body').innerText().catch(() => '页面已关闭'));
    console.error('失败时棋局', await saved().catch(() => null));
    throw error;
  }
}

(async () => {
  // launch 自动创建临时 Chrome 用户目录，新上下文中的本地存储不会写入日常浏览器。
  const browser = await chromium.launch({channel: 'chrome', headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 1366, height: 768}});
    page.setDefaultTimeout(8000);
    await play(page);
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
