'use strict';

// 先运行 node tools/build.cjs，再运行 node tools/playthrough.cjs。
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const gameURL = pathToFileURL(resolve(__dirname, '..', '涵涵的冒险岛.html')).href;
const saveKey = 'hanhan.island.v1';

async function bridge(page) {
  await page.locator('#bridgePlace').waitFor();
  for (let i = 0; i < 4; i++) {
    // 在指针经过中央的同一帧点击，避免浏览器通信造成延迟。
    await page.waitForFunction(() => {
      const button = document.querySelector('#bridgePlace');
      const x = parseFloat(document.querySelector('#cursor')?.style.left);
      if (button && !button.disabled && x >= 42 && x <= 58) {
        button.click();
        return true;
      }
      return false;
    });
    if (i < 3) {
      await page.waitForFunction(() => {
        const x = parseFloat(document.querySelector('#cursor')?.style.left);
        return x < 42 || x > 58;
      });
    }
  }
}

async function irrigate(page) {
  const hint = page.locator('.irr-hint');
  await hint.waitFor();
  // 每个提示会直接转好一片水渠，十二片以内应该可以通水。
  for (let i = 0; i < 12 && await hint.isEnabled(); i++) await hint.click();
}

async function pairCards(page) {
  const tiles = page.locator('.tile[data-pair]');
  await tiles.first().waitFor();
  const ids = await tiles.evaluateAll(nodes => nodes.map(n => n.dataset.pair));
  assert.equal(ids.length, 8);
  const pairs = new Set(ids);
  assert.equal(pairs.size, 4);
  for (const id of pairs) {
    const indexes = ids.flatMap((value, i) => value === id ? [i] : []);
    assert.equal(indexes.length, 2);
    for (const i of indexes) await tiles.nth(i).click();
    await page.waitForTimeout(650); // 给配对成功的翻牌动画留出时间。
  }
}

async function play(page) {
  const errors = [];
  page.on('pageerror', error => {
    errors.push(error.message);
    console.error('pageerror', error.stack || error.message);
  });
  const text = selector => page.locator(selector).innerText();
  const saved = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), saveKey);
  const button = action => page.locator('#content .btn[data-act="' + action + '"]').click();
  async function close() {
    await page.locator('#close').click();
    await page.locator('#overlay').waitFor({ state: 'hidden' });
  }
  async function quest() {
    console.log(await text('#stage'), await text('#task'));
    await page.locator('#quest').click();
    await page.locator('#overlay').waitFor();
  }
  async function result(title) {
    await page.locator('#title').filter({ hasText: title }).waitFor();
    await close();
  }
  async function mine() {
    await quest();
    for (let i = 0; i < 6; i++) await page.locator('.mine-lit').click();
    await result('采矿收获');
  }
  async function challenge(id, solve) {
    await quest();
    await button('trial-' + id);
    await solve(page);
    await result('挑战成功');
  }
  async function build(id) {
    await quest();
    await button('build-' + id);
    await result(id === 'grove' ? '海岛守护者' : '营地已点亮');
  }
  async function verifyReload() {
    const snapshot = () => Promise.all(['#stage', '#task', '#coins', '#level'].map(text));
    const before = await snapshot();
    await page.reload();
    assert.deepEqual(await snapshot(), before, '重新打开后的任务、金币和等级应当不变');
    console.log('读档通过', before.join('  '));
  }

  try {
    await page.goto(gameURL);
    await page.locator('[data-d="classic"]').click();
    await mine();
    assert.equal((await saved()).ores, 6);
    assert.equal((await saved()).life, 2, '从家到金矿应扣一颗心');
    await challenge('fire', async () => {
      for (let i = 0; i < 8; i++) await page.locator('.fire-target').first().click();
    });
    await build('wind');
    await verifyReload();
    await challenge('flood', bridge);
    await build('safe');
    await challenge('dry', irrigate);
    await challenge('poison', pairCards);
    await build('grove');

    assert.equal(await text('#stage'), '已通关');
    const progress = await saved();
    assert.equal(progress.win, true);
    assert.equal(progress.silver, true);
    assert.deepEqual(progress.camps, ['home', 'wind', 'safe', 'grove']);
    assert.deepEqual(progress.clear, ['fire', 'flood', 'dry', 'poison']);
    await verifyReload();
    await mine();
    assert.equal((await saved()).silverHits, 6);

    for (const [action, label] of [['bag', '背包'], ['shop', '商店']]) {
      await page.locator('#dock [data-act="' + action + '"]').click();
      await page.locator('#title').filter({ hasText: label }).waitFor();
      assert.ok((await text('#content')).trim(), label + '应有可见内容');
      await close();
    }
    assert.deepEqual(errors, []);
    console.log('通过：主线、两次读档、银矿、背包、商店，pageerror 为 0');
  } catch (error) {
    console.error('失败时页面文字', await text('body').catch(() => '页面已关闭'));
    throw error;
  }
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    page.setDefaultTimeout(8000);
    await play(page);
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
