(() => {
  let stopRound=null;
  function stop(){stopRound?.();stopRound=null}
  function start(root,id,{onDone,onFail,extra,random}){
    stop();
    let busy=false, tries=(id==='poison'?8:4)+extra, timer=0, frame=0;
    const abort=new AbortController();
    stopRound=()=>{abort.abort();clearTimeout(timer);cancelAnimationFrame(frame);root.replaceChildren()};
    if(id==='poison'){
      const deck=['gold','avatar','silver','heart','gold','avatar','silver','heart'];
      for(let i=7;i>0;i--){
        const j=Math.floor(random()*(i+1));
        [deck[i],deck[j]]=[deck[j],deck[i]];
      }
      let first=null, pairs=0;
      root.innerHTML=`<div class="pair-info">翻出 4 对相同图案 <b id="tries"></b></div><div class="tiles">${deck.map((x,i)=>`<button aria-label="第 ${i+1} 张卡片" class="tile" data-pair="${x}"><span>?</span>${icon(x)}</button>`).join('')}</div><p class="trial-tip">记住图案的位置，解除迷雾里的毒气。</p>`;
      const count=()=>root.querySelector('#tries').textContent='还能错 '+tries+' 次';
      count();
      for(const card of root.querySelectorAll('.tile')){
        card.addEventListener('click',()=>{
          if(busy||card===first||card.disabled)return;
          GameAudio.play('click');
          card.classList.add('up');
          if(!first){first=card;return}
          busy=true;
          if(first.dataset.pair===card.dataset.pair){
            card.disabled=first.disabled=true;
            pairs++;GameAudio.play('coin');
            timer=setTimeout(()=>{if(pairs===4)return onDone();busy=false;first=null},270);
          }else{
            tries--;count();
            timer=setTimeout(()=>{
              if(!tries)return onFail();
              GameAudio.play('step');
              first.classList.remove('up');card.classList.remove('up');
              first=null;busy=false;
            },720);
          }
        },{signal:abort.signal});
      }
    }else{
      let n=0,x=0,elapsed=0,last=0;
      root.innerHTML=`<div class="bridge">
        <div class="water"><div class="bank l"></div><div class="bank r"></div><div class="crossing"><span></span><span></span><span></span><span></span></div><img src="${GameArt.hero}" alt=""><b>${icon('flag')}</b></div>
        <div class="meter"><div class="target"></div><i id="cursor"></i></div>
        <p class="trial-tip" id="instruction">等指针到绿色区域，按下「放木板」</p>
        <div class="bridge-actions"><span id="bridgeN"></span><button class="btn" id="bridgePlace">放木板</button><span id="bridgeTry"></span></div></div>`;
      const q=s=>root.querySelector(s);
      const button=q('#bridgePlace'),slots=root.querySelectorAll('.crossing span');
      const width=()=>40-n*3;
      function update(){
        q('#bridgeN').textContent='木板 '+n+' / 4';
        q('#bridgeTry').textContent='还能错 '+tries+' 次';
        q('.target').style.width=width()+'%';
      }
      update();
      function tick(now){
        if(!busy){
          elapsed+=Math.min(50,now-last);
          x=100-Math.abs(100-elapsed/(1360-n*95)*100%200);
          q('#cursor').style.left=x+'%';
        }
        last=now;
        frame=requestAnimationFrame(tick);
      }
      frame=requestAnimationFrame(tick);
      function place(){
        if(busy)return;
        busy=true;button.disabled=true;
        const ok=Math.abs(x-50)<=width()/2;
        if(ok){
          slots[n++].className='built';
          q('.water img').style.left=(2+n*19.7)+'%';
          GameAudio.play('mine');
          q('#instruction').textContent=n===4?'小桥修好啦！':'正合适！再来一块。';
        }else{
          tries--;
          GameAudio.play('error');q('#instruction').textContent='差一点，瞄准绿色区域！';
        }
        update();
        timer=setTimeout(()=>{
          if(n===4)return onDone();
          if(!tries)return onFail();
          elapsed=0;x=0;q('#cursor').style.left='0%';busy=false;button.disabled=false;
        },n===4?900:470);
      }
      button.addEventListener('click',place,{signal:abort.signal});
      document.addEventListener('keydown',e=>{
        if(!e.repeat&&e.code==='Space'){e.preventDefault();place()}
      },{signal:abort.signal});
    }
  }
  window.Trials={start,stop};
})();
