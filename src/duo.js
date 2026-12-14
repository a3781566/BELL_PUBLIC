window.createDuel = (ui) => {
  'use strict';
  const {$,sound,modal,close,toast,stars,big,btn,coin,actions,places,trials,draw,centerPlayer,validName,soloName,random,randomness}=ui;
  const market=window.BoardMarket, storage='hanhan.duo.v1', mode='hanhan.island.mode';
  const nodes={
    ...places,
    home:['花田村','home',26.3,77.8,13,37.9,68],
    fire:['火灾区','fire',26.5,30.7,18,36.8,37],
    poison:['毒气区','poison',79.8,41.5,10,70,40],
    grove:['蘑菇村','home',85.2,57,10,75,52],
    sea:['大海','boat',6.4,44,11,5,31.8]
  };
  const bases=['home','wind','safe','grove'];
  const names=id=>nodes[id][0];
  const roads='home-silver home-gold home-flood silver-fire silver-gold fire-wind wind-gold wind-dry gold-flood gold-dry dry-poison poison-grove grove-safe safe-flood'.split(' ').map(x=>x.split('-'));
  const coords=id=>nodes[id].slice(5,7);
  const colors=['红队','蓝队'];
  const field=$('#chess'),hud=$('#turnHud'),game=$('#game');
  const catalog=['bike','boat',...Object.keys(market.catalog).filter(id=>!['bike','boat'].includes(id))];
  const button=(act,text,style='')=>`<button class="btn ${style}" data-d="${act}">${text}</button>`;
  const back=()=>btn('close','回到棋盘','alt');
  const change=()=>button('end',icon('swap')+'结束回合');
  const money=p=>coin(p.cash)+' 元';
  const maxLife=10;
  const hearts=p=>`<span class="lifeRead${p.life<4?' low':''}">${icon('heart')} ${p.life} / ${maxLife}</span>`;
  let d=null, active=false, temp=null, moving=false, thinking=false, initial=true;
  try{
    initial=!localStorage.getItem(mode);
    const saved=JSON.parse(localStorage.getItem(storage));
    if(saved?.players?.length===2 && saved.stock && Number.isInteger(saved.turn) && saved.turn>0 &&
      saved.players.every(p=>validName(p.name)&&Object.hasOwn(nodes,p.place)&&bases.includes(p.base)&&p.bag&&p.active&&Array.isArray(p.clear)&&Number.isFinite(p.cash))){
      d=saved;
      d.stock={...market.initial(),...d.stock};
      d.players.forEach(p=>Adventure.restore(p,40*p.clear.length));
      active=localStorage.getItem(mode)==='duo';
    }
  }catch{}
  const which=()=> (d.turn-1)%2;
  const now=()=>d.players[which()];
  const other=()=>d.players[1-which()];
  const cpuTurn=()=>active&&d.cpu&&which()===1&&d.winner===null;
  const busy=()=>moving||thinking;
  function boot(){
    if(active&&d.winner!==null)summary();
    else if(cpuTurn())computer();
    else if(initial)setup();
  }
  function setView(){
    field.hidden=hud.hidden=!active;
    game.classList.toggle('duel',active);
  }
  setView();
  function store(){
    try{
      if(d)localStorage.setItem(storage,JSON.stringify(d));
      localStorage.setItem(mode,active?'duo':'solo');
    }catch{toast('浏览器无法存档，请勿关闭本页')}
  }
  function focusOn(x){
    $('#sea').scrollLeft=($('#world').offsetWidth*x/100-$('#sea').clientWidth/2);
  }
  function center(){if(active)focusOn((nodes[now().place][2]+coords(now().place)[0])/2)}
  function switchMode(on){
    close();active=on;setView();store();draw();centerPlayer();
    if(on&&d.winner!==null)summary();
    else if(on&&cpuTurn())computer();
  }
  function miniMap(i,base,position){
    const pins=bases.map(id=>`<i class="pin ${id===base?'chosen':''}" style="left:${nodes[id][2]}%;top:${nodes[id][3]-6}%">${icon(id===base?'flag':'home')}</i>`).join('');
    const me=position?`<span class="miniMe" style="left:${coords(position)[0]}%;top:${coords(position)[1]}%">${icon('avatar')}</span>`:'';
    return `<div class="miniMap side${i}"><img src="${$('#island').src}" alt="${colors[i]}棋盘"><img class="oreLayer" src="${$('#island').src}" alt="">${pins}${me}</div>`;
  }
  function open(){
    if(!d)return setup();
    boards();
  }
  function setup(){
    temp={names:d?d.players.map(p=>p.name):[soloName(),soloName()==='小蓝'?'小红':'小蓝'],homes:['home','safe'],cpu:d?.cpu??true};
    const panel=i=>`<div class="seat side${i}">
      <label>${colors[i]}<input id="dName${i}" maxlength="8" aria-label="${colors[i]}昵称" autocomplete="off" value="${temp.names[i]}"></label>
      <div id="pick${i}"></div></div>`;
    modal(icon('duo')+'涵涵的冒险岛',`<div class="opponents"><button data-d="cpu">挑战电脑</button><button data-d="friend">双人同屏</button></div>
      <p>各选一个生活区，每人 ${coin(20000)} 元、10 点生命。</p>
      <div class="seats">${panel(0)}${panel(1)}</div>
      <label class="matchType">胜利条件<select id="matchType"><option value="rescue">先集齐四枚救援章，或对手出局</option><option value="survive">只在对手出局时获胜</option></select></label>
      <p class="tip">红队先走，每走一步扣 1 点生命。${d?'确认重开将替换原棋局。':'先去商店买交通工具并启用。'}</p>`+
      actions(active?btn('close','取消','alt'):button('classic','单人冒险','alt'),button('start',d?'确认重开':'开始对局')),'match');
    opponent(temp.cpu);picks();
  }
  function opponent(on){
    temp.cpu=on;
    for(const el of document.querySelectorAll('.opponents button'))el.setAttribute('aria-pressed',(el.dataset.d==='cpu')===on);
    $('#dName1').closest('label').firstChild.textContent=on?'电脑':'蓝队';
  }
  function picks(){
    temp.homes.forEach((base,i)=>{
      $('#pick'+i).innerHTML=miniMap(i,base)+`<div class="bases">${bases.map(id=>`<button data-d="pick-${i}${id}" aria-pressed="${base===id}" ${temp.homes[1-i]===id?'disabled':''}>${names(id)}</button>`).join('')}</div>`;
    });
  }
  function pick(code){
    const i=Number(code[0]),id=code.slice(1);
    if(temp.homes[1-i]===id||!bases.includes(id))return;
    temp.homes[i]=id;picks();
  }
  function start(){
    const players=temp.homes.map((base,i)=>({
      name:$('#dName'+i).value.trim(),base,place:base,target:null,cash:20000,life:maxLife,bag:{},active:{},clear:[],gold:0,silver:0,xp:0
    }));
    if(players.some(p=>!validName(p.name)))return toast('昵称请用 1 到 4 个汉字、字母或数字');
    if(players[0].base===players[1].base)return toast('请选择不同的生活区');
    d={cpu:temp.cpu,turn:1,players,stock:market.initial(),claims:{},winner:null,reason:'',moved:false,acted:false,manual:false,goal:$('#matchType').value};
    players.forEach((p,i)=>d.claims[p.base]=i);
    switchMode(true);sound('success');toast('红队先行，点左下角购买交通工具');
  }
  function boards(){
    const panels=d.players.map((p,i)=>`<div class="seat side${i}">
      <h3>${colors[i]} · ${p.name} ${d.winner===i?'获胜':d.winner===null&&i===which()?'· 行动中':''}</h3>
      ${miniMap(i,p.base,p.place)}${Adventure.profile(p)}
      <div class="miniStats">${money(p)} <span>${hearts(p)}</span></div>
      <p>家在${names(p.base)} · 现在${names(p.place)}</p>
      <p>${icon('gold')}${p.gold} 克　${icon('silver')}${p.silver} 克</p>
      <p>救援章 ${p.clear.length} / 4　营地 ${Object.values(d.claims).filter(x=>x===i).length}</p>
    </div>`).join('');
    modal(icon('duo')+'第 '+d.turn+' 回合',`<div class="seats">${panels}</div>
      <p>${d.winner===null?(d.goal==='rescue'?'先拿到四枚救援章，或让对方先出局。':'生命或余额归零时出局。'):d.reason}</p>`+
      actions(button('new','新棋局','alt'),button('help','棋局规则','gold'),button('resume',d.winner!==null?'查看结果':'继续对局')),'match');
  }
  function instructions(){
    const p=now();
    if(d.winner!==null)return ['summary','查看比赛结果'];
    if(d.acted)return ['end','结束回合'];
    if(d.moved)return ['go-'+p.place,'查看'+names(p.place)];
    if(!p.active.bike&&!p.active.boat){
      if(p.bag.bike||p.bag.boat)return ['bag','启用交通工具'];
      return ['shop','购买交通工具'];
    }
    if(p.target)return ['go-'+p.target,'继续去'+names(p.target)];
    return ['choose','选择目的地'];
  }
  function render(){
    const p=now(),i=which();
    colors[1]=d.cpu?'电脑':'蓝队';
    const [,label]=instructions();
    const turn=`第 ${d.turn} 回合`;
    const live=d.winner===null;
    const step=d.moved||d.acted||(!p.active.bike&&!p.active.boat)?0:p.active.speed?3:2;
    document.title=`${d.cpu?'挑战电脑':'双人棋局'} · ${p.name} · ${turn}`;
    game.setAttribute('aria-label',document.title);
    hud.innerHTML=`<div id="teamHud">${d.players.map((x,j)=>`<button class="side${j} team ${i===j?'playing':''}" data-d="boards">
      <span class="teamFace">${icon('avatar')}<b>${colors[j]} Lv.${Adventure.level(x)}</b></span>
      <span class="teamName">${x.name}<span>${hearts(x)}</span></span>
      <span class="teamInfo">${coin(x.cash)}<span>${icon('star')} ${x.clear.length}/4 ${x.active.guard||x.active.magic?icon('shield')+(x.active.magic?'∞':x.active.guard):''}</span></span>
      </button>`).join('')}</div>
      <button id="turnGuide" class="side${i}" data-d="prompt">${icon(!p.active.bike&&!p.active.boat?'bike':'compass')}
        <span>${colors[i]} · ${turn}<b>${label} ${icon('arrow')}</b></span></button>
      <div id="endTurn" class="side${i}">${live?button('end',icon('swap')+(d.cpu?(i?'思考中':'结束回合'):'换人')) : button('summary','查看结果','gold')}</div>
      <div id="duoDock"><button data-d="hunt" class="hunt">${icon('sprout')}<strong>打怪</strong></button>${[['boards','book','棋盘'],['bag','bag','背包'],['shop','shop','商店']].map(([a,pic,t])=>`<button data-d="${a}">${icon(pic)}<strong>${t}</strong></button>`).join('')}</div>`;
    let html=Object.entries(nodes).map(([id,[name,art,x,y,h]])=>{
      const owner=d.claims[id],finish=p.clear.includes(id);
      const mark=owner!==undefined?`<b class="owner side${owner}">${owner?'蓝':'红'}</b>`:finish?icon('check','badge'):'';
      return `<button data-d="go-${id}" data-id="${id}" class="spot ${id==='grove'?'restored':''} ${p.target===id?'goal':''}" style="left:${x}%;top:${y}%;--h:${h}dvh">
      <span class="landmark"></span><span class="sign">${icon(art)}${name}${mark}</span></button>`;
    }).join('');
    html+=d.players.map((x,j)=>{
      const [a,b]=coords(x.place),shared=p.place===other().place;
      return `<div class="pawn side${j} ${i===j?'current':''}" id="pawn${j}" style="left:${a+(shared?(j?2.5:-2.5):0)}%;top:${b}%">
        <span class="foot"></span>${icon('hero')}<b>${colors[j]}${i===j&&live?' · '+step+'步':''}</b></div>`;
    }).join('');
    field.innerHTML=html;
  }
  function check(){
    const p=now();
    if(p.life<=0||p.cash<=0){
      d.winner=1-which();d.reason=p.name+(p.life<=0?'的生命值降到 0。':'的钱包余额降到 0 元。');
    }else if(d.goal==='rescue'&&p.clear.length===4){
      d.winner=which();d.reason=p.name+'率先完成了四项救援！';
    }
    store();render();
    if(d.winner!==null){if(d.cpu&&d.winner===1)sound('danger');else{sound('win');stars()}summary();return true}
    return false;
  }
  function summary(){
    const win=d.players[d.winner];
    modal(d.cpu?(d.winner===0?'你赢啦！':'电脑赢了，再来一局吧！'):'棋局结束',big('star',colors[d.winner]+' · '+win.name+' 获胜！',d.reason+'<br>共进行了 '+d.turn+' 回合。')+
      actions(button('boards','看棋盘','alt'),button('new','再来一局')));
  }
  function end(report=''){
    close();
    const before=d.turn++;
    let stockText='';
    if(before%5===0){
      const n=d.manual?0:market.restock(d.stock);
      stockText=n?'商店补了 '+n+' 件商品。':'';
      d.manual=false;
    }
    d.moved=false;d.acted=false;store();render();center();
    if(cpuTurn()){computer(stockText);return}
    const p=now();
    modal(icon('swap')+(d.cpu?'轮到你啦':'换人啦'),big('avatar',colors[which()]+' · 轮到'+p.name+'了',`${report?'电脑'+report+'<br>':''}第 ${d.turn} 回合，当前位置是${names(p.place)}。<br>${p.target?'可以继续去'+names(p.target)+'，也可以转向其他地方。':!p.active.bike&&!p.active.boat?'买好交通工具，再从背包里启用。':'点地图上的地名选择路线。'}${stockText}`)+
      actions(btn('close','我准备好了'),p.target?button('go-'+p.target,'继续前进','gold'):''),'handoff side'+which());
  }

  function pathTo(id){
    const from=now().place;
    if(from===id)return [id];
    if(from==='sea'||id==='sea')return [from,id];
    const queue=[[from]],seen=new Set([from]);
    while(queue.length){
      const path=queue.shift(),last=path.at(-1);
      for(const edge of roads){
        if(!edge.includes(last))continue;
        const n=edge.find(x=>x!==last);
        if(n===id)return [...path,n];
        if(!seen.has(n)){seen.add(n);queue.push([...path,n])}
      }
    }
  }
  function blocked(id){
    const p=now();
    if(d.acted||d.moved){
      modal('轮流出发',big('swap','本回合已经行动过了',d.acted?'换下一位小伙伴吧。':'可以在本站行动一次，也可以直接换人。')+
        actions(d.acted?back():button('go-'+p.place,'查看本站','alt'),change()));return true;
    }
    if(!p.active.bike&&!p.active.boat){
      const bought=p.bag.bike||p.bag.boat;
      modal('先准备交通工具',big('bike',bought?'交通工具还没启用':'没有交通工具不能移动',bought?'在自己的背包里选择一件交通工具，点「启用」。':'自行车能在陆地上走，小船能安全出海。')+
        actions(back(),bought?button('bag','打开背包'):button('shop','去商店')));return true;
    }
    if(id!=='sea'&&p.place!=='sea'&&!p.active.bike){
      modal('陆地旅行',big('bike','骑车才能走陆路','小船只能往返大海和沿岸。')+
        actions(back(),p.bag.bike?button('bag','启用自行车'):button('shop','购买自行车')));return true;
    }
    return false;
  }
  function choose(){
    modal('选择目的地',`<p>每回合可出发一次，远途可以分几次走。</p><div class="journal destinations">${Object.entries(nodes).map(([id,[name,art]])=>`<button data-d="go-${id}">${icon(art)}${name}<small>${now().place===id?'本站':pathTo(id).length-1+' 步'}</small></button>`).join('')}</div>`);
  }
  function go(id){
    const p=now();
    if(p.place===id)return site();
    if(blocked(id))return;
    const path=pathTo(id),steps=p.active.speed?3:2,far=path.length-1>steps,unsafe=id==='sea'&&!p.active.boat;
    const stepsNow=Math.min(path.length-1,steps),guard=p.active.guard||0;
    const loss=p.active.magic?0:Math.max(0,stepsNow-guard)+(unsafe&&guard<=1?2:0);
    const note=unsafe?'没启用船，下海额外扣 2 点生命。':far?'本回合先到'+names(path[steps])+'，下回合可以继续或转向。':'到达后还可以在当地行动一次。';
    modal(icon(nodes[id][1])+'前往'+names(id),
      `<h2>共 ${path.length-1} 步</h2><div class="road">${path.map((n,k)=>`<b class="${k<=steps?'reachable':''}">${names(n)}</b>`).join(icon('arrow'))}</div>
      <div class="costPreview">${hearts(p)} ${icon('arrow')} ${hearts({...p,life:Math.max(0,p.life-loss)})} ${loss<stepsNow?'（有保护）':''}</div>
      <p class="${unsafe||loss>=p.life?'warning':''}">${note}${loss>=p.life?'生命会归零，本局会输掉。':''}</p>`+
      actions(unsafe?button(p.bag.boat?'bag':'shop',p.bag.boat?'启用小船':'去买船','alt'):back(),
        button('move-'+id,loss>=p.life?'仍要出发':unsafe?'仍要下海':far?'先走 '+steps+' 步':'出发',unsafe||loss>=p.life?'danger':''),
        far&&p.active.key?button('jump-'+id,'传送直达','gold'):''));
  }
  const pause=ms=>new Promise(done=>setTimeout(done,ms));
  function takeStep(p,id,teleport){
    const before=p.life;
    p.place=id;
    if(!teleport)market.damage(p,1);
    if(p.life>0&&id==='sea'&&!p.active.boat)market.damage(p,2);
    const lost=before-p.life;
    $('.team.playing .teamName').innerHTML=p.name+hearts(p);
    const effect=document.createElement('span');
    effect.className='loss';
    effect.innerHTML=lost?'−'+lost+icon('heart'):icon('shield')+'保护';
    $('#pawn'+which()).appendChild(effect);
    setTimeout(()=>effect.remove(),760);
    if(!lost)sound('shield');
  }
  async function travel(id,teleport=false){
    const p=now(),steps=p.active.speed?3:2,path=pathTo(id);
    if(teleport)p.active.key--;
    const route=teleport?[p.place,id]:path.slice(0,steps+1);
    const before=p.life;
    p.target=id;d.moved=true;
    moving=true;game.classList.add('traveling');
    const pawn=$('#pawn'+which());
    const animate=!matchMedia('(prefers-reduced-motion: reduce)').matches;
    try{
      for(const n of route.slice(1)){
        const [x,y]=coords(n);
        sound(teleport?'shield':'step');
        if(animate){
          $('#sea').scrollTo({left:$('#world').offsetWidth*x/100-$('#sea').clientWidth/2,behavior:'smooth'});
          await pawn.animate([{left:pawn.style.left,top:pawn.style.top},{left:x+'%',top:y+'%'}],
            {duration:teleport?180:440,easing:'ease-in-out',fill:'forwards'}).finished;
          pawn.style.left=x+'%';pawn.style.top=y+'%';
        }
        takeStep(p,n,teleport);
        if(!p.life)break;
      }
      if(animate)await pause(390);
    }finally{
      if(p.place===id||!p.life)p.target=null;
      moving=false;game.classList.remove('traveling');center();
    }
    return before-p.life;
  }
  async function move(id,teleport=false){
    if(blocked(id)||now().place===id||teleport&&!now().active.key)return;
    close();
    const lost=await travel(id,teleport);
    if(check())return;
    site(lost?'路上扣了 '+lost+' 点生命':'本次旅途没有掉血');
  }
  function rescue(p,id){
    const prize=p.clear.includes(id)?1000:3000;
    if(!p.clear.includes(id))p.clear.push(id);
    p.cash+=prize;return prize;
  }
  function cpuAction(p,action){
    const id=p.place;
    if(action==='mine'&&(id==='gold'||id==='silver')){
      p[id]+=600;const exp=Adventure.mining(p,6,randomness());
      return '采矿换了 '+market.sell(p,id,p[id]).toLocaleString('en-US')+' 元。'+exp;
    }
    if(action==='hunt'){
      const b=Adventure.encounter(p,Adventure.monsters[0],randomness());
      while(b.hp&&b.left)Adventure.strike(b,b.heavy);
      if(b.left)return '打怪失败。'+market.damage(p,1);
      const result=Adventure.reward(p,b,'cash');
      return '击败了芽芽团，获得 '+result.money+' 元。'+result.exp;
    }
    if(action==='trial'&&trials[id]){
      p.attempts=(p.attempts||0)+1;
      if(randomness()?Math.random()<.72:p.attempts%4!==0){
        rescue(p,id);Adventure.gain(p,40);sound('success');
        return '完成了「'+trials[id][0]+'」，有 '+p.clear.length+' 枚救援章。';
      }
      return '这次救援没成功。'+market.damage(p,1);
    }
    if(action==='heal'&&d.claims[id]===1&&p.life<maxLife&&p.cash>1000){
      p.life++;p.cash-=1000;return '在营地恢复了 1 点生命。';
    }
    if(action==='claim'&&bases.includes(id)&&d.claims[id]!==1&&other().base!==id&&p.cash>3000){
      p.cash-=3000;d.claims[id]=1;return '在这里扎了营。';
    }
    return '休息了一会儿。';
  }
  async function computer(stockText=''){
    if(thinking||!cpuTurn())return;
    thinking=true;game.classList.add('thinking');
    const p=now();
    let report='';
    try{
      const plan=Rival.plan(d,pathTo);
      const purchased=[];
      for(const id of plan.buy){
        if(market.price(p,id)>=p.cash||market.buy(p,d.stock,id))continue;
        market.use(p,id);purchased.push(market.catalog[id][0]);
      }
      if(purchased.length)report='买了'+purchased.join('和')+'。';
      render();toast('电脑'+(report||'正在选择路线…')+stockText);
      await pause(790);
      if(p.place!==plan.dest&&p.active.bike){
        toast('电脑正前往'+names(plan.dest));
        const lost=await travel(plan.dest);
        report+='到了'+names(p.place)+'，路上消耗 '+lost+' 点生命。';
      }
      if(p.life>0){
        render();await pause(450);
        const detail=cpuAction(p,plan.action);
        report+=detail;
        toast('电脑'+detail);await pause(710);
      }
    }finally{
      thinking=false;game.classList.remove('thinking');
      $('#notice').classList.remove('visible');
    }
    if(!check())end(report);
  }
  function site(note=''){
    const p=now(),id=p.place;
    if(d.acted)return modal(names(id),big('check','本回合行动完成','下回合可以再次挑战或移动到别处。')+actions(back(),change()));
    const here=`<div class="stop">${p.target?'途中停靠 · 目的地是'+names(p.target):colors[which()]+' · '+p.name}　${hearts(p)}${note?'<br>'+note:''}</div>`;
    let info,opts=[];
    if(id==='gold'||id==='silver'){
      info=`每块矿石重 100 克，可以换 ${coin(id==='gold'?5000:1000)} 元。矿石先放入背包，卖出后钱才会到账。`;
      opts.push(button('play-'+id,'开始采矿'));
    }else if(id==='sea'){
      info='在海上搜寻漂流瓶，能找到一张防护卡。';
      opts.push(button('bottle','捞漂流瓶'));
    }else if(trials[id]){
      const cleared=p.clear.includes(id);
      info=trials[id][1]+(cleared?'<br>已拿到救援章，再次成功得 1,000 元。':'<br>成功得到救援章和 3,000 元。')+'失败扣 1 颗心。';
      opts.push(button('play-'+id,'开始挑战'));
    }else{
      const own=d.claims[id]===which(),protectedBase=other().base===id;
      info=protectedBase?'这里是对方的起始生活区，可以经过，不能占领。':
        own?'这是你的生活区。'+(p.life===maxLife?'生命已满。':p.active.free?'免费补满生命。':'恢复 1 点生命需要 1,000 元。'):
        '这里可以扎营。支付 3,000 元占领后，就能在这里恢复爱心。';
      if(own&&p.life<maxLife)opts.push(button('heal','恢复生命'));
      if(!protectedBase&&!own)opts.push(button('claim','占领 '+coin(3000)));
    }
    modal(icon(nodes[id][1])+' '+(trials[id]?.[0]||names(id)),here+`<p>${info}</p>`+actions(back(),...opts,d.moved?change():''));
  }
  function acted(){d.moved=d.acted=true;store();render()}
  function hunt(){
    if(d.acted)return site();
    const p=now();
    Adventure.open(p,{modal,actions,coin,sound,stars,big,random:randomness(),begin:acted,
      shop:button('shop','买装备'),back:back(),again:change(),
      finish(win){
        const detail=win?'':market.damage(p,1);
        return check()?null:detail;
      }});
  }
  function bottle(){
    if(d.acted||now().place!=='sea')return;
    const p=now();p.bag.cards=(p.bag.cards||0)+1;acted();sound('success');
    modal('海上发现',big('shield','获得一张防护卡','已放进背包，可以随时启用。')+actions(button('bag','背包','alt'),change()));
  }
  function costCheck(cost,act){
    if(now().cash<cost){toast('余额不足，可以去采矿换钱');return false}
    if(now().cash===cost && !act){
      modal('余额会变成 0 元',big('coin','这次支付会让你出局','花完最后一枚金币，对手就赢了。')+
        actions(btn('close','取消','alt'),button('confirm','仍然支付','danger')));
      return false;
    }
    return true;
  }
  let confirmed=null;
  function pay(cost,f,ok){
    if(!costCheck(cost,ok)){confirmed=f;return false}
    confirmed=null;return true;
  }
  function heal(ok=false){
    const p=now(),cost=p.active.free?0:1000;
    if(d.acted||d.claims[p.place]!==which()||p.life>=maxLife||!pay(cost,()=>heal(true),ok))return;
    p.cash-=cost;p.life=p.active.free?maxLife:p.life+1;acted();
    if(check())return;
    sound('heal');modal('爱心恢复',big('heart','又有精神啦！',hearts(p))+actions(back(),change()));
  }
  function claim(ok=false){
    const p=now();
    if(d.acted||!bases.includes(p.place)||other().base===p.place||d.claims[p.place]===which()||!pay(3000,()=>claim(true),ok))return;
    p.cash-=3000;d.claims[p.place]=which();acted();
    if(check())return;
    sound('success');modal('扎营成功',big('flag',names(p.place)+'插上了你的旗帜','下回合可以在这里恢复爱心。')+actions(back(),change()));
  }
  function play(id){
    if(d.acted||now().place!==id)return;
    const p=now(),mine=id==='gold'||id==='silver';
    acted();
    modal(icon(nodes[id][1])+(mine?names(id):trials[id][0]),'<div id="round"></div>','trial');
    const root=$('#round');
    if(mine){
      Mining.start(root,{kind:id,random:random(),onCancel:close,onDone:(hits,combo)=>{
        const grams=hits*100*(p.active.magic?2:1);
        const exp=Adventure.mining(p,hits,randomness());
        p[id]+=grams;store();sound('coin');
        modal('矿石已装进背包',big(id,`收获 ${grams} 克${id==='gold'?'金矿':'银矿'}`,
          `最高 ${combo} 连击，卖出本次收获可得 ${coin(grams*(id==='gold'?50:10))} 元。<br>${exp}`)+actions(button('bag','去卖矿','gold'),change()));
      }});
      return;
    }
    function finish(success){
      let detail;
      if(success){
        const prize=rescue(p,id);
        detail=`奖励 ${coin(prize)} 元，已集齐 ${p.clear.length} / 4 枚救援章。${Adventure.gain(p,40)}`;
      }else detail=market.damage(p,1);
      if(check())return;
      if(success)stars();sound(success?'success':'danger');
      modal(success?'救援成功':'下次再试试',big(success?'star':'heart',trials[id][0],detail)+actions(back(),change()));
    }
    const opts={random:random(),onDone:()=>finish(true),onFail:()=>finish(false),extra:0};
    if(id==='fire')FireRescue.start(root,opts);
    else if(id==='dry')Irrigation.start(root,opts);
    else Trials.start(root,id,opts);
  }

  function shop(scroll=0){
    const p=now();
    const list=catalog.map(id=>{
      const [name,,pic,info]=market.catalog[id];
      const owned=[...Object.keys(Adventure.gear),'bike','boat','magic','speed','half','free'].includes(id)&&p.bag[id];
      const heading=id==='gloves'?'个人装备 · 买下自动穿戴':id==='speed'?'冒险道具':'';
      return (heading?'<div class="packInfo">'+heading+'</div>':'')+`<div class="item">${icon(pic)}<div><b>${name}</b> <small>余 ${d.stock[id]} 件</small><p>${info}</p></div>
        ${owned?`<span class="qty">${Adventure.gear[id]?'已穿戴':'已购买'}</span>`:!d.stock[id]?'<span>售罄</span>':button('buy-'+id,coin(market.price(p,id)),'small gold')}</div>`;
    }).join('');
    const left=5-((d.turn-1)%5);
    modal(icon('shop')+'全天商店',
      `<div class="tabs"><span>${p.name}　${money(p)}</span>${button('bag','看背包','plain')}</div>
       <div class="refill">${d.manual?'本轮已提前补货':'还剩 '+left+' 回合补货'} ${d.manual?'':button('restock','人工补货','plain')}</div>${list}`,'shelf');
    $('#content').scrollTop=scroll;
  }
  function buy(id,ok=false){
    const p=now();
    if(!d.stock[id]||!pay(market.price(p,id),()=>buy(id,true),ok))return;
    const err=market.buy(p,d.stock,id);
    if(err)return toast(err);
    const worn=!!Adventure.gear[id];
    if(worn)market.use(p,id);
    if(check())return;
    sound('buy');
    const [name,,art,info]=market.catalog[id];
    modal('购买成功',big(art,name+(worn?'已穿戴':'已放进背包'),info+'<br>钱包余额 '+money(p))+
      actions(button('shop','继续逛','alt'),worn?button('bag','查看装备'):button('use-'+id,'立即启用')));
  }
  function use(id){
    const p=now(),scroll=$('#content').scrollTop;
    const err=market.use(p,id);
    if(err)return toast(err);
    store();render();sound('shield');
    const vehicle=id==='bike'||id==='boat';
    if(vehicle){
      close();
      toast(market.catalog[id][0]+(p.active[id]?'已启用，点击地名出发':'已停用'));
    }else{
      bag(scroll);toast('已启用'+market.catalog[id][0].split(' ×')[0]);
    }
  }
  function restock(){
    if(d.manual)return;
    const n=market.restock(d.stock);
    if(!n)return toast('货架已满，暂时不用补货');
    d.manual=true;store();shop();toast('已提前补货 '+n+' 件');
  }
  function bag(scroll=0){
    const p=now();
    const ores=['gold','silver'].map(id=>{
      const value=p[id]*(id==='gold'?50:10);
      return `<div class="item">${icon(id)}<div><b>${id==='gold'?'金':'银'}矿 · ${p[id]} 克</b>
      <p>每 100 克兑 ${id==='gold'?'5,000':'1,000'} 元</p></div>${value?button('sell-'+id,'全卖 '+coin(value),'gold small'):'<span class="qty">暂无</span>'}</div>`;
    }).join('');
    const list=catalog.filter(id=>p.bag[id]>0).map(id=>{
      const [name,,pic,info]=market.catalog[id];
      const vehicle=id==='boat'||id==='bike';
      const label=p.active[id]&&vehicle?'停用':'启用';
      return `<div class="item">${icon(pic)}<div><b>${name.split(' ×')[0]} × ${p.bag[id]}</b><p>${info}</p></div>
        ${p.active[id]&&!vehicle&&id!=='key'?`<span class="qty">${Adventure.gear[id]?'已穿戴':'已生效'}</span>`:button('use-'+id,label,'small'+(label==='停用'?' alt':''))}</div>`;
    }).join('');
    modal(icon('bag')+p.name+'的背包',`<div class="tabs"><span>余额 ${money(p)}</span>${button('shop','逛商店','plain')}</div>
      <div class="packInfo">${icon('shield')} 护盾 ${p.active.magic?'∞':p.active.guard||0} 层　${icon('key')} 传送 ${p.active.key||0} 次</div>
      ${Adventure.profile(p)}${ores}${list||'<p class="tip">还没有道具，先去商店选一辆自行车吧。</p>'}`,'shelf');
    $('#content').scrollTop=scroll;
  }
  function sell(id){
    const income=market.sell(now(),id,now()[id]);
    if(!income)return;
    store();render();bag();sound('coin');toast('卖出矿石，收入 '+income.toLocaleString('en-US')+' 元');
  }
  function help(){
    const rules=[
      ['duo','挑选对手','挑战电脑或和朋友同屏轮流玩。各选一个不同的生活区，领取 20,000 元和 10 点生命，起点不能被对方占领。'],
      ['bike','每走一步消耗 1 点生命','每回合出发一次，最多走两步，光速多一步。远途可继续或改道。护盾能挡路途消耗，自己的营地可以恢复生命。'],
      ['boat','先买交通工具并启用','骑车走陆路，坐船出海。没启用小船就下海，除了走路消耗，还会额外扣 2 点生命。'],
      ['gold','采矿后到背包换钱','一块矿石重 100 克。每 100 克金矿兑 5,000 元，银矿兑 1,000 元。'],
      ['shop','两队共用全天商店','每种货物有 5 件，每 5 个回合为卖出过的商品补 2 件，最多 5 件。人工补货会提前使用这次机会。'],
      ['bag','各管各的背包','买完道具可以立即启用或留在背包里。每回合可在本站行动一次，挑战开始后退出也算一次。点「结束回合」或「换人」交给对方。'],
      ['heart','胜负规则','生命值或余额归零立即出局。救援赛还可以先集齐灭火、架桥、引水、配对四枚救援章获胜。'],
      ['sprout','打怪练级','每回合可用本站行动打怪一次。战败扣 1 点生命。打怪、采矿和救援都给经验，每 100 经验升一级，最高 10 级。个人装备自动穿戴。'],
      ['star','电脑怎么行动','电脑和你共用库存，走路同样扣生命。电脑自动采矿和卖矿，开启随机性时救援有 72% 的机会成功，关闭时每四次中第四次失败。']
    ];
    modal('双人棋局规则','<div class="rules">'+rules.map(([i,title,text])=>`<p>${icon(i)}<span><b>${title}</b>${text}</span></p>`).join('')+'</div>'+
      actions(btn('rulesphoto','手写规则','gold'),btn('close','知道啦')));
  }
  function dispatch(a){
    const [act,id]=a.split('-');
    if(moving)return;
    const allowed=['new','cpu','friend','classic','pick','start','resume','help'];
    if(!active&&!allowed.includes(act))return;
    if(active&&d.winner!==null&&![...allowed,'summary','boards','solo'].includes(act))return summary();
    const methods={
      cpu:()=>opponent(true),friend:()=>opponent(false),classic:()=>switchMode(false),
      new:setup,pick,start,resume:()=>switchMode(true),solo:()=>switchMode(false),boards,help,
      shop:()=>shop(),bag:()=>bag(),sell,buy,use,restock,confirm:()=>confirmed?.(),
      hunt,choose,go,move,jump:id=>move(id,true),play,claim:()=>claim(),heal:()=>heal(),bottle,end,summary,
      prompt:()=>dispatch(instructions()[0])
    };
    methods[act]?.(id);
  }
  document.addEventListener('click',e=>{
    const target=e.target.closest('[data-d]');
    if(!target||target.disabled||busy())return;
    sound('click');dispatch(target.dataset.d);
  });
  return {open,boards,active:()=>active,render,center,help,boot,busy};
};
