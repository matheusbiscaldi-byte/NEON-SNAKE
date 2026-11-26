(function(){
  let loading = true;
  (function(){
    const L=document.getElementById('loader'), f=document.getElementById('barfill'), p=document.getElementById('lpct');
    const t0=performance.now(), DUR=2200; let fontsOk=false;
    const fin=()=>{fontsOk=true;};
    try{ document.fonts.ready.then(fin); }catch(e){ fin(); }
    setTimeout(fin,3000);
    function tick(now){
      let r=Math.min(1,(now-t0)/DUR); r=1-Math.pow(1-r,2);
      if(!fontsOk) r=Math.min(r,.9);
      const pct=Math.round(r*100);
      f.style.width=pct+'%'; p.textContent='Carregando '+pct+'%';
      if(r>=1){ setTimeout(()=>{ L.classList.add('done'); loading=false; setTimeout(()=>L.remove(),700); },250); return; }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  })();
  const N = 20;
  const cv = document.getElementById('c'), ctx = cv.getContext('2d');
  const ov = document.getElementById('ov'), ovt = document.getElementById('ovt'), ovp = document.getElementById('ovp');
  const btn = document.getElementById('btn'), scoreEl = document.getElementById('score'), bestEl = document.getElementById('best');
  const CYAN='#19f9ff', PINK='#ff2bd6', LIME='#b6ff3b';
  const SKINS = {
    cyan:{name:'Ciano',head:'#ffffff',glow:'#19f9ff',a:'#19f9ff',b:'#12b8d6',css:'#19f9ff'},
    pink:{name:'Rosa',head:'#fff0fb',glow:'#ff2bd6',a:'#ff2bd6',b:'#b81e9a',css:'#ff2bd6'},
    lime:{name:'Lima',head:'#faffe8',glow:'#b6ff3b',a:'#b6ff3b',b:'#7fb82a',css:'#b6ff3b'},
    gold:{name:'Ouro',head:'#fffbe6',glow:'#ffb800',a:'#ffcc33',b:'#c98a00',css:'#ffb800'},
    rainbow:{name:'Arco-íris',head:'#ffffff',glow:'#ffffff',a:'#fff',b:'#fff',rainbow:true,css:'linear-gradient(135deg,#ff2b2b,#ffd000,#19ff6a,#19f9ff,#b02bff)'}
  };
  const foodColor = () => skinId==='pink' ? LIME : PINK;
  let size=400, cell=20, dpr=1;
  let snake, dir, queue, food, score, best=0, state='idle', last=0, delay=130, parts=[], shake=0, prev=[], alpha=1, mode='classic', skinId='cyan';

  const bestKey = () => mode==='infinite' ? 'neon-snake-best-infinite' : 'cobrinha-neon-best';
  function loadBest(){ best=0; try{ best=parseInt(localStorage.getItem(bestKey())||'0',10)||0; }catch(e){} bestEl.textContent=best; }
  bestEl.textContent = best;

  function resize(){
    const avail = Math.min(window.innerWidth-40, window.innerHeight-250, 520);
    cell = Math.max(12, Math.floor(avail/N)); size = cell*N;
    dpr = window.devicePixelRatio||1;
    cv.width = size*dpr; cv.height = size*dpr;
    cv.style.width = size+'px'; cv.style.height = size+'px';
    ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  window.addEventListener('resize', resize); resize();

  function reset(){
    snake=[{x:10,y:10},{x:9,y:10},{x:8,y:10}]; dir={x:1,y:0}; queue=[];
    score=0; delay=130; parts=[]; scoreEl.textContent=0; placeFood(); prev=snake.map(s=>({x:s.x,y:s.y})); alpha=1;
  }
  function placeFood(){
    const free=[];
    for(let x=0;x<N;x++)for(let y=0;y<N;y++) if(!snake.some(s=>s.x===x&&s.y===y)) free.push({x,y});
    food = free.length ? free[Math.floor(Math.random()*free.length)] : null;
  }
  function burst(x,y,color){
    for(let i=0;i<18;i++){
      const a=Math.random()*Math.PI*2, v=1+Math.random()*3;
      parts.push({x:(x+.5)*cell,y:(y+.5)*cell,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:1,color});
    }
  }
  function turn(dx,dy){
    const ref = queue.length ? queue[queue.length-1] : dir;
    if((dx===-ref.x && dy===-ref.y) || (dx===ref.x && dy===ref.y)) return;
    if(queue.length<3) queue.push({x:dx,y:dy});
  }
  function start(){ reset(); state='play'; ov.classList.add('hide'); last=performance.now(); }
  function pause(){
    if(state==='play'){ state='pause'; show('Pausado','Aperte espaço para continuar.','Continuar'); }
    else if(state==='pause'){ state='play'; ov.classList.add('hide'); last=performance.now()-alpha*delay; }
  }
  function show(t,p,b){ ovt.textContent=t; ovp.innerHTML=p; btn.textContent=b; ov.classList.remove('hide'); }
  function over(){
    state='over'; shake=14;
    if(score>best){ best=score; bestEl.textContent=best; try{localStorage.setItem(bestKey(),String(best));}catch(e){} }
    show('Fim de jogo','Você fez <b style="color:var(--lime);font-weight:400">'+score+'</b> pontos.','Jogar de novo'); submitScore(score);
  }
  btn.addEventListener('click',()=>{ state==='pause' ? pause() : start(); });

  const keys={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],w:[0,-1],s:[0,1],a:[-1,0],d:[1,0],W:[0,-1],S:[0,1],A:[-1,0],D:[1,0]};
  window.addEventListener('keydown',e=>{
    if(loading) return;
    if(document.body.classList.contains('inlobby')){ if(e.key==='Enter' && (document.activeElement===document.body || document.activeElement.id==='pname')) startFromLobby(); return; }
    if(e.key==='Escape'){ toLobby(); return; }
    if(keys[e.key]){ e.preventDefault(); if(state==='play') turn(...keys[e.key]); else if(state==='idle'||state==='over'){ start(); turn(...keys[e.key]); } }
    else if(e.key===' '||e.key==='p'||e.key==='P'){ e.preventDefault(); if(state==='idle'||state==='over') start(); else pause(); }
  });

  let t0=null;
  window.addEventListener('touchstart',e=>{ const t=e.touches[0]; t0={x:t.clientX,y:t.clientY}; },{passive:true});
  window.addEventListener('touchend',e=>{
    if(!t0) return; const t=e.changedTouches[0], dx=t.clientX-t0.x, dy=t.clientY-t0.y; t0=null;
    if(Math.max(Math.abs(dx),Math.abs(dy))<24) return;
    if(state!=='play') return;
    Math.abs(dx)>Math.abs(dy) ? turn(dx>0?1:-1,0) : turn(0,dy>0?1:-1);
  },{passive:true});

  function step(){
    prev=snake.map(s=>({x:s.x,y:s.y}));
    if(queue.length) dir=queue.shift();
    const h={x:snake[0].x+dir.x,y:snake[0].y+dir.y};
    if(mode==='infinite'){ h.x=(h.x+N)%N; h.y=(h.y+N)%N; }
    const eat = food && h.x===food.x && h.y===food.y;
    const body = eat ? snake : snake.slice(0,-1);
    if(h.x<0||h.y<0||h.x>=N||h.y>=N||body.some(s=>s.x===h.x&&s.y===h.y)){ over(); return; }
    snake.unshift(h);
    if(eat){
      score+=10; scoreEl.textContent=score; burst(h.x,h.y,foodColor());
      delay=Math.max(65,delay-3); placeFood();
      if(!food){ over(); return; }
    } else snake.pop();
  }

  function glowRect(x,y,w,h,r,color,blur){
    ctx.shadowColor=color; ctx.shadowBlur=blur; ctx.fillStyle=color;
    ctx.beginPath(); ctx.roundRect(x,y,w,h,r); ctx.fill();
  }

  function draw(now){
    ctx.save();
    ctx.clearRect(0,0,size,size);
    if(shake>0){ ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake); shake*=.85; if(shake<.5)shake=0; }
    ctx.fillStyle='#0e0620'; ctx.fillRect(-10,-10,size+20,size+20);
    ctx.strokeStyle='#1b0c3a'; ctx.lineWidth=1; ctx.beginPath();
    for(let i=0;i<=N;i++){ ctx.moveTo(i*cell+.5,0); ctx.lineTo(i*cell+.5,size); ctx.moveTo(0,i*cell+.5); ctx.lineTo(size,i*cell+.5); }
    ctx.stroke();

    if(food){
      const p=.75+.25*Math.sin(now/180), c=cell/2;
      const fcol=foodColor(); ctx.shadowColor=fcol; ctx.shadowBlur=22*p; ctx.fillStyle=fcol;
      ctx.beginPath(); ctx.arc(food.x*cell+c,food.y*cell+c,cell*.32*(.9+.2*p),0,7); ctx.fill();
      ctx.shadowBlur=0; ctx.fillStyle='#fff';
      ctx.beginPath(); ctx.arc(food.x*cell+c,food.y*cell+c,cell*.12,0,7); ctx.fill();
    }

    if(snake){ const skin=SKINS[skinId], inf=mode==='infinite', hg=skin.rainbow?'hsl('+((now/8)%360)+',100%,60%)':skin.glow;
      const offs=inf?[[0,0],[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]:[[0,0]];
      const pos=i=>{const f=prev[Math.min(i,prev.length-1)]||snake[i], t=snake[i]; let dx=t.x-f.x, dy=t.y-f.y; if(inf){ if(dx>1)dx-=N; else if(dx<-1)dx+=N; if(dy>1)dy-=N; else if(dy<-1)dy+=N; } return {x:f.x+dx*alpha,y:f.y+dy*alpha};};
      for(let i=snake.length-1;i>=0;i--){
        const s0=pos(i), k=1-i/(snake.length+4), pad=i===0?1.5:2.5;
        for(const [wx,wy] of offs){ const s={x:s0.x+wx*N,y:s0.y+wy*N}; if(s.x<=-1||s.x>=N||s.y<=-1||s.y>=N) continue;
        const col = i===0 ? skin.head : (skin.rainbow ? 'hsl('+((now/8+i*14)%360)+',100%,60%)' : (k>.6?skin.a:skin.b));
        ctx.globalAlpha = i===0?1:.55+.45*k;
        glowRect(s.x*cell+pad,s.y*cell+pad,cell-pad*2,cell-pad*2,cell*.28,i===0?hg:col,i===0?24:14);
        if(i===0){ ctx.shadowBlur=0; ctx.fillStyle=skin.head; ctx.beginPath(); ctx.roundRect(s.x*cell+pad,s.y*cell+pad,cell-pad*2,cell-pad*2,cell*.28); ctx.fill(); }
        }
      }
      ctx.globalAlpha=1;
      const h=pos(0); ctx.shadowBlur=0; ctx.fillStyle='#07020f';
      const ex=dir.x?0:cell*.2, ey=dir.y?0:cell*.2, ox=dir.x*cell*.14, oy=dir.y*cell*.14, cx=h.x*cell+cell/2+ox, cy=h.y*cell+cell/2+oy;
      for(const [wx,wy] of offs){ const X=cx+wx*size, Y=cy+wy*size; if(X<-cell||X>size+cell||Y<-cell||Y>size+cell) continue; ctx.beginPath(); ctx.arc(X-ex,Y-ey,cell*.08,0,7); ctx.arc(X+ex,Y+ey,cell*.08,0,7); ctx.fill(); }
    }

    for(let i=parts.length-1;i>=0;i--){
      const p=parts[i]; p.x+=p.vx; p.y+=p.vy; p.vx*=.95; p.vy*=.95; p.life-=.035;
      if(p.life<=0){ parts.splice(i,1); continue; }
      ctx.globalAlpha=p.life; ctx.shadowColor=p.color; ctx.shadowBlur=10; ctx.fillStyle=p.color;
      ctx.fillRect(p.x-2,p.y-2,4,4);
    }
    ctx.globalAlpha=1; ctx.restore();
  }

  const wrapEl=document.querySelector('.wrap'), skinHost=document.getElementById('skins'), lbest=document.getElementById('lbest');
  const pname=document.getElementById('pname'), nameerr=document.getElementById('nameerr'), pnEl=document.getElementById('pn');
  const rl=document.getElementById('ranklist'), rankmsg=document.getElementById('rankmsg'), rankt=document.getElementById('rankt');
  let playerName='', db=null, uid=null, rankMode=null, unsubRank=null;
  try{ pname.value=localStorage.getItem('neon-snake-name')||''; }catch(e){}
  try{ const sel=JSON.parse(localStorage.getItem('neon-snake-sel')||'null'); if(sel){ if(sel.mode==='infinite'||sel.mode==='classic') mode=sel.mode; if(SKINS[sel.skinId]) skinId=sel.skinId; } }catch(e){}
  function saveSel(){ try{ localStorage.setItem('neon-snake-sel',JSON.stringify({mode:mode,skinId:skinId})); }catch(e){} }
  function refreshLobby(){
    document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
    skinHost.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.skin===skinId)));
    loadBest(); lbest.textContent=best; rankt.textContent='Ranking '+(mode==='infinite'?'Infinito':'Clássico'); ensureRank();
  }
  Object.keys(SKINS).forEach(id=>{
    const b=document.createElement('button'); b.type='button'; b.className='skin'; b.dataset.skin=id;
    const sw=document.createElement('i'); sw.style.background=SKINS[id].css; sw.style.boxShadow='0 0 14px '+SKINS[id].glow;
    const nm=document.createElement('span'); nm.textContent=SKINS[id].name;
    b.append(sw,nm); skinHost.appendChild(b);
  });
  document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>{ mode=b.dataset.mode; saveSel(); refreshLobby(); }));
  skinHost.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; skinId=b.dataset.skin; saveSel(); refreshLobby(); });
  function renderRank(docs){
    rl.textContent='';
    const rows=docs.map((d,i)=>{ const v=d.data()||{}; return {id:d.id,i:i,name:String(v.name||'Anônimo').slice(0,12),score:Number(v.score)||0}; });
    if(!rows.length){ rankmsg.textContent='Ninguém no ranking ainda. Seja o primeiro!'; return; }
    rankmsg.textContent='';
    const list=rows.slice(0,10), me=rows.find(r=>r.id===uid);
    if(me && me.i>=10) list.push(me);
    list.forEach(r=>{
      const li=document.createElement('li'); if(r.id===uid) li.className='me';
      const p=document.createElement('span'); p.className='pos'; p.textContent=(r.i+1)+'º';
      const n=document.createElement('span'); n.className='nm'; n.textContent=r.name;
      const s=document.createElement('span'); s.className='sc'; s.textContent=String(r.score);
      li.append(p,n,s); rl.appendChild(li);
    });
  }
  function ensureRank(){
    if(!db || rankMode===mode) return;
    rankMode=mode; if(unsubRank){ unsubRank(); unsubRank=null; }
    rl.textContent=''; rankmsg.textContent='Carregando ranking…';
    const fail='Não foi possível carregar o ranking agora.';
    const tm=setTimeout(()=>{ rankmsg.textContent=fail; },10000);
    try{
      unsubRank=db.collection('rank-'+mode).orderBy('score','desc').limit(50).onSnapshot(
        snap=>{ clearTimeout(tm); renderRank(snap.docs); },
        err=>{ clearTimeout(tm); rankmsg.textContent=fail; });
    }catch(e){ clearTimeout(tm); rankmsg.textContent=fail; }
  }
  async function submitScore(sc){
    if(!db || !uid || sc<=0) return;
    const m=mode, name=playerName;
    try{
      const col=db.collection('rank-'+m), ref=col.doc(uid), cur=await ref.get();
      const old=cur.exists ? (Number((cur.data()||{}).score)||0) : 0;
      if(!cur.exists || sc>old || (cur.data()||{}).name!==name) await ref.set({name:name,score:Math.max(sc,old),ts:Date.now()});
      const snap=await col.orderBy('score','desc').limit(50).get();
      const idx=snap.docs.findIndex(d=>d.id===uid);
      if(state==='over' && idx>=0) ovp.insertAdjacentHTML('beforeend','<br>Ranking: Nº '+(idx+1));
    }catch(e){
      if(state==='over') ovp.insertAdjacentHTML('beforeend','<br>Seu placar não entrou no ranking online.');
    }
  }
  (async function initOnline(){
    try{
      if(!window.claude || typeof claude.use!=='function') throw 0;
      const u=await claude.use('user'), d=await claude.use('db');
      const id=u ? await u.id() : null;
      if(!d || !id) throw 0;
      db=d; uid=id; ensureRank();
    }catch(e){ if(!db) rankmsg.textContent='Ranking online indisponível aqui. Seu recorde fica salvo neste aparelho.'; }
  })();
  function startFromLobby(){
    const nm=pname.value.trim().replace(/\s+/g,' ');
    if(nm.length<2){ nameerr.textContent='Digite um nome com pelo menos 2 letras.'; pname.focus(); return; }
    nameerr.textContent=''; playerName=nm; pnEl.textContent=nm;
    try{ localStorage.setItem('neon-snake-name',nm); }catch(e){}
    document.body.classList.remove('inlobby'); wrapEl.classList.toggle('inf',mode==='infinite'); loadBest(); resize(); start();
  }
  function toLobby(){ state='idle'; ov.classList.add('hide'); document.body.classList.add('inlobby'); refreshLobby(); }
  document.getElementById('play').addEventListener('click',startFromLobby);
  document.getElementById('menu').addEventListener('click',toLobby);
  refreshLobby();

  function loop(now){
    if(state==='play'){
      if(now-last>=delay){ last=(now-last>delay*2)?now:last+delay; step(); }
      alpha=Math.min(1,Math.max(0,(now-last)/delay));
    } else if(state==='over') alpha=1;
    draw(now);
    requestAnimationFrame(loop);
  }
  reset();
  requestAnimationFrame(loop);
})();
