import { AnimationMixer, Group, LoopOnce } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

const outfits = {
  tank: {
    file: 'Knight', props: ['1H_Sword', 'Badge_Shield', 'Knight_Helmet', 'Knight_Cape'],
    attack: '1H_Melee_Attack_Chop', skill: 'Block_Attack',
  },
  mage: {
    file: 'Mage', props: ['1H_Wand', 'Mage_Hat', 'Mage_Cape'],
    attack: 'Spellcast_Shoot', skill: 'Spellcast_Raise',
  },
  ranger: {
    file: 'Rogue_Hooded', props: ['2H_Crossbow', 'Rogue_Cape'],
    attack: '2H_Ranged_Shoot', skill: '2H_Ranged_Aiming',
  },
  duelist: {
    file: 'Barbarian', props: ['2H_Axe', 'Barbarian_Hat', 'Barbarian_Cape'],
    attack: '2H_Melee_Attack_Chop', skill: '2H_Melee_Attack_Spin',
  },
  support: {
    file: 'Rogue', props: ['Knife', 'Rogue_Cape'],
    attack: '1H_Melee_Attack_Stab', skill: '1H_Melee_Attack_Slice_Horizontal',
  },
};

export function loadHeroModels() {
  const loader = new GLTFLoader();
  const models = new Map();
  for (const [kind, outfit] of Object.entries(outfits)) {
    loader.load(
      import.meta.env.BASE_URL + 'heroes/' + outfit.file + '.glb',
      asset => models.set(kind, asset),
      undefined,
      error => console.warn('Jade Arena could not load ' + outfit.file, error),
    );
  }
  return models;
}

export function createHeroVisual(models, unit) {
  const outfit = outfits[unit.hero.kind];
  const asset = models.get(unit.hero.kind);
  if (!asset) return null;

  const model = clone(asset.scene);
  model.traverse(node => {
    if (node.isMesh && !node.isSkinnedMesh) node.visible = outfit.props.includes(node.name);
  });
  const root = new Group();
  root.add(model);
  root.scale.setScalar(1.45);
  const mixer = new AnimationMixer(model);
  const actions = {};
  for (const [key, name] of Object.entries({
    idle: 'Idle', run: 'Running_A', attack: outfit.attack, skill: outfit.skill, hit: 'Hit_A', death: 'Death_A',
  })) {
    const action = mixer.clipAction(asset.animations.find(clip => clip.name === name));
    if (key !== 'idle' && key !== 'run') {
      action.setLoop(LoopOnce, 1);
      action.clampWhenFinished = key === 'death';
      if (key === 'attack') action.setDuration(.55);
      if (key === 'hit') action.setDuration(.25);
    }
    actions[key] = action;
  }

  let playing;
  let previous = {
    x: unit.x, z: unit.z, hp: unit.hp, dead: false,
    attacks: unit.attackCount, skills: unit.skillCount,
  };

  function play(key, restart = false) {
    if (playing === key && !restart) return;
    const action = actions[key];
    if (playing && playing !== key) actions[playing].fadeOut(.08);
    action.reset().fadeIn(.08).play();
    playing = key;
  }

  play('idle');
  return {
    root,
    update(dt) {
      const moving = Math.hypot(unit.x - previous.x, unit.z - previous.z) > .015;
      if (unit.dead) {
        if (!previous.dead) play('death');
      } else if (unit.skillCount !== previous.skills) {
        play('skill', true);
      } else if (unit.attackCount !== previous.attacks) {
        play('attack', true);
      } else if (unit.hp < previous.hp && (playing === 'idle' || playing === 'run')) {
        play('hit', true);
      } else if (previous.dead || playing === 'idle' || playing === 'run' || !actions[playing].isRunning()) {
        play(moving && !previous.dead ? 'run' : 'idle');
      }
      mixer.update(dt);
      previous = {
        x: unit.x, z: unit.z, hp: unit.hp, dead: unit.dead,
        attacks: unit.attackCount, skills: unit.skillCount,
      };
      return !unit.dead || actions.death.isRunning();
    },
  };
}
