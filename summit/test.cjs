// Run the actual game code in a minimal DOM to verify movement at 120 Hz.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const elements=new Map();
const drawing=new Proxy({},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
function element(id){if(!elements.has(id))elements.set(id,{textContent:'',open:false,classList:{add(){},remove(){},toggle(){}},getContext:()=>drawing,addEventListener(){},setAttribute(){},querySelector:()=>element('path'),focus(){},scrollIntoView(){},getBoundingClientRect:()=>({top:0,bottom:360}),showModal(){this.open=true},close(){this.open=false}});return elements.get(id)}
const context={console,Math,Set,HTMLButtonElement:class{},matchMedia:()=>({matches:true}),requestAnimationFrame:fn=>context.frame=fn,setTimeout:()=>{},window:{addEventListener(){},innerHeight:1000},document:{getElementById:element,querySelectorAll:()=>[],addEventListener(){},body:element('body')}};
vm.createContext(context);
let code=fs.readFileSync(__dirname+'/game.js','utf8');
code=code.replace('// A small inspection hook',`window.test={place(x,y,extra={}){keys.clear();checkpoint=0;state='playing';resetPlayer();Object.assign(player,{x,y,grounded:false,coyote:0},extra)},advance(n){for(let i=0;i<n;i++){clock+=STEP;physics(STEP)}},frame(){draw();updateUI()},setCheckpoint(i){checkpoint=i},collect(i){berries[i].collected=true}};
// A small inspection hook`);
vm.runInContext(code,context);
const game=context.window.Summit,t=context.window.test;
const snap=()=>game.snapshot;
const press=k=>game.press(k),release=k=>game.release(k);
const checks=[];
function test(label,fn){fn();checks.push(label);console.log('PASS',label)}
test('Scene draws and UI updates without runtime errors',()=>{t.frame()});
test('Ground acceleration and landing',()=>{t.place(60,289);t.advance(2);press('ArrowRight');t.advance(60);assert(snap().player.x>100);assert(snap().player.grounded);assert.equal(snap().player.dashes,1)});
test('Holding jump gives more height than tapping',()=>{function height(short){t.place(80,289);t.advance(2);press('Space');t.advance(4);if(short)release('Space');let low=999;for(let i=0;i<90;i++){t.advance(1);low=Math.min(low,snap().player.y)}return low}assert(height(false)<height(true)-15)});
test('Midair dash is directional and can only be used once',()=>{t.place(270,150);press('ArrowRight');press('ArrowUp');press('KeyX');assert(snap().player.vx>250&&snap().player.vy< -250);release('KeyX');t.advance(22);press('KeyX');assert.equal(snap().player.dashes,0);assert(snap().player.dashTime<=0)});
test('Mint crystal restores an airborne dash',()=>{t.place(game.level.crystals[0].x-5,189,{dashes:0});t.advance(1);assert.equal(snap().player.dashes,1)});
test('Wall slide limits descent and wall jump pushes away',()=>{t.place(1491,220,{vy:200});press('ArrowRight');t.advance(2);assert(snap().player.vy<=48);press('Space');t.advance(1);assert(snap().player.vx< -100);assert(snap().player.vy< -200)});
test('Death returns to checkpoint and preserves moonberries',()=>{t.place(1200,400);t.setCheckpoint(2);t.collect(0);t.advance(50);assert.equal(snap().checkpoint,2);assert.equal(snap().deaths,1);assert.equal(snap().berries,1);assert(Math.abs(snap().player.x-1374)<1)});
// Each transfer must be possible using the real input methods, without changing
// coordinates after launch. Search only normal human-scale jump/dash timings.
const transfers=[[0,1],[1,2],[2,3],[3,4],[4,5],[8,9],[9,10],[10,11],[11,12],[12,13],[13,14],[14,15],[15,16]];
for(const [a,b] of transfers){test(`Playable platform transfer ${a} → ${b}`,()=>{const source=game.level.platforms[a],target=game.level.platforms[b];let success=false;
  for(const inset of [12,6,3,20]){if(success)break;for(const delay of [40,48,56,64,72,80,88,32,24,16]){if(success)break;for(const direction of ['right','diagonal','up']){t.place(source.x+source.w-inset,source.y-15,{vx:112,grounded:true,coyote:.1});press('ArrowRight');press('Space');for(let frame=0;frame<180;frame++){if(frame===delay){if(direction!=='right')press('ArrowUp');if(direction==='up')release('ArrowRight');press('KeyX');release('KeyX');if(direction!=='right')release('ArrowUp');press('ArrowRight')}t.advance(1);const p=snap().player;if(p.dead)break;if((p.grounded||p.spring)&&p.x+p.w>target.x&&p.x<target.x+target.w&&Math.abs(p.y+p.h-target.y)<1){success=true;break}}if(success)break}}}assert(success,`No playable jump found from ${a} to ${b}`)})}
test('Chimney can be climbed and exited onto the high ledge',()=>{t.place(1455,289);let lastJump=-20,crest=false;for(let frame=0;frame<1800;frame++){const p=snap().player;if(p.dead)break;if(p.y<78&&!crest){crest=true;release('ArrowLeft');press('ArrowRight');press('KeyX');release('KeyX')}const direction=crest?'ArrowRight':p.wall===1?'ArrowLeft':p.wall===-1?'ArrowRight':p.vx>=0?'ArrowRight':'ArrowLeft';release(direction==='ArrowRight'?'ArrowLeft':'ArrowRight');press(direction);if(!crest&&(p.wall||p.grounded)&&frame-lastJump>15){release('Space');press('Space');lastJump=frame}if(p.grounded&&p.x>=1525&&Math.abs(p.y-89)<1)return;t.advance(1)}assert.fail('Could not climb and exit the chimney')});
test('Summit triggers the completion screen',()=>{t.place(3328,89,{grounded:true,coyote:.1});press('ArrowRight');t.advance(10);assert.equal(snap().state,'won');assert(!elements.get('finish-time').textContent.includes('NaN'))});
test('Full-speed single-dash reach leaves progressively less space',()=>{
const {platforms,crystals,spikes}=game.level;
const route=platforms.slice();
const saved=[platforms.splice(0),crystals.splice(0),spikes.splice(0)];
let previous=Infinity;
for(const [a,b] of transfers){
 const dy=route[b].y-route[a].y;
 let best=0;
 for(const aim of ['ArrowRight','ArrowUp','both'])for(let delay=1;delay<=130;delay++){
 t.place(100,135,{vx:112,coyote:.1});press('ArrowRight');press('Space');
 for(let f=0;f<240;f++){
 if(f===delay){if(aim!=='ArrowRight')press('ArrowUp');if(aim==='ArrowUp')release('ArrowRight');press('KeyX');press('ArrowRight')}
 t.advance(1);const p=snap().player;
 if(p.vy>0&&p.y>135+dy){if(p.x-100>best){best=p.x-100;}break}
 }
 }
 const spare=best-(route[b].x-route[a].x-route[a].w);
 assert(spare>0 && spare<previous, "Unexpected margin at platform "+b);
 previous=spare;
}
;[platforms,crystals,spikes].forEach((list,i)=>list.push(...saved[i]));
});

test('Campaign spring ledges boost jumping on contact',()=>{
  game.loadLevel(1);
  const spring=game.level.platforms.find(p=>p.spring);
  t.place(spring.x+10,spring.y-15);
  t.advance(2);
  assert(!snap().player.grounded && snap().player.spring);
  let bounces=0;
  for(let i=0;i<370;i++){
    const before=snap().player;
    t.advance(1);
    if(before.vy>0&&snap().player.vy<0){assert.equal(snap().player.vy,-340);bounces++}
  }
  assert.equal(bounces,3);
  t.place(spring.x+5,spring.y-16,{vy:180,dashes:0});
  press('Space');t.advance(1);release('Space');
  assert.equal(snap().player.vy,-340);
  assert.equal(snap().player.dashes,1);
  t.advance(1);
  assert(snap().player.vy<-330);
});
function cross(source,target){
  // Start from rest on a real platform, run to the lip, then search jump and dash timing.
  const orb=game.level.crystals.find(c=>c.x>source.x&&c.x<target.x);
  for(const offset of [8,6,10,4,0])for(let delay=40;delay<=120;delay++){
    t.place(Math.max(source.x+1,source.x+source.w-36),source.y-15);
    if(source.spring){
      // Steer towards the far edge during the first automatic bounce.
      t.advance(1);
      const run=Math.round((source.x+source.w-snap().player.x-4)/.933)+9;
      t.advance(120-run);
      press('ArrowRight');
      t.advance(run);
    }else{
      press('ArrowRight');
      for(let w=0;w<80 && snap().player.x<source.x+source.w+offset;w++)t.advance(1);
      press('Space');
    }
    press('ArrowUp');
    for(let f=0;f<330;f++){
      if(f===(orb?72:delay)||orb&&f===72+delay){
        press('KeyX');release('KeyX');
      }
      t.advance(1);
      const p=snap().player;
      if(p.dead)break;
      if((p.grounded||p.spring)&&p.x+p.w>target.x&&p.x<target.x+target.w&&Math.abs(p.y+p.h-target.y)<1){
        if(orb)assert(orb.cooldown>0);
        return {offset,delay};
      }
    }
  }
}
for(let index=1;index<3;index++){
  game.loadLevel(index);
  const route=game.level.platforms;
  test(game.levels[index].name+' has a playable input sequence for every gap',()=>{
    for(let i=1;i<route.length;i++){
      const result=cross(route[i-1],route[i]);
      assert(result, 'Unreachable gap '+i+' on '+game.levels[index].name);
      assert(result.delay>0);
    }
  });
  test(game.levels[index].name+' renders and can be completed',()=>{
    t.frame();
    const goal=route.at(-1);
    t.place(goal.x+65,goal.y-15);
    press('ArrowRight');t.advance(20);
    assert.equal(snap().state,'won');
  });
}
test('Next level advances the campaign and replay keeps the level',()=>{
  game.loadLevel(1);game.start();
  elements.get('next-button').onclick();
  assert.equal(snap().levelIndex,2);
  assert.equal(snap().state,'playing');
  assert.equal(snap().checkpoint,0);
  elements.get('again-button').onclick();
  assert.equal(snap().levelIndex,2);
});


test('Campaign gaps get progressively closer to measured maximum reach',()=>{
  // Measure the leading edge of the hiker at each descending height crossing.
  const route=game.levels.slice(1,3).flatMap(level=>level.platforms.slice(1).map((target,i)=>({source:level.platforms[i],target})));
  const heights=[...new Set(route.map(({source,target})=>target.y-source.y))];
  const {platforms,crystals,spikes,berries}=game.level;
  const lists=[platforms,crystals,spikes,berries];
  const saved=lists.map(list=>list.splice(0));
  const measured={};
  for(const spring of [false,true]){
    const reach=Object.fromEntries(heights.map(dy=>[dy,0]));
    for(const wait of spring?[0]:[0,2,4,6,8,10])for(const aim of ['right','diagonal','up'])for(let delay=1;delay<145;delay++){
      t.place(spring?195:200,135,{vx:112,coyote:spring?0:.1,spring,vy:spring?-340:0});press('ArrowRight');
      t.advance(wait);if(!spring)press('Space');
      let prev=snap().player.y;
      for(let f=0;f<240;f++){
        if(f===delay){if(aim!=='right')press('ArrowUp');if(aim==='up')release('ArrowRight');press('KeyX');press('ArrowRight')}
        t.advance(1);const p=snap().player;if(p.dead)break;
        for(const dy of heights)if(prev<=135+dy&&p.y>135+dy&&p.vy>0)reach[dy]=Math.max(reach[dy],p.x-200+p.w);
        prev=p.y;
      }
    }
    measured[spring]=reach;
  }
  lists.forEach((list,i)=>list.push(...saved[i]));
  let previousStart=Infinity,previousEnd=Infinity;
  for(const level of game.levels.slice(1,3)){
    const margins=level.platforms.slice(1).map((target,i)=>{
      const source=level.platforms[i];
      if(level.crystals.some(c=>c.x>source.x&&c.x<target.x)){
        assert(target.x-source.x-source.w>measured.false[target.y-source.y]);
        return null;
      }
      return Math.floor(measured[!!source.spring][target.y-source.y])-(target.x-source.x-source.w);
    }).filter(value=>value!==null);
    assert(margins.every((value,i)=>value>0&&(!i||value<=margins[i-1])),level.name+' margins '+margins);
    assert(margins[0]<previousStart&&margins.at(-1)<previousEnd);
    previousStart=margins[0];previousEnd=margins.at(-1);
    console.log('  '+level.name+' single-dash margins: '+margins.join(', ')+' px');
  }
});

function iceJump(i,delay){
  const source=game.level.platforms[i],target=game.level.platforms[i+1];
  const orb=game.level.crystals.find(c=>c.x>source.x&&c.x<target.x);
  for(let n=0;n<250;n++){
    const p=snap().player;
    if(source.spring?p.spring:p.x>=source.x+source.w-1)break;
    t.advance(1);
  }
  const launch=snap().player;
  assert(launch.vx>=167,'run-up '+i);
  if(!source.spring)press('Space');
  press('ArrowUp');
  for(let f=0;f<350;f++){
    if(f===(orb?68:delay)||orb&&f===68+delay){
      press('KeyX');release('KeyX');
    }
    t.advance(1);
    const p=snap().player;
    if(p.dead)break;
    if(p.grounded&&p.x+p.w>target.x&&p.x<target.x+target.w){
      if(orb)assert(orb.cooldown>0);
      release('Space');release('ArrowUp');
      return;
    }
  }
  assert.fail('gap '+(i+1)+' launch '+(launch.x-source.x-source.w)+' orb '+orb?.cooldown);
}
test('Midnight Spires allows a standing start on every ledge',()=>{
  game.loadLevel(3);
  const delays=[78,78,100,76,99,82,100,78,99,82];
  delays.forEach((delay,i)=>{
    const p=game.level.platforms[i];
    t.place(p.x+65,p.y-15);
    press('ArrowRight');iceJump(i,delay);
    release('ArrowRight');
    t.advance(10);
    assert(snap().player.vx>150);
    press('ArrowLeft');
    t.advance(46);
    const stopped=snap().player;
    assert(stopped.grounded && Math.abs(stopped.vx)<4);
    assert(stopped.x<=game.level.platforms[i+1].x+65);
    if(i===9){
      release('ArrowLeft');press('ArrowRight');t.advance(60);
      assert.equal(snap().state,'won');
    }
  });
  t.frame();
});
test('Short ice ledges cannot rebuild running speed from rest',()=>{
  game.loadLevel(4);
  for(const p of game.level.platforms.filter(p=>p.w<40)){
    t.place(p.x-9,p.y-15);
    press('ArrowRight');
    t.advance(100);
    assert(snap().player.x>p.x+p.w);
    assert(snap().player.vx<130);
  }
});
test('Impossible Summit chains four jumps from each checkpoint',()=>{
  game.loadLevel(4);
  const delays=[76,83,104,74,82,104,99,81,83,99,83,81];
  game.level.checkpoints.forEach((c,index)=>{
    game.start();t.setCheckpoint(index);press('KeyR');t.advance(48);
    press('ArrowRight');
    for(let i=index*4;i<index*4+4;i++)iceJump(i,delays[i]);
    t.advance(60);
    if(index===2)assert.equal(snap().state,'won');
    else assert.equal(snap().checkpoint,index+1);
  });
});
function runToPad(){
  for(let f=0;f<240;f++){
    if(snap().player.turnTicks)return;
    t.advance(1);
  }
  assert.fail('Missed the next wall pad');
}
test('Switchback Glacier requires a quick reversal and an orb refill',()=>{
  game.loadLevel(5);
  for(const wait of [8,16]){
    game.start();press('KeyW');press('KeyD');runToPad();
    t.advance(wait);release('KeyD');press('KeyA');t.advance(1);
    if(wait===8)assert.equal(snap().player.vx,-168);
    else assert(Math.abs(snap().player.vx)<112);
    t.advance(79-wait);press('ShiftLeft');release('ShiftLeft');
    t.advance(120);
    assert(snap().player.y>139);
  }
});
test('Eight consecutive reversals and double dashes clear level six',()=>{
  for(let checkpoint=0;checkpoint<4;checkpoint++){
    game.loadLevel(5);game.start();
    if(checkpoint){t.setCheckpoint(checkpoint);press('KeyR');t.advance(48)}
    press('KeyW');press('KeyD');
    for(let i=checkpoint*2;i<8;i++){
      runToPad();
      t.advance(8);
      release(i%2?'KeyA':'KeyD');
      press(i%2?'KeyD':'KeyA');
      t.advance(72);
      press('ShiftLeft');release('ShiftLeft');
      t.advance(60);
      assert(game.level.crystals[i].cooldown>0);
      press('ShiftLeft');release('ShiftLeft');
      t.frame();
    }
    t.advance(230);
    assert.equal(snap().state,'won');
    assert.equal(snap().deaths,checkpoint?1:0);
  }
});
test('Skyhook Pass clears all six airborne turns and the chimney',()=>{
// H, V and D indicate horizontal, vertical and diagonal dashes away from the pad.
const samples=[];
const advance=t.advance;
t.advance=n=>{
  for(let tick=0;tick<n;tick++){
    advance(1);
    const p=snap().player;
    samples.push([Math.round(p.x),Math.round(p.y),p.facing,p.grounded?1:0,p.dashTime>0?1:0]);
  }
};
const moves=[['H',55,'D',32],['V',58,'D',48],['D',85,'V',42],['D',50,'D',70],['H',74,'V',28],['V',76,'H',38]];
game.loadLevel(6);game.start();
function aim(dir,type){
  if(type==='V')release(dir);
  if(type!=='H')press('KeyW');
  press('KeyX');release('KeyX');release('KeyW');press(dir);
}
for(let i=0;i<6;i++){
 const [a,f,b,d]=moves[i],route=game.level.platforms;
 const source=route[2*i],target=route[2*i+2];
 const dir=i%2?'KeyA':'KeyD',back=i%2?'KeyD':'KeyA';
 press(dir);
 for(let n=0;n<230;n++){
  const p=snap().player;
  if(source.spring?p.spring:i%2?p.x<=source.x-9:p.x>=source.x+source.w-1)break;
  t.advance(1);
 }
 if(!source.spring){press('Space');t.advance(38);aim(dir,'D')}
 for(let n=0;n<140&&!snap().player.turnTicks;n++)t.advance(1);
 const hit=snap().player;
 assert(hit.turnTicks && !hit.grounded);
 release('Space');t.advance(6);release(dir);press(back);
 t.advance(f-6);aim(back,a);t.advance(d);
 assert(game.level.crystals[i].cooldown>0);
 aim(back,b);
 for(let n=0;n<150&&!snap().player.grounded&&!snap().player.dead;n++)t.advance(1);
 let p=snap().player;
 assert.equal(p.y+15,target.y);t.frame();
}
let last=-30,crest=false;
for(let n=0;n<1200&&snap().state==='playing';n++){
 const p=snap().player;
 if(!crest&&p.y<game.level.platforms.at(-1).y+18){
  crest=true;release('KeyA');press('KeyD');aim('KeyD','D');
 }
 const right=crest||p.wall===-1||(!p.wall&&p.vx>=0);
 release(right?'KeyA':'KeyD');press(right?'KeyD':'KeyA');
 if(!crest&&p.wall&&n-last>15){release('Space');press('Space');last=n}
 t.advance(1);
}
assert.equal(snap().state,'won');
assert.equal(snap().deaths,0);
assert.equal(snap().berries,5);
t.advance=advance;
const frames=samples.filter((_,i)=>i%3===0);
const recording='// Skyhook Pass at 40 Hz. Regenerate with node test.cjs --record\nconst skyhookReplay='+JSON.stringify(frames)+';\n';
const file=__dirname+'/skyhook-replay.js';
if(process.argv.includes('--record'))fs.writeFileSync(file,recording);
assert(fs.readFileSync(file,'utf8').replaceAll('\r','')===recording,'Ghost is out of date');
});
test('B previews the verified route and restores the current climb',()=>{
  vm.runInContext(fs.readFileSync(__dirname+'/skyhook-replay.js','utf8'),context);
  game.loadLevel(6);game.start();t.advance(20);
  const before=snap();
  press('KeyB');context.frame(16);press('Space');release('Space');
  context.frame(32);press('KeyB');
  assert.deepEqual(snap(),before);
  press('KeyB');
  for(let i=1;i<=340&&element('preview').textContent.includes('Return');i++)context.frame(32+i*80);
  assert.equal(element('preview').textContent,'B · Preview');
  assert.deepEqual(snap(),before);
});
console.log(`\n${checks.length} checks passed.`);
