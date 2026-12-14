(() => {
'use strict';
const $ = s => document.querySelector(s);
const sound = s => GameAudio.play(s);
const places = {
  home:   ['生活区','home',26.3,77.8,13,38.7,67],
  silver: ['银矿区','silver',20.4,52.1,17,30,54],
  fire:   ['火灾区','fire',26.5,30.7,20,34.6,36.5],
  wind:   ['风车村','home',50.8,22.2,15,41.3,25.6],
  gold:   ['金矿区','gold',49.5,54.6,24,42.5,56.7],
  dry:    ['干旱区','dry',76.4,29.7,20,68.6,31],
  poison: ['毒气区','poison',82.8,54,18,68.5,51.2],
  flood:  ['洪水区','flood',49.8,84.8,18,49,66],
  safe:   ['安全区','home',73.2,76.1,17,62.7,70.5]
};
const trials = {
  fire:['火山灭火队','风把火星吹进了草地。点一点小火苗，让野花重新长出来！',15000],
  flood:['洪水架桥','河水冲走了木板。等指针进入绿色区域，按下按钮，修好小桥！',20000],
  dry:['沙漠引水','转动一块块水渠，把左边的泉水引到右边，让小花喝饱水！',15000],
  poison:['迷雾配对','强盗把解毒材料藏在迷雾里。翻开卡片，找出四对一样的图案。',20000]
};
const camps = {
  home:['生活区',0,[],'小兔最喜欢这片花田。回家睡一觉，爱心就能全部恢复。'],
  wind:['风车村',30000,['fire'],'村民正等你带来木材，修好风车旁的小屋。'],
  safe:['安全区',20000,['flood'],'修好小桥，点亮海边的灯塔。这里有一个爱心恢复站。'],
  grove:['蘑菇村',50000,['dry','poison'],'泉水流回了树林，迷雾慢慢散去。小蘑菇们想在这里安家。']
};
const items = {
  ...Adventure.gear,
  speed:['光速',5000,'bolt','小兔移动速度提升 3 倍，永久有效。'],
  seal:['固锁器',10000,'lock','遇险时锁住爱心一次，自动使用。'],
  shield:['多功能护盾',10000,'shield','抵挡一次伤害，再送一次修桥机会。'],
  cards:['防护卡 ×5',40000,'shield','五张防护卡，每张能抵挡一次伤害。'],
  free:['无限免费卡',40000,'heart','恢复站终身免费，每次都能补满爱心。'],
  triple:['三层护盾',50000,'shield','灭火多 3 秒，修桥和配对各多 3 次机会。永久有效。'],
  key:['解锁卡',100000,'key','任选一个营地或银矿，跳过条件和费用。'],
  magic:['万能卡',100000,'star','永久免伤，采矿所得翻倍。'],
  half:['半价交易卡',100000,'coin','商店和营地、银矿解锁永久半价。']
};
const permanent = [...Object.keys(Adventure.gear),'speed','free','triple','magic','half'];
const missions = [
  ['gold','去金矿区采矿'],['fire','扑灭山脚的火苗'],['wind','点亮风车村'],['flood','修好洪水区的小桥'],
  ['safe','点亮安全区'],['dry','给干旱区引水'],['poison','驱散森林毒气'],['grove','点亮蘑菇村']
];
const key = 'hanhan.island.v1';
const init = () => ({v:1,name:'涵涵',place:'home',life:3,coins:5000,bag:{},camps:['home'],clear:[],silver:false,
  mines:0,ores:0,combo:0,win:false,sound:true,music:false,boat:false,silverHits:0,randomness:true});
let s = init(), canSave = true;
try {
  const data = JSON.parse(localStorage.getItem(key));
  if(data?.v===1 && places[data.place] && Array.isArray(data.camps) && Array.isArray(data.clear) &&
    data.bag && Number.isFinite(data.coins)) s = {...s,...data};
} catch {canSave=false}
// 旧版等级由救援和营地进度计算。首次加载时换算成经验。
Adventure.restore(s,100*(s.clear.length+s.camps.length-1+(s.silver?1:0)));
const random = () => Adventure.generator(s.randomness);
const validName = text => typeof text==='string' && /^[\p{L}\p{N}]{1,4}$/u.test(text);
if(!validName(s.name))s.name='涵涵';
const count = n => n.toLocaleString('en-US');
const coin = n => `<span class="cost">${icon('coin')}${count(n)}</span>`;
const has = id => !!s.bag[id];
const price = amount => has('half')?amount/2:amount;
const protect = () => (s.bag.seal||0)+(s.bag.shield||0)+(s.bag.cards||0);
const done = id => id==='gold'?s.mines>0:camps[id]?s.camps.includes(id):s.clear.includes(id);
const ready = id => camps[id][2].every(done);
const target = id => id==='grove'?'poison':id;
const task = () => {
  const left = missions.filter(([id])=>!done(id));
  const stage = 9-left.length;
  if(!left.length) return s.silverHits ? ['guide','查看探险成就',8] : ['silver','去银矿区采矿',8];
  let [id,text]=left[0];
  if(camps[id]&&s.coins<price(camps[id][1])&&!has('key')) {
    id=s.silver?'silver':'gold';
    text='采矿攒够建造费';
  }
  return [id,text,stage];
};
const locationName = id => id==='poison' && done('poison') ? '蘑菇村' : places[id][0];
const map = $('#world'), sea = $('#sea'), hero = $('#player'), over = $('#overlay'), content = $('#content');
let messageTimer, traveling=0, lastFocus=null;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
function toast(text){
  const el=$('#notice');
  el.textContent=text;
  el.classList.add('visible');
  clearTimeout(messageTimer);
  messageTimer=setTimeout(()=>el.classList.remove('visible'),2100);
}
function save(){
  try { localStorage.setItem(key,JSON.stringify(s));canSave=true }
  catch {canSave=false}
  draw();
}
function stars(){
  if(reduced.matches)return;
  for(let i=0;i<49;i++){
    const p=document.createElement('i');
    p.style.cssText=`left:${Math.random()*100}%;background:${['#f55337','#fff59d','#ffb735','#36dab0','#80ddff'][i%5]};animation-delay:${Math.random()*.58}s;animation-duration:${1.05+Math.random()*.6}s`;
    $('#celebrate').append(p);
    setTimeout(()=>p.remove(),2400);
  }
}
function scenery(){
  let html='';
  function scatter(cls,x,y,w,h,n,size,duration){
    for(let i=0;i<n;i++){
      const r=size*(.4+Math.random()*.6);
      html+=`<i class="${cls}" style="left:${x+Math.random()*w}%;top:${y+Math.random()*h}%;width:${r}em;height:${r}em;animation-duration:${duration*(.7+Math.random())}s;animation-delay:-${Math.random()*6}s"></i>`;
    }
  }
  scatter('spark',14,35,12,13,12,1.55,2.6);
  scatter('spark',43,28,13,19,16,1.5,3);
  scatter('spark',0,2,5,88,15,1.05,4);
  scatter('spark',95,5,5,85,13,1.1,3);
  scatter('spark',8,90,85,10,24,1.1,4);
  scatter('ember',24.5,9,4,4,19,.44,2.1);
  scatter('bubble',74,44,18,10,18,1,3);
  scatter('spray',45,80,10,2,20,.45,1.1);
  $('#effects').innerHTML=html;
}
const pointer=`<span class="pointer"><svg viewBox="0 0 48 48"><path d="M13 31a18 18 0 1 1 22 0L24 45Z" fill="#ffca21" stroke="#723715" stroke-width="3"/><path d="M11 18Q14 4 28 7" fill="none" stroke="#fff7ae" stroke-width="3" stroke-linecap="round"/><path d="M24 12v10" stroke="#823b17" stroke-linecap="round" stroke-width="6"/><circle cx="24" cy="29" r="3" fill="#823b17"/></svg></span>`;
function draw(){
  const [goal,title,stage]=task();
  document.title=s.name+'的冒险岛';
  $('#game').setAttribute('aria-label',document.title);
  $('.stats strong').textContent=s.name;
  const multi=duel.active();
  $('#controls').innerHTML=`<button class="mode" ${multi?'data-d="solo"':'data-act="duo"'}>${icon(multi?'avatar':'duo')}<span>${multi?'单人冒险':'对战模式'}</span></button>`+
    [['sound',s.sound?'sound':'mute',s.sound?'关闭音效':'开启音效'],['help','help','玩法帮助'],['settings','gear','游戏设置']].map(([act,i,label])=>`<button data-act="${act}" title="${label}" aria-label="${label}">${icon(i)}</button>`).join('');
  if(multi)return duel.render();
  $('#coins').textContent=count(s.coins);
  $('#hearts').innerHTML=[0,1,2].map(i=>icon('heart',s.life>i?'':'lost')).join('');
  $('#level').textContent='Lv.'+Adventure.level(s);
  $('.armor').hidden=!protect()&&!has('magic');
  $('#shields').textContent=has('magic')?'∞':protect();
  $('#dock i').hidden=!has('key');
  $('#task').textContent=title;
  $('#stage').textContent=s.win?'已通关':stage+' / 8';
  $('#taskType').textContent=s.win?'自由探险':'冒险任务';
  $('#locations').innerHTML=Object.entries(places).map(([id,[name,i,x,y,h]])=>{
    const active=target(goal)===id, grove=id==='poison'&&done(id);
    let badge='';
    if(id==='silver'&&!s.silver||id==='wind'&&!done('wind')||id==='safe'&&!done('safe')||grove&&!done('grove'))badge='lock';
    else if(done(id)&&id!=='gold'&&id!=='home')badge='check';
    return `<button class="spot${active?' goal':''}${grove?' restored':''}" data-id="${id}" data-act="go-${id}" style="left:${x}%;top:${y}%;--h:${h}dvh" aria-label="${locationName(id)}${badge==='lock'?'，待解锁':''}">
    <span class="landmark"></span><span class="sign">${icon(grove?'home':i)}${locationName(id)}${badge?icon(badge,'badge'):''}</span>${active?pointer:''}</button>`;
  }).join('');
}
function position(x,y,track=false){
  hero.style.left=x+'%';
  hero.style.top=y+'%';
  if(track && map.offsetWidth>sea.clientWidth){
    sea.scrollLeft=x*map.offsetWidth/100-sea.clientWidth/2;
  }
}
function centerPlayer(){
  if(duel.active())return duel.center();
  position(...routes[s.place],true);
  if(s.place==='home'&&!s.mines)sea.scrollLeft=map.offsetWidth*.425-sea.clientWidth/2;
}
const routes={
  ...Object.fromEntries(Object.entries(places).map(([id,a])=>[id,a.slice(5)])),
  west:[35.5,44],low:[34.8,59.4],fork:[40.6,65.2],east:[58.4,66.2],bend:[64,61.8],north:[61,26.7],river:[64,43.4],turn:[68.6,35.2]
};
const roads='home-fork fork-low low-silver silver-west west-fire fire-wind wind-north north-dry dry-turn turn-river river-poison poison-bend bend-east east-safe east-flood flood-fork gold-fork gold-low west-low'.split(' ').map(v=>v.split('-'));
function trail(from,to){
  const queue=[[from]],seen=new Set([from]);
  while(queue.length){
    const path=queue.shift(), p=path.at(-1);
    if(p===to)return path.map(id=>routes[id]);
    for(const edge of roads) if(edge.includes(p)){
      const n=edge.find(v=>v!==p);
      if(!seen.has(n)){seen.add(n);queue.push([...path,n])}
    }
  }
}
function walk(id){
  close();
  if(traveling)cancelAnimationFrame(traveling);
  const path=trail(s.place,id);
  path[0]=[parseFloat(hero.style.left),parseFloat(hero.style.top)];
  const distance=[0];
  for(let i=1;i<path.length;i++){
    distance.push(distance.at(-1)+Math.hypot(path[i][0]-path[i-1][0],(path[i][1]-path[i-1][1])*.56));
  }
  const length=distance.at(-1);
  const time=reduced.matches?0:Math.min(1750,length*28)/(has('speed')?3:1);
  const start=performance.now();
  hero.classList.add('walk');
  let step=-1;
  function frame(now){
    if(now-start>=time){
      traveling=0;
      hero.classList.remove('walk');
      position(...routes[id],true);
      if(s.place!==id&&id!=='home'&&!has('magic')){
        const guard=['seal','cards','shield'].find(has);
        if(guard){s.bag[guard]--;sound('shield');toast('护盾挡住了路途消耗')}
        else{
          s.life--;
          if(!s.life){s.life=3;toast('旅途耗尽爱心，休息后已补满')}
          else toast('路途消耗 1 颗心');
        }
      }
      s.place=id;
      save();
      visit(id);
      return;
    }
    const d=(now-start)/time*length;
    const i=distance.findIndex(v=>v>d);
    if(i<1){traveling=requestAnimationFrame(frame);return}
    const a=path[i-1],b=path[i],t=(d-distance[i-1])/(distance[i]-distance[i-1]);
    hero.style.setProperty('--dir',a[0]>b[0]?-1:1);
    position(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,true);
    if(Math.floor((now-start)/225)>step){sound('step');step++}
    traveling=requestAnimationFrame(frame);
  }
  traveling=requestAnimationFrame(frame);
}
function halt(){
  if(!traveling)return;
  cancelAnimationFrame(traveling);
  hero.classList.remove('walk');
  traveling=0;
  position(...routes[s.place]);
}
function cleanup(){Mining.stop();Irrigation.stop();FireRescue.stop();Trials.stop()}
function close(){
  cleanup();over.hidden=true;content.replaceChildren();
  if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});
  lastFocus=null;
}
function modal(title,body,cls=''){
  halt();cleanup();$('#notice').classList.remove('visible');
  if(over.hidden)lastFocus=document.activeElement;
  $('#panel').className=cls;
  $('#title').innerHTML=title;
  content.innerHTML=body;
  content.scrollTop=0;
  over.hidden=false;
  $('#close').focus({preventScroll:true});
}
const btn=(a,t,c='')=>`<button class="btn ${c}" data-act="${a}">${t}</button>`;
const actions=(...buttons)=>`<div class="actions">${buttons.join('')}</div>`;
const big=(i,head,text)=>`<div class="summary">${icon(i,'large')}<h2>${head}</h2><p>${text}</p></div>`;
const next=()=>btn('quest',task()[1]+icon('arrow'));
const mapBtn=()=>btn('close','返回地图','alt');
const goMine=()=>btn(s.silver?'go-silver':'go-gold','去采矿');
const balance=()=>`<div class="balance">我的金币 ${coin(s.coins)}</div>`;
function visit(id){
  if(id==='gold'||id==='silver'&&s.silver)mine(id);
  else if(id==='silver')unlock('silver');
  else if(id==='poison'&&done('poison'))camp('grove');
  else if(camps[id])camp(id);
  else challenge(id);
}
function quest(){
  const id=task()[0];
  if(id==='guide')guide();else walk(target(id));
}
function mine(id){
  const silver=id==='silver';
  modal(icon(id)+(silver?'银矿区':'金矿区')+' · 采矿','<div id="round"></div>','trial');
  Mining.start($('#round'),{kind:id,random:random(),onCancel:close,onDone:(hits,combo)=>{
    let extra=!s.mines?5000:0;
    let total=(hits*(silver?10000:1000)+(hits===6?4000:0))*(has('magic')?2:1)+extra;
    if(silver)s.silverHits+=hits;
    const exp=Adventure.mining(s,hits,s.randomness);
    s.coins+=total;s.mines++;s.ores+=hits;s.combo=Math.max(s.combo,combo);save();
    if(victory())return;
    sound('coin');
    modal('采矿收获',big(id,`采到 ${hits} 块${silver?'银':'金'}矿，最高 ${combo} 连击`,`<strong class="prize">+ ${coin(total)}</strong>${extra?'<br>包含首次采矿奖励 5,000 金币':''}${hits===6?'<br>六块全部采到，额外奖励 4,000 金币':''}<br>${exp}`)+actions(btn('mine-'+id,'再采一次','alt'),next()));
  }});
}
function challenge(id){
  const [title,info,amount]=trials[id];
  const prize=done(id)?5000:amount;
  modal(title,big(id,done(id)?'再次挑战':'救援任务',info)+`<div class="reward">成功奖励 ${coin(prize)}</div>`+actions(mapBtn(),btn('trial-'+id,'开始挑战')));
}
function trial(id){
  modal(icon(id)+trials[id][0],'<div id="round"></div>','trial');
  const opts={random:random(),onDone:()=>winTrial(id),onFail:()=>lose(id),extra:(has('triple')?3:0)+(has('shield')&&id==='flood'?1:0)};
  if(id==='fire')FireRescue.start($('#round'),opts);
  else if(id==='dry')Irrigation.start($('#round'),opts);
  else Trials.start($('#round'),id,opts);
}
function winTrial(id){
  const first=!done(id);
  const prize=first?trials[id][2]:5000;
  if(first)s.clear.push(id);
  const exp=Adventure.gain(s,40);
  s.coins+=prize;save();
  if(victory())return;
  sound('success');stars();
  const detail={fire:'风车村的草地安全了！',dry:'泉水流过沙漠，小花开了！',flood:'小桥修好了，快去点亮灯塔！',poison:'迷雾散开，找到了蘑菇村！'};
  modal('挑战成功',big('star',detail[id],`<strong class="prize">+ ${coin(prize)}</strong><br>${exp}`)+actions(mapBtn(),next()));
}
function takeHit(){
  let info='掉了 1 颗爱心。回生活区休息就能补满。';
  const item=['magic','seal','cards','shield'].find(has);
  if(item){
    if(item!=='magic')s.bag[item]--;
    info=items[item][0].split(' ×')[0]+'保护了你，没有掉爱心！';
  }else{s.life--}
  const rest=!s.life;
  if(rest){
    s.life=3;s.place='home';position(...routes.home,true);
    info='小兔回家睡了一觉，爱心已补满。金币和道具都还在。';
  }
  sound(item?'shield':'danger');save();
  return {item,rest,info};
}
function hunt(){
  Adventure.open(s,{modal,actions,coin,sound,stars,big,random:s.randomness,back:mapBtn(),
    shop:btn('shop','买装备'),again:btn('hunt','继续打怪'),
    finish(win){
      if(!win)return takeHit().info;
      save();return '';
    }});
}
function lose(id){
  const {item,rest,info}=takeHit();
  modal('再试一次吧',big(item?'shield':'avatar',rest?'爱心恢复了！':'差一点就成功啦！',info)+actions(mapBtn(),btn(rest?'go-'+id:'trial-'+id,'再试一次')));
}
function camp(id){
  if(!done(id))return unlock(id);
  const heal= id==='safe'||id==='home';
  const info=heal?camps[id][3]:id==='wind'?'风车转起来了，麦香飘满了村庄。':'蘑菇们有了新家。谢谢你帮它们找回干净的空气！';
  modal(camps[id][0],big('home','已点亮 '+s.camps.length+' / 4 个生活区',info)+
    (heal?`<div class="healing">${[0,1,2].map(i=>icon('heart',i<s.life?'':'lost')).join('')}</div>`:'')+
    actions(heal&&s.life<3?btn('heal-'+id,id==='home'||has('free')?'免费补满爱心':'恢复一颗 '+coin(1000)):mapBtn(),
      id==='grove'?btn('challenge-poison','再玩迷雾配对'):next()));
}
function heal(id){
  if(id!=='home'&&!has('free')){
    if(s.coins<1000)return toast('金币不够，回生活区免费休息吧');
    s.coins-=1000;s.life=Math.min(3,s.life+1);
  }else{s.life=3}
  sound('heal');save();camp(id);toast('爱心恢复啦！');
}
function unlock(id){
  const silver=id==='silver', amount=price(silver?90000:camps[id][1]);
  const missing=!silver&&camps[id][2].find(n=>!done(n));
  const name=silver?'银矿区':camps[id][0];
  const info=silver?'每块银矿可换 10,000 金币。点亮全部生活区，也能免费开启银矿。':camps[id][3];
  const action=missing?btn('go-'+missing,'去'+places[missing][0]):s.coins<amount?goMine():btn('build-'+id,(silver?'解锁':'点亮')+' '+coin(amount));
  modal(name,big(silver?'silver':'home',missing?'先完成「'+trials[missing][0]+'」':silver?'银矿还没开放':'建造新营地',info)+balance()+
    `<div class="reward">需要 ${coin(amount)}${silver?'':' · 点亮奖励 '+coin(10000)}</div>`+
    actions(has('key')?btn('use-'+id,'使用解锁卡','gold'):mapBtn(),action)+
    (id==='grove'?btn('challenge-poison','再玩迷雾配对','plain'):''));
}
function build(id,useKey){
  const silver=id==='silver';
  const amount=price(silver?90000:camps[id][1]);
  if(silver?s.silver:done(id))return;
  if(useKey&&has('key'))s.bag.key--;
  else if(!useKey&&s.coins>=amount&&(silver||ready(id)))s.coins-=amount;
  else return;
  if(silver)s.silver=true;
  else{
    s.camps.push(id);s.coins+=10000;
    if(s.camps.length===4)s.silver=true;
  }
  const exp=Adventure.gain(s,60);save();
  if(victory())return;
  stars();sound('success');
  modal(silver?'银矿已开启':'营地已点亮',big(silver?'silver':'flag',silver?'发现一座大银矿！':camps[id][0]+'亮灯啦！',(silver?'每块银矿价值 10,000 金币。':'点亮奖励 + '+coin(10000))+'<br>'+exp)+
    actions(mapBtn(),silver?btn('mine-silver','开采银矿'):next()));
}
function victory(){
  if(s.win||missions.some(([id])=>!done(id)))return false;
  s.win=true;s.silver=true;save();sound('win');stars();
  modal('海岛守护者',big('avatar',s.name+'，冒险成功！','四个生活区都亮起了灯，岛上的小伙伴们可以安心回家了。')+
    `<div class="award">${icon('star')}${icon('star')}${icon('star')}</div><p>银矿已开放！你还可以采矿、收集道具和挑战自己的纪录。</p>`+actions(mapBtn(),btn('go-silver','前往银矿')));
  return true;
}
function shop(bag=false,scroll=0){
  const labels=Object.keys(items).filter(n=>!bag||has(n));
  const list=labels.map(id=>{
    const [name,p,i,info]=items[id];
    const owned=permanent.includes(id)&&has(id);
    const amount=price(p);
    const label=owned&&Adventure.gear[id]?'已穿戴':bag?(owned?'永久':'× '+s.bag[id]):owned?'已拥有':coin(amount);
    return (id==='speed'&&!bag?'<div class="packInfo">冒险道具</div>':'')+`<div class="item">${icon(i)}<div><b>${name}</b><p>${info}</p></div>${bag||owned?'<span class="qty">'+label+'</span>':btn('buy-'+id,label,'small gold')}</div>`;
  }).join('');
  modal(icon(bag?'bag':'shop')+(bag?'我的背包':'海岛商店'),
    `<div class="tabs">${balance()}${btn(bag?'shop':'bag',bag?'逛商店':'看背包','plain')}</div>`+
    (bag?Adventure.profile(s):'<div class="packInfo">个人装备 · 买下自动穿戴</div>')+
    (list||big('bag','背包还是空的','去商店看看吧！买到的装备会自动生效。'))+
    (bag&&has('key')?actions(btn('keys','使用解锁卡')):'')+
    (bag&&list?'<p class="tip">护盾与卡片会自动生效。解锁卡可在营地或银矿使用。</p>':''),
    'shelf');
  content.scrollTop=scroll;
}
function buy(id){
  const [name,amount,i,info]=items[id], cost=price(amount);
  if(permanent.includes(id)&&has(id))return;
  if(id==='key'&&s.silver&&s.camps.length===4)return toast('所有地点都已解锁，不用再买啦！');
  const scroll=content.scrollTop;
  if(cost>s.coins){
    modal('金币不够',big(i,name,'还差 '+coin(cost-s.coins)+'，去采矿赚金币吧！')+actions(btn('shop','回商店','alt'),goMine()));
    return;
  }
  s.coins-=cost;
  s.bag[id]=(s.bag[id]||0)+(id==='cards'?5:1);
  save();shop(false,scroll);sound('buy');toast(name+(Adventure.gear[id]?' 已穿戴':' 已放进背包'));
}
function keys(){
  const list=['wind','safe','grove','silver'].filter(id=>id==='silver'?!s.silver:!done(id));
  modal('使用解锁卡',list.length?'<p>选择一个地点，立刻解锁。</p>'+actions(...list.map(id=>btn('use-'+id,id==='silver'?'银矿区':camps[id][0]))):
    big('check','所有地点都解锁啦！','留着这张卡作纪念吧。'));
}
function guide(){
  modal(icon('book')+'探险手册',
    `<div class="progress"><span>生活区 ${s.camps.length} / 4</span><span>救援 ${s.clear.length} / 4</span></div>
    <div class="journal">${Object.entries(places).map(([id,[name,i]])=>{
      let note=trials[id]?done(id)?'救援成功':'等待救援':id==='silver'?s.silver?'已开放':'待解锁':id==='gold'?'已开放':done(id)?'已点亮':'待点亮';
      if(id==='poison'&&done(id))note=done('grove')?'已点亮':'待点亮';
      return `<button data-act="go-${id}">${icon(i)}<b>${locationName(id)}</b><small>${note}</small></button>`;
    }).join('')}</div>
    <p class="tip">共采到 ${s.ores} 块矿石 · 最高 ${s.combo} 连击</p>`+
    actions(btn('sketch','设计原稿','gold'),btn('help','玩法帮助','alt'),s.win?mapBtn():next()),'journalPanel');
}
function sketch(shopPage=false){
  const rules=shopPage==='rules', image=rules?GameArt.rules:shopPage?GameArt.wares:GameArt.sketch;
  modal(s.name+'的设计原稿',
    `<div class="photo ${rules?'upright':shopPage?'tall':''}"><img src="${image}" alt="${rules?'游戏规则':shopPage?'道具表':'岛屿地图'}手绘原稿"></div>`+
    actions(btn('guide','回手册','alt'),...(!shopPage?[btn('wares','看道具表')]:[btn('sketch','看海岛地图')]),rules?btn('wares','看道具表'):btn('rulesphoto','看规则','gold')),'album');
}
function boat(){
  const first=!s.boat;
  if(first){s.boat=true;s.bag.shield=(s.bag.shield||0)+1;save();stars();sound('shield')}
  modal('大海 · 禁入点',big(first?'shield':'compass',first?'发现了船长的礼物！':'风太大，今天不出海。',first?'“海面上的风太大，不能出海啦。送你一面多功能护盾，去帮助岛上的朋友吧！”':'船长在整理航海日志，里面夹着两张探险岛最早的设计图。')+actions(mapBtn(),first?btn('bag','查看背包'):btn('sketch','看看原稿')));
}
function help(){
  modal('怎么玩',`<div class="rules">
    <p>${icon('compass')}<span><b>跟着任务牌走</b>点击地图上的地名，或点左下角的任务牌，小兔会自己走过去。</span></p>
    <p>${icon('gold')}<span><b>采矿赚金币</b>点发光的矿石，金矿每块 1,000，银矿每块 10,000。一次挖满六块还能多得 4,000。</span></p>
    <p>${icon('home')}<span><b>点亮四个生活区</b>救火、修桥、引水、驱散毒气，再用金币点亮村庄。完成全部任务就能成为海岛守护者！</span></p>
    <p>${icon('heart')}<span><b>爱心与保护</b>每次前往新地点或挑战失败扣一颗心，原地和回家不扣。单人冒险耗尽爱心会自动休息。想和对手比输赢，点右上角「对战模式」。</span></p>
    <p>${icon('sprout')}<span><b>打怪练级</b>点右下角打怪。轻撞时进攻，猛扑时反击。打怪、采矿、救援和建设都能获得经验，点头像查看等级和装备。</span></p>
    <p>${icon('bag')}<span><b>背包和商店</b>用采矿和救援赚的金币买装备。按 Esc 可以退出当前挑战，不会扣爱心。</span></p>
    </div>`+actions(btn('close','知道啦')));
}
function profile(){
  modal(document.title,big('avatar',(s.win?'海岛守护者 · ':'小小探险家 · ')+s.name,'点亮了 '+s.camps.length+' 个生活区，成功完成 '+s.clear.length+' 次救援。')+
    Adventure.profile(s)+actions(btn('hunt','打怪'),btn('go-home','回家休息','alt'),btn('guide','探险手册'))+btn('edit','修改昵称','plain'));
}
function edit(){
  modal('探险家昵称',`<label for="nickname">写下 1 至 4 个汉字、字母或数字</label><input type="text" id="nickname" value="${s.name}" maxlength="8" autocomplete="off" spellcheck="false">`+
    actions(btn('profile','返回','alt'),btn('rename','保存昵称')));
  $('#nickname').focus();$('#nickname').select();
}
function rename(){
  const text=$('#nickname').value.trim();
  if(!validName(text))return toast('请输入 1 至 4 个汉字、字母或数字');
  s.name=text;save();profile();sound('success');
}
function settings(){
  modal('游戏设置',`<div class="prefs">${[['sound','游戏音效',s.sound],['music','背景音乐',s.music],['randomness','游戏随机性',s.randomness],...(document.fullscreenEnabled?[['screen','全屏显示',!!document.fullscreenElement]]:[])].map(([act,label,on])=>
    `<button data-act="${act}" role="switch" aria-checked="${on}">${label}<span>${on?'开':'关'}</span></button>`).join('')}</div>
    <p class="tip">两种模式共用。开启后，采矿可能挖到经验宝石，打怪有机会暴击、开宝箱。关闭后取消这些惊喜，关卡布局、怪物招式和电脑救援按固定规律进行。</p>
    <p class="tip">${canSave?'单人和双人进度分开保存在当前浏览器中。':'当前浏览器无法存档，关闭游戏后进度会丢失。'}</p>`+
    actions(duel.active()?'<button class="btn danger" data-d="new">重开棋局</button>':btn('reset','重新开始','danger'),btn('close','继续游戏')));
}
function confirmReset(){
  modal('重新开始？',big('compass','要从头开始冒险吗？','会清空本次冒险的等级、装备、金币、背包和已点亮的营地。')+actions(btn('close','保留存档','alt'),btn('restart','确认重来','danger')));
}
function restart(){
  close();s={...init(),name:s.name,music:s.music,sound:s.sound,randomness:s.randomness};Adventure.restore(s,0);save();
  centerPlayer();toast('新冒险开始啦！');
}
function toggleSound(){
  const inside=!over.hidden;
  s.sound=!s.sound;GameAudio.setSound(s.sound);save();
  if(inside)settings();else toast(s.sound?'音效已开启':'音效已关闭');
}
function toggleMusic(){
  s.music=!s.music;GameAudio.setMusic(s.music);save();settings();
}
async function screen(){
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
    if(!over.hidden)settings();
  }catch{toast('浏览器不支持切换全屏')}
}
const methods={
  hunt,randomness:()=>{s.randomness=!s.randomness;save();settings()},
  edit,rename,duo:()=>duel.open(),rulesphoto:()=>sketch('rules'),
  profile,help:()=>duel.active()?duel.help():help(),settings,sound:toggleSound,music:toggleMusic,screen,close,guide:()=>duel.active()?duel.boards():guide(),quest,reset:confirmReset,restart,keys,boat,sketch,wares:()=>sketch(true),
  bag:()=>shop(true),shop:()=>shop(false),
  money:()=>modal('我的金币',big('coin',count(s.coins)+' 金币','去采矿、完成救援、点亮营地都能赚金币。')+actions(btn('shop','逛商店','alt'),goMine())),
  go:walk,trial,challenge,mine,buy,build,use:id=>build(id,true),heal
};
document.addEventListener('pointerdown',()=>GameAudio.unlock(),{passive:true});
document.addEventListener('click',e=>{
  const button=e.target.closest('[data-act]');
  if(!button||button.disabled||duel.busy())return;
  const [act,id]=button.dataset.act.split('-');
  if(act!=='sound')sound(act==='shop'||act==='bag'||act==='guide'?'open':'click');
  methods[act]?.(id);
});
over.addEventListener('click',e=>{if(e.target===over&&!$('#panel').classList.contains('trial'))close()});
document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.isComposing)return;
  if(e.key==='Enter'&&e.target.id==='nickname'){e.preventDefault();rename();return}
  if(e.key==='Escape'){if(!over.hidden)close();else halt()}
  else if(e.key==='Tab'&&!over.hidden){
    const options=[...over.querySelectorAll('button:not([disabled]):not([tabindex="-1"]),input')];
    if(e.shiftKey&&document.activeElement===options[0]){e.preventDefault();options.at(-1).focus()}
    else if(!e.shiftKey&&document.activeElement===options.at(-1)){e.preventDefault();options[0].focus()}
  }
});
const duel=window.createDuel({$,sound,modal,close,toast,stars,big,btn,coin,actions,places,trials,draw,centerPlayer,validName,soloName:()=>s.name,random,randomness:()=>s.randomness});
window.addEventListener('resize',()=>{if(!traveling)centerPlayer()});
$('#close').innerHTML=icon('close');
$('#arr').innerHTML=icon('arrow');
$('#plus').innerHTML=icon('plus');
$('#questMark').innerHTML=icon('compass');
GameAudio.setSound(s.sound);GameAudio.setMusic(s.music);
$('#dock .hunt').innerHTML=icon('sprout')+'<strong>打怪</strong>';
$('.oreLayer').src=$('#island').src;
scenery();draw();centerPlayer();
duel.boot();
if(!canSave)toast('当前浏览器无法保存进度');
})();
