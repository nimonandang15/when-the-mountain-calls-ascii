// main.js — boot, keyboard, and the four seeded screenshot states. The game
// itself lives in engine.js/world.js/data.js; this file only wires a canvas
// and a keyboard to it, plus ?shot= states that pose real gameplay moments
// (exploration, a telegraphed fight, the changed return pass, the run's end)
// so screenshots show the game as it actually plays.

import { createGame, handleKey, computeVisible, say, region } from './engine.js';
import { draw } from './render.js';
import { gearById, transformForReturn, makeEnemy } from './world.js';
import { Rng } from './rng.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
let seed = params.get('seed') || 'falcon-7';
let state = createGame(seed);

function givePack(state, ids) {
  state.player.pack = ids.map((id) => {
    const gear = gearById(id);
    return gear ? { kind: 'gear', id, glyph: gear.glyph, name: gear.name }
      : { kind: 'consumable', id, glyph: '!', name: id.replace(/-/g, ' ') };
  });
}
function poseInRoom(state, regionIndex) {
  state.regionIndex = regionIndex;
  const reg = region(state);
  reg.visited = true;
  state.deepest = Math.max(state.deepest, regionIndex + 1);
  const room = reg.rooms[Math.floor(reg.rooms.length / 2)];
  state.player.x = room.cx;
  state.player.y = room.cy;
  state.weather = reg.def.weather + (state.phase === 'return' ? ' + RETURN STORM' : '');
  for (let y = 0; y < reg.tiles.length; y++)
    for (let x = 0; x < reg.tiles[y].length; x++) reg.explored[y][x] = true;
  return reg;
}
function placeEnemy(state, enemy, dx, dy) {
  const reg = region(state);
  enemy.x = state.player.x + dx;
  enemy.y = state.player.y + dy;
  if (reg.tiles[enemy.y][enemy.x] === '#' || reg.tiles[enemy.y][enemy.x] === 'T' || reg.tiles[enemy.y][enemy.x] === 'Y')
    reg.tiles[enemy.y][enemy.x] = reg.def.floor;
  enemy.awake = true;
  if (!reg.enemies.includes(enemy)) reg.enemies.push(enemy);
  return enemy;
}

/** Pose one of the four screenshot moments from real game state. */
function setupShot(state, shot) {
  const p = state.player;
  state.mode = 'play';
  if (shot === 'explore') {
    const reg = poseInRoom(state, 1);
    p.weapon = gearById('spear'); p.armor = gearById('ashcloak'); p.charm = gearById('lantern');
    givePack(state, ['potion', 'bread', 'knife']);
    p.gold = 47; p.hp = 31;
    state.cluesFound = [state.world.quest.clues[0]];
    state.turn = 84;
    const rng = new Rng(state.seedText + '::shot');
    placeEnemy(state, makeEnemy('wolf', 0, 0, 1, rng), 5, -2);
    placeEnemy(state, makeEnemy('poacher', 0, 0, 1, rng), -6, 1);
    placeEnemy(state, makeEnemy('spider', 0, 0, 1, rng), 3, 3);
    say(state, 'TRUE CLUE 1/3: ' + state.world.quest.clues[0], 'quest');
    say(state, 'Region 2 of 9 — Pinefall. A poacher aims; a wolf circles for your flank.');
    say(state, 'Spear reach 2 + lantern light: see the telegraph early, strike over the bramble.');
  } else if (shot === 'combat') {
    poseInRoom(state, 3);
    p.weapon = gearById('frostbrand'); p.armor = gearById('cinderplate'); p.charm = gearById('embercharm');
    givePack(state, ['potion', 'elixir', 'bomb', 'scroll', 'hammer', 'rope']);
    p.gold = 96; p.hp = 22; p.level = 4; p.stamina = 4;
    state.cluesFound = state.world.quest.clues.slice(0, 2);
    state.turn = 231;
    const rng = new Rng(state.seedText + '::shot2');
    const miner = placeEnemy(state, makeEnemy('miner', 0, 0, 3, rng), -4, 0);
    miner.intent = { kind: 'charge', dmg: 9, label: 'will CHARGE down the red line',
      tiles: [1, 2, 3, 4, 5].map((i) => ({ x: miner.x + i, y: miner.y })) };
    const salamander = placeEnemy(state, makeEnemy('salamander', 0, 0, 3, rng), 4, -3);
    salamander.intent = { kind: 'splash', dmg: 5, element: 'fire', label: 'will SPIT fire on the red 3x3',
      tiles: [-1, 0, 1].flatMap((oy) => [-1, 0, 1].map((ox) => ({ x: p.x + ox, y: p.y + oy }))) };
    placeEnemy(state, makeEnemy('cinderimp', 0, 0, 3, rng), 2, 2);
    placeEnemy(state, makeEnemy('salamander', 0, 0, 3, rng), -3, 3);
    state.focus = miner;
    say(state, 'TELEGRAPH: the mad miner will CHARGE down the red line — step off, brace, dash, or kill it.', 'bad');
    say(state, 'TELEGRAPH: the ember salamander will SPIT fire on the red 3x3. Your ember charm shrugs off fire.', 'bad');
    say(state, 'Choice: dash north off both lines, brace in the doorway, or frostbrand the salamander (its weakness).', 'quest');
  } else if (shot === 'return') {
    state.questDone = true;
    state.phase = 'return';
    p.carrying = state.world.quest.relicName;
    transformForReturn(state.world, new Rng(state.seedText + '::return-shot'));
    poseInRoom(state, 5);
    p.weapon = gearById('stormlance'); p.armor = gearById('glassmail'); p.charm = gearById('windboots');
    givePack(state, ['elixir', 'bomb', 'scroll', 'heartcharm']);
    p.gold = 141; p.hp = 19; p.level = 7;
    state.cluesFound = [...state.world.quest.clues];
    state.kills = 38; state.turn = 512;
    state.weather = region(state).def.weather + ' + RETURN STORM';
    const rng = new Rng(state.seedText + '::shot3');
    const wolf = placeEnemy(state, makeEnemy('stormwolf', 0, 0, 5, rng, true), 4, -1);
    wolf.intent = null;
    placeEnemy(state, makeEnemy('awakened', 0, 0, 5, rng, true), -4, 2);
    const imp = placeEnemy(state, makeEnemy('galeimp', 0, 0, 5, rng, true), 2, 3);
    state.focus = wolf;
    say(state, 'QUEST DONE: you carry ' + p.carrying + '. Now get back down to region 1 and out (<).', 'quest');
    say(state, 'The pass has changed: storm elites wake, scree collapses, hazards bloom.', 'bad');
    say(state, 'Region 6 of 9 — The Glasswood, transformed. Wind boots cross the thin ice unharmed.');
  } else if (shot === 'end') {
    poseInRoom(state, 0);
    p.weapon = gearById('stormlance'); p.armor = gearById('summitmail'); p.charm = gearById('heartcharm');
    p.gold = 173; p.hp = 26; p.level = 8;
    state.questDone = true; state.phase = 'return'; p.carrying = state.world.quest.relicName;
    state.cluesFound = [...state.world.quest.clues];
    state.kills = 57; state.goldEarned = 412; state.turn = 688; state.deepest = 9;
    state.mode = 'won';
    state.epitaph = 'You come down out of the storm with the quest done and your shadow still attached.';
    say(state, 'YOU MADE IT DOWN. ' + state.epitaph, 'quest');
  }
  computeVisible(state);
  if (shot === 'combat') {
    const miner = region(state).enemies.find((e) => e.kind === 'miner');
    if (miner) state.focus = miner;
  }
}

const shot = params.get('shot');
if (shot) setupShot(state, shot);

function render() {
  draw(ctx, state);
  const reg = region(state);
  status.textContent = 'Region ' + (state.regionIndex + 1) + ' of 9, ' + reg.def.name +
    '. HP ' + state.player.hp + ' of ' + state.player.maxHp + '. ' +
    (state.log[state.log.length - 1] || {}).text;
}
render();
canvas.focus();

window.addEventListener('keydown', (event) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) event.preventDefault();
  if (event.key === 'N') {
    const entered = window.prompt('Seed for the next mountain (same seed = same pass, quest, clue and gear):', seed);
    if (entered) { seed = entered; state = createGame(seed); state.mode = 'play'; render(); }
    return;
  }
  if ((event.key === 'r' || event.key === 'R') && (state.mode === 'dead' || state.mode === 'won')) {
    state = createGame(seed);
    state.mode = 'play';
    render();
    return;
  }
  handleKey(state, event.key, event.shiftKey);
  render();
});
canvas.addEventListener('click', () => canvas.focus());
