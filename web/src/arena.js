export const HEROES = [
 {name:"Aster",role:"Vanguard",color:0x72e0b0,hp:880,damage:74,speed:11,range:6,skills:["Gale step","Jade guard","Skybreak"],kind:"tank"},
 {name:"Lumen",role:"Arcanist",color:0xc3a7ff,hp:615,damage:54,speed:10.5,range:12,skills:["Star bolt","Moon bloom","Astral rain"],kind:"mage"},
 {name:"Sable",role:"Ranger",color:0xffcf89,hp:660,damage:66,speed:12,range:14,skills:["Silk shot","Twin dash","Aurora volley"],kind:"ranger"},
 {name:"Ember",role:"Duelist",color:0xff8079,hp:715,damage:80,speed:13,range:5.5,skills:["Flame lunge","Kindle","Phoenix ring"],kind:"duelist"},
 {name:"Mira",role:"Guardian",color:0x79d2ff,hp:745,damage:50,speed:10.8,range:8,skills:["Tide orb","Healing wave","Crystal refuge"],kind:"support"}
];
export const BASES=[{x:-67,z:-67},{x:67,z:67}];
export const LANES=[
 [[-67,-67],[-62,-11],[-56,36],[-35,61],[11,66],[67,67]],
 [[-67,-67],[-40,-40],[-12,-12],[12,12],[40,40],[67,67]],
 [[-67,-67],[-10,-62],[36,-56],[61,-35],[66,11],[67,67]]
];
const clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const ATTACK_ASSIST_DISTANCE = 8;
const structureRadius = { tower: 2.3, core: 4.8 };
const attackDistance = (a,b) => Math.max(0, dist(a,b) - (a.player ? structureRadius[b.type] ?? 0 : 0));
const toward=(a,b,d)=>{const x=b.x-a.x,z=b.z-a.z,r=Math.hypot(x,z);if(r>.01){a.x+=x/r*Math.min(d,r);a.z+=z/r*Math.min(d,r);a.dir=Math.atan2(x,z)}};
export function createMatch(choice=0) {
 let id=0;
 const unit=(props)=>({id:++id,hp:props.maxHp,dead:false,attackCd:0,dir:0,...props});
 const heroes=[];
 for(let team=0;team<2;team++)for(let i=0;i<5;i++){
 const h=HEROES[team===0?(choice+i)%5:i];const player=team===0&&i===0;
 heroes.push(unit({type:"hero",team,hero:h,player,name:h.name,maxHp:h.hp,damage:h.damage,range:h.range,speed:h.speed,x:BASES[team].x+(i-2)*3,z:BASES[team].z+(2-i)*3,lane:[1,0,0,2,2][i],pathIndex:0,level:1,xp:0,gold:0,shield:0,respawn:0,cd:[0,0,0]}));
 }
 const towers=[];
 for(let team=0;team<2;team++)for(let lane=0;lane<3;lane++){
 const coords=LANES[lane];for(const pos of team===0?[1,2]:[4,3]){
 let [x,z]=coords[pos]; x+=(lane===1?-3:2); z+=(lane===1?3:-2);
 towers.push(unit({type:"tower",team,lane,x,z,maxHp:1300,range:13,damage:95}));
 }}
 const cores=BASES.map((b,team)=>unit({type:"core",team,...b,maxHp:2700,range:12,damage:76}));
 const g={heroes,towers,cores,minions:[],effects:[],time:0,nextWave:0,winner:null,kills:[0,0],player:heroes[0],events:[],move:{x:0,z:0},nextId:()=>++id};
 return g;
}
function enemies(g,a){return [...g.heroes,...g.minions,...g.towers,...g.cores].filter(b=>!b.dead&&b.team!==a.team)}
function target(g,a,range=Infinity){return enemies(g,a).filter(x=>dist(a,x)<=range).sort((x,y)=>dist(a,x)-dist(a,y))[0]}
export function attackTarget(game, attacker = game.player, extraRange = 0) {
  let nearest;
  let nearestDistance = Infinity;
  for (const enemy of enemies(game, attacker)) {
    const distance = attackDistance(attacker, enemy);
    if (distance <= attacker.range + extraRange && distance < nearestDistance) {
      nearest = enemy;
      nearestDistance = distance;
    }
  }
  return nearest;
}

export function attackStatus(game) {
  const player = game.player;
  if (player.dead || game.winner !== null) return 'unavailable';
  if (player.attackCd > 0) return 'recovering';
  if (attackTarget(game)) return 'ready';
  return attackTarget(game, player, ATTACK_ASSIST_DISTANCE) ? 'approach' : 'out-of-range';
}

function gain(g,a,n){if(a.type!=="hero")return;a.gold+=n;a.xp+=Math.round(n*.8);while(a.xp>=a.level*90&&a.level<12){a.xp-=a.level*90;a.level++;a.maxHp+=55;a.hp=Math.min(a.maxHp,a.hp+105);a.damage+=6;if(a.player)g.events.push("Level "+a.level);}}
function hurt(g,a,b,n){if(!b||b.dead||a.team===b.team||g.winner!==null)return; if(b.type==="core"&&g.towers.some(t=>!t.dead&&t.team===b.team))n*=.22;
 let v=n;const sh=Math.min(v,b.shield||0);b.shield=(b.shield||0)-sh;v-=sh;b.hp=Math.max(0,b.hp-v);
 g.effects.push({x:b.x,z:b.z,ttl:.35,max:.35,color:a.team?0xff755d:0x65eac0,kind:"hit"});
 if(b.hp===0){b.dead=true;if(b.type==="hero"){b.respawn=5+Math.min(5,b.level*.4);g.kills[a.team]++;gain(g,a,120);if(b.player)g.events.push("Defeated • respawning");else if(a.player)g.events.push("Hero defeated +120");}
 else {gain(g,a,b.type==="tower"?125:26);if(b.type==="tower")g.events.push((b.team?"Enemy":"Allied")+" tower fell");if(b.type==="core"){g.winner=a.team;g.events.push(a.team?"Defeat":"Victory");}}}
}
export function attack(g,a=g.player){if(a.dead||a.attackCd>0||g.winner!==null)return false;const b=attackTarget(g,a);if(!b)return false;a.attackCd=a.type==="tower"?1.15:a.type==="minion"?1.1:.65;a.dir=Math.atan2(b.x-a.x,b.z-a.z);a.attackCount=(a.attackCount??0)+1;hurt(g,a,b,a.damage);g.effects.push({x:a.x,z:a.z,tx:b.x,tz:b.z,ttl:.22,max:.22,color:a.team?0xff9079:0x9affe2,kind:"strike"});return true}
export function ability(g,i,a=g.player){if(!Number.isInteger(i)||i<0||i>2||a.dead||a.cd[i]>0||g.winner!==null)return false;
 let k=a.hero.kind,b=target(g,a,i===0?19:13);
 if(i===0&&!b)return false;
 a.skillCount=(a.skillCount??0)+1;
 if(i===0){if(k==="tank"||k==="duelist"){toward(a,b,8);hurt(g,a,b,a.damage*1.7);}else hurt(g,a,b,a.damage*1.75);a.cd[0]=4.2;g.effects.push({x:a.x,z:a.z,tx:b.x,tz:b.z,ttl:.4,max:.4,kind:"strike",color:a.hero.color});}
 if(i===1){if(k==="support"){for(const h of g.heroes.filter(h=>h.team===a.team&&!h.dead&&dist(a,h)<17))h.hp=Math.min(h.maxHp,h.hp+170);}else if(k==="ranger"){a.x=clamp(a.x+Math.sin(a.dir)*9,-75,75);a.z=clamp(a.z+Math.cos(a.dir)*9,-75,75);a.shield=90;}else if(k==="tank"){a.shield=240;}else {for(const x of enemies(g,a).filter(x=>dist(a,x)<10))hurt(g,a,x,a.damage*1.15);a.shield=75;}a.cd[1]=8;g.effects.push({x:a.x,z:a.z,ttl:.65,max:.65,kind:"ring",color:a.hero.color,r:12});}
 if(i===2){if(k==="support"){for(const h of g.heroes.filter(h=>h.team===a.team&&!h.dead&&dist(a,h)<20)){h.shield=220;h.hp=Math.min(h.maxHp,h.hp+120)}}for(const x of enemies(g,a).filter(x=>dist(a,x)<17))hurt(g,a,x,a.damage*2.4+80);a.cd[2]=20;g.effects.push({x:a.x,z:a.z,ttl:.9,max:.9,kind:"ring",color:a.hero.color,r:18});}return true;
}
function wave(g){for(let team=0;team<2;team++)for(let lane=0;lane<3;lane++)for(let j=0;j<3;j++){let b=BASES[team];g.minions.push({id:g.nextId(),type:"minion",team,maxHp:155,hp:155,dead:false,lane,x:b.x+(j-1)*2,z:b.z-(j-1)*2,pathIndex:0,speed:8.8,range:4.7,damage:28,attackCd:j*.1,dir:0});}}
function pathPoint(a){let p=LANES[a.lane];const n=a.team?Math.max(0,p.length-1-a.pathIndex):Math.min(p.length-1,a.pathIndex);return {x:p[n][0],z:p[n][1]}}
function advance(a,dt){let p=pathPoint(a);if(dist(a,p)<3&&a.pathIndex<LANES[a.lane].length-1){a.pathIndex++;p=pathPoint(a)}toward(a,p,a.speed*dt)}
export function tick(g,dt){if(g.winner!==null)return;dt=clamp(dt,0,.08);g.time+=dt;if(g.time>=g.nextWave){wave(g);g.nextWave+=13}
 for(const a of [...g.heroes,...g.minions,...g.towers,...g.cores]){a.attackCd=Math.max(0,a.attackCd-dt);if(a.type==="hero"){a.cd=a.cd.map(c=>Math.max(0,c-dt));a.shield=Math.max(0,a.shield-dt*11);if(a.dead){a.respawn-=dt;if(a.respawn<=0){a.dead=false;a.hp=a.maxHp;Object.assign(a,BASES[a.team]);a.pathIndex=0;}}else if(dist(a,BASES[a.team])<10)a.hp=Math.min(a.maxHp,a.hp+110*dt);}
 if(a.dead)continue;if(a.player){const m=g.move,len=Math.hypot(m.x,m.z);if(len>.05){const f=a.speed*dt/Math.max(1,len);a.x=clamp(a.x+m.x*f,-75,75);a.z=clamp(a.z+m.z*f,-75,75);a.dir=Math.atan2(m.x,m.z);}if(g.autoAttack) {
   const nearby = len <= .05 && !attackTarget(g,a) && attackTarget(g,a,ATTACK_ASSIST_DISTANCE);
   if(nearby) toward(a,nearby,a.speed*dt);
   attack(g,a);
 }
 continue;}
 if(a.type==="tower"||a.type==="core"){attack(g,a);continue;}
 const near=target(g,a,a.type==="hero"?15:9);
 if(near){if(dist(a,near)>a.range*.92)toward(a,near,a.speed*dt);else attack(g,a);if(a.type==="hero"&&g.time>18&&a.cd[0]===0&&dist(a,near)<14)ability(g,0,a);if(a.type==="hero"&&a.hp<a.maxHp*.4&&a.cd[1]===0)ability(g,1,a);}
 else advance(a,dt);
 }
 g.minions=g.minions.filter(m=>!m.dead);g.effects=g.effects.filter(e=>(e.ttl-=dt)>0);
}
export function buy(g){let p=g.player;if(p.gold<180||p.dead||g.winner!==null)return false;p.gold-=180;p.damage+=15;p.maxHp+=45;p.hp=Math.min(p.maxHp,p.hp+45);g.events.push("Jade crest equipped");return true;}
