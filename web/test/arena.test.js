import {test} from 'node:test';import assert from 'node:assert/strict';import {createMatch,tick,attack,attackStatus,ability,buy,HEROES} from '../src/arena.js';
test('five against five with towers, cores and unique hero selection',()=>{let g=createMatch(3);assert.equal(g.heroes.length,10);assert.equal(g.player.hero,HEROES[3]);assert.equal(g.towers.length,12);assert.equal(g.cores.length,2);tick(g,.05);assert.equal(g.minions.length,18);});
test('movement, attack and skills enforce team and cooldown',()=>{let g=createMatch(1),p=g.player;g.move={x:1,z:0};let x=p.x;tick(g,.08);assert.ok(p.x>x);let enemy=g.heroes[5];enemy.x=p.x+3;enemy.z=p.z;let hp=enemy.hp;assert.equal(attack(g),true);assert.ok(enemy.hp<hp);assert.equal(attack(g),false);assert.equal(ability(g,0),true);assert.equal(ability(g,0),false);assert.equal(ability(g,1),true);});
test('hero defeats, gold upgrades, and respawn are bounded',()=>{let g=createMatch(),p=g.player,enemy=g.heroes[5];enemy.x=p.x+2;enemy.z=p.z;enemy.hp=1;attack(g);assert.ok(enemy.dead);assert.equal(g.kills[0],1);assert.equal(p.gold,120);assert.equal(buy(g),false);p.gold=180;assert.equal(buy(g),true);assert.equal(p.gold,0);for(let i=0;i<200;i++)tick(g,.08);assert.equal(enemy.dead,false);});
test('tower progression and enemy core victory',()=>{let g=createMatch(),p=g.player;for(let h of g.heroes.filter(h=>h.team===1))h.dead=true;for(let t of g.towers.filter(t=>t.team===1))t.dead=true;let c=g.cores[1];p.x=c.x-2;p.z=c.z;c.hp=1;assert.equal(attack(g),true);assert.equal(g.winner,0);});

test('held basic attacks close a short gap and hit without overriding movement', () => {
  const game = createMatch();
  const player = game.player;
  const enemy = game.heroes[5];
  game.heroes = [player, enemy];
  game.towers = [];
  game.cores = [];
  game.nextWave = Infinity;
  enemy.speed = 0;
  enemy.x = player.x + player.range + 2;
  enemy.z = player.z;
  const health = enemy.hp;
  assert.equal(attackStatus(game), 'approach');
  assert.equal(attack(game), false);

  game.autoAttack = true;
  game.move.x = -1;
  const start = player.x;
  tick(game, .08);
  assert.ok(player.x < start);
  assert.equal(enemy.hp, health);

  game.move.x = 0;
  for (let frame = 0; frame < 8 && enemy.hp === health; frame++) tick(game, .08);
  assert.ok(enemy.hp < health);
  assert.equal(attackStatus(game), 'recovering');
});

test('visible tower base counts toward basic attack range', () => {
  const game = createMatch();
  const player = game.player;
  const tower = game.towers.find(unit => unit.team === 1 && unit.lane === 1);
  player.x = tower.x - player.range - 1;
  player.z = tower.z;
  assert.equal(attackStatus(game), 'ready');
  assert.equal(attack(game), true);
  assert.equal(tower.hp, tower.maxHp - player.damage);
});

test('held basic attack does not pull the player across the arena', () => {
  const game = createMatch();
  const start = { x: game.player.x, z: game.player.z };
  assert.equal(attackStatus(game), 'out-of-range');
  game.autoAttack = true;
  tick(game, .08);
  assert.equal(game.player.x, start.x);
  assert.equal(game.player.z, start.z);
});
