import * as T from 'three';
import {HEROES,LANES,BASES,createMatch,tick,attack,attackStatus,attackTarget,ability,buy} from './arena.js';
import {createHeroVisual,loadHeroModels} from './heroes.js';
const $=id=>document.getElementById(id);
const renderer=new T.WebGLRenderer({canvas:$('world'),antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.3;
const scene=new T.Scene();scene.background=new T.Color(0x142d35);scene.fog=new T.FogExp2(0x243f42,.0028);
const camera=new T.OrthographicCamera(-45,45,30,-30,.1,360);
scene.add(new T.HemisphereLight(0xbbe9dc,0x344b3e,2.3));const sun=new T.DirectionalLight(0xffe9bf,3);sun.position.set(-35,75,20);scene.add(sun);
const mat=(color,metalness=0,roughness=.7,emissive=0)=>new T.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity:emissive?0.4:0});
const mats={grass:mat(0x335c43),lane:mat(0x939b75),trimgold:mat(0xcda968,.55,.34),stone:mat(0x76918a,.05,.8),rock:mat(0x626f70),dark:mat(0x283f43),water:mat(0x377988,.4,.27,0x184c56),tree:mat(0x2b7055),tree2:mat(0x507f51),trunk:mat(0x695d45),blue:mat(0x74e3c2,.22,.38,0x3b9d84),red:mat(0xf88c79,.22,.38,0x9d3930),white:mat(0xf0dfc5,.1,.55),shadow:new T.MeshBasicMaterial({color:0x0b2727,transparent:true,opacity:.3,depthWrite:false})};
const geos={box:new T.BoxGeometry(1,1,1),sphere:new T.SphereGeometry(1,14,9),cyl:new T.CylinderGeometry(1,1,1,12),cone:new T.ConeGeometry(1,1,9),crystal:new T.OctahedronGeometry(1),disc:new T.CircleGeometry(1,28)};
function mesh(g,geo,m,x,y,z,sx=1,sy=sx,sz=sx){let o=new T.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);g.add(o);return o}
function box(g,m,x,y,z,sx,sy,sz){return mesh(g,geos.box,m,x,y,z,sx,sy,sz)}
function cyl(g,m,x,y,z,sx,sy,sun=sx){return mesh(g,geos.cyl,m,x,y,z,sx,sy,sun)}
function cap(g,m,x,y,z,sx,sy,sz){return mesh(g,geos.sphere,m,x,y,z,sx,sy,sz)}
function disc(g,m,x,y,z,s){let o=mesh(g,geos.disc,m,x,y,z,s,s,s);o.rotation.x=-Math.PI/2;return o;}
const world=new T.Group();scene.add(world);box(world,mats.dark,0,-1.5,0,250,1,250);box(world,mats.grass,0,-.7,0,163,1,163);
function strip(a,b,width,m,y){const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,l=Math.hypot(b[0]-a[0],b[1]-a[1]);let k=box(world,m,x,y,z,width,.13,l);k.rotation.y=Math.atan2(b[0]-a[0],b[1]-a[1]);}
for(const lane of LANES)for(let i=0;i<lane.length-1;i++){strip(lane[i],lane[i+1],11,mats.dark,-.11);strip(lane[i],lane[i+1],9.6,mats.lane,-.015);let a=lane[i],b=lane[i+1];const count=Math.floor(Math.hypot(b[0]-a[0],b[1]-a[1])/5);for(let k=1;k<count;k++){let f=k/count;{const X=a[0]+f*(b[0]-a[0]),Z=a[1]+f*(b[1]-a[1]);disc(world,mats.stone,X,.12,Z,.42);const angle=Math.atan2(b[0]-a[0],b[1]-a[1]);for(const side of [-1,1]){let tile=box(world,mats.stone,X+Math.cos(angle)*side*4.4,.13,Z-Math.sin(angle)*side*4.4,.3,.09,1.3);tile.rotation.y=angle;}}}}
strip([-77,77],[77,-77],8.7,mats.water,-.04);strip([-8,-8],[8,8],10,mats.lane,.18);
for(let i=0;i<8;i++){box(world,mats.stone,-8+i*2.25,.38,-8+i*2.25,10,.16,1.5).rotation.y=Math.PI/4;}
function base(b,t){const m=t?mats.red:mats.blue;cyl(world,mats.dark,b.x,.18,b.z,11,.5);cyl(world,mats.stone,b.x,.5,b.z,9.7,.4);cyl(world,mats.trimgold,b.x,.8,b.z,7,.17);cyl(world,m,b.x,.85,b.z,5,.12);for(let i=0;i<8;i++){const a=i*Math.PI/4,x=b.x+Math.cos(a)*8.4,z=b.z+Math.sin(a)*8.4;cyl(world,mats.stone,x,1.3,z,.6,2);mesh(world,geos.crystal,m,x,2.65,z,.6,1.0,.6);}}
BASES.forEach(base);
function segdist(x,z,a,b){let t=Math.max(0,Math.min(1,((x-a[0])*(b[0]-a[0])+(z-a[1])*(b[1]-a[1]))/((b[0]-a[0])**2+(b[1]-a[1])**2)));return Math.hypot(x-a[0]-t*(b[0]-a[0]),z-a[1]-t*(b[1]-a[1]));}
let seed=481;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
for(let n=0;n<260;n++){let x=(rand()-.5)*151,z=(rand()-.5)*151;if(LANES.some(l=>l.slice(1).some((b,i)=>segdist(x,z,l[i],b)<8))||Math.abs(x+z)<8||BASES.some(b=>Math.hypot(x-b.x,z-b.z)<15))continue;
 let h=2+rand()*3;disc(world,mats.shadow,x,.14,z,2.8);cyl(world,mats.trunk,x,h*.44,z,.38,h*.9);for(let j=0;j<3;j++){let r=2.1-j*.47;mesh(world,geos.cone,j===1?mats.tree2:mats.tree,x,h*.7+j*1.16,z,r,2.9,r);}if(rand()<.24)mesh(world,geos.crystal,mats.rock,x+2,.75,z-1,1.4,.85,1.25);}
for(let i=0;i<80;i++){let x=(rand()-.5)*232,z=(rand()-.5)*232;if(Math.abs(x)<83&&Math.abs(z)<83)continue; let r=2+rand()*4;mesh(world,geos.crystal,mats.rock,x,0,z,r,1.2+rand()*2,r*.7);if(rand()<.6){mesh(world,geos.cone,mats.tree,x,1.8,z,r*.6,3.5,r*.6);}}
for(let i=-76;i<76;i+=9){let x=i;for(const z of [-79,79]){box(world,mats.stone,x,1,z,8,2.3,2);cyl(world,mats.dark,x,2.6,z,.9,1.1);}}for(let z=-72;z<72;z+=9)for(const x of [-79,79])box(world,mats.stone,x,1,z,2,2.3,8);
const heroModels = loadHeroModels();
const attackRange = new T.Mesh(new T.RingGeometry(.97, 1, 56), new T.MeshBasicMaterial({
  color: 0xf8e6a4, transparent: true, opacity: .6, depthWrite: false, side: T.DoubleSide,
}));
attackRange.rotation.x = -Math.PI / 2;
attackRange.visible = false;
scene.add(attackRange);
const lanternGlow = mat(0x95f5d5, .15, .25, 0x43bda2);
for (const lane of LANES) {
  for (const index of [1, 4]) {
    const [x, z] = lane[index];
    const [nextX, nextZ] = lane[index + 1];
    const heading = Math.atan2(nextX - x, nextZ - z);
    for (const side of [-1, 1]) {
      const offset = side * 6.1;
      const lx = x + Math.cos(heading) * offset;
      const lz = z - Math.sin(heading) * offset;
      cyl(world, mats.dark, lx, .24, lz, .72, .5);
      cyl(world, mats.stone, lx, 1, lz, .29, 1.35);
      mesh(world, geos.crystal, lanternGlow, lx, 2, lz, .47, .66, .47);
      cyl(world, mats.trimgold, lx, 2.66, lz, .37, .15);
    }
  }
}
const dynamic=new T.Group();scene.add(dynamic);const meshes=new Map(),heroMats=HEROES.map(h=>mat(h.color,.3,.42));
const shieldGeometry = new T.RingGeometry(1.85, 2.06, 40);
const shieldMaterial = new T.MeshBasicMaterial({color:0x90eaff,transparent:true,opacity:.85,side:T.DoubleSide});
const hpGood=new T.MeshBasicMaterial({color:0x8afaca}),hpBad=new T.MeshBasicMaterial({color:0xff8c79}),hpBg=new T.MeshBasicMaterial({color:0x1d2425});
function makeUnit(a){const g=new T.Group(),m=a.team?mats.red:mats.blue;dynamic.add(g);let height;
 if(a.type==='core'){cyl(g,mats.dark,0,.6,0,4.8,1.2);cyl(g,mats.trimgold,0,1.6,0,4,1);mesh(g,geos.crystal,m,0,4.5,0,2.7,3.8,2.7);for(let i=0;i<4;i++)cyl(g,mats.stone,3.7*Math.sin(i*Math.PI/2),1.8,3.7*Math.cos(i*Math.PI/2),.4,3.4);height=9;}
 else if(a.type==='tower'){cyl(g,mats.stone,0,1,0,2.3,2);cyl(g,mats.dark,0,2.6,0,1.4,2.7);cyl(g,mats.trimgold,0,3.9,0,1.9,.45);mesh(g,geos.crystal,m,0,5.2,0,.95,1.5,.95);height=7;}
 else if(a.type==='minion'){disc(g,mats.shadow,0,.17,0,.95);let body=cyl(g,m,0,.9,0,.58,1.1);cap(g,mats.white,0,1.75,0,.47,.51,.42);mesh(g,geos.cone,m,0,2.05,0,.6,.78,.6);box(g,mats.dark,.6,.75,.1,.18,1,.2);height=2.8;g.userData.body=body;}
 else {let skin=heroMats[HEROES.indexOf(a.hero)]??m;disc(g,a.player?mats.trimgold:m,0,.18,0,a.player?1.92:1.57);disc(g,mats.shadow,0,.19,0,1.26);let body=new T.Group();g.add(body);box(body,mats.dark,-.4,.53,0,.55,1,.58);box(body,mats.dark,.4,.53,0,.55,1,.58);cap(body,skin,0,1.62,0,.77,.97,.48);cyl(body,mats.trimgold,0,1.05,0,.79,.18);cap(body,mats.white,0,2.84,0,.52,.57,.49);cap(body,mats.dark,0,3.2,-.09,.56,.32,.55);cap(body,skin,-.89,1.9,0,.46,.4,.43);cap(body,skin,.89,1.9,0,.46,.4,.43);box(body,skin,-1.02,1.28,.05,.5,.9,.52);box(body,skin,1.02,1.28,.05,.5,.9,.52);
 if(a.hero.kind==='mage'||a.hero.kind==='support'){cyl(body,mats.trimgold,1.27,1.7,.12,.09,3);mesh(body,geos.crystal,skin,1.27,3.35,.12,.42,.65,.42);}
 else if(a.hero.kind==='ranger'){let o=mesh(body,geos.box,mats.trimgold,1.4,1.6,.08,.17,1.65,.2);o.rotation.z=-.25;}
 else {let p=box(body,mats.trimgold,1.3,1.6,.32,.23,1.9,.2);p.rotation.z=-.36;box(body,m,-1.18,1.35,.55,.38,1.37,.75);}
 const cape=mesh(body,geos.box,skin,0,1.5,-.43,1.4,1.6,.23);cape.rotation.x=-.18;g.userData.body=body;height=4.15;
 const shield=new T.Mesh(shieldGeometry,shieldMaterial);shield.rotation.x=-Math.PI/2;shield.position.y=.27;shield.visible=false;g.add(shield);g.userData.shield=shield;}
 const h=new T.Group();g.add(h);h.position.y=height;box(h,hpBg,0,0,0,a.type==="hero"?2.8:2.5,.25,.07);const fill=box(h,a.team?hpBad:hpGood,0,0,.06,a.type==="hero"?2.65:2.35,.17,.08);g.userData.bar=fill;g.userData.barWidth=fill.scale.x;g.userData.health=h;return g;
}
let game=createMatch(0),chosen=0,playing=false,clock=new T.Clock(),toastAt=0,timer=0,lastPlayerX=0,lastPlayerZ=0,keys=new Set();
function reset(){clearControls();for(const k of meshes.values())dynamic.remove(k);meshes.clear();game=createMatch(chosen);game.autoAttack=false;lastPlayerX=game.player.x;lastPlayerZ=game.player.z;toastAt=0;timer=0;keys.clear();}
function select(i){chosen=i;document.querySelectorAll('#hero-list button').forEach((n,k)=>n.classList.toggle('selected',k===i));if(!playing)reset();}
function addHeroButtons(){HEROES.forEach((h,i)=>{let b=document.createElement('button');b.innerHTML='<span class="sigil">'+['◈','✧','❋','▲','✦'][i]+'</span><b>'+h.name+'</b><small>'+h.role+'</small>';b.style.setProperty('--hero','#'+h.color.toString(16).padStart(6,'0'));b.onclick=()=>select(i);$('hero-list').append(b);});select(0);}
function start(){reset();playing=true;$('menu').hidden=true;$('result').hidden=true;$('hud').hidden=false;$('player-name').textContent=game.player.name;document.querySelectorAll('.skill').forEach((b,i)=>b.querySelector('small').textContent=game.player.hero.skills[i]);$('game').focus({preventScroll:true});}
function menu(){playing=false;reset();$('menu').hidden=false;$('hud').hidden=true;$('result').hidden=true;}
$('start').onclick=start;$('again').onclick=start;$('back').onclick=menu;$('leave').onclick=menu;
$('shop').onclick=()=>{if(!buy(game))game.events.push("Earn 180 gold to upgrade");};
const attackButton = $('attack');
let attackPointer = null;

function clearControls() {
  keys.clear();
  attackPointer = null;
  game.autoAttack = false;
  pointer = null;
  joy = { x: 0, z: 0 };
  $('stick').style.transform = '';
}

function syncAttackInput() {
  game.autoAttack = attackPointer !== null || keys.has(' ');
}

function tryAttack() {
  if (!playing || attack(game)) return;
  const status = attackStatus(game);
  if (status === 'approach') game.events.push('Hold Attack to close the gap');
  if (status === 'out-of-range') game.events.push('Move closer to an enemy');
}

attackButton.addEventListener('pointerdown', event => {
  if (!playing || event.button !== 0 || attackPointer !== null) return;
  event.preventDefault();
  attackPointer = event.pointerId;
  attackButton.setPointerCapture(event.pointerId);
  syncAttackInput();
  tryAttack();
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  attackButton.addEventListener(type, event => {
    if (attackPointer !== event.pointerId) return;
    attackPointer = null;
    syncAttackInput();
  });
}
attackButton.addEventListener('click', event => {
  if (event.detail === 0 && !game.autoAttack) tryAttack();
});
document.querySelectorAll('.skill').forEach(b=>b.onclick=()=>{if(!ability(game,+b.dataset.skill)&&game.player.cd[+b.dataset.skill]===0)game.events.push("Move closer to a target");});
const joystick=$('joystick');let pointer=null,joy={x:0,z:0};function joystep(e){let r=joystick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,z=e.clientY-r.top-r.height/2,len=Math.hypot(x,z),radius=r.width*.32,f=Math.min(1,radius/Math.max(.001,len));x*=f;z*=f;joy={x:x/radius,z:z/radius};$('stick').style.transform='translate('+x+'px,'+z+'px)';}
joystick.onpointerdown=e=>{if(pointer!==null)return;e.preventDefault();pointer=e.pointerId;joystick.setPointerCapture(pointer);joystep(e)};joystick.onpointermove=e=>{if(pointer===e.pointerId)joystep(e)};function joystickEnd(e){if(pointer!==e.pointerId)return;pointer=null;joy={x:0,z:0};$('stick').style.transform='';}joystick.onpointerup=joystickEnd;joystick.onpointercancel=joystickEnd;joystick.onlostpointercapture=joystickEnd;
addEventListener('keydown', event => {
  const control = event.target instanceof Element ? event.target : null;
  if (!playing || control?.closest('input, textarea, select, [contenteditable=true]')) return;
  const key = event.key.toLowerCase();
  if (key === ' ' && control?.closest('button:focus-visible') && control !== attackButton && !control.closest('[hidden]')) return;
  keys.add(key);
  if (key === ' ') {
    event.preventDefault();
    syncAttackInput();
    if (!event.repeat) tryAttack();
  }
  if (['1', '2', '3'].includes(key) && !event.repeat) ability(game, Number(key) - 1);
});
addEventListener('keyup', event => {
  keys.delete(event.key.toLowerCase());
  if (event.key === ' ') syncAttackInput();
});
addEventListener('blur', clearControls);
document.addEventListener('visibilitychange', () => { if (document.hidden) clearControls(); });
addHeroButtons();
$('start').disabled = false;
function resize(){const arena=$('game');let w=Math.max(1,arena.clientWidth),h=Math.max(1,arena.clientHeight),ratio=w/h,span=ratio<1?28:20;camera.left=-span*ratio;camera.right=span*ratio;camera.top=span;camera.bottom=-span;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}addEventListener('resize',resize);new ResizeObserver(resize).observe($('game'));resize();
const effects=new T.Group();scene.add(effects);let effectMeshes=[];
function renderEffects(){for(const o of effectMeshes){effects.remove(o);o.geometry?.dispose();o.material?.dispose()}effectMeshes=[];for(const e of game.effects.slice(-75)){let opacity=e.ttl/e.max;let o;if(e.kind==='strike'){let g=new T.BufferGeometry().setFromPoints([new T.Vector3(e.x,1.8,e.z),new T.Vector3((e.x+e.tx)/2,3.2,(e.z+e.tz)/2),new T.Vector3(e.tx,1.4,e.tz)]);o=new T.Line(g,new T.LineBasicMaterial({color:e.color,transparent:true,opacity}));}
else{let r=e.kind==='ring'?e.r*(1-opacity*.5):1.2*(2-opacity);o=new T.Mesh(new T.RingGeometry(r*.83,r,32),new T.MeshBasicMaterial({color:e.color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide}));o.rotation.x=-Math.PI/2;o.position.set(e.x,.27,e.z)}effects.add(o);effectMeshes.push(o);}}
function sync(dt) {
  const units = [...game.heroes, ...game.minions, ...game.towers, ...game.cores];
  const ids = new Set(units.map(unit => unit.id));
  for (const [id, object] of meshes) {
    if (!ids.has(id)) {
      dynamic.remove(object);
      meshes.delete(id);
    }
  }
  for (const unit of units) {
    let object = meshes.get(unit.id);
    if (!object) {
      object = makeUnit(unit);
      meshes.set(unit.id, object);
    }
    if (unit.type === 'hero' && !object.userData.visual) {
      const visual = createHeroVisual(heroModels, unit);
      if (visual) {
        object.userData.visual = visual;
        object.userData.body.visible = false;
        object.add(visual.root);
      }
    }
    object.visible = object.userData.visual?.update(dt) ?? !unit.dead;
    const onBase = unit.type !== 'core' &&
      BASES.some(base => Math.hypot(unit.x - base.x, unit.z - base.z) < 9.7);
    object.position.set(unit.x, onBase ? .96 : .22, unit.z);
    object.rotation.y = unit.dir;
    const health = object.userData.health;
    health.visible = !unit.dead;
    if (object.userData.shield) object.userData.shield.visible = !unit.dead && unit.shield > 0;
    health.quaternion.copy(camera.quaternion);
    health.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -unit.dir));
    const fraction = Math.max(0, unit.hp / unit.maxHp);
    const bar = object.userData.bar;
    bar.scale.x = object.userData.barWidth * fraction;
    bar.position.x = -(1 - fraction) * object.userData.barWidth / 2;
    if (unit.type === 'hero' && !object.userData.visual) {
      object.userData.body.position.y = .04 * Math.sin(game.time * 7 + unit.id);
    }
  }
  const player = game.player;
  attackRange.visible = playing && !player.dead && game.autoAttack;
  if (attackRange.visible) {
    const onBase = BASES.some(base => Math.hypot(player.x - base.x, player.z - base.z) < 10);
    attackRange.position.set(player.x, onBase ? 1.04 : .46, player.z);
    attackRange.scale.setScalar(player.range);
    attackRange.material.color.setHex(attackTarget(game) ? 0xf9df8e : 0xb3c2ba);
  }
  renderEffects();
}
const mm=$('minimap').getContext('2d');function map(){let s=136;mm.clearRect(0,0,s,s);mm.fillStyle='#153e3a';mm.fillRect(0,0,s,s);let pos=n=>(n+80)/160*s;mm.strokeStyle='#6f9b83';mm.lineWidth=2;for(const l of LANES){mm.beginPath();l.forEach((p,i)=>i?mm.lineTo(pos(p[0]),pos(p[1])):mm.moveTo(pos(p[0]),pos(p[1])));mm.stroke();}for(const a of [...game.towers,...game.cores,...game.heroes]){if(a.dead)continue;mm.fillStyle=a.team?'#f68b78':'#79dfbe';const r=a.type==='hero'?2.4:a.type==='core'?5:3;mm.beginPath();mm.arc(pos(a.x),pos(a.z),r,0,Math.PI*2);mm.fill();if(a.player){mm.strokeStyle='#fff';mm.lineWidth=1;mm.stroke();}}}
const attackLabel = {
  ready: 'In range', recovering: 'Recovering', approach: 'Hold to close',
  'out-of-range': 'No target nearby', unavailable: 'Unavailable',
};

function hud(){let p=game.player;
 const status=attackStatus(game);
 attackButton.dataset.attackState=status;
 attackButton.disabled=status==='unavailable';
 $('attack-status').textContent=attackLabel[status];$('blue').textContent=game.kills[0];$('red').textContent=game.kills[1];let t=Math.floor(game.time);$('clock').textContent=String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');$('level').textContent='Lv '+p.level;$('hpbar').style.width=(p.hp/p.maxHp*100)+'%';$('hptext').textContent=p.dead?'Respawn '+Math.ceil(p.respawn)+'s':Math.floor(p.hp)+' / '+p.maxHp;$('gold').textContent=p.gold;document.querySelectorAll('.skill').forEach((b,i)=>{b.querySelector('em').textContent=p.cd[i]>0?Math.ceil(p.cd[i]):''});if(game.events.length){$('toast').textContent=game.events.at(-1);toastAt=game.time+2.7;game.events.length=0;}if(game.time>toastAt)$('toast').textContent='';map();}
function frame(){requestAnimationFrame(frame);let dt=Math.min(.06,clock.getDelta());if(playing){let x=joy.x+(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0),z=joy.z+(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0);game.move={x,z};tick(game,dt);let p=game.player,last=.13;lastPlayerX+=(p.x-lastPlayerX)*last;lastPlayerZ+=(p.z-lastPlayerZ)*last;camera.position.set(lastPlayerX,72,lastPlayerZ+49);camera.lookAt(lastPlayerX,0,lastPlayerZ);timer+=dt;if(timer>.10){hud();timer=0;}if(game.winner!==null){playing=false;$('outcome').textContent=game.winner===0?'Victory':'Defeat';$('stats').textContent='Jade '+game.kills[0]+' • Crimson '+game.kills[1]+' · '+$('clock').textContent;$('result').hidden=false;}}
else if(!$('menu').hidden){let t=performance.now()*.0001;camera.position.set(Math.sin(t)*62,105,Math.cos(t)*62);camera.lookAt(0,0,0);}sync(dt);renderer.render(scene,camera);}
frame();
