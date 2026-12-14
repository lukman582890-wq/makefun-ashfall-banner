'use strict';
/* ASHFALL BANNER — original turn-based tactics. Static, offline, zero dependency.
   All art is procedural canvas, all sound is procedural WebAudio. No network. */
const cv=document.getElementById('game'),ctx=cv.getContext('2d');
const W=1280,H=800,COLS=12,ROWS=9,T=64,BX=28,BY=118;
const clamp=(v,a,b)=>v<a?a:v>b?b:v, dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const key=(x,y)=>x+','+y;
let seed=1234567; const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;};
const TERRAIN={
 '.':{name:'Ashen Plain',cost:1,def:0,hit:0,desc:'Open ground.'},
 'F':{name:'Charwood Forest',cost:2,def:3,hit:-20,desc:'Cover: +3 DEF, foes -20% hit.'},
 'H':{name:'Cinder Hill',cost:2,def:2,hit:-10,desc:'High ground: +2 DEF, +1 range for ranged.'},
 '~':{name:'Blackwater',cost:99,def:0,hit:0,desc:'Impassable.'},
 '#':{name:'Ruined Wall',cost:99,def:0,hit:0,desc:'Impassable. Blocks the line.'},
 'T':{name:'Banner Fort',cost:1,def:4,hit:-15,desc:'Fort: +4 DEF, heals 4 HP each turn.'},
};
const CLASSES={
 knight:{name:'Banner Knight',hp:36,mov:4,rmin:1,rmax:1,dmg:12,spd:7,col:'#d8b25c',ability:'Cleave',cd:3,abDesc:'Hit every adjacent foe.'},
 archer:{name:'Ash Archer',hp:25,mov:4,rmin:2,rmax:3,dmg:10,spd:10,col:'#7fb069',ability:'Volley',cd:3,abDesc:'Rain arrows: target + neighbours.'},
 mage:{name:'Ember Mage',hp:23,mov:4,rmin:2,rmax:3,dmg:13,spd:6,col:'#e07a3f',ability:'Firestorm',cd:4,abDesc:'3x3 fire blast, sets Burn.'},
 medic:{name:'Field Medic',hp:26,mov:5,rmin:1,rmax:1,dmg:6,spd:9,col:'#e8e3d5',ability:'Mend',cd:2,abDesc:'Heal an ally in 2 tiles for 16.'},
 scout:{name:'Cinder Scout',hp:27,mov:6,rmin:1,rmax:1,dmg:9,spd:13,col:'#5aa9c9',ability:'Dash',cd:2,abDesc:'Move again up to 4 tiles.'},
 spear:{name:'Oath Spearman',hp:33,mov:4,rmin:1,rmax:2,dmg:11,spd:8,col:'#b56576',ability:'Shield Wall',cd:3,abDesc:'Shield self + adjacent allies.'},
 raider:{name:'Ash Raider',hp:25,mov:5,rmin:1,rmax:1,dmg:10,spd:11,col:'#9b5de5',ability:'—',cd:9,abDesc:''},
 brute:{name:'Cinder Brute',hp:44,mov:3,rmin:1,rmax:1,dmg:15,spd:4,col:'#c0392b',ability:'—',cd:9,abDesc:''},
 hexer:{name:'Smoke Hexer',hp:23,mov:4,rmin:2,rmax:3,dmg:11,spd:8,col:'#6c3483',ability:'Hex',cd:3,abDesc:'Burns its target.'},
 warlord:{name:'WARLORD VEX',hp:62,mov:4,rmin:1,rmax:2,dmg:17,spd:9,col:'#ff3860',ability:'—',cd:9,abDesc:'Defeat him to end the war.'},
};
const MISSIONS=[
 {title:'Mission I — Embers at the Ford',obj:'Rout the enemy: defeat every foe.',goal:'rout',
  brief:'Raiders burned the ford village. Raise the banner, use the charwood for cover, and drive them from the ash.',
  map:['....FF....#.','..F....~~...','....HH.~~.F.','.F..HH....#.','....FF..~~..','..#....F....','....F...HHF.','.FF....HH...','.....#....F.'],
  heroes:[['knight',1,7],['archer',0,8],['mage',2,8],['medic',0,6],['scout',3,7],['spear',1,5]],
  foes:[['raider',9,1],['raider',10,3],['brute',9,5],['hexer',11,2],['raider',8,7],['hexer',10,7]]},
 {title:'Mission II — Seize the Banner Fort',obj:'Seize the fort: end a hero turn on the fort tile.',goal:'seize',
  brief:'The old banner fort commands the pass. Fight through the wall gap and plant our standard on its stones.',
  map:['....#...F...','..F.#..F..H.','....#.......','..HH#..FF...','....T.......','..F.#..~~...','....#..~~.F.','.F..#.......','....#..H..F.'],
  heroes:[['knight',1,4],['archer',0,6],['mage',1,7],['medic',0,3],['scout',2,5],['spear',2,3]],
  foes:[['raider',7,2],['brute',8,4],['hexer',10,1],['raider',9,6],['hexer',11,5],['brute',7,7]]},
 {title:'Mission III — The Warlord of Ash',obj:'Defeat WARLORD VEX.',goal:'boss',
  brief:'Vex waits beyond the ruined walls with his guard. Break his line, burn his brute, and end the Ashfall War.',
  map:['..F....#....','....HH.#.F..','.F..HH....#.','....FF..~~..','..#.....~~T.','....F.......','.FF...HH..F.','.....HH..#..','..#......F..'],
  heroes:[['knight',1,6],['archer',0,8],['mage',2,8],['medic',0,5],['scout',3,6],['spear',1,4]],
  foes:[['raider',8,2],['brute',9,5],['hexer',11,1],['warlord',10,4],['raider',7,7],['hexer',11,7],['brute',8,4]]},
];
let G=null;
function makeUnit(cls,side,x,y,id){const c=CLASSES[cls];return{id,cls,side,x,y,px:BX+x*T+T/2,py:BY+y*T+T/2,hp:c.hp,maxhp:c.hp,mov:c.mov,rmin:c.rmin,rmax:c.rmax,dmg:c.dmg,spd:c.spd,cd:0,acted:false,moved:false,burn:0,stun:0,shield:0,shake:0,flash:0};}
function newGame(mi){const m=MISSIONS[mi];let id=1;const units=[];
 m.heroes.forEach(h=>units.push(makeUnit(h[0],'hero',h[1],h[2],id++)));
 m.foes.forEach(f=>units.push(makeUnit(f[0],'foe',f[1],f[2],id++)));
 G={screen:'brief',mi,map:m.map,units,turn:1,phase:'player',sel:null,cursor:{x:1,y:7},hover:null,mode:'idle',
    reach:new Map(),floaters:[],parts:[],projs:[],log:[],busy:false,score:0,kills:0,muted:false,paused:false,time:0,msg:'',msgT:0,shake:0};
 log(m.title);log('Objective: '+m.obj);return G;}
function log(s){G.log.push(s);if(G.log.length>7)G.log.shift();}
function tileAt(x,y){if(x<0||y<0||x>=COLS||y>=ROWS)return '#';return G.map[y][x];}
function unitAt(x,y){return G.units.find(u=>u.hp>0&&u.x===x&&u.y===y);}
function alive(side){return G.units.filter(u=>u.hp>0&&u.side===side);}
function effRmax(u){return u.rmax+((u.rmax>1&&tileAt(u.x,u.y)==='H')?1:0);}
function inRange(u,t){const d=dist(u,t);return d>=u.rmin&&d<=effRmax(u);}
function forecast(att,def){const ter=TERRAIN[tileAt(def.x,def.y)];let hit=88+ter.hit+(tileAt(att.x,att.y)==='H'&&att.rmax>1?10:0);
 let dmg=Math.max(1,att.dmg-ter.def);if(def.shield>0)dmg=Math.ceil(dmg/2);
 let counter=null;if(def.hp>dmg&&inRange(def,att)){const t2=TERRAIN[tileAt(att.x,att.y)];counter={hit:88+t2.hit,dmg:Math.max(1,def.dmg-t2.def)};}
 return{hit:clamp(hit,35,99),dmg,counter};}
/* BFS movement with terrain costs; foes block, allies can be passed through. */
function computeReach(u,extra){const budget=extra||u.mov;const seen=new Map([[key(u.x,u.y),{x:u.x,y:u.y,cost:0,prev:null}]]);const q=[seen.get(key(u.x,u.y))];
 while(q.length){q.sort((a,b)=>a.cost-b.cost);const cur=q.shift();
  for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=cur.x+dx,ny=cur.y+dy;if(nx<0||ny<0||nx>=COLS||ny>=ROWS)continue;
   const c=TERRAIN[tileAt(nx,ny)].cost;if(c>50)continue;const occ=unitAt(nx,ny);if(occ&&occ.side!==u.side)continue;
   const nc=cur.cost+c;if(nc>budget)continue;const old=seen.get(key(nx,ny));if(old&&old.cost<=nc)continue;
   const node={x:nx,y:ny,cost:nc,prev:cur};seen.set(key(nx,ny),node);q.push(node);}}
 for(const[k,v]of[...seen]){const occ=unitAt(v.x,v.y);if(occ&&occ!==u)seen.delete(k);}
 return seen;}
function pathTo(node){const p=[];let n=node;while(n){p.unshift({x:n.x,y:n.y});n=n.prev;}return p;}

/* ---- procedural WebAudio ---- */
let AC=null;function ac(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)();}catch(e){}}if(AC&&AC.state==='suspended')AC.resume();return AC;}
function tone(f,d,type,vol,slide){if(G.muted)return;const a=ac();if(!a)return;const o=a.createOscillator(),g=a.createGain();
 o.type=type||'sine';o.frequency.value=f;if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),a.currentTime+d);
 g.gain.setValueAtTime(vol||.12,a.currentTime);g.gain.exponentialRampToValueAtTime(.0001,a.currentTime+d);
 o.connect(g).connect(a.destination);o.start();o.stop(a.currentTime+d);}
function noise(d,vol,fc){if(G.muted)return;const a=ac();if(!a)return;const n=a.sampleRate*d,b=a.createBuffer(1,n,a.sampleRate),ch=b.getChannelData(0);
 for(let i=0;i<n;i++)ch[i]=(Math.random()*2-1)*(1-i/n);const s=a.createBufferSource();s.buffer=b;
 const f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=fc||900;const g=a.createGain();g.gain.value=vol||.15;
 s.connect(f).connect(g).connect(a.destination);s.start();}
const SFX={click:()=>tone(660,.06,'triangle',.07),step:()=>noise(.07,.05,500),slash:()=>{noise(.16,.2,2600);tone(220,.14,'sawtooth',.06,-140);},
 bow:()=>{tone(900,.16,'sine',.09,-620);noise(.1,.06,3000);},fire:()=>{noise(.45,.22,700);tone(90,.4,'sawtooth',.08,60);},
 heal:()=>{[523,659,784].forEach((f,i)=>setTimeout(()=>tone(f,.22,'sine',.09),i*90));},
 hurt:()=>tone(160,.16,'square',.08,-70),die:()=>tone(300,.5,'sawtooth',.1,-240),
 fanfare:()=>{[392,523,659,784].forEach((f,i)=>setTimeout(()=>tone(f,.34,'triangle',.13),i*140));},
 defeat:()=>{[392,330,262,196].forEach((f,i)=>setTimeout(()=>tone(f,.4,'triangle',.12),i*180));}};
/* ---- combat ---- */
function floater(u,text,col,big){G.floaters.push({x:u.px,y:u.py-44,text,col:col||'#ffd166',t:0,big:!!big});}
function burst(x,y,col,n,spd){for(let i=0;i<(n||14);i++){const a=Math.random()*6.28,s=(spd||90)*(0.3+Math.random());
 G.parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-40,t:0,life:.5+Math.random()*.5,col,r:2+Math.random()*3});}}
function dealDamage(att,def,mult,opts){opts=opts||{};const f=forecast(att,def);const hit=opts.sure||Math.random()*100<f.hit;
 def.flash=1;def.shake=6;
 if(!hit){floater(def,'MISS','#cfd8dc');log(CLASSES[att.cls].name+' misses '+CLASSES[def.cls].name+'.');return 0;}
 let dmg=Math.max(1,Math.round(f.dmg*(mult||1)));def.hp-=dmg;floater(def,'-'+dmg,def.side==='foe'?'#ffd166':'#ff8a80',dmg>=14);
 burst(def.px,def.py,def.side==='foe'?'#ffb74d':'#ef9a9a',16,120);SFX.hurt();
 log(CLASSES[att.cls].name+' hits '+CLASSES[def.cls].name+' for '+dmg+'.');
 if(opts.burn&&def.hp>0){def.burn=2;floater(def,'BURN','#ff7043');}
 if(def.hp<=0){def.hp=0;burst(def.px,def.py,'#eceff1',30,160);SFX.die();log(CLASSES[def.cls].name+' falls!');
  if(def.side==='foe'){G.kills++;G.score+=150;}}
 return dmg;}
function checkEnd(){const m=MISSIONS[G.mi];
 if(alive('hero').length===0){G.screen='defeat';SFX.defeat();return true;}
 const foes=alive('foe');
 if(m.goal==='rout'&&foes.length===0)return victory();
 if(m.goal==='boss'&&!foes.some(u=>u.cls==='warlord'))return victory();
 if(m.goal==='seize'&&alive('hero').some(u=>tileAt(u.x,u.y)==='T')&&G.phase==='player'&&G.turn>1)return victory();
 return false;}
function victory(){G.screen='victory';G.score+=500+alive('hero').reduce((s,u)=>s+u.hp*4,0)-G.turn*25;SFX.fanfare();return true;}
function grade(){const s=G.score;return s>=1500?'S':s>=1200?'A':s>=900?'B':'C';}
function finishUnit(u){u.acted=true;if(G.sel===u){G.sel=null;G.mode='idle';G.reach=new Map();}checkEnd();}
function attack(att,def){G.busy=true;
 if(att.rmax>1){G.projs.push({x:att.px,y:att.py-18,tx:def.px,ty:def.py-14,t:0,kind:att.cls==='mage'||att.cls==='hexer'?'fire':'arrow',att,def});att.cls==='mage'||att.cls==='hexer'?SFX.fire():SFX.bow();}
 else{SFX.slash();setTimeout(()=>{if(def.hp>0){dealDamage(att,def,1,{burn:att.cls==='hexer'});maybeCounter(att,def);}G.busy=false;afterAction(att);},240);}
 if(att.rmax>1)setTimeout(()=>{},0);}
function maybeCounter(att,def){if(def.hp>0&&att.hp>0&&inRange(def,att)){const f=forecast(def,att);
 log(CLASSES[def.cls].name+' counters!');dealDamage(def,att,.7);}}
function afterAction(u){if(checkEnd())return;if(u.side==='hero')finishUnit(u);}
function useAbility(u,target){const c=CLASSES[u.cls];u.cd=c.cd;G.busy=true;G.mode='idle';
 if(u.cls==='knight'){SFX.slash();alive('foe').filter(f=>dist(u,f)===1).forEach(f=>dealDamage(u,f,.85));floater(u,'CLEAVE!','#ffd166',1);}
 else if(u.cls==='archer'){SFX.bow();alive('foe').filter(f=>dist(f,target)<=1).forEach(f=>dealDamage(u,f,.8,{sure:true}));floater(target,'VOLLEY!','#a5d6a7',1);}
 else if(u.cls==='mage'){SFX.fire();G.shake=9;burst(target.px,target.py,'#ff7043',46,220);
  alive('foe').filter(f=>Math.abs(f.x-target.x)<=1&&Math.abs(f.y-target.y)<=1).forEach(f=>dealDamage(u,f,1,{sure:true,burn:true}));
  floater(target,'FIRESTORM!','#ffab91',1);}
 else if(u.cls==='medic'){SFX.heal();target.hp=Math.min(target.maxhp,target.hp+16);floater(target,'+16','#a5d6a7',1);burst(target.px,target.py,'#c8e6c9',20,70);log('Mend restores '+CLASSES[target.cls].name+'.');}
 else if(u.cls==='spear'){SFX.click();[u,...alive('hero').filter(a=>dist(u,a)===1)].forEach(a=>{a.shield=2;floater(a,'SHIELD','#90caf9');});}
 else if(u.cls==='scout'){u.moved=false;u.acted=false;G.sel=u;G.reach=computeReach(u,4);G.mode='dash';G.busy=false;floater(u,'DASH!','#81d4fa',1);log('Scout dashes! Move again, then act.');return;}
 setTimeout(()=>{G.busy=false;afterAction(u);},380);}
function abilityTargets(u){if(u.cls==='knight'||u.cls==='spear'||u.cls==='scout')return[u];
 if(u.cls==='medic')return alive('hero').filter(a=>dist(u,a)<=2);
 return alive('foe').filter(f=>inRange(u,f));}

/* ---- turn flow & enemy AI (BFS pathfinding around obstacles) ---- */
function startPhase(side){G.phase=side;G.sel=null;G.mode='idle';G.reach=new Map();
 alive(side).forEach(u=>{u.acted=false;u.moved=false;if(u.cd>0)u.cd--;
  if(u.shield>0)u.shield--;
  if(tileAt(u.x,u.y)==='T'&&u.hp>0){u.hp=Math.min(u.maxhp,u.hp+4);floater(u,'+4 fort','#ffe082');}
  if(u.burn>0){u.burn--;u.hp-=3;floater(u,'-3 burn','#ff7043');if(u.hp<=0){u.hp=0;log(CLASSES[u.cls].name+' burns away!');if(u.side==='foe'){G.kills++;G.score+=150;}}}});
 banner(side==='player'?'PLAYER PHASE':'ENEMY PHASE');
 if(checkEnd())return;
 if(side==='enemy')setTimeout(enemyTurn,650);}
function banner(s){G.msg=s;G.msgT=1.6;}
function endTurn(){if(G.phase!=='player'||G.busy||G.screen!=='battle')return;SFX.click();
 if(checkEnd())return;startPhase('enemy');}
function bestMoveToward(u,target){const reach=computeReach(u);let best=null,bs=1e9;
 for(const node of reach.values()){const d=Math.abs(node.x-target.x)+Math.abs(node.y-target.y);
  const canHit=d>=u.rmin&&d<=effRmax(u);let s=d*10+node.cost-(canHit?60:0)-TERRAIN[tileAt(node.x,node.y)].def*4;
  if(u.rmin>1&&d===1)s+=50; /* ranged units keep their distance */
  if(s<bs){bs=s;best=node;}}
 return best;}
function animateMove(u,node,done){const path=pathTo(node);let i=1;SFX.step();
 const stepFn=()=>{if(i>=path.length){u.x=node.x;u.y=node.y;done&&done();return;}
  const p=path[i++];u.x=p.x;u.y=p.y;setTimeout(stepFn,130);};
 if(path.length<=1){done&&done();return;}stepFn();}
function enemyTurn(){if(G.screen!=='battle')return;const foes=alive('foe').sort((a,b)=>b.spd-a.spd);let i=0;
 const next=()=>{if(checkEnd())return;
  if(i>=foes.length){G.turn++;log('— Turn '+G.turn+' —');startPhase('player');return;}
  const u=foes[i++];if(u.hp<=0)return next();
  if(u.stun>0){u.stun--;floater(u,'STUNNED','#fff59d');log(CLASSES[u.cls].name+' is stunned.');return setTimeout(next,420);}
  const heroes=alive('hero');if(!heroes.length)return checkEnd();
  /* hexers retreat when hurt; everyone else hunts the weakest reachable hero */
  let target=heroes.slice().sort((a,b)=>(a.hp+dist(u,a)*6)-(b.hp+dist(u,b)*6))[0];
  if(u.cls==='hexer'&&u.hp<u.maxhp*.35){const reach=computeReach(u);let far=null,fd=-1;
   for(const n of reach.values()){const d=Math.min(...heroes.map(h=>Math.abs(n.x-h.x)+Math.abs(n.y-h.y)));if(d>fd){fd=d;far=n;}}
   log('Smoke Hexer falls back!');return animateMove(u,far,()=>setTimeout(next,300));}
  const node=bestMoveToward(u,target);
  animateMove(u,node,()=>{setTimeout(()=>{
    const inR=alive('hero').filter(h=>inRange(u,h)).sort((a,b)=>a.hp-b.hp)[0];
    if(inR&&u.hp>0){attack(u,inR);const iv=setInterval(()=>{if(!G.busy){clearInterval(iv);setTimeout(next,260);}},120);}
    else setTimeout(next,240);
  },200);});};
 next();}
/* ---- player input ---- */
function select(u){G.sel=u;G.cursor={x:u.x,y:u.y};G.mode='move';G.reach=u.moved?new Map():computeReach(u);SFX.click();}
function clickTile(x,y){if(G.screen!=='battle'||G.phase!=='player'||G.busy||G.paused)return;
 G.cursor={x,y};const u=unitAt(x,y),sel=G.sel;
 if(G.mode==='ability'&&sel){const t=abilityTargets(sel).find(a=>a.x===x&&a.y===y)||(sel.cls==='mage'&&dist(sel,{x,y})>=sel.rmin&&dist(sel,{x,y})<=effRmax(sel)?{x,y,px:BX+x*T+T/2,py:BY+y*T+T/2}:null);
  if(t){useAbility(sel,t);return;}G.mode='move';return;}
 if(sel&&u&&u.side==='foe'&&inRange(sel,u)&&!sel.acted){attack(sel,u);return;}
 if(sel&&(G.mode==='move'||G.mode==='dash')&&G.reach.has(key(x,y))&&!(x===sel.x&&y===sel.y)){
  const node=G.reach.get(key(x,y));G.busy=true;G.reach=new Map();
  animateMove(sel,node,()=>{G.busy=false;sel.moved=true;
   if(G.mode==='dash'){G.mode='move';}
   G.reach=new Map();log(CLASSES[sel.cls].name+' moves. Attack, use ability, or Wait.');
   if(checkEnd())return;});return;}
 if(u&&u.side==='hero'&&!u.acted){select(u);return;}
 if(u){G.sel=u;G.mode='inspect';G.reach=new Map();SFX.click();return;}
 G.sel=null;G.mode='idle';G.reach=new Map();}
function waitUnit(){const u=G.sel;if(u&&u.side==='hero'&&!u.acted){log(CLASSES[u.cls].name+' waits.');SFX.click();finishUnit(u);
 if(alive('hero').every(h=>h.acted))endTurn();}}
function armAbility(){const u=G.sel;if(!u||u.side!=='hero'||u.acted||u.cd>0)return;
 if(u.cls==='knight'||u.cls==='spear'||u.cls==='scout'){useAbility(u,u);return;}
 G.mode='ability';banner('CHOOSE TARGET — '+CLASSES[u.cls].ability.toUpperCase());SFX.click();}

/* ---- rendering ---- */
function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function txt(s,x,y,size,col,align,bold){ctx.font=(bold?'700 ':'')+size+'px Georgia,serif';ctx.textAlign=align||'left';ctx.textBaseline='middle';
 ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillText(s,x+1,y+1);ctx.fillStyle=col||'#e8dcc4';ctx.fillText(s,x,y);}
function tileSeed(x,y){return ((x*73856093)^(y*19349663)^(G.mi*83492791))>>>0;}
function drawTile(x,y){const px=BX+x*T,py=BY+y*T,t=tileAt(x,y);let s=tileSeed(x,y);
 const rnd2=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};
 const base={'#':'#4a4038','~':'#1d3a4a','F':'#2e4426','H':'#6b5433','T':'#7a6a4a','.' :(x+y)%2?'#57493a':'#60503e'}[t];
 ctx.fillStyle=base;ctx.fillRect(px,py,T,T);
 ctx.strokeStyle='rgba(0,0,0,.28)';ctx.strokeRect(px+.5,py+.5,T-1,T-1);
 for(let i=0;i<7;i++){ctx.fillStyle='rgba('+(rnd2()>.5?'255,235,200':'0,0,0')+','+(0.05+rnd2()*.08)+')';
  ctx.fillRect(px+rnd2()*(T-6),py+rnd2()*(T-4),2+rnd2()*5,2);}
 if(t==='F'){for(let i=0;i<3;i++){const tx=px+14+i*18,ty=py+44-(i%2)*8;
   ctx.fillStyle='#3a2a18';ctx.fillRect(tx-2,ty,4,12);
   ctx.fillStyle=i?'#3f6b34':'#4c7d3c';ctx.beginPath();ctx.moveTo(tx,ty-30);ctx.lineTo(tx-13,ty+2);ctx.lineTo(tx+13,ty+2);ctx.closePath();ctx.fill();
   ctx.fillStyle='rgba(255,140,60,.5)';ctx.beginPath();ctx.arc(tx+5,ty-16,2.4,0,7);ctx.fill();}}
 if(t==='H'){ctx.strokeStyle='rgba(240,210,160,.5)';ctx.lineWidth=2;ctx.beginPath();
  ctx.moveTo(px+8,py+46);ctx.lineTo(px+32,py+20);ctx.lineTo(px+56,py+46);ctx.stroke();
  ctx.beginPath();ctx.moveTo(px+20,py+46);ctx.lineTo(px+32,py+32);ctx.lineTo(px+44,py+46);ctx.stroke();ctx.lineWidth=1;}
 if(t==='~'){ctx.strokeStyle='rgba(140,200,230,.55)';ctx.lineWidth=2;
  for(let i=0;i<3;i++){ctx.beginPath();const wy=py+16+i*16+Math.sin(G.time*2+x+i)*2;
   ctx.moveTo(px+8,wy);ctx.quadraticCurveTo(px+24,wy-6,px+40,wy);ctx.quadraticCurveTo(px+50,wy+5,px+58,wy);ctx.stroke();}ctx.lineWidth=1;}
 if(t==='#'){ctx.fillStyle='#5d5248';ctx.fillRect(px+6,py+10,T-12,T-16);
  ctx.fillStyle='#6e6154';ctx.fillRect(px+6,py+10,T-12,10);ctx.fillRect(px+10,py+26,20,12);ctx.fillRect(px+36,py+40,18,12);
  ctx.strokeStyle='rgba(0,0,0,.4)';ctx.strokeRect(px+6,py+10,T-12,T-16);}
 if(t==='T'){ctx.fillStyle='#8a764f';ctx.fillRect(px+8,py+14,T-16,T-20);
  ctx.fillStyle='#6e5c3c';for(let i=0;i<4;i++)ctx.fillRect(px+8+i*13,py+6,9,12);
  ctx.strokeStyle='#3a2c18';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(px+32,py+44);ctx.lineTo(px+32,py+4);ctx.stroke();ctx.lineWidth=1;
  ctx.fillStyle='#e07a3f';ctx.beginPath();ctx.moveTo(px+32,py+4);ctx.lineTo(px+54,py+11);ctx.lineTo(px+32,py+19);ctx.closePath();ctx.fill();
  txt('★',px+40,py+11,11,'#fff3d6','center',1);}}
function drawUnit(u){if(u.hp<=0)return;const c=CLASSES[u.cls];
 const bob=Math.sin(G.time*3+u.id*1.7)*1.6;let x=u.px,y=u.py+bob;
 if(u.shake>0){x+=(Math.random()-.5)*u.shake;y+=(Math.random()-.5)*u.shake*.6;}
 const hero=u.side==='hero';
 ctx.fillStyle='rgba(0,0,0,.42)';ctx.beginPath();ctx.ellipse(u.px,u.py+22,19,7,0,0,7);ctx.fill();
 ctx.strokeStyle=hero?'#ffd166':'#ff5252';ctx.lineWidth=G.sel===u?4:2.4;
 ctx.beginPath();ctx.ellipse(u.px,u.py+21,20,8,0,0,7);ctx.stroke();ctx.lineWidth=1;
 if(u.shield>0){ctx.strokeStyle='rgba(144,202,249,.9)';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y-4,25,0,7);ctx.stroke();ctx.lineWidth=1;}
 const dim=hero&&u.acted&&G.phase==='player';
 ctx.globalAlpha=dim?.55:1;
 /* cloak / body */
 ctx.fillStyle=hero?'#2f4a6b':'#4a2436';ctx.beginPath();ctx.moveTo(x-15,y+20);ctx.lineTo(x-10,y-8);ctx.lineTo(x+10,y-8);ctx.lineTo(x+15,y+20);ctx.closePath();ctx.fill();
 ctx.fillStyle=c.col;rr(x-11,y-9,22,24,6);ctx.fill();
 ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(x-11,y+8,22,4);
 /* head + helm/hood */
 ctx.fillStyle='#e8b98a';ctx.beginPath();ctx.arc(x,y-17,9,0,7);ctx.fill();
 ctx.fillStyle=hero?'#c9a44c':'#5d4037';ctx.beginPath();ctx.arc(x,y-19,9.5,Math.PI,0);ctx.fill();
 if(u.cls==='knight'||u.cls==='warlord'){ctx.fillStyle=u.cls==='warlord'?'#ff3860':'#e07a3f';
  ctx.beginPath();ctx.moveTo(x,y-30);ctx.quadraticCurveTo(x+12,y-26,x+10,y-16);ctx.quadraticCurveTo(x+4,y-22,x,y-21);ctx.closePath();ctx.fill();}
 if(u.cls==='mage'||u.cls==='hexer'){ctx.fillStyle=c.col;ctx.beginPath();ctx.moveTo(x,y-38);ctx.lineTo(x-11,y-19);ctx.lineTo(x+12,y-19);ctx.closePath();ctx.fill();}
 if(u.cls==='medic'){ctx.fillStyle='#fff';ctx.fillRect(x-2,y-4,4,12);ctx.fillRect(x-6,y,12,4);}
 /* weapons per class */
 ctx.strokeStyle='#d7ccc8';ctx.lineWidth=3;ctx.lineCap='round';
 if(u.cls==='knight'||u.cls==='raider'||u.cls==='warlord'){ctx.beginPath();ctx.moveTo(x+12,y+6);ctx.lineTo(x+24,y-16);ctx.stroke();
  ctx.strokeStyle='#8d6e63';ctx.beginPath();ctx.moveTo(x+9,y+9);ctx.lineTo(x+14,y+2);ctx.stroke();}
 if(u.cls==='archer'){ctx.strokeStyle='#8d6e63';ctx.beginPath();ctx.arc(x+16,y-4,15,-1.2,1.2);ctx.stroke();
  ctx.strokeStyle='#eee';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(x+21,y-18);ctx.lineTo(x+21,y+10);ctx.stroke();}
 if(u.cls==='mage'||u.cls==='hexer'){ctx.strokeStyle='#6d4c41';ctx.beginPath();ctx.moveTo(x+14,y+14);ctx.lineTo(x+19,y-24);ctx.stroke();
  ctx.fillStyle=u.cls==='mage'?'#ffb74d':'#ce93d8';ctx.beginPath();ctx.arc(x+19,y-27,5+Math.sin(G.time*6)*1.2,0,7);ctx.fill();}
 if(u.cls==='spear'){ctx.beginPath();ctx.moveTo(x+15,y+18);ctx.lineTo(x+15,y-30);ctx.stroke();
  ctx.fillStyle='#eceff1';ctx.beginPath();ctx.moveTo(x+15,y-38);ctx.lineTo(x+10,y-27);ctx.lineTo(x+20,y-27);ctx.closePath();ctx.fill();
  ctx.fillStyle='#90a4ae';rr(x-22,y-8,13,24,5);ctx.fill();ctx.fillStyle='#ffd166';ctx.beginPath();ctx.arc(x-15,y+4,3.4,0,7);ctx.fill();}
 if(u.cls==='scout'){ctx.beginPath();ctx.moveTo(x+11,y+4);ctx.lineTo(x+21,y-6);ctx.stroke();
  ctx.beginPath();ctx.moveTo(x-11,y+4);ctx.lineTo(x-20,y-4);ctx.stroke();}
 if(u.cls==='brute'){ctx.strokeStyle='#795548';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(x+13,y+8);ctx.lineTo(x+25,y-14);ctx.stroke();
  ctx.fillStyle='#5d4037';ctx.beginPath();ctx.arc(x+26,y-16,8,0,7);ctx.fill();}
 if(u.cls==='knight'){ctx.fillStyle='#b0bec5';rr(x-23,y-8,13,25,5);ctx.fill();ctx.fillStyle='#e07a3f';txt('★',x-16,y+4,11,'#fff3d6','center',1);}
 ctx.lineCap='butt';ctx.lineWidth=1;
 if(u.flash>0){ctx.globalAlpha=u.flash*.65;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,y-4,24,0,7);ctx.fill();ctx.globalAlpha=dim?.55:1;}
 ctx.globalAlpha=1;
 /* status icons */
 let sx=x-16;if(u.burn>0){txt('🔥',sx,y-34,13,'#fff','center');sx+=15;}
 if(u.stun>0){txt('✦',sx,y-34,15,'#fff59d','center',1);sx+=15;}
 if(u.shield>0)txt('⛨',sx,y-34,14,'#90caf9','center',1);
 /* HP bar */
 ctx.fillStyle='rgba(0,0,0,.65)';rr(u.px-21,u.py+25,42,8,3);ctx.fill();
 const f=u.hp/u.maxhp;ctx.fillStyle=f>.5?'#7fb069':f>.25?'#ffb74d':'#e53935';
 if(f>0){rr(u.px-20,u.py+26,40*f,6,3);ctx.fill();}
 txt(u.hp+'',u.px,u.py+29,9,'#fff','center',1);}

let buttons=[];
function button(x,y,w,h,label,fn,opts){opts=opts||{};buttons.push({x,y,w,h,fn,dis:opts.dis});
 ctx.fillStyle=opts.dis?'#3a332c':(opts.hot?'#b3541e':'#4a3620');rr(x,y,w,h,8);ctx.fill();
 ctx.strokeStyle=opts.dis?'#5a5044':'#d8a75c';ctx.lineWidth=1.6;rr(x,y,w,h,8);ctx.stroke();ctx.lineWidth=1;
 txt(label,x+w/2,y+h/2,opts.size||17,opts.dis?'#8a7d68':'#ffe9c4','center',1);}
function drawTopBar(){ctx.fillStyle='rgba(24,17,12,.94)';ctx.fillRect(0,0,W,104);
 ctx.strokeStyle='#6b4a2c';ctx.beginPath();ctx.moveTo(0,104);ctx.lineTo(W,104);ctx.stroke();
 txt('ASHFALL BANNER',28,28,27,'#ffd166','left',1);
 txt(MISSIONS[G.mi].title+'   ·   Turn '+G.turn,28,60,16,'#cdbb96');
 txt('Objective: '+MISSIONS[G.mi].obj,28,84,15,'#a8c69f');
 const ph=G.phase==='player'?'PLAYER PHASE':'ENEMY PHASE';
 ctx.fillStyle=G.phase==='player'?'#2e5d3a':'#6d2430';rr(1010,14,242,40,9);ctx.fill();
 ctx.strokeStyle='#d8a75c';rr(1010,14,242,40,9);ctx.stroke();
 txt(ph,1131,34,20,'#ffe9c4','center',1);
 txt('Score '+G.score+'   Foes left '+alive('foe').length,1131,72,16,'#cdbb96','center');
 txt('TURN ORDER',560,20,12,'#9c8a6a','left',1);
 const order=G.units.filter(u=>u.hp>0).slice().sort((a,b)=>b.spd-a.spd);
 order.forEach((u,i)=>{const x=560+i*36,y=58;ctx.fillStyle=u.side==='hero'?'#2f4a6b':'#5d2436';
  ctx.beginPath();ctx.arc(x,y,15,0,7);ctx.fill();
  ctx.strokeStyle=G.sel===u?'#ffd166':CLASSES[u.cls].col;ctx.lineWidth=G.sel===u?3.4:2;ctx.beginPath();ctx.arc(x,y,15,0,7);ctx.stroke();ctx.lineWidth=1;
  txt(CLASSES[u.cls].name.replace('WARLORD ','W').split(' ').map(s=>s[0]).join('').slice(0,2),x,y-1,11,'#fff','center',1);
  ctx.fillStyle='#000a';ctx.fillRect(x-13,y+16,26,4);ctx.fillStyle=u.hp/u.maxhp>.4?'#7fb069':'#e53935';
  ctx.fillRect(x-13,y+16,26*u.hp/u.maxhp,4);});}
function drawBoard(){for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++)drawTile(x,y);
 const sel=G.sel;
 if(sel&&G.phase==='player'&&(G.mode==='move'||G.mode==='dash')){
  for(const n of G.reach.values()){if(n.x===sel.x&&n.y===sel.y)continue;
   ctx.fillStyle='rgba(66,165,245,.42)';ctx.fillRect(BX+n.x*T+2,BY+n.y*T+2,T-4,T-4);
   ctx.strokeStyle='rgba(144,202,249,.9)';ctx.strokeRect(BX+n.x*T+3,BY+n.y*T+3,T-6,T-6);}
  /* attack-range ring from current tile */
  alive('foe').filter(f=>inRange(sel,f)).forEach(f=>{ctx.fillStyle='rgba(229,57,53,.4)';
   ctx.fillRect(BX+f.x*T+2,BY+f.y*T+2,T-4,T-4);ctx.strokeStyle='#ff8a80';ctx.lineWidth=3;
   ctx.strokeRect(BX+f.x*T+4,BY+f.y*T+4,T-8,T-8);ctx.lineWidth=1;txt('⚔',BX+f.x*T+52,BY+f.y*T+14,17,'#fff','center',1);});
  if(G.hover&&G.reach.has(key(G.hover.x,G.hover.y))){const p=pathTo(G.reach.get(key(G.hover.x,G.hover.y)));
   ctx.strokeStyle='#ffe082';ctx.lineWidth=4;ctx.setLineDash([7,6]);ctx.beginPath();
   p.forEach((n,i)=>{const cx=BX+n.x*T+T/2,cy=BY+n.y*T+T/2;i?ctx.lineTo(cx,cy):ctx.moveTo(cx,cy);});ctx.stroke();ctx.setLineDash([]);ctx.lineWidth=1;}}
 if(G.mode==='ability'&&sel){abilityTargets(sel).forEach(a=>{ctx.strokeStyle='#ffd166';ctx.lineWidth=3.4;
   ctx.strokeRect(BX+a.x*T+4,BY+a.y*T+4,T-8,T-8);ctx.lineWidth=1;});}
 /* cursor */
 ctx.strokeStyle='#fff8e1';ctx.lineWidth=2.6;const cx=BX+G.cursor.x*T,cy=BY+G.cursor.y*T;
 [[cx+4,cy+16,cx+4,cy+4,cx+16,cy+4],[cx+T-16,cy+4,cx+T-4,cy+4,cx+T-4,cy+16],
  [cx+T-4,cy+T-16,cx+T-4,cy+T-4,cx+T-16,cy+T-4],[cx+16,cy+T-4,cx+4,cy+T-4,cx+4,cy+T-16]]
  .forEach(s=>{ctx.beginPath();ctx.moveTo(s[0],s[1]);ctx.lineTo(s[2],s[3]);ctx.lineTo(s[4],s[5]);ctx.stroke();});ctx.lineWidth=1;
 G.units.slice().sort((a,b)=>a.y-b.y).forEach(drawUnit);
 ctx.strokeStyle='#6b4a2c';ctx.lineWidth=3;ctx.strokeRect(BX,BY,COLS*T,ROWS*T);ctx.lineWidth=1;}
function drawPanel(){const x=824,y=118,w=428;ctx.fillStyle='rgba(30,22,16,.96)';rr(x,y,w,576,12);ctx.fill();
 ctx.strokeStyle='#6b4a2c';rr(x,y,w,576,12);ctx.stroke();
 const u=G.sel||G.hoverUnit;
 if(u){const c=CLASSES[u.cls];
  ctx.fillStyle=u.side==='hero'?'#2f4a6b':'#5d2436';rr(x+16,y+16,86,86,10);ctx.fill();
  ctx.strokeStyle=c.col;ctx.lineWidth=2.4;rr(x+16,y+16,86,86,10);ctx.stroke();ctx.lineWidth=1;
  const save={px:u.px,py:u.py};u.px=x+59;u.py=y+62;drawUnit(u);u.px=save.px;u.py=save.py;
  txt(c.name,x+118,y+34,24,u.side==='hero'?'#ffd166':'#ff8a80','left',1);
  txt((u.side==='hero'?'Hero':'Enemy')+' · SPD '+u.spd+(u.burn?' · BURN':'')+(u.shield?' · SHIELD':''),x+118,y+62,15,'#cdbb96');
  ctx.fillStyle='#000a';rr(x+118,y+76,270,16,5);ctx.fill();
  ctx.fillStyle=u.hp/u.maxhp>.4?'#7fb069':'#e53935';rr(x+119,y+77,268*u.hp/u.maxhp,14,5);ctx.fill();
  txt('HP '+u.hp+' / '+u.maxhp,x+253,y+84,13,'#fff','center',1);
  const stats=[['MOVE',u.mov],['RANGE',u.rmin+'-'+effRmax(u)],['DMG',u.dmg],['TILE',TERRAIN[tileAt(u.x,u.y)].name]];
  stats.forEach((s,i)=>{const sx=x+16+(i%2)*206,sy=y+122+Math.floor(i/2)*52;
   ctx.fillStyle='rgba(255,235,200,.07)';rr(sx,sy,196,44,8);ctx.fill();
   txt(s[0],sx+12,sy+13,11,'#9c8a6a','left',1);txt(''+s[1],sx+12,sy+32,17,'#ffe9c4','left',1);});
  if(u.side==='hero'){txt('ABILITY — '+c.ability+(u.cd>0?'  (cooldown '+u.cd+')':'  READY'),x+16,y+238,16,u.cd>0?'#9c8a6a':'#ffd166','left',1);
   txt(c.abDesc,x+16,y+262,15,'#cdbb96');}
 }else{txt('Select a hero',x+20,y+40,24,'#ffd166','left',1);
  txt('Blue tiles = move · Red foe = attack',x+20,y+72,16,'#cdbb96');
  txt('Forest & fort give cover. Hills extend',x+20,y+98,16,'#cdbb96');
  txt('ranged reach. Hover a foe for forecast.',x+20,y+122,16,'#cdbb96');}
 /* damage forecast */
 const sel=G.sel,hu=G.hoverUnit;
 if(sel&&hu&&hu.side==='foe'&&inRange(sel,hu)){const f=forecast(sel,hu);
  ctx.fillStyle='rgba(109,36,48,.85)';rr(x+16,y+286,w-32,74,10);ctx.fill();ctx.strokeStyle='#ff8a80';rr(x+16,y+286,w-32,74,10);ctx.stroke();
  txt('FORECAST  '+CLASSES[sel.cls].name+' → '+CLASSES[hu.cls].name,x+30,y+306,16,'#ffe9c4','left',1);
  txt('Hit '+f.hit+'%   Damage '+f.dmg+(f.counter?'   Counter '+f.counter.hit+'% / '+f.counter.dmg:'   No counter'),x+30,y+334,18,'#fff','left',1);}
 const by=y+374;
 if(sel&&sel.side==='hero'&&G.phase==='player'&&!sel.acted){
  button(x+16,by,196,46,'★ '+CLASSES[sel.cls].ability+(sel.cd>0?' ('+sel.cd+')':''),armAbility,{dis:sel.cd>0,hot:sel.cd===0,size:16});
  button(x+222,by,190,46,'Wait (Space)',waitUnit,{size:16});
 }else txt(G.phase==='player'?'Your move, commander.':'Enemy is moving…',x+16,by+22,16,'#9c8a6a');
 button(x+16,by+58,w-32,52,'END TURN  (E)',endTurn,{hot:G.phase==='player',dis:G.phase!=='player',size:20});
 txt('COMBAT LOG',x+16,by+130,12,'#9c8a6a','left',1);
 G.log.slice(-3).forEach((s,i)=>txt('• '+s,x+16,by+152+i*22,15,'#d9c9a8'));}
function drawFx(){G.projs.forEach(p=>{ctx.strokeStyle=p.kind==='fire'?'#ffab91':'#ffe082';ctx.lineWidth=3;
  ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x+(p.tx-p.x)*.12,p.y+(p.ty-p.y)*.12);ctx.stroke();ctx.lineWidth=1;
  ctx.fillStyle=p.kind==='fire'?'#ff7043':'#fff';ctx.beginPath();ctx.arc(p.x,p.y,p.kind==='fire'?7:3.4,0,7);ctx.fill();});
 G.parts.forEach(p=>{ctx.globalAlpha=1-p.t/p.life;ctx.fillStyle=p.col;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill();});
 ctx.globalAlpha=1;
 G.floaters.forEach(f=>{ctx.globalAlpha=clamp(1.4-f.t,0,1);txt(f.text,f.x,f.y-f.t*44,f.big?27:20,f.col,'center',1);});
 ctx.globalAlpha=1;
 /* drifting ash */
 ctx.fillStyle='rgba(255,220,180,.35)';
 for(let i=0;i<46;i++){const ax=((i*173+G.time*(9+i%5*3))%W),ay=((i*97+G.time*(13+i%7*2))%H);
  ctx.fillRect(ax,ay,2,2);}
 if(G.msgT>0){ctx.globalAlpha=clamp(G.msgT,0,1);ctx.fillStyle='rgba(20,13,9,.72)';ctx.fillRect(0,352,W,74);
  txt(G.msg,W/2,389,42,'#ffd166','center',1);ctx.globalAlpha=1;}
 const vg=ctx.createRadialGradient(W/2,H/2,420,W/2,H/2,860);
 vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.42)');
 ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);}
function drawMenu(){const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#2b1d14');g.addColorStop(.6,'#1c130e');g.addColorStop(1,'#120c09');
 ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 ctx.fillStyle='#e8a04c';ctx.beginPath();ctx.arc(1010,150,74,0,7);ctx.fill();
 ctx.fillStyle='rgba(43,29,20,.85)';ctx.beginPath();ctx.arc(980,132,66,0,7);ctx.fill();
 ctx.fillStyle='#2e2015';ctx.beginPath();ctx.moveTo(0,800);ctx.lineTo(0,660);ctx.lineTo(190,540);
 ctx.lineTo(360,650);ctx.lineTo(560,560);ctx.lineTo(760,670);ctx.lineTo(980,545);ctx.lineTo(1150,650);
 ctx.lineTo(1280,590);ctx.lineTo(1280,800);ctx.closePath();ctx.fill();
 ctx.fillStyle='#1e140d';ctx.beginPath();ctx.moveTo(0,800);ctx.lineTo(0,730);ctx.lineTo(260,640);
 ctx.lineTo(520,730);ctx.lineTo(820,645);ctx.lineTo(1080,735);ctx.lineTo(1280,680);ctx.lineTo(1280,800);
 ctx.closePath();ctx.fill();
 /* banner pole */
 ctx.strokeStyle='#3a2c18';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(640,118);ctx.lineTo(640,470);ctx.stroke();ctx.lineWidth=1;
 ctx.fillStyle='#b3541e';ctx.beginPath();ctx.moveTo(640,126);ctx.lineTo(792,162);ctx.lineTo(640,206);ctx.closePath();ctx.fill();
 txt('★',690,163,34,'#fff3d6','center',1);
 txt('ASHFALL',640,268,92,'#ffd166','center',1);txt('BANNER',640,348,92,'#e8dcc4','center',1);
 txt('A turn-based tactics campaign in three missions',640,406,22,'#cdbb96','center');
 txt('Six heroes · terrain cover · abilities · a warlord to break',640,438,18,'#a8c69f','center');
 button(490,486,300,62,'⚔  BEGIN CAMPAIGN',()=>{newGame(0);G.screen='brief';SFX.fanfare();},{hot:true,size:22});
 MISSIONS.forEach((m,i)=>button(340+i*210,574,196,46,['I · Rout','II · Seize','III · Warlord'][i],
  ()=>{newGame(i);G.screen='brief';},{size:16}));
 txt('Mouse or keyboard · WASD cursor · Tab next hero · E end turn · M mute',640,664,16,'#9c8a6a','center');
 txt('Forest = cover · Hill = +range · Fort = heal & seize · Burn / Shield / Stun status',640,694,16,'#9c8a6a','center');}
function drawBrief(){drawTopBar();drawBoard();drawPanel();
 ctx.fillStyle='rgba(10,7,5,.72)';ctx.fillRect(0,104,W,H-104);
 ctx.fillStyle='#241a12';rr(300,190,680,400,16);ctx.fill();ctx.strokeStyle='#d8a75c';ctx.lineWidth=2;rr(300,190,680,400,16);ctx.stroke();ctx.lineWidth=1;
 const m=MISSIONS[G.mi];txt(m.title,640,244,32,'#ffd166','center',1);
 txt('OBJECTIVE',640,292,14,'#9c8a6a','center',1);txt(m.obj,640,322,21,'#a8c69f','center',1);
 const words=m.brief.split(' ');let line='',ly=372;
 words.forEach(wd=>{if((line+' '+wd).length>58){txt(line,640,ly,18,'#e8dcc4','center');ly+=27;line=wd;}else line=line?line+' '+wd:wd;});
 txt(line,640,ly,18,'#e8dcc4','center');
 txt('Heroes: Knight · Archer · Mage · Medic · Scout · Spearman',640,ly+52,16,'#cdbb96','center');
 button(490,500,300,58,'TO BATTLE  ⚔',()=>{G.screen='battle';banner('PLAYER PHASE');SFX.fanfare();},{hot:true,size:21});}
function drawEnd(win){drawTopBar();drawBoard();drawPanel();
 ctx.fillStyle='rgba(10,7,5,.74)';ctx.fillRect(0,104,W,H-104);
 ctx.fillStyle='#241a12';rr(330,180,620,430,16);ctx.fill();ctx.strokeStyle=win?'#ffd166':'#ff8a80';ctx.lineWidth=2.4;rr(330,180,620,430,16);ctx.stroke();ctx.lineWidth=1;
 txt(win?'★ VICTORY ★':'THE BANNER FALLS',640,250,52,win?'#ffd166':'#ff8a80','center',1);
 txt(MISSIONS[G.mi].title,640,300,20,'#cdbb96','center');
 txt('Turns '+G.turn+'    Foes defeated '+G.kills+'    Heroes standing '+alive('hero').length+'/6',640,348,20,'#e8dcc4','center');
 txt('Score '+G.score,640,398,30,'#ffe9c4','center',1);
 if(win){ctx.fillStyle='#b3541e';rr(545,436,190,44,22);ctx.fill();
  txt('GRADE  '+grade(),640,458,24,'#fff','center',1);}
 if(win&&G.mi<2)button(420,496,210,50,'NEXT MISSION →',()=>{const s=G.score;newGame(G.mi+1);G.score=s;G.screen='brief';},{hot:true,size:18});
 button(win&&G.mi<2?650:535,496,210,50,win?'REPLAY':'TRY AGAIN',()=>{newGame(G.mi);G.screen='brief';},{size:18});
 button(535,556,210,42,'MAIN MENU',()=>{newGame(0);G.screen='menu';},{size:16});}
function draw(){buttons=[];ctx.save();
 if(G.shake>0)ctx.translate((Math.random()-.5)*G.shake,(Math.random()-.5)*G.shake);
 if(G.screen==='menu'){drawMenu();drawFx();}
 else if(G.screen==='brief')drawBrief();
 else if(G.screen==='victory')drawEnd(true);
 else if(G.screen==='defeat')drawEnd(false);
 else{ctx.fillStyle='#1c130e';ctx.fillRect(0,0,W,H);drawTopBar();drawBoard();drawPanel();drawFx();
  if(G.paused){ctx.fillStyle='rgba(10,7,5,.7)';ctx.fillRect(0,0,W,H);txt('PAUSED — Esc to resume',640,400,40,'#ffd166','center',1);}}
 ctx.restore();}

/* ---- main loop, input, deterministic screenshot states ---- */
let last=performance.now();
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;G.time+=dt;
 if(G.msgT>0)G.msgT-=dt;if(G.shake>0)G.shake=Math.max(0,G.shake-dt*26);
 G.units.forEach(u=>{const tx=BX+u.x*T+T/2,ty=BY+u.y*T+T/2;
  u.px+=(tx-u.px)*Math.min(1,dt*9);u.py+=(ty-u.py)*Math.min(1,dt*9);
  if(u.shake>0)u.shake=Math.max(0,u.shake-dt*22);if(u.flash>0)u.flash=Math.max(0,u.flash-dt*4);});
 G.floaters=G.floaters.filter(f=>(f.t+=dt)<1.5);
 G.parts=G.parts.filter(p=>{p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=190*dt;return p.t<p.life;});
 for(let i=G.projs.length-1;i>=0;i--){const p=G.projs[i];if(p.decor)continue;p.t+=dt*2.6;
  p.x+=(p.tx-p.x)*Math.min(1,dt*7);p.y+=(p.ty-p.y)*Math.min(1,dt*7);
  if(p.t>=1||Math.hypot(p.tx-p.x,p.ty-p.y)<16){G.projs.splice(i,1);
   if(p.def.hp>0){dealDamage(p.att,p.def,1,{burn:p.att.cls==='hexer'||p.att.cls==='mage'});maybeCounter(p.att,p.def);}
   G.busy=false;afterAction(p.att);}}
 draw();requestAnimationFrame(frame);}
function canvasPos(e){const r=cv.getBoundingClientRect();
 return{x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height};}
cv.addEventListener('mousemove',e=>{const p=canvasPos(e);
 const tx=Math.floor((p.x-BX)/T),ty=Math.floor((p.y-BY)/T);
 if(tx>=0&&ty>=0&&tx<COLS&&ty<ROWS){G.hover={x:tx,y:ty};G.hoverUnit=unitAt(tx,ty)||null;}
 else{G.hover=null;G.hoverUnit=null;}});
cv.addEventListener('click',e=>{ac();const p=canvasPos(e);
 for(const b of buttons)if(!b.dis&&p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h){b.fn();return;}
 const tx=Math.floor((p.x-BX)/T),ty=Math.floor((p.y-BY)/T);
 if(tx>=0&&ty>=0&&tx<COLS&&ty<ROWS)clickTile(tx,ty);});
window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();
 if(k==='m'){G.muted=!G.muted;banner(G.muted?'SOUND OFF':'SOUND ON');return;}
 if(G.screen==='menu'&&(k==='enter'||k===' ')){newGame(0);G.screen='brief';return;}
 if(G.screen==='brief'&&(k==='enter'||k===' ')){G.screen='battle';banner('PLAYER PHASE');return;}
 if(G.screen!=='battle')return;
 if(k==='escape'){if(G.mode==='ability'){G.mode='move';}else if(G.sel){G.sel=null;G.mode='idle';G.reach=new Map();}else G.paused=!G.paused;return;}
 if(G.paused)return;
 const cur=G.cursor;
 if(k==='arrowleft'||k==='a')cur.x=clamp(cur.x-1,0,COLS-1);
 else if(k==='arrowright'||k==='d')cur.x=clamp(cur.x+1,0,COLS-1);
 else if(k==='arrowup'||k==='w')cur.y=clamp(cur.y-1,0,ROWS-1);
 else if(k==='arrowdown'||k==='s')cur.y=clamp(cur.y+1,0,ROWS-1);
 else if(k==='enter')clickTile(cur.x,cur.y);
 else if(k===' '){e.preventDefault();if(G.sel&&G.sel.side==='hero')waitUnit();else clickTile(cur.x,cur.y);}
 else if(k==='tab'){e.preventDefault();const ready=alive('hero').filter(u=>!u.acted);
  if(ready.length){const i=G.sel?ready.indexOf(G.sel):-1;select(ready[(i+1)%ready.length]);}}
 else if(k==='e')endTurn();
 else if(k==='1'||k==='2'||k==='3')armAbility();
 G.hoverUnit=unitAt(cur.x,cur.y)||null;});
function setupShot(kind){seed=987654;
 if(kind==='menu'){newGame(0);G.screen='menu';}
 else if(kind==='battle'){newGame(0);G.screen='battle';G.turn=2;G.score=450;
  const pos={knight:[7,5],archer:[4,6],mage:[4,7],medic:[3,5],scout:[6,3],spear:[6,6],
             raider:[8,3],brute:[8,5],hexer:[10,2]};
  let ri=0;G.units.forEach(u=>{const p=u.cls==='raider'?(ri++?[8,7]:[8,3]):pos[u.cls];
   if(p){u.x=p[0];u.y=p[1];u.px=BX+u.x*T+T/2;u.py=BY+u.y*T+T/2;}});
  const ar=G.units.find(u=>u.cls==='archer');ar.hp=19;
  const br=G.units.find(u=>u.cls==='brute');br.hp=31;br.burn=1;
  select(G.units.find(u=>u.cls==='knight'));
  G.hover={x:8,y:5};G.hoverUnit=G.units.find(u=>u.cls==='brute');
  log('Banner Knight holds the charwood edge.');log('Ash Archer wounds the Cinder Brute.');}
 else if(kind==='ability'){newGame(2);G.screen='battle';G.turn=4;G.score=980;
  const pos={knight:[7,4],archer:[5,6],mage:[8,5],medic:[5,5],scout:[7,3],spear:[7,6],
             warlord:[10,4],brute:[9,6],hexer:[10,2],raider:[8,2]};
  let ri=0,bi=0,hi=0;G.units.forEach(u=>{
   let p=pos[u.cls];if(u.cls==='raider')p=ri++?[7,7]:[8,2];
   if(u.cls==='brute')p=bi++?[9,7]:[9,6];if(u.cls==='hexer')p=hi++?[10,7]:[10,2];
   if(p){u.x=p[0];u.y=p[1];u.px=BX+u.x*T+T/2;u.py=BY+u.y*T+T/2;}});
  const mage=G.units.find(u=>u.cls==='mage');select(mage);G.mode='ability';
  const wl=G.units.find(u=>u.cls==='warlord');wl.hp=44;wl.burn=2;
  const br=G.units.find(u=>u.cls==='brute');br.hp=18;br.burn=1;
  G.units.find(u=>u.cls==='spear').shield=2;
  floater(wl,'FIRESTORM!','#ffab91',1);floater(br,'-13','#ffd166',1);
  burst(wl.px,wl.py,'#ff7043',40,210);burst(br.px,br.py,'#ffb74d',26,170);
  G.projs.push({x:(mage.px+wl.px)/2,y:(mage.py+wl.py)/2-46,tx:wl.px,ty:wl.py-14,t:.4,kind:'fire',att:mage,def:wl,decor:true});
  G.hoverUnit=wl;log('Ember Mage unleashes Firestorm!');log('WARLORD VEX is burning!');}
 else if(kind==='victory'){newGame(2);G.screen='battle';G.turn=6;G.kills=7;G.score=1620;
  G.units.filter(u=>u.side==='foe').forEach(u=>u.hp=0);
  G.units.find(u=>u.cls==='knight').hp=28;G.screen='victory';}
 else{newGame(0);G.screen='menu';}
 G.msg='';G.msgT=0;}
const shot=new URLSearchParams(location.search).get('shot');
if(shot)setupShot(shot);else{newGame(0);G.screen='menu';}
window.__ashfall={get state(){return{screen:G.screen,phase:G.phase,turn:G.turn,
 heroes:alive('hero').length,foes:alive('foe').length,sel:G.sel?G.sel.cls:null,score:G.score};},
 clickTile,endTurn,select:(cls)=>{const u=G.units.find(v=>v.cls===cls);if(u)select(u);}};
requestAnimationFrame(frame);
