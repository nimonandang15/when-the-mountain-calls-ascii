// engine.js — the rules of the climb. One keyboard turn at a time: the
// adventurer acts, then every awake enemy acts, and anything dangerous
// announces itself a turn early in alarm red. The tactical heart of the game
// is that announcement: step off the line, brace, dash through it, choke a
// doorway, take the high ground, or kill the teller before the blow lands.
// Gear is the other half: elements counter biomes, reach and knockback move
// fights onto ground you chose, and cursed pieces are strong enough to tempt.

import { Rng, dist, sign, clamp } from './rng.js';
import { ENEMIES, GEAR, CONSUMABLES, BLESSINGS, RETURN_OMENS, DEATH_EPITAPHS, WIN_LINES, SHOPKEEPER_LINES } from './data.js';
import { buildWorld, transformForReturn, makeEnemy, makeItem, gearById, consumableById, SOLID, HAZARDS, MAP_W, MAP_H } from './world.js';

export const PACK_MAX = 8;
const DIRS = { h: [-1, 0], l: [1, 0], k: [0, -1], j: [0, 1], y: [-1, -1], u: [1, -1], b: [-1, 1], n: [1, 1],
               ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
               a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] };

export function createGame(seedText) {
  const world = buildWorld(seedText);
  const rng = new Rng(seedText + '::play');
  const start = world.regions[0];
  const state = {
    world, rng, seedText: String(seedText), mode: 'title', phase: 'out',
    regionIndex: 0, turn: 0, log: [], cluesFound: [], questDone: false,
    curseStonesBroken: 0, kills: 0, goldEarned: 0, deepest: 1, score: 0,
    shopStock: [], shrineUsed: false, overlayTile: null, look: null, throwMode: null,
    packCursor: 0, focus: null, epitaph: '', weather: start.def.weather,
    player: {
      x: start.entry.x + 1, y: start.entry.y, hp: 34, maxHp: 34, stamina: 6, maxStamina: 6,
      gold: 24, level: 1, xp: 0, weapon: gearById('stick'), armor: null, charm: null,
      pack: [packItem('potion'), packItem('bread')], statuses: {}, braced: false,
      blessings: { might: 0, ward: 0, heart: 0, lantern: 0 }, carrying: null,
    },
  };
  start.visited = true;
  say(state, 'The mountain calls. ' + world.quest.title + ': ' + world.quest.goal, 'quest');
  say(state, 'Region 1 of 9 — ' + start.def.name + '. ' + start.def.flavor);
  say(state, 'Arrows/WASD/vi-keys move, bump to attack. ? for help. Death is permanent.');
  computeVisible(state);
  return state;
}

function packItem(id) {
  const gear = gearById(id);
  if (gear) return { kind: 'gear', id, glyph: gear.glyph, name: gear.name };
  const con = consumableById(id);
  return { kind: 'consumable', id, glyph: con.glyph, name: con.name };
}
export function region(state) { return state.world.regions[state.regionIndex]; }
export function tileAt(state, x, y) {
  if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return '#';
  return region(state).tiles[y][x];
}
export function enemyAt(state, x, y) { return region(state).enemies.find((e) => e.hp > 0 && e.x === x && e.y === y); }
export function say(state, text, kind = 'info') {
  state.log.push({ text, kind, turn: state.turn });
  if (state.log.length > 60) state.log.splice(0, state.log.length - 60);
}

/** Derived numbers the panel and combat share, so they can never disagree. */
export function playerStats(state) {
  const p = state.player;
  const gear = [p.weapon, p.armor, p.charm].filter(Boolean);
  return {
    dmg: (p.weapon ? p.weapon.dmg : 2) + p.blessings.might + Math.floor((p.level - 1) / 2),
    def: (p.armor ? p.armor.def : 0) + p.blessings.ward,
    crit: 5 + gear.reduce((sum, g) => sum + (g.crit || 0), 0),
    light: 7 + p.blessings.lantern + gear.reduce((sum, g) => sum + (g.light || 0), 0),
    element: p.weapon && p.weapon.element ? p.weapon.element : null,
    heavy: gear.some((g) => g.heavy),
    resists: new Set(gear.map((g) => g.resist).filter(Boolean)),
    thorns: gear.reduce((sum, g) => sum + (g.thorns || 0), 0),
    regen: gear.reduce((sum, g) => sum + (g.regen || 0), 0),
  };
}
function hasPackGear(state, id) {
  return state.player.pack.some((item) => item.id === id) ||
    [state.player.weapon, state.player.armor, state.player.charm].some((g) => g && g.id === id);
}

/** Line of sight: walls, pines and glass trees block; hazards do not. */
export function hasLos(state, ax, ay, bx, by) {
  let x = ax, y = ay;
  const steps = Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * 2;
  for (let i = 1; i < steps; i++) {
    x = Math.round(ax + (bx - ax) * i / steps);
    y = Math.round(ay + (by - ay) * i / steps);
    if ((x !== bx || y !== by) && SOLID.has(tileAt(state, x, y))) return false;
  }
  return true;
}

/** Lantern light + memory: visible now, explored forever (drawn dim). */
export function computeVisible(state) {
  const reg = region(state), p = state.player;
  const radius = playerStats(state).light;
  state.visible = new Set();
  for (let y = Math.max(0, p.y - radius); y <= Math.min(MAP_H - 1, p.y + radius); y++)
    for (let x = Math.max(0, p.x - radius); x <= Math.min(MAP_W - 1, p.x + radius); x++) {
      const d = dist(x, y, p.x, p.y);
      if (d <= radius && (d <= 1 || hasLos(state, p.x, p.y, x, y))) {
        state.visible.add(x + ',' + y);
        reg.explored[y][x] = true;
      }
    }
  const seen = reg.enemies.filter((e) => e.hp > 0 && state.visible.has(e.x + ',' + e.y));
  const telegraphing = seen.filter((e) => e.intent);
  const pool = telegraphing.length ? telegraphing : seen;
  state.focus = pool.length ? pool.sort((a, b) =>
    dist(a.x, a.y, p.x, p.y) - dist(b.x, b.y, p.x, p.y))[0] : null;
}

/** Every telegraphed tile in the region, for the renderer's alarm red. */
export function telegraphTiles(state) {
  const tiles = new Map();
  for (const e of region(state).enemies)
    if (e.hp > 0 && e.intent)
      for (const t of e.intent.tiles) tiles.set(t.x + ',' + t.y, e);
  return tiles;
}

// ------------------------------------------------------------------ combat
function damageEnemy(state, enemy, raw, element, source) {
  let dmg = Math.max(1, raw - enemy.def);
  let note = '';
  if (element && enemy.weak === element) { dmg *= 2; note = ' — its weakness!'; }
  if (element && enemy.resist === element) { dmg = Math.max(1, Math.floor(dmg / 2)); note = ' — it shrugs off ' + element + '.'; }
  if (hasPackGear(state, 'salt') && ['acolyte', 'bellghoul', 'cursewarden', 'awakened'].includes(enemy.kind)) dmg += 3;
  if (enemy.kind === 'cursewarden' && state.curseStonesBroken < 3) {
    say(state, 'The warden feeds on the unbroken stones: your blow lands for 1. Break them first!', 'bad');
    dmg = 1;
  }
  enemy.hp -= dmg;
  enemy.awake = true;
  state.focus = enemy;
  say(state, source + ' hits the ' + enemy.name + ' for ' + dmg + '.' + note, dmg >= 12 ? 'good' : 'info');
  if (enemy.hp <= 0) killEnemy(state, enemy);
  return dmg;
}
function killEnemy(state, enemy) {
  const p = state.player;
  state.kills++;
  p.xp += enemy.xp;
  say(state, 'The ' + enemy.name + ' falls. (+' + enemy.xp + ' xp)', 'good');
  if (state.rng.chance(0.45)) {
    const gold = state.rng.int(4, 14) + state.regionIndex * 2;
    p.gold += gold; state.goldEarned += gold;
    say(state, 'You take ' + gold + ' toll-gold from the ' + enemy.name + '.');
  }
  if (state.rng.chance(0.18)) {
    const drop = makeItem(state.rng.pick(CONSUMABLES).id, enemy.x, enemy.y);
    region(state).items.push(drop);
    say(state, 'It drops a ' + drop.name + '.');
  }
  while (p.xp >= p.level * 18) {
    p.xp -= p.level * 18; p.level++;
    p.maxHp += 4; p.hp = Math.min(p.maxHp, p.hp + 10); p.maxStamina += 1;
    say(state, 'Level ' + p.level + '! The climb hardens you: +4 max HP, healed 10.', 'quest');
  }
  const guardKind = state.world.quest.guard;
  if (enemy.kind === guardKind && !state.questDone) {
    if (state.world.questKind === 'relic') {
      say(state, 'The keeper falls. The Sun Relic waits on the altar (_) — take it.', 'quest');
    } else {
      completeQuest(state);
    }
  }
}
function damagePlayer(state, raw, element, source) {
  const p = state.player, stats = playerStats(state);
  if (element && stats.resists.has(element)) {
    say(state, source + ' washes over your ' + element + ' ward. No harm.', 'good');
    return 0;
  }
  let dmg = Math.max(1, raw - stats.def);
  if (p.braced) dmg = Math.max(1, Math.floor(dmg / 2));
  p.hp -= dmg;
  say(state, source + ' hits you for ' + dmg + (p.braced ? ' (braced)' : '') + '.', 'bad');
  if (p.hp <= 0) die(state, source);
  return dmg;
}
function die(state, source) {
  state.mode = 'dead';
  state.epitaph = state.rng.pick(DEATH_EPITAPHS);
  state.score = scoreOf(state);
  say(state, 'You die in region ' + (state.regionIndex + 1) + ', ' + region(state).def.name + '.', 'bad');
}
export function scoreOf(state) {
  return state.kills * 10 + state.deepest * 60 + state.goldEarned +
    (state.questDone ? 500 : 0) + (state.mode === 'won' ? 1000 : 0) +
    state.cluesFound.length * 40 - state.turn;
}
function completeQuest(state) {
  state.questDone = true;
  state.phase = 'return';
  state.player.carrying = state.world.quest.relicName;
  transformForReturn(state.world, state.rng.fork('return'));
  say(state, 'QUEST DONE: you carry ' + state.world.quest.relicName + '. Now get back down to region 1 and out (<).', 'quest');
  say(state, state.rng.pick(RETURN_OMENS), 'bad');
  say(state, 'The pass has changed: storm elites wake, scree collapses, hazards bloom. The way down is a second quest.', 'bad');
  computeVisible(state);
}

// ------------------------------------------------------------- player acts
function playerAttack(state, enemy) {
  const p = state.player, stats = playerStats(state);
  let raw = stats.dmg + state.rng.int(0, 3);
  if (tileAt(state, p.x, p.y) === '^') {
    raw += hasPackGear(state, 'pitons') ? 3 : 2;
    say(state, 'High ground: your blow falls downhill (+' + (hasPackGear(state, 'pitons') ? 3 : 2) + ').', 'good');
  }
  const crit = state.rng.chance(stats.crit / 100);
  if (crit) { raw = Math.round(raw * 1.8); say(state, 'CRITICAL — the luck bell rings!', 'good'); }
  const dealt = damageEnemy(state, enemy, raw, stats.element, 'Your ' + (p.weapon ? p.weapon.name : 'fist'));
  if (enemy.hp > 0 && p.weapon && p.weapon.knock) {
    const dx = sign(enemy.x - p.x), dy = sign(enemy.y - p.y);
    for (let i = 0; i < p.weapon.knock; i++) {
      const nx = enemy.x + dx, ny = enemy.y + dy;
      if (SOLID.has(tileAt(state, nx, ny))) {
        damageEnemy(state, enemy, 3, null, 'The wall');
        say(state, 'Knocked into the wall for 3 more.', 'good');
        break;
      }
      if (enemyAt(state, nx, ny)) break;
      enemy.x = nx; enemy.y = ny;
      if (HAZARDS.has(tileAt(state, nx, ny))) damageEnemy(state, enemy, 4, null, 'The ' + region(state).def.hazardName);
    }
    enemy.intent = null;
  }
  if (enemy.hp > 0 && stats.element === 'frost') enemy.statuses.slow = 2;
  return dealt;
}
function enterTileEffects(state) {
  const p = state.player, reg = region(state);
  const tile = tileAt(state, p.x, p.y);
  const stats = playerStats(state);
  if (tile === '*' && !hasPackGear(state, 'pinebark')) {
    say(state, 'The ' + reg.def.hazardName + ' tears at you (2).', 'bad'); p.hp -= 2;
  } else if (tile === '~') {
    if (hasPackGear(state, 'rope') || stats.resists.has('frost'))
      say(state, 'You cross the ' + reg.def.hazardName + ' sure-footed (gear).', 'good');
    else { say(state, 'The ' + reg.def.hazardName + ' numbs your feet: -2 stamina.', 'bad'); p.stamina = Math.max(0, p.stamina - 2); }
  } else if (tile === '^' && reg.index === 3) {
    if (!stats.resists.has('fire')) { say(state, 'An ember vent scorches you (3). Frost or fire-ward gear would answer this.', 'bad'); p.hp -= 3; p.statuses.burn = 2; }
  } else if (tile === ':') {
    if (hasPackGear(state, 'rope')) say(state, 'Your rope holds on the scree.', 'good');
    else if (state.rng.chance(0.4)) {
      const dx = state.rng.int(-1, 1), dy = state.rng.int(-1, 1);
      if (!SOLID.has(tileAt(state, p.x + dx, p.y + dy)) && !enemyAt(state, p.x + dx, p.y + dy)) {
        p.x += dx; p.y += dy;
        say(state, 'The scree slides you sideways! A rope would prevent this.', 'bad');
      }
    }
  }
  if (p.hp <= 0) { die(state, 'The ' + reg.def.hazardName); return; }
  const here = reg.items.filter((i) => i.x === p.x && i.y === p.y);
  for (const item of here) say(state, 'Here: ' + item.name + ' (' + item.glyph + ') — press g to take it.');
  if (tile === '?' && reg.clueStone && state.cluesFound.length < 3) {
    const clue = state.world.quest.clues[state.cluesFound.length];
    if (!state.cluesFound.includes(clue)) {
      state.cluesFound.push(clue);
      say(state, 'TRUE CLUE ' + state.cluesFound.length + '/3: ' + clue, 'quest');
    }
  }
  if (tile === '$' && reg.shop && state.overlayTile !== 'shop' + state.regionIndex) openShop(state);
  if (tile === '_' && reg.shrine && state.overlayTile !== 'shrine' + state.regionIndex) openShrine(state);
  if (tile === '_' && state.regionIndex === 8 && state.world.questKind === 'relic' && !state.questDone) {
    const guardAlive = reg.enemies.some((e) => e.kind === 'relickeeper' && e.hp > 0);
    if (guardAlive) say(state, 'The Sun Relic glows on the altar — but its keeper still guards it.', 'bad');
    else completeQuest(state);
  }
  if (tile === '<' && state.regionIndex === 0) {
    if (state.phase === 'return' && state.questDone) {
      state.mode = 'won';
      state.epitaph = state.rng.pick(WIN_LINES);
      state.score = scoreOf(state);
      say(state, 'YOU MADE IT DOWN. ' + state.epitaph, 'quest');
    } else if (state.turn > 2) {
      say(state, 'The way out. Not yet: ' + state.world.quest.goal, 'quest');
    }
  }
}
function movePlayer(state, dx, dy, dash) {
  const p = state.player, reg = region(state);
  const steps = dash ? 2 : 1;
  if (dash) {
    const cost = hasPackGear(state, 'windboots') ? 0 : (playerStats(state).heavy ? 4 : 2);
    if (p.stamina < cost) { say(state, 'Too winded to dash (need ' + cost + ' stamina; brace or wait).', 'bad'); return false; }
    p.stamina -= cost;
    say(state, 'You dash' + (cost === 0 ? ' on the wind' : '') + ' — two tiles, one decision.');
  }
  for (let step = 0; step < steps; step++) {
    const nx = p.x + dx, ny = p.y + dy;
    const tile = tileAt(state, nx, ny);
    const enemy = enemyAt(state, nx, ny);
    if (enemy) { playerAttack(state, enemy); return true; }
    if (tile === 'C' && reg.curseStone && !reg.curseStone.broken) {
      reg.curseStone.broken = true;
      reg.tiles[ny][nx] = '.';
      state.curseStonesBroken++;
      say(state, 'CURSE STONE SHATTERED (' + state.curseStonesBroken + '/3). The tomb bells go quiet for one breath.', 'quest');
      if (state.curseStonesBroken === 3) say(state, 'The warden in region 9 is vulnerable now. Shock and tomb salt finish it.', 'quest');
      return true;
    }
    if (SOLID.has(tile)) {
      // Spear/lance reach: strike the enemy two tiles away, over the gap.
      if (step === 0) say(state, 'Solid ' + (tile === 'T' || tile === 'Y' ? 'growth' : 'stone') + '. The map is honest; find the door.');
      return step > 0;
    }
    if (step === 0 && p.weapon && p.weapon.reach === 2) {
      const far = enemyAt(state, p.x + dx * 2, p.y + dy * 2);
      if (far && !enemyAt(state, nx, ny)) {
        say(state, 'Reach: your ' + p.weapon.name + ' strikes over the tile between you.', 'good');
        playerAttack(state, far);
        return true;
      }
    }
    p.x = nx; p.y = ny;
    state.overlayTile = null;
    if (!(dash && hasPackGear(state, 'windboots'))) enterTileEffects(state);
    if (state.mode !== 'play') return true;
    if (tile === '>' && state.regionIndex < 8) { travel(state, state.regionIndex + 1, 'entry'); return true; }
    if (tile === '<' && state.regionIndex > 0) { travel(state, state.regionIndex - 1, 'exit'); return true; }
  }
  return true;
}
function travel(state, toIndex, arriveAt) {
  const p = state.player;
  state.regionIndex = toIndex;
  const reg = region(state);
  const spot = arriveAt === 'entry' ? reg.entry : reg.exit;
  p.x = spot.x; p.y = spot.y;
  reg.visited = true;
  state.deepest = Math.max(state.deepest, toIndex + 1);
  state.weather = reg.def.weather + (state.phase === 'return' ? ' + RETURN STORM' : '');
  state.overlayTile = null;
  say(state, 'Region ' + (toIndex + 1) + ' of 9 — ' + reg.def.name + ' (' + reg.def.biome + '). ' + reg.def.flavor, 'quest');
  if (state.phase === 'return') say(state, 'Changed on the way back: storm elites, collapsed scree, blooming hazards.', 'bad');
  computeVisible(state);
}

// ------------------------------------------------------------- enemy turns
function enemyStep(state, enemy, tx, ty, avoidHazards = true) {
  const options = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    if (!dx && !dy) continue;
    const nx = enemy.x + dx, ny = enemy.y + dy;
    const tile = tileAt(state, nx, ny);
    if (SOLID.has(tile) || tile === 'C') continue;
    if (enemyAt(state, nx, ny)) continue;
    if (nx === state.player.x && ny === state.player.y) continue;
    let cost = dist(nx, ny, tx, ty) * 10;
    if (avoidHazards && HAZARDS.has(tile)) cost += 25;
    if (tile === '^') cost -= 4;
    options.push({ x: nx, y: ny, cost });
  }
  if (!options.length) return false;
  options.sort((a, b) => a.cost - b.cost);
  const best = options[0];
  if (best.cost >= dist(enemy.x, enemy.y, tx, ty) * 10 + 20) return false;
  enemy.x = best.x; enemy.y = best.y;
  if (HAZARDS.has(tileAt(state, best.x, best.y)) && state.rng.chance(0.6))
    damageEnemy(state, enemy, 3, null, 'The ' + region(state).def.hazardName);
  return true;
}
function lineTiles(x, y, dx, dy, length) {
  const tiles = [];
  for (let i = 1; i <= length; i++) tiles.push({ x: x + dx * i, y: y + dy * i });
  return tiles;
}
function setIntent(state, enemy, kind, tiles, dmg, label) {
  enemy.intent = { kind, tiles, dmg, label };
  if (state.visible && state.visible.has(enemy.x + ',' + enemy.y))
    say(state, 'TELEGRAPH: the ' + enemy.name + ' ' + label + ' — red tiles! Step off, brace, dash, or kill it.', 'bad');
}
function resolveIntent(state, enemy) {
  const p = state.player, intent = enemy.intent;
  enemy.intent = null;
  enemy.cooldown = 2;
  const onTile = intent.tiles.some((t) => t.x === p.x && t.y === p.y);
  if (intent.kind === 'charge') {
    const dx = sign(intent.tiles[0].x - enemy.x), dy = sign(intent.tiles[0].y - enemy.y);
    for (const t of intent.tiles) {
      if (SOLID.has(tileAt(state, t.x, t.y))) {
        damageEnemy(state, enemy, 5, null, 'Its own charge into stone');
        say(state, 'The ' + enemy.name + ' charges into stone and staggers (5).', 'good');
        break;
      }
      if (t.x === p.x && t.y === p.y) {
        damagePlayer(state, intent.dmg, null, 'The charging ' + enemy.name);
        break;
      }
      if (!enemyAt(state, t.x, t.y)) { enemy.x = t.x; enemy.y = t.y; }
    }
    if (!onTile) say(state, 'The ' + enemy.name + ' charges past where you stood. Positioning wins.', 'good');
  } else if (intent.kind === 'shot') {
    if (onTile && hasLos(state, enemy.x, enemy.y, p.x, p.y))
      damagePlayer(state, intent.dmg, intent.element || null, 'The ' + enemy.name + "'s shot");
    else say(state, 'The ' + enemy.name + "'s shot cracks into the stone where you were.", 'good');
  } else if (intent.kind === 'splash') {
    if (onTile) damagePlayer(state, intent.dmg, intent.element || null, 'The ' + enemy.name + "'s spit");
    else say(state, 'The ' + enemy.name + "'s spit sizzles on empty ground.", 'good');
  }
}
function enemyAct(state, enemy) {
  const p = state.player;
  if (enemy.hp <= 0) return;
  if (enemy.statuses.slow > 0) { enemy.statuses.slow--; if (state.rng.chance(0.5)) return; }
  if (enemy.cooldown > 0) enemy.cooldown--;
  const d = dist(enemy.x, enemy.y, p.x, p.y);
  const seen = state.visible && state.visible.has(enemy.x + ',' + enemy.y);
  if (enemy.ai === 'ambush' && !enemy.awake && d > 2) return;
  if (!enemy.awake && d > 8) return;
  if (seen || d <= 6) enemy.awake = true;
  if (!enemy.awake) return;
  if (enemy.intent) { resolveIntent(state, enemy); return; }
  const dx = sign(p.x - enemy.x), dy = sign(p.y - enemy.y);
  const aligned = enemy.x === p.x || enemy.y === p.y || Math.abs(p.x - enemy.x) === Math.abs(p.y - enemy.y);

  if (enemy.ai === 'charger' || (enemy.ai === 'boss' && d >= 2 && d <= 5 && aligned)) {
    if (aligned && d >= 2 && d <= 5 && enemy.cooldown === 0 && hasLos(state, enemy.x, enemy.y, p.x, p.y)) {
      setIntent(state, enemy, 'charge', lineTiles(enemy.x, enemy.y, dx, dy, d + 1),
        enemy.atk + 3, 'paws the ground and will CHARGE down the red line');
      return;
    }
  }
  if ((enemy.ai === 'ranged' || enemy.ai === 'spitter') && d >= 2 && d <= 6 &&
      enemy.cooldown === 0 && hasLos(state, enemy.x, enemy.y, p.x, p.y)) {
    const element = enemy.kind === 'salamander' ? 'fire' : enemy.kind === 'eel' ? 'shock' :
      enemy.kind === 'icewisp' ? 'frost' : null;
    if (enemy.ai === 'spitter') {
      const tiles = [];
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) tiles.push({ x: p.x + ox, y: p.y + oy });
      setIntent(state, enemy, 'splash', tiles, enemy.atk, 'rears back to SPIT on the red 3x3');
      enemy.intent.element = element;
    } else {
      setIntent(state, enemy, 'shot', [{ x: p.x, y: p.y }], enemy.atk + 1, 'AIMS at your tile');
      enemy.intent.element = element;
    }
    return;
  }
  if (enemy.ai === 'summoner') {
    enemy.summonCd--;
    if (enemy.summonCd <= 0 && d <= 7) {
      enemy.summonCd = 5;
      const minionKind = enemy.kind === 'acolyte' ? 'bellghoul' : 'galeimp';
      const spot = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([ox, oy]) => ({ x: enemy.x + ox, y: enemy.y + oy }))
        .find((s) => !SOLID.has(tileAt(state, s.x, s.y)) && !enemyAt(state, s.x, s.y));
      if (spot) {
        const minion = makeEnemy(minionKind, spot.x, spot.y, state.regionIndex, state.rng);
        minion.awake = true;
        region(state).enemies.push(minion);
        say(state, 'The ' + enemy.name + ' calls a ' + minion.name + ' to itself! Kill the caller.', 'bad');
        return;
      }
    }
  }
  if (enemy.ai === 'boss' && d <= 4 && enemy.cooldown === 0 && state.rng.chance(0.5)) {
    const tiles = [];
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++)
      if (ox || oy) tiles.push({ x: enemy.x + ox, y: enemy.y + oy });
    setIntent(state, enemy, 'splash', tiles, enemy.atk + 2, 'gathers itself for a SLAM on every tile around it');
    return;
  }
  if (d === 1) {
    const before = p.hp;
    damagePlayer(state, enemy.atk + state.rng.int(0, 2),
      enemy.kind === 'frostfox' || enemy.kind === 'icewisp' ? 'frost' :
      enemy.kind === 'salamander' || enemy.kind === 'cinderimp' ? 'fire' :
      enemy.kind === 'spider' ? 'poison' : null,
      'The ' + enemy.name);
    if (enemy.kind === 'spider' && p.hp < before) { p.statuses.poison = 4; say(state, 'Poison! It ticks each turn — antidote, elixir, or pinebark ends it.', 'bad'); }
    if (enemy.kind === 'frostfox' && p.hp < before && !playerStats(state).resists.has('frost')) {
      p.stamina = Math.max(0, p.stamina - 2); say(state, 'Numb feet: -2 stamina.', 'bad');
    }
    const thorns = playerStats(state).thorns;
    if (thorns && enemy.hp > 0) damageEnemy(state, enemy, thorns, null, 'Your thorns');
    if (enemy.ai === 'skittish' && enemy.hp > 0) enemyStep(state, enemy, enemy.x + (enemy.x - p.x) * 2, enemy.y + (enemy.y - p.y) * 2);
    return;
  }
  // Movement by temperament: packs flank, skittish keep distance, rest close in.
  if (enemy.ai === 'skittish' && d <= 2) { enemyStep(state, enemy, enemy.x + (enemy.x - p.x) * 3, enemy.y + (enemy.y - p.y) * 3); return; }
  if ((enemy.ai === 'ranged' || enemy.ai === 'spitter') && d < 3) { enemyStep(state, enemy, enemy.x + (enemy.x - p.x) * 2, enemy.y + (enemy.y - p.y) * 2); return; }
  if (enemy.ai === 'pack') {
    const flankX = p.x + (enemy.y % 2 === 0 ? 1 : -1), flankY = p.y + (enemy.x % 2 === 0 ? 1 : -1);
    enemyStep(state, enemy, d > 2 ? flankX : p.x, d > 2 ? flankY : p.y);
    return;
  }
  enemyStep(state, enemy, p.x, p.y);
}
function endTurn(state) {
  if (state.mode !== 'play') { computeVisible(state); return; }
  state.turn++;
  const p = state.player;
  computeVisible(state);
  for (const enemy of [...region(state).enemies]) {
    if (state.mode !== 'play') break;
    enemyAct(state, enemy);
  }
  region(state).enemies = region(state).enemies.filter((e) => e.hp > 0 || e.kind === state.world.quest.guard);
  // Statuses tick after enemies, so a telegraph you dodged still costs poison.
  if (p.statuses.poison > 0) { p.statuses.poison--; p.hp -= 2; say(state, 'Poison ticks (2).', 'bad'); }
  if (p.statuses.burn > 0) { p.statuses.burn--; if (!playerStats(state).resists.has('fire')) { p.hp -= 2; say(state, 'You burn (2).', 'bad'); } }
  if (p.hp <= 0 && state.mode === 'play') die(state, 'Your wounds');
  const regen = playerStats(state).regen;
  if (regen && state.turn % 6 === 0 && p.hp > 0) p.hp = Math.min(p.maxHp, p.hp + regen);
  p.stamina = Math.min(p.maxStamina, p.stamina + (p.braced ? 3 : 1));
  p.braced = false;
  computeVisible(state);
}

// ---------------------------------------------------------- items and shops
function pickup(state) {
  const p = state.player, reg = region(state);
  const index = reg.items.findIndex((i) => i.x === p.x && i.y === p.y);
  if (index === -1) { say(state, 'Nothing here to take. The mountain keeps its pockets empty.'); return false; }
  const item = reg.items[index];
  if (item.kind === 'gold') {
    p.gold += item.amount; state.goldEarned += item.amount;
    say(state, 'You take ' + item.amount + ' toll-gold. Total ' + p.gold + '.', 'good');
    reg.items.splice(index, 1);
    return true;
  }
  if (p.pack.length >= PACK_MAX) { say(state, 'Pack full (' + PACK_MAX + '). Drop something (i, letter, x) — carrying is choosing.', 'bad'); return false; }
  p.pack.push(packItem(item.id));
  reg.items.splice(index, 1);
  const def = gearById(item.id) || consumableById(item.id);
  say(state, 'Taken: ' + item.name + '. ' + (def ? def.note : ''), 'good');
  return true;
}
function equipOrUse(state, packIndex) {
  const p = state.player;
  const item = p.pack[packIndex];
  if (!item) return false;
  if (item.kind === 'consumable') {
    p.pack.splice(packIndex, 1);
    return useConsumable(state, item.id);
  }
  const gear = gearById(item.id);
  const slot = gear.slot === 'pack' ? null : gear.slot;
  if (!slot) { say(state, gear.name + ' works from the pack: ' + gear.note); return false; }
  const current = p[slot];
  if (current && current.cursed) {
    say(state, 'CURSED: the ' + current.name + ' will not leave you. A shrine can lift it (30 gold).', 'bad');
    return false;
  }
  p.pack.splice(packIndex, 1);
  if (current) p.pack.push(packItem(current.id));
  p[slot] = gear;
  say(state, 'Equipped ' + gear.name + (gear.cursed ? ' — it settles in like it owns you. CURSED.' : '') + ' ' + gear.note, 'good');
  computeVisible(state);
  return true;
}
function useConsumable(state, id) {
  const p = state.player;
  if (id === 'potion') { p.hp = Math.min(p.maxHp, p.hp + 14); say(state, 'Red potion: +14 HP (' + p.hp + '/' + p.maxHp + ').', 'good'); }
  else if (id === 'elixir') { p.hp = p.maxHp; p.statuses = {}; say(state, 'Summit elixir: full HP, every ailment cleared.', 'good'); }
  else if (id === 'bread') { p.hp = Math.min(p.maxHp, p.hp + 6); p.stamina = p.maxStamina; say(state, 'Hearth bread: +6 HP, stamina full.', 'good'); }
  else if (id === 'antidote') { delete p.statuses.poison; say(state, 'Antidote: the poison lets go.', 'good'); }
  else if (id === 'scroll') {
    let struck = 0;
    for (const enemy of [...region(state).enemies])
      if (enemy.hp > 0 && state.visible.has(enemy.x + ',' + enemy.y)) { damageEnemy(state, enemy, 8, 'shock', 'Storm lightning'); struck++; }
    say(state, 'Scroll of storms: lightning strikes ' + struck + ' visible enemies for 8.', 'quest');
  } else if (id === 'bomb') {
    say(state, 'Arm the bomb with Shift+F, then a direction. It does not care whose side you are on.', 'bad');
    p.pack.push(packItem('bomb'));
    return false;
  }
  return true;
}
function throwAt(state, dx, dy, kind) {
  const p = state.player;
  const bow = p.weapon && p.weapon.ranged;
  const range = kind === 'bomb' ? 5 : bow ? p.weapon.ranged : 4;
  let x = p.x, y = p.y, hit = null;
  for (let i = 1; i <= range; i++) {
    x = p.x + dx * i; y = p.y + dy * i;
    if (SOLID.has(tileAt(state, x, y))) break;
    hit = enemyAt(state, x, y);
    if (hit) break;
  }
  if (kind === 'bomb') {
    const index = p.pack.findIndex((item) => item.id === 'bomb');
    if (index === -1) { say(state, 'No cinder bomb in the pack.', 'bad'); return false; }
    p.pack.splice(index, 1);
    say(state, 'The cinder bomb bursts in a 3x3 of fire (12).', 'quest');
    for (const enemy of [...region(state).enemies])
      if (enemy.hp > 0 && dist(enemy.x, enemy.y, x, y) <= 1) damageEnemy(state, enemy, 12, 'fire', 'The bomb');
    if (dist(p.x, p.y, x, y) <= 1) damagePlayer(state, 12, 'fire', 'Your own bomb');
    return true;
  }
  if (hit) {
    damageEnemy(state, hit, bow ? p.weapon.dmg + state.rng.int(0, 2) : 3, bow ? playerStats(state).element : null,
      bow ? 'Your glasswood arrow' : 'Your thrown stone');
  } else say(state, (bow ? 'Your arrow' : 'Your stone') + ' cracks off the stone. Aim is a direction, not a hope.');
  return true;
}
function openShop(state) {
  state.mode = 'shop';
  state.overlayTile = 'shop' + state.regionIndex;
  const rng = state.rng.fork('shop-' + state.regionIndex + '-' + state.turn);
  const pool = [...GEAR.filter((g) => g.price > 0), ...CONSUMABLES];
  state.shopStock = rng.shuffle([...pool]).slice(0, 7)
    .map((item) => ({ id: item.id, name: item.name, glyph: item.glyph, price: item.price, note: item.note }));
  say(state, state.rng.pick(SHOPKEEPER_LINES), 'quest');
}
function openShrine(state) {
  state.mode = 'shrine';
  state.overlayTile = 'shrine' + state.regionIndex;
  say(state, 'A roadside shrine, bells muffled with moss. Blessings cost gold; curses lift here.', 'quest');
}
function buyBlessing(state, blessing) {
  const p = state.player;
  if (p.gold < blessing.cost) { say(state, 'Not enough gold (' + p.gold + '/' + blessing.cost + ').', 'bad'); return false; }
  if (blessing.id === 'lift') {
    const cursedSlot = ['weapon', 'armor', 'charm'].find((slot) => p[slot] && p[slot].cursed);
    if (!cursedSlot) { say(state, 'Nothing cursed clings to you. The shrine keeps your gold unspent.', 'good'); return false; }
    p.gold -= blessing.cost;
    say(state, 'The ' + p[cursedSlot].name + ' lets go with a sound like a sigh. Into the pack it goes.', 'quest');
    if (p.pack.length < PACK_MAX) p.pack.push(packItem(p[cursedSlot].id));
    p[cursedSlot] = cursedSlot === 'weapon' ? gearById('stick') : null;
    return true;
  }
  p.gold -= blessing.cost;
  if (blessing.id === 'mend') p.hp = p.maxHp;
  if (blessing.id === 'might') p.blessings.might++;
  if (blessing.id === 'ward') p.blessings.ward++;
  if (blessing.id === 'heart') { p.blessings.heart++; p.maxHp += 8; p.hp += 8; }
  if (blessing.id === 'lantern') p.blessings.lantern += 2;
  say(state, blessing.name + ' received. ' + blessing.note, 'quest');
  computeVisible(state);
  return true;
}

// ------------------------------------------------------------------- input
/** One key press. Returns true when the world should redraw. */
export function handleKey(state, key, shift = false) {
  const p = state.player;
  if (state.mode === 'title') { state.mode = 'play'; say(state, 'You step onto the pass. Region 1 of 9.'); return true; }
  if (state.mode === 'dead' || state.mode === 'won') return false;
  if (state.mode === 'help') { state.mode = 'play'; return true; }
  if (state.mode === 'pack') {
    if (key === 'Escape' || key === 'i') { state.mode = 'play'; return true; }
    const index = 'abcdefgh'.indexOf(key.toLowerCase());
    if (index >= 0 && p.pack[index]) {
      if (shift || key === key.toUpperCase()) { /* fallthrough to drop below */ }
      state.packCursor = index;
      return true;
    }
    if (key === 'Enter') { if (equipOrUse(state, state.packCursor)) { state.mode = 'play'; endTurn(state); } return true; }
    if (key === 'x' && p.pack[state.packCursor]) {
      const item = p.pack.splice(state.packCursor, 1)[0];
      region(state).items.push({ ...item, x: p.x, y: p.y });
      say(state, 'Dropped ' + item.name + '. The mountain accepts the offering.');
      state.packCursor = Math.max(0, state.packCursor - 1);
      return true;
    }
    return true;
  }
  if (state.mode === 'shop') {
    if (key === 'Escape' || key === 'q') { state.mode = 'play'; return true; }
    const index = 'abcdefg'.indexOf(key.toLowerCase());
    const stock = state.shopStock[index];
    if (stock) {
      if (p.gold < stock.price) say(state, 'Not enough gold for the ' + stock.name + ' (' + p.gold + '/' + stock.price + ').', 'bad');
      else if (p.pack.length >= PACK_MAX) say(state, 'Pack full. Drop or equip something first (i).', 'bad');
      else {
        p.gold -= stock.price;
        p.pack.push(packItem(stock.id));
        say(state, 'Bought ' + stock.name + ' for ' + stock.price + ' gold. ' + stock.note, 'good');
        state.shopStock.splice(index, 1);
      }
    }
    return true;
  }
  if (state.mode === 'shrine') {
    if (key === 'Escape' || key === 'q') { state.mode = 'play'; return true; }
    const index = 'abcdef'.indexOf(key.toLowerCase());
    if (BLESSINGS[index]) buyBlessing(state, BLESSINGS[index]);
    return true;
  }
  if (state.mode === 'look') {
    if (key === 'Escape' || key === 'x') { state.mode = 'play'; state.look = null; return true; }
    const dir = DIRS[key] || DIRS[key.toLowerCase()];
    if (dir && state.look) {
      state.look.x = clamp(state.look.x + dir[0], 0, MAP_W - 1);
      state.look.y = clamp(state.look.y + dir[1], 0, MAP_H - 1);
    }
    return true;
  }
  // Play mode.
  if (state.throwMode) {
    const dir = DIRS[key] || DIRS[key.toLowerCase()];
    const kind = state.throwMode;
    state.throwMode = null;
    if (dir) { throwAt(state, dir[0], dir[1], kind); endTurn(state); }
    return true;
  }
  const dir = DIRS[key] || (key.length === 1 ? DIRS[key.toLowerCase()] : null);
  if (dir) {
    if (movePlayer(state, dir[0], dir[1], shift)) endTurn(state);
    return true;
  }
  switch (key) {
    case '.': case '5': say(state, 'You wait, lantern low, and let the telegraphs spend themselves.'); endTurn(state); break;
    case 'z': case ' ': p.braced = true; say(state, 'You brace: half harm this turn, +stamina.'); endTurn(state); break;
    case 'g': if (pickup(state)) endTurn(state); break;
    case 'i': state.mode = 'pack'; state.packCursor = 0; break;
    case '?': state.mode = 'help'; break;
    case 'x': state.mode = 'look'; state.look = { x: p.x, y: p.y }; break;
    case 'f': state.throwMode = 'stone'; say(state, 'Throw ' + (p.weapon && p.weapon.ranged ? 'an arrow' : 'a stone') + ': which direction?'); break;
    case 'F': state.throwMode = 'bomb'; say(state, 'Throw a cinder bomb: which direction? (3x3 fire, 12)'); break;
    case 'q': {
      const index = p.pack.findIndex((item) => item.id === 'elixir') >= 0 && p.hp < p.maxHp / 3
        ? p.pack.findIndex((item) => item.id === 'elixir')
        : p.pack.findIndex((item) => item.id === 'potion');
      if (index === -1) say(state, 'No potion in the pack. Shops ($) and drops provide.', 'bad');
      else { const item = p.pack.splice(index, 1)[0]; useConsumable(state, item.id); endTurn(state); }
      break;
    }
    case 'e': {
      const index = p.pack.findIndex((item) => item.id === 'bread' || item.id === 'rations');
      if (index === -1) say(state, 'Nothing edible in the pack.', 'bad');
      else {
        const item = p.pack.splice(index, 1)[0];
        if (item.id === 'rations') { p.hp = Math.min(p.maxHp, p.hp + 8); say(state, 'Trail rations: +8 HP.', 'good'); }
        else useConsumable(state, item.id);
        endTurn(state);
      }
      break;
    }
    default: break;
  }
  computeVisible(state);
  return true;
}

/** What the look cursor / focus panel says about a tile. */
export function describeTile(state, x, y) {
  const reg = region(state);
  const enemy = enemyAt(state, x, y);
  if (enemy) return enemy.name + ' (' + enemy.glyph + ') HP ' + enemy.hp + '/' + enemy.maxHp +
    ' atk ' + enemy.atk + (enemy.weak ? ' weak:' + enemy.weak : '') + ' — ' + enemy.note +
    (enemy.intent ? ' INTENT: ' + enemy.intent.label + '.' : '');
  const item = reg.items.find((i) => i.x === x && i.y === y);
  if (item) {
    const def = gearById(item.id) || consumableById(item.id);
    return item.name + ' (' + item.glyph + ')' + (def ? ' — ' + def.note : '') + ' Press g on it to take.';
  }
  const tile = tileAt(state, x, y);
  const names = { '#': 'stone wall', 'T': 'black pine (blocks sight)', 'Y': 'glass tree (blocks sight)',
    '.': reg.def.biome + ' floor', '^': 'high ground (+2 harm) / ember vent in region 4',
    '*': reg.def.hazardName + ' (hurts)', '~': reg.def.hazardName + ' (slows)', ':': 'scree (slides you)',
    '>': 'stair onward to region ' + (state.regionIndex + 2), '<': 'stair back' + (state.regionIndex === 0 ? ' — the way out, once the quest is done' : ''),
    '$': "pedlar's stall (shop)", '_': 'shrine (blessings, lift curses)', '?': 'clue stone — a true clue',
    'C': 'curse stone — bump to shatter it' };
  return names[tile] || tile;
}
