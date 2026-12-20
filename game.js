/* SUMMIT — an original little mountain adventure. No dependencies or assets. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const canvas = $('game'), ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;
const W=640,H=360,STEP=1/120;
let WORLD=3425, levelIndex=0;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const platforms=[
  [0,304,240,100],[335,296,106,80],[532,272,214,100],
  [806,208,126,160],[1056,224,140,150],[1349,304,176,90],
  [1417,150,24,120],[1501,104,24,210],[1525,104,104,260],
  [1777,152,64,24],[1992,192,48,24],[2172,176,64,24],
  [2397,208,112,160],[2648,184,48,24],[2833,152,56,24],
  [3040,128,64,24],[3261,104,164,270]
].map(([x,y,w,h])=>({x,y,w,h}));
const spikes=[{x:697,y:266,w:29,h:6},{x:1140,y:218,w:32,h:6},{x:2452,y:202,w:25,h:6}];
const checkpoints=[{x:44,y:304,name:'BASE CAMP'},{x:617,y:272,name:'THE OLD RUINS'},{x:1374,y:304,name:'THE CHIMNEY'},{x:2426,y:208,name:'THE LAST LEAP'}];
const crystals=[{x:1473,y:196}].map(o=>({...o,cooldown:0}));
const berries=[{x:384,y:244},{x:862,y:167},{x:1471,y:126},{x:2017,y:154},{x:3072,y:84}].map(o=>({...o,collected:false}));

// Each row: landing height, width, gap from previous edge, spring on this ledge.
// Gaps use the measured 120 Hz reach for their elevation change (see test.cjs).
function trail(name,difficulty,bands,rows,orbGaps=[],ice=false){
  const crystals=[];
  let edge=0;
  const platforms=rows.map(([y,w,gap,spring],i)=>{
    if(orbGaps.includes(i)){
      crystals.push({x:edge+(ice?140:110),y:rows[i-1][0]-72,cooldown:0});
      if(!ice)gap+=96;
    }
    const x=edge+gap;
    edge=x+w;
    return {x,y,w,ice,h:w>=80?Math.max(32,360-y):16,spring:!!spring};
  });
  const checkpoints=(rows.length===13?[0,4,8]:[0,3,6,9]).map((index,i)=>{
    const p=platforms[index];
    return {x:p.x+Math.min(28,Math.floor((p.w-10)/2)),y:p.y,name:['BASE CAMP','LOWER RIDGE','HIGH PASS','FINAL STRETCH'][i]};
  });
  const berries=[1,3,5,7,9].map(index=>{
    const p=platforms[index];
    return {x:p.x+Math.round(p.w/2),y:p.y-20,collected:false};
  });
  return {name,difficulty,bands,ice,platforms,checkpoints,berries,spikes:[],crystals,world:edge,finish:platforms.at(-1).x+68};
}
function switchback(){
  const platforms=[], crystals=[], checkpoints=[], berries=[];
  for(let i=0;i<=8;i++){
    const right=i%2===0;
    const y=304-i*150;
    const w=196-i;
    const x=right?576-w:64;
    if(i<8){
      platforms.push({x:right?576:40,y:y-56,w:24,h:56,pad:right?-1:1});
      crystals.push({x:right?409:231,y:y-128,cooldown:0});
    }
    platforms.push({x,y,w,h:20,ice:true});
    if(i%2===0&&i<8)checkpoints.push({x:x+30,y,name:'SWITCHBACK '+(i/2+1)});
    if([1,2,4,5,7].includes(i))berries.push({x:x+105,y:y-15,collected:false});
  }
  return {name:'Switchback Glacier',difficulty:'Extreme',tower:true,ice:true,
    bands:['#161c3b','#233159','#304777','#396789','#529297','#79bab1','#b6dbcd'],
    platforms,crystals,checkpoints,berries,spikes:[],world:640,finish:540};
}
function skyhook(){
  // Orb offsets from impact, then rise and horizontal reach to the next shelf.
  const flights=[
    [136,83,118,227], [81,142,184,188], [160,110,174,256],
    [111,123,146,271], [162,79,136,238], [106,136,134,222]
  ];
  const platforms=[], crystals=[], checkpoints=[], berries=[], spikes=[];
  let shelf={x:230,y:304,w:210,h:20,ice:true};
  platforms.push(shelf);
  flights.forEach(([dx,dy,rise,reach],i)=>{
    const direction=i%2?-1:1;
    const wall=direction>0?576:64;
    const origin=wall-direction*5;
    shelf.spring=i===1||i===4;
    shelf.left=direction<0;
    const impact=shelf.y-(shelf.spring?50:82);
    platforms.push({x:direction>0?wall:wall-24,y:impact-46,w:24,h:56,pad:-direction,turnWindow:i===1?22:14});
    crystals.push({x:origin-direction*dx,y:impact-dy-8,radius:i===1?23:15,cooldown:0});
    if(i%2===0)checkpoints.push({x:shelf.x+22,y:shelf.y,name:'TRAVERSE '+(i/2+1)});
    if(i)berries.push({x:shelf.x+shelf.w/2,y:shelf.y-16,collected:false});
    const edge=origin-direction*reach;
    const x=direction>0?200:edge;
    shelf={x,y:impact-rise,w:(direction>0?edge:440)-x,h:20,ice:true};
    platforms.push(shelf);
    if(i===0||i===4)spikes.push({x:origin-129,y:impact-118,w:42,h:8,down:true});
  });
  for(const s of spikes)platforms.push({x:s.x-3,y:s.y-16,w:s.w+6,h:16,ceiling:true});
  const y=shelf.y;
  shelf.w=454-shelf.x;
  checkpoints.push({x:shelf.x+16,y,name:'THE FLUE'});
  platforms.push({x:365,y:y-138,w:20,h:105},{x:442,y:y-180,w:160,h:180});
  return {name:'Skyhook Pass',difficulty:'Extreme',tower:true,ice:true,
    bands:['#191c39','#342855','#553567','#824773','#b56579','#da8980','#efad86'],
    platforms,crystals,checkpoints,berries,spikes,world:640,finish:540};
}
const levels=[
  {name:'The Mossy Pass',difficulty:'Hard',platforms:platforms.slice(),spikes:spikes.slice(),checkpoints:checkpoints.slice(),crystals:crystals.slice(),berries:berries.slice(),world:3425,finish:3339},
  trail('Frostline','Very Hard',['#25364f','#344962','#42617b','#547d90','#7599ad','#91b4bf','#b0cbd2'],[
    [304,240,0],[280,54,153],[248,64,151,1],[128,96,123],[168,52,187],[144,44,159],[192,96,192,1],[112,42,161],[136,40,187],[104,92,160],[104,164,179]
  ]),
  trail('Ember Ridge','Expert',['#402e49','#554051','#725160','#90636a','#b07c72','#ca947a','#d8ac83'],[
    [304,240,0],[256,48,147],[288,54,189,1],[176,96,140],[224,38,197],[184,44,157,1],[64,96,134],[112,38,200],[160,34,201],[128,88,166],[104,164,172]
  ],[4,10]),
  trail('Midnight Spires','Insane',['#20243d','#292f4e','#353b63','#454e76','#59658a','#7885a0','#98a6bb'],[
    [304,240,0],[272,180,218,1],[152,174,179],[200,180,397],
    [160,174,215],[208,176,276,1],[96,182,196],[136,176,397],
    [104,170,226],[152,178,280],[104,164,346]
  ],[3,7,10],true),
  trail('The Impossible Summit','Impossible',['#151c32','#20243b','#302b4d','#49365e','#69466e','#8b5d81','#ac7894'],[
    [304,240,0],[264,32,220],[232,30,359],[280,30,404],[232,178,214,1],
    [120,28,200],[168,28,405],[216,28,282],[176,178,354],
    [144,26,361],[192,26,283],[144,26,348],[104,164,355]
  ],[2,3,6,8,9,11,12],true),
  switchback(),skyhook()
];
let previewTime=null;
function togglePreview(){
  if(levelIndex!==6||state!=='playing')return;
  previewTime=previewTime===null?0:null;
  $('preview').textContent=previewTime===null?'B · Preview':'B · Return';
  $('toast').classList.remove('show');
  canvas.focus({preventScroll:true});
}
$('preview').onclick=togglePreview;
function loadLevel(index){
  $('preview').classList.toggle('hidden',index!==6);
  levelIndex=index;
  const level=levels[index];
  for(const [list,name] of [[platforms,'platforms'],[spikes,'spikes'],[checkpoints,'checkpoints'],[crystals,'crystals'],[berries,'berries']]){
    list.splice(0,list.length,...level[name]);
  }
  WORLD=level.world;
  $('level-select').value=String(index);
  $('level-number').textContent=String(index+1).padStart(2,'0')+' / 07';
  $('difficulty-label').textContent=level.difficulty.toUpperCase();

}

const keys=new Set();
let player,checkpoint=0,deaths=0,elapsed=0,state='title',camera=0,clock=0,particles=[],trails=[],shake=0,respawn=0,buffer=0,jumpHeld=false,toastTime=0,accumulator=0,lastTime=0,sound=false,audio=null,notePaused=false,dirtyUI=true;
let ambientAt=0,ambientNote=0;
const rand=(n)=>{const a=Math.sin(n*127.1+311.7)*43758.5453;return a-Math.floor(a)};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
const poly=(points,color)=>{ctx.fillStyle=color;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(Math.round(x),Math.round(y)):ctx.moveTo(Math.round(x),Math.round(y)));ctx.closePath();ctx.fill()};
const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
function resetPlayer(){const s=checkpoints[checkpoint];player={x:s.x,y:s.y-16,w:10,h:15,vx:0,vy:0,facing:1,grounded:true,coyote:.1,spring:false,wall:0,dashes:1,dashTime:0,lock:0,dead:false};respawn=0;buffer=0;jumpHeld=false;trails=[];crystals.forEach(c=>c.cooldown=0);dirtyUI=true}
resetPlayer();
function tone(freq,duration=.1,type='triangle',volume=.045,slide=0){if(!sound)return;try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();const o=audio.createOscillator(),v=audio.createGain();o.type=type;o.frequency.setValueAtTime(freq,audio.currentTime);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,freq+slide),audio.currentTime+duration);v.gain.setValueAtTime(volume,audio.currentTime);v.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+duration);o.connect(v);v.connect(audio.destination);o.start();o.stop(audio.currentTime+duration)}catch{sound=false;updateSound()}}
function burst(x,y,color,n=12,speed=60){for(let i=0;i<n;i++){const a=i/n*Math.PI*2;particles.push({x,y,vx:Math.cos(a)*speed*(.3+Math.random()),vy:Math.sin(a)*speed*(.3+Math.random()),life:.35+Math.random()*.3,max:.65,color,size:i%3?2:3})}}
function toast(text){$('toast').textContent=text;$('toast').classList.add('show');toastTime=3.5}
function start(){previewTime=null;$('preview').textContent='B · Preview';keys.clear();checkpoint=0;deaths=0;elapsed=0;berries.forEach(b=>b.collected=false);particles=[];camera=0;resetPlayer();state='playing';$('start-overlay').classList.add('hidden');$('pause-overlay').classList.add('hidden');$('win-overlay').classList.add('hidden');$('pause-button').textContent='Ⅱ';$('pause-button').setAttribute('aria-label','Pause game');document.body.classList.add('playing');canvas.focus({preventScroll:true});if(levelIndex===6)toast('Reverse at the wall • B previews the route');else if(levels[levelIndex].tower)toast("Run into gold • Reverse on contact • Dash twice");else if(levelIndex>=3)toast(levelIndex===3?'Ice • Hold right to build speed. Brake with left.':'Ice • Keep your speed through four jumps.');else if(levelIndex)toast(levelIndex===1?'Gold pads launch you automatically.':'Dash through mint orbs, then dash again.');tone(392,.15);setTimeout(()=>tone(523,.2),100);updateUI()}
function pause(on=true){if(state==='won'||state==='title')return;if(on&&state==='playing'){state='paused';$('pause-tools').append($('sound-button').parentElement);keys.clear();buffer=0;jumpHeld=false;$('pause-overlay').classList.remove('hidden');$('pause-button').setAttribute('aria-label','Resume game');$('pause-button').textContent='▷'}else if(!on&&state==='paused'){state='playing';$('pause-overlay').classList.add('hidden');$('pause-button').setAttribute('aria-label','Pause game');$('pause-button').textContent='Ⅱ';canvas.focus({preventScroll:true})}}
function die(){if(player.dead||state!=='playing')return;player.dead=true;deaths++;respawn=.35;shake=reducedMotion?0:3;burst(player.x+5,player.y+7,'#eca598',20,85);tone(160,.18,'triangle',.04,-100);dirtyUI=true}
function win(){state='won';$('win-heading').textContent=levels[levelIndex].name+' cleared!';$('next-button').classList.toggle('hidden',levelIndex===levels.length-1);$('win-copy').textContent=levelIndex===levels.length-1?'You conquered Skyhook Pass.':'Ready for the next trail?';keys.clear();$('win-overlay').classList.remove('hidden');$('finish-time').textContent=formatTime(elapsed);$('finish-deaths').textContent=deaths;$('finish-berries').textContent=berries.filter(b=>b.collected).length+' / 5';[392,494,587,784].forEach((f,i)=>setTimeout(()=>tone(f,.5,'sine',.05),i*150));for(let i=0;i<4;i++)burst(player.x+Math.random()*50-20,player.y-30-Math.random()*50,['#edd5a0','#b2ddc0','#efa6a0'][i%3],18,55)}
function press(code){
  if(code==='KeyB'){togglePreview();return}
  if(previewTime!==null&&code!=='Escape')return;
if(state==='title'&&(code==='Space'||code==='Enter')){start();return}if(code==='Escape'){pause(state==='playing');return}if(code==='KeyR'&&state==='playing'){die();return}if(state!=='playing')return;if((code==='Space'||code==='KeyZ'||code==='KeyC')&&!keys.has(code)){buffer=.13;jumpHeld=true}if((code==='KeyX'||code==='ShiftLeft'||code==='ShiftRight')&&!keys.has(code))dash();keys.add(code)}
function release(code){keys.delete(code);if(previewTime!==null)return;if(['Space','KeyZ','KeyC'].includes(code)){jumpHeld=false;if(!player.spring&&player.vy< -85&&player.dashTime<=0)player.vy*=.52}}
const gameKeys=new Set(['KeyB','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','KeyA','KeyD','KeyW','KeyS','KeyZ','KeyC','KeyX','ShiftLeft','ShiftRight','KeyR','Escape','Enter']);
window.addEventListener('keydown',e=>{if(!gameKeys.has(e.code)||e.target===$('level-select'))return;if(e.target instanceof HTMLButtonElement&&(e.code==='Space'||e.code==='Enter'))return;e.preventDefault();if(!e.repeat)press(e.code)});
window.addEventListener('keyup',e=>release(e.code));
window.addEventListener('blur',()=>{keys.clear();pause(true)});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(true)});
function inputX(){return (keys.has('ArrowRight')||keys.has('KeyD')?1:0)-(keys.has('ArrowLeft')||keys.has('KeyA')?1:0)}
function dash(){if(player.turnTicks>0||player.dead||player.dashes<=0||player.dashTime>0)return;let dx=inputX(),dy=(keys.has('ArrowDown')||keys.has('KeyS')?1:0)-(keys.has('ArrowUp')||keys.has('KeyW')?1:0);if(!dx&&!dy)dx=player.facing;player.runSpeed=player.vx;let len=Math.hypot(dx,dy);player.vx=dx/len*370;player.vy=dy/len*370;player.dashTime=.165;player.dashes--;player.grounded=false;player.coyote=0;player.lock=0;dirtyUI=true;shake=reducedMotion?0:1.5;burst(player.x+5,player.y+8,'#c4f0d5',8,35);tone(270,.14,'sawtooth',.018,430)}
function horizontalCollision(dt){
  player.x+=player.vx*dt;
  for(const block of platforms){
    if(!overlap(player,block))continue;
    const direction=Math.sign(player.vx);
    player.x=direction>0?block.x-player.w:block.x+block.w;
    if(block.pad===-direction && player.y+player.h>block.y+32){
      const speed=player.dashTime>0?player.runSpeed:player.vx;
      player.vx=block.pad*Math.max(80,Math.min(168,direction*speed));
      player.vy=-340;
      player.wall=player.dashTime=player.coyote=buffer=0;
      player.spring=true;
      player.turn=block.pad;
      player.turnTicks=block.turnWindow||14;
      player.dashes=1;
      dirtyUI=true;
      burst(player.x+5,player.y+8,'#ffd18a',14,55);
      tone(450,.1,'triangle',.03,180);
      break;
    }
    player.wall=direction;
    player.vx=player.runSpeed=0;
  }
  player.x=clamp(player.x,0,WORLD-player.w);
}
function verticalCollision(dt){
  player.y+=player.vy*dt;
  player.grounded=false;
  for(const ledge of platforms){
    if(!overlap(player,ledge))continue;
    if(player.vy<0){
      player.y=ledge.y+ledge.h;
      player.vy=0;
      continue;
    }
    player.y=ledge.y-player.h;
    player.spring=!!ledge.spring && (!ledge.ice || (ledge.left?player.x<ledge.x+8:player.x+player.w>ledge.x+ledge.w-8));
    player.grounded=!player.spring;
    player.dashes=1;
    player.coyote=.1;
    dirtyUI=true;
    if(player.spring){
      if(ledge.ice && player.dashTime>0)player.vx=player.runSpeed;
      player.dashTime=0;
      player.vy=-340;
      player.coyote=0;
      buffer=0;
      burst(player.x+5,ledge.y,'#ffd18a',6,35);
      tone(450,.09,'triangle',.025,130);
    }else{
      if(player.vy>130)burst(player.x+5,ledge.y,'#bac7a0',5,20);
      player.vy=0;
    }
  }
}
function accelerate(p,axis,dt){
  let speed=112;
  let acceleration=p.grounded?1150:720;
  if(levels[levelIndex].ice){
    if(p.grounded){
      speed=168;
      acceleration=!axis?75:axis*p.vx<0?420:190;
    }else if(axis*p.vx>112){
      return;
    }
  }
  p.vx+=clamp(axis*speed-p.vx,-acceleration*dt,acceleration*dt);
}
function physics(dt){elapsed+=dt;crystals.forEach(c=>c.cooldown=Math.max(0,c.cooldown-dt));if(player.dead){respawn-=dt;if(respawn<=0){resetPlayer();const target=clamp(player.x-W*.28,0,WORLD-W);camera=target}return}
const p=player;p.wall=0;for(const platform of platforms){if(p.y+p.h>platform.y+1&&p.y<platform.y+platform.h-1){if(Math.abs(p.x+p.w-platform.x)<1.5)p.wall=1;if(Math.abs(p.x-platform.x-platform.w)<1.5)p.wall=-1}}
p.coyote=Math.max(0,p.coyote-dt);buffer=Math.max(0,buffer-dt);p.lock=Math.max(0,p.lock-dt);let axis=inputX();if(axis)p.facing=axis;
if(p.dashTime>0){p.dashTime-=dt;if(p.dashTime<=0){p.vx=levels[levelIndex].ice?p.runSpeed:p.vx*.43;p.vy*=.4}else if(Math.floor(clock*80)%2===0)trails.push({x:p.x,y:p.y,face:p.facing,life:.22})}
else{if(buffer>0&&(p.coyote>0||p.wall)){if(p.wall&&p.coyote<=0){p.spring=false;p.vx=-p.wall*155;p.vy=-231;p.lock=.13;p.facing=-p.wall;burst(p.x+5,p.y+8,'#c3cdad',6,35)}else{p.vy=-234;burst(p.x+5,p.y+15,'#c3cdad',5,20)}p.grounded=false;p.coyote=0;buffer=0;tone(p.wall?510:370,.09,'square',.014,90)}if(p.turnTicks>0){
  if(axis===p.turn)p.turnTicks=0;
  else if(--p.turnTicks===0)p.vx=p.turn*80;
}else if(p.lock<=0)accelerate(p,axis,dt);
p.vy=Math.min(330,p.vy+680*dt);if(p.wall&&axis===p.wall&&p.vy>0){p.vy=Math.min(p.vy,48);if(Math.random()<dt*14)burst(p.x+(p.wall>0?10:0),p.y+8,'#9ebca4',1,15)}}
horizontalCollision(dt);verticalCollision(dt);
if(p.grounded&&p.dashTime<=0)p.coyote=.1;
if((levels[levelIndex].tower&&p.y>checkpoints[checkpoint].y+90)||p.y>H+25||spikes.some(s=>overlap(p,{x:s.x+1,y:s.y+2,w:s.w-2,h:s.h-2}))){die();return}
for(let i=checkpoint+1;i<checkpoints.length;i++){const c=checkpoints[i];if(Math.abs(p.x-c.x)<25&&p.y+p.h<=c.y+2&&p.y+p.h>c.y-35){checkpoint=i;burst(c.x,c.y-18,'#dfd7a3',16,45);toast('Checkpoint reached. A little higher.');tone(523,.17);setTimeout(()=>tone(659,.22),110);dirtyUI=true}}
for(const c of crystals)if(!c.cooldown&&Math.hypot(p.x+5-c.x,p.y+7-c.y)<(c.radius||15)){c.cooldown=1.8;p.dashes=1;dirtyUI=true;burst(c.x,c.y,'#b4f3d3',15,50);tone(880,.18,'sine',.06,300)}
for(const b of berries)if(!b.collected&&Math.hypot(p.x+5-b.x,p.y+7-b.y)<13){b.collected=true;dirtyUI=true;burst(b.x,b.y,'#f4a1b1',18,60);tone(1046,.2,'triangle',.06,300);toast('A moonberry for the road. '+berries.filter(b=>b.collected).length+' / 5')}
const summit=platforms.at(-1);
if(summit&&p.x>levels[levelIndex].finish-10&&p.grounded&&p.y+p.h===summit.y)win();
const desired=clamp(p.x-W*.34+Math.max(0,p.vx)*.1,0,WORLD-W);camera+=(desired-camera)*Math.min(1,dt*6);if(p.grounded&&Math.abs(p.vx)>40&&Math.random()<dt*10)particles.push({x:p.x+5,y:p.y+15,vx:-p.vx*.1,vy:-10,life:.3,max:.3,color:'#a5b499',size:2});
}
function formatTime(t){return String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0')+'.'+Math.floor(t*10)%10}
function updateUI(){if(dirtyUI){$('area').textContent=checkpoints[checkpoint].name;$('berries').textContent=berries.filter(b=>b.collected).length;$('checkpoint-label').textContent=String(checkpoint+1).padStart(2,'0')+' / 0'+checkpoints.length+' CHECKPOINTS';$('dash-light').classList.toggle('empty',player.dashes===0);$('dash-status').textContent=player.dashes?'DASH READY':'TOUCH DOWN TO REFILL';dirtyUI=false}$('timer').textContent=formatTime(elapsed)}

// Art is painted on a 640 × 360 grid, then scaled without interpolation.
function cloud(x,y,w,color){rect(x,y,w,4,color);rect(x+w*.12,y-4,w*.75,5,color);rect(x+w*.28,y-7,w*.32,5,color);rect(x+w*.7,y+4,w*.4,2,color)}
function mountain(x,y,w,h,color,light){const pts=[[x,y+h],[x+w*.16,y+h*.62],[x+w*.27,y+h*.58],[x+w*.47,y+h*.1],[x+w*.53,y],[x+w*.61,y+h*.24],[x+w*.7,y+h*.42],[x+w*.77,y+h*.4],[x+w,y+h]];poly(pts,color);poly([[x+w*.53,y],[x+w*.61,y+h*.24],[x+w*.7,y+h*.42],[x+w*.77,y+h*.4],[x+w,y+h],[x+w*.62,y+h],[x+w*.55,y+h*.38],[x+w*.43,y+h*.36]],light)}
function pine(x,y,size,color){rect(x-1,y-size*.62,2,size*.67,color);for(let i=0;i<4;i++){const yy=y-size+i*size*.18,ww=size*(.18+i*.15);poly([[x,yy],[x-ww/2,yy+size*.4],[x+ww/2,yy+size*.4]],color)}}
function background(){
const bands=levels[levelIndex].bands||['#253e50','#2b4757','#345562','#42666d','#557975','#698b7e','#819b85'];bands.forEach((c,i)=>rect(0,i*43,W,44,c));
// A soft, stepped halo and a square-edged moon.
const mx=515-camera*.025,my=65;ctx.globalAlpha=.055;rect(mx-30,my-30,60,60,'#f7d3ad');rect(mx-24,my-35,48,70,'#f7d3ad');ctx.globalAlpha=1;rect(mx-12,my-21,24,42,'#edc39e');rect(mx-18,my-16,36,32,'#edc39e');rect(mx-21,my-9,42,18,'#edc39e');rect(mx-10,my-15,6,4,'#dfb494');rect(mx+5,my+4,8,3,'#dfb494');
for(let i=0;i<28;i++){let x=(rand(i+1)*1000-camera*.035)%W;if(x<0)x+=W;const y=rand(i+84)*102;ctx.globalAlpha=.25+Math.sin(clock*.8+i)*.12;rect(x,y,1,i%9===0?2:1,'#e6deba')}ctx.globalAlpha=1;
cloud(34-camera*.04,47,102,'#6a7b7d');cloud(390-camera*.06,98,129,'#9e9a8a');cloud(460-camera*.04,37,93,'#8a8884');cloud(130-camera*.08,102,90,'#aa9c89');
for(let i=-1;i<5;i++){const x=i*300-(camera*.10)%300;mountain(x,81+(i%2)*16,370,169,'#66847e','#799087');const peak=x+370*.53;poly([[peak,81+(i%2)*16],[peak+25,120+(i%2)*16],[peak+10,116+(i%2)*16],[peak-1,127+(i%2)*16],[peak-10,114+(i%2)*16],[peak-23,126+(i%2)*16]],'#c5c2a3')}
for(let i=-1;i<5;i++)mountain(i*270-(camera*.2)%270,143+(i%2)*21,340,158,'#426d70','#507c78');
cloud(-20-camera*.025,235,460,'#87a08a');cloud(340-camera*.03,249,360,'#8ba28a');
for(let i=-1;i<7;i++){const x=i*150-(camera*.37)%150;mountain(x,218+rand(i+200)*23,220,125,'#355a5d','#3f6967');for(let j=0;j<4;j++)pine(x+j*32,280+rand(i+j+18)*30,25+rand(i*4+j)*23,'#31565a')}
rect(0,319,W,41,'#416b67');for(let i=0;i<35;i++){const x=(i*31-camera*.17+clock*(i%3+1))%700-30;rect(x,323+(i%9)*4,12+rand(i)*28,1,i%3?'#678d7b':'#a9b497')}
for(let i=0;i<7;i++){let x=(i*113+clock*4-camera*.11)%760-60;let y=63+(i%4)*19+Math.sin(clock+i)*3;rect(x,y,2,1,'#bfc5ab');rect(x-2,y-1,1,1,'#bfc5ab');rect(x+3,y-1,1,1,'#bfc5ab')}
}
function rockFace(p){if(p.x+p.w<camera-25||p.x>camera+W+25)return;const {x,y,w,h}=p;rect(x,y+4,w,h-4,'#254b50');rect(x+3,y+8,w-6,h-8,'#2c5355');rect(x,y+4,4,h-4,'#203f48');rect(x+w-4,y+6,4,h-6,'#1f4249');
for(let yy=y+12,row=0;yy<Math.min(y+h,H+20);yy+=14,row++){const off=(row%2)*14;for(let xx=x+off;xx<x+w-5;xx+=28){const rw=Math.min(24,x+w-xx-3);if(rw<2)continue;rect(xx+2,yy,rw,1,'#3b6260');rect(xx+rw+1,yy+1,1,10,'#22494d');if(rand(xx+yy)>.6)rect(xx+5,yy+4,Math.min(6,rw),2,'#335c59')}}
// Moss breaks the neat edges; roots trail down the stone.
rect(x-1,y,w+2,4,'#79986a');rect(x,y,w,1,'#d0ce92');rect(x+2,y+4,w-4,3,'#4f7c60');for(let i=0;i<w/9;i++){const xx=x+3+i*9,seed=x+i*17;rect(xx,y+5,3,3+rand(seed)*6,'#476f58');if(rand(seed+2)>.45){rect(xx,y-3,1,4,'#93ab76');rect(xx-1,y-2,3,1,'#93ab76')}if(rand(seed+3)>.85){rect(xx,y-5,2,2,'#e7bc91');rect(xx,y-3,1,4,'#8fa878')}}
for(let i=0;!p.ceiling&&i<Math.floor(w/35);i++){const xx=x+8+rand(x+i)*Math.max(5,w-16),len=8+rand(x+i+9)*30;rect(xx,y+6,1,len,'#527e60');for(let j=0;j<len/7;j++)rect(xx+(j%2?-2:1),y+11+j*7,2,2,'#6c9369')}
if(h<40&&!p.ceiling){poly([[x+3,y+h],[x+w*.18,y+h+5],[x+w*.3,y+h],[x+w*.5,y+h+9],[x+w*.7,y+h],[x+w-3,y+h]],'#254b50');rect(x+10,y+h+3,2,7,'#527e60')}
}
function flag(x,y,active,index){rect(x-1,y-33,2,33,'#bdbea0');rect(x-2,y-34,4,2,'#e1d6ae');const wave=Math.sin(clock*4+index)*2;poly([[x+1,y-32],[x+18,y-30+wave],[x+15,y-23+wave],[x+1,y-24]],active?'#e7ac85':'#899b87');rect(x-5,y-2,10,2,'#939c77');if(active){ctx.globalAlpha=.3+Math.sin(clock*2)*.1;rect(x-4,y-37,8,4,'#f3d599');ctx.globalAlpha=1}}
function ruin(x,y){rect(x,y-39,10,39,'#4b7168');rect(x-3,y-42,16,5,'#638979');rect(x+2,y-35,2,31,'#79947e');rect(x-5,y-3,20,3,'#718a70');rect(x+43,y-32,10,32,'#4b7168');rect(x+40,y-35,16,5,'#638979');rect(x+45,y-28,2,24,'#79947e');rect(x+4,y-42,42,6,'#6d8c77');rect(x+11,y-38,24,3,'#365d59');rect(x+30,y-41,1,5,'#355d57');rect(x+9,y-45,21,3,'#a5ad7d');for(let i=0;i<5;i++)rect(x+12+i*3,y-39+i*3,2,4,'#89a477')}
function scene(){
platforms.forEach(p=>{rockFace(p);if(p.ice){
    rect(p.x,p.y,p.w,6,"#77cce9");
    rect(p.x,p.y,p.w,2,"#e1fbff");
    for(let x=p.x+5;x<p.x+p.w-5;x+=14)rect(x,p.y+3,5,1,"#b9f6ff");
    if(p.spring){const start=p.left?p.x:p.x+p.w-8;rect(start,p.y,8,6,"#ffbb52");worldText("↑",start+4,p.y-9)}
  }else if(p.spring){rect(p.x,p.y,p.w,4,'#eab270');rect(p.x,p.y,p.w,1,'#fff0af');for(let x=p.x+5;x<p.x+p.w-4;x+=12){poly([[x-3,p.y-2],[x,p.y-7],[x+3,p.y-2]],'#ffd18a')}}});
if(levels[levelIndex].tower){
  for(const block of platforms){
    if(!block.pad)continue;
    const x=block.pad<0?block.x:block.x+block.w-6;
    rect(x,block.y+32,6,24,'#ffbf52');
    rect(x+2,block.y+32,2,24,'#fff5ad');
    worldText(block.pad<0?'← A':'D →',x+block.pad*32,block.y+22);
  }
  if(levelIndex===6){
    worldText('JUMP + DASH TO THE WALL',376,250);
    worldText('REVERSE IN MIDAIR',518,153);
    worldText('WALL JUMP ↑',414,checkpoints[3].y-20);
  }else{
  worldText('REVERSE AT THE GOLD WALL',456,238);
  worldText('DASH THROUGH MINT • DASH AGAIN',318,202);
  }
}else{
// Trail furnishings and a small tent at the first flag.
poly([[72,304],[94,270],[117,304]],'#d6a679');poly([[94,270],[94,304],[117,304]],'#ad775c');poly([[84,304],[94,281],[99,304]],'#304e4b');rect(69,303,51,2,'#9d9e76');rect(93,268,2,5,'#d8c29a');rect(135,299,11,5,'#657f68');rect(138,295,6,5,'#829376');rect(151,302,8,2,'#556e60');
pine(13,304,50,'#264a4e');pine(199,304,37,'#335c53');pine(225,304,25,'#2d5651');if(!levelIndex){ruin(636,272);ruin(1077,224);ruin(3275,104);}else{const end=platforms.at(-1);ruin(end.x+14,end.y);}
// Wooden direction signs.
for(const s of (levelIndex?[{x:165,y:304},...checkpoints.slice(1).map(c=>({x:c.x+15,y:c.y}))]:[{x:165,y:304},{x:1394,y:304},{x:2490,y:208}])){rect(s.x,s.y-21,2,21,'#8d9474');rect(s.x-7,s.y-23,19,8,'#b7ae7e');rect(s.x-4,s.y-20,10,1,'#596d58');rect(s.x+4,s.y-22,2,5,'#596d58')}
// World-space notes arrive naturally along the trail.
if(!levelIndex){
  worldText('A / D  or  ← →   Move',110,200);
  worldText('Hold SPACE to jump higher',110,218);
  worldText('R  Retry     ESC  Pause',110,236);
  worldText('Aim + X or SHIFT to dash',321,191);
  worldText('Land to recharge',321,209);
  worldText('Flags save your progress',604,180);
  worldText('Dash diagonally up ↗',750,142);
  worldText('Hold toward a wall to slide',1452,68);
  worldText('SPACE to kick away',1452,84);
  worldText('Mint crystals refill your dash',1310,206);
  worldText('Gold pads bounce on later trails',2540,113);
  worldText('Steer during each bounce',2540,129);
  worldText('Jump just after the edge',3025,56);
}else{
  const spring=platforms.find(p=>p.spring);
  worldText('AUTO BOUNCE',spring.x+spring.w*(spring.ice?.9:.5),spring.y-42);
}
}
checkpoints.forEach((c,i)=>flag(c.x,c.y,i<=checkpoint,i));
const end=platforms.at(-1), finish=levels[levelIndex].finish;flag(finish,end.y,true,5);rect(finish,end.y-43,2,9,'#d3c58d');rect(finish-4,end.y-47,10,2,'#d3c58d');
for(const s of spikes){
  const base=s.down?s.y:s.y+s.h;
  const tip=s.down?s.y+s.h:s.y;
  rect(s.x,s.down?base:base-1,s.w,1,'#875f69');
  for(let x=s.x;x<s.x+s.w;x+=6)poly([[x,base],[x+3,tip],[x+6,base]],'#d49392');
}
for(const c of crystals){const bob=Math.sin(clock*3+c.x)*2;if(c.cooldown&&previewTime===null){ctx.globalAlpha=.25;diamond(c.x,c.y+bob,4,'#a5c7b6');ctx.globalAlpha=1}else{ctx.globalAlpha=.10;diamond(c.x,c.y+bob,12,'#b3f4d5');ctx.globalAlpha=.2;diamond(c.x,c.y+bob,9,'#b3f4d5');ctx.globalAlpha=1;diamond(c.x,c.y+bob,5,'#a9e9ce');poly([[c.x,c.y+bob-5],[c.x-4,c.y+bob],[c.x,c.y+bob+1]],'#e1ffe3');rect(c.x,c.y+bob+1,1,3,'#62b5a8');if(Math.sin(clock*4+c.x)>.8)rect(c.x+8,c.y-7,1,1,'#e1ffe3')}}
for(const b of berries)if(!b.collected){const y=b.y+Math.sin(clock*2+b.x)*2;ctx.globalAlpha=.1;diamond(b.x,y,11,'#efa5b3');ctx.globalAlpha=1;rect(b.x-4,y-2,8,6,'#de899f');rect(b.x-3,y-4,6,9,'#eaa1b1');rect(b.x-2,y-3,2,2,'#ffd4c5');rect(b.x-1,y-7,2,4,'#aac78d');rect(b.x+1,y-6,3,2,'#aac78d');rect(b.x-1,y+3,2,3,'#ba6b91')}
// Hanging roots in the taller ruins.
for(const p of platforms)if(p.h>80&&p.x>600){rect(p.x+6,p.y+12,1,31,'#5c866a');rect(p.x+5,p.y+24,4,2,'#73976e')}
}
function diamond(x,y,r,c){poly([[x,y-r],[x+r,y],[x,y+r],[x-r,y]],c)}
function worldText(text,x,y){
  if(state==='title')return;
  ctx.font='9px monospace';
  ctx.textAlign='center';
  const width=Math.ceil(text.length*5.5)+10;
  rect(x-width/2,y-11,width,15,'#142e40dd');
  ctx.fillStyle='#fff4cc';
  ctx.fillText(text,x,y);
}
function hiker(x,y,facing,ghost=false,actor=player){x=Math.round(x);y=Math.round(y);ctx.save();ctx.translate(x+5,y);ctx.scale(facing,1);const moving=Math.abs(actor.vx)>25&&actor.grounded,step=moving?Math.sin(clock*17)*2:0;const air=!actor.grounded;let scarf=ghost?'#a7e1ca':player.dashes?'#efad9f':'#8d9eab';rect(-6,7+Math.sin(clock*14),-6-(Math.abs(actor.vx)>10?4:0),2,scarf);rect(-11,7+Math.sin(clock*14),3,3,scarf);rect(-3,1,7,5,'#654854');rect(-4,3,8,4,'#6b4852');rect(-2,4,6,4,'#e9c09e');rect(2,5,1,1,'#2c414a');rect(-3,8,6,5,'#d5b38a');rect(-5,8,3,5,'#8f8876');rect(-3,8,7,2,scarf);rect(3,10,2,3,'#edc39c');rect(-2,13,3,3+(air?-1:step),'#283f4b');rect(1,13,3,3+(air?1:-step),'#283f4b');rect(-3,15+step,4,1,'#b39683');rect(1,15-step,4,1,'#b39683');ctx.restore()}
function draw(){ctx.clearRect(0,0,W,H);background();
const frame=previewTime===null?null:skyhookReplay[Math.floor(previewTime*40)];
if(frame)worldText('ROUTE PREVIEW   B TO RETURN',320,32);
else if(levels[levelIndex].ice&&state==='playing'){
  const speed=Math.abs(player.dashTime>0?player.runSpeed:player.vx);
  rect(270,29,100,5,'#153541');
  rect(270,29,Math.min(100,speed/168*100),5,speed>=167?'#ffd580':'#8ce8ff');
  worldText(player.turnTicks>0?(player.turn<0?'← LEFT':'RIGHT →'):speed>=167?'FULL SPEED':'RUN UP',320,24);
}
ctx.save();const sx=shake&&!reducedMotion?(Math.random()-.5)*shake:0,sy=shake&&!reducedMotion?(Math.random()-.5)*shake:0;const lift=levels[levelIndex].tower?Math.max(0,Math.round(272-(frame?frame[1]:player.y))):levelIndex?Math.max(0,42-Math.round(player.y)):0;ctx.translate(-Math.round(camera)+Math.round(sx),lift+Math.round(sy));scene();
if(frame){
  const [x,y,face,ground,dashing]=frame;
  ctx.globalAlpha=.74;
  hiker(x,y,face,true,{vx:168,grounded:ground});
  ctx.globalAlpha=1;
  if(dashing)worldText('DASH',x+5,y-8);
  ctx.restore();
  return;
}
for(const t of trails){ctx.globalAlpha=t.life/.22*.35;hiker(t.x,t.y,t.face,true)}ctx.globalAlpha=1;
if(!player.dead){if(player.dashes){ctx.globalAlpha=.045;diamond(player.x+5,player.y+7,16,'#ccf3cc');ctx.globalAlpha=1}hiker(player.x,player.y,player.facing)}
for(const p of particles){ctx.globalAlpha=clamp(p.life/p.max,0,1);rect(p.x,p.y,p.size,p.size,p.color)}ctx.globalAlpha=1;ctx.restore();
// The very near foliage frames the playfield.
const nearOffset=camera*.65;for(let i=-1;i<7;i++){const x=i*155-nearOffset%155;if(i%3===0){pine(x,H+24,42,'#203f45');pine(x+15,H+25,30,'#25474a')}}
if(player.dead){ctx.globalAlpha=.10;rect(0,0,W,H,'#eca598');ctx.globalAlpha=1}}
function tick(now){const dt=Math.min(.08,(now-lastTime)/1000||0);lastTime=now;clock+=dt;shake=Math.max(0,shake-dt*15);if(previewTime!==null){
  if(state==='playing')previewTime+=dt*.8;
  if(previewTime*40>=skyhookReplay.length)togglePreview();
  draw();requestAnimationFrame(tick);return;
}
if(state==='playing'){accumulator+=dt;while(accumulator>=STEP){physics(STEP);accumulator-=STEP;if(state!=='playing')break}}else accumulator=0;
if(state==='playing'||state==='won'||state==='title'){particles.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=70*dt;p.life-=dt});particles=particles.filter(p=>p.life>0);trails.forEach(t=>t.life-=dt);trails=trails.filter(t=>t.life>0)}if(toastTime>0&&state==='playing'){toastTime-=dt;if(toastTime<=0)$('toast').classList.remove('show')}
if(sound&&state==='playing'&&clock>ambientAt){ambientAt=clock+2.5;const notes=[196,246.94,293.66,369.99,293.66,246.94,220,293.66];tone(notes[ambientNote++%notes.length],1.6,'sine',.012)}
updateUI();draw();requestAnimationFrame(tick)}
function title(){
  previewTime=null;
  state='title';
  keys.clear();
  checkpoint=0;
  camera=0;
  particles=[];
  resetPlayer();
  $('toast').classList.remove('show');
  $('pause-overlay').classList.add('hidden');
  $('win-overlay').classList.add('hidden');
  $('start-overlay').classList.remove('hidden');
  document.body.classList.remove('playing');
  $('title-content').append($('sound-button').parentElement);
  $('start-button').focus();
}
$('menu').onclick=$('win-menu').onclick=title;
$('level-select').onchange=()=>{
  loadLevel(Number($('level-select').value));
  resetPlayer();
};
$('next-button').onclick=()=>{if(levelIndex<levels.length-1){loadLevel(levelIndex+1);start()}};$('start-button').onclick=start;$('again-button').onclick=start;$('restart-button').onclick=start;$('resume-button').onclick=()=>pause(false);$('pause-button').onclick=()=>pause(state==='playing');
function updateSound(){$('sound-label').textContent=sound?'SOUND ON':'SOUND OFF';$('sound-button').setAttribute('aria-label',sound?'Disable sound':'Enable sound');$('sound-button').querySelector('path').setAttribute('d',sound?'M3 8h4l4-4v12l-4-4H3zM14 6q5 4 0 8M14 9q1 1 0 2':'M3 8h4l4-4v12l-4-4H3zM14 7l4 6m0-6-4 6')}
$('sound-button').onclick=()=>{sound=!sound;updateSound();tone(523,.2)};
$('fullscreen-button').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('game-frame').requestFullscreen();if(state==='playing')canvas.focus({preventScroll:true})}catch{toast('Fullscreen is unavailable in this browser.')}};

document.querySelectorAll('[data-key]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press(b.dataset.key)});for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,()=>release(b.dataset.key))});
// A small inspection hook keeps the physics independently testable.
window.Summit={get snapshot(){return{state,levelIndex,player:{...player},checkpoint,deaths,elapsed,camera,berries:berries.filter(b=>b.collected).length}},level:{platforms,spikes,checkpoints,crystals,berries},levels,loadLevel,start,press,release,step:physics,pause};
requestAnimationFrame(tick);
})();
