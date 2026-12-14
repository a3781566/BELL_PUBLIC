const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const p=await browser.newPage({reducedMotion:'reduce',viewport:{width:1366,height:768}});
    p.setDefaultTimeout(6500);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.context().setOffline(true);
    await p.goto(pathToFileURL(resolve('涵涵的冒险岛.html')).href);
    const key='hanhan.duo.v1', state=()=>p.evaluate(k=>JSON.parse(localStorage[k]),key);
    const click=act=>p.locator('[data-d="'+act+'"]:visible').first().click();
    const ended=async winner=>{
      await p.waitForFunction(k=>JSON.parse(localStorage[k]).winner!==null,key);
      assert.equal((await state()).winner,winner);
    };
    await click('start');
    await click('shop');await click('buy-bike');await click('use-bike');
    const base=await state();
    assert.ok(base.cpu);
    await click('end');
    await p.reload();
    await p.waitForFunction(k=>JSON.parse(localStorage[k]).turn===3,key);
    const rival=(await state()).players[1];
    assert.equal(rival.life,8);
    assert.equal(rival.cash,47000);
    assert.ok(rival.active.bike);
    console.log('电脑回合刷新后仍然只执行一次，买车、走两步、采金矿和卖矿通过');
    async function seed(props,other={},fields={}){
      const d=structuredClone(base);
      Object.assign(d.players[0],props);Object.assign(d.players[1],other);Object.assign(d,fields);
      await p.evaluate(([k,d])=>localStorage[k]=JSON.stringify(d),[key,d]);await p.reload();
    }
    async function move(id){await click('go-'+id);await click('move-'+id)}
    await seed({life:1});await move('fire');await ended(1);
    assert.equal((await state()).players[0].place,'silver');
    await seed({life:3});await move('sea');await ended(1);
    await seed({life:3,active:{boat:true,bike:true}});await move('sea');
    assert.equal((await state()).players[0].life,2);
    await seed({life:2,active:{bike:true,guard:1}});await move('fire');
    assert.equal((await state()).players[0].life,1);
    await seed({cash:5000});await click('shop');await click('buy-speed');await click('confirm');await ended(1);
    console.log('途中生命归零立即出局、乘船保护、无船额外扣2、护盾和破产判负通过');
    await seed({},{life:1,cash:3001},{turn:2,goal:'survive'});await ended(0);
    await seed({place:'dry',clear:['fire','flood','poison']});
    await click('go-dry');await click('play-dry');
    const hint=p.locator('.irr-hint');
    for(let i=0;i<12&&await hint.isEnabled();i++)await hint.click();
    await ended(0);await p.reload();assert.equal((await state()).winner,0);
    assert.match(await p.locator('#title').innerText(),/你赢/);
    assert.deepEqual(errors,[]);
    console.log('电脑途中淘汰、玩家集齐四章获胜和结局读档通过');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
