// world.js — building the mountain. One seed builds nine connected regions,
// west to east, each a hand-shaped-feeling knot of rooms and corridors in its
// own biome ink, with its own enemy table, hazards, gear, and (in the right
// regions) a shop, a shrine, a true clue stone, or a curse stone. Region 9
// holds the quest's guard. Nothing here knows about turns; engine.js plays
// the world this file builds.

import { Rng, dist } from './rng.js';
import { REGIONS, ENEMIES, GEAR, CONSUMABLES, QUESTS } from './data.js';

export const MAP_W = 58;
export const MAP_H = 30;
export const SOLID = new Set(['#', 'T', 'Y']);
export const HAZARDS = new Set(['*', '~', '^', ':']);

export function gearById(id) { return GEAR.find((g) => g.id === id); }
export function consumableById(id) { return CONSUMABLES.find((c) => c.id === id); }

/** One enemy instance from its kind, scaled a little by depth into the pass. */
export function makeEnemy(kind, x, y, regionIndex, rng, elite = false) {
  const base = ENEMIES[kind];
  const depth = Math.max(0, regionIndex - 1);
  const hp = Math.round((base.hp + depth * 1.6) * (elite ? 1.7 : 1));
  return {
    kind, glyph: base.glyph, name: (elite ? 'storm-marked ' : '') + base.name,
    x, y, hp, maxHp: hp, atk: base.atk + Math.floor(depth / 3) + (elite ? 2 : 0),
    def: base.def, xp: base.xp + depth, ai: base.ai, ink: base.ink,
    weak: base.weak, resist: base.resist || null, note: base.note,
    intent: null, cooldown: 0, statuses: {}, awake: false, elite,
    homeX: x, homeY: y, summonCd: rng ? rng.int(2, 5) : 3,
  };
}

function blankTiles(wall) {
  return Array.from({ length: MAP_H }, () => Array(MAP_W).fill(wall));
}
function carve(tiles, x, y, ch) {
  if (x > 0 && y > 0 && x < MAP_W - 1 && y < MAP_H - 1) tiles[y][x] = ch;
}
function carveRoom(tiles, room, floor) {
  for (let y = room.y; y < room.y + room.h; y++)
    for (let x = room.x; x < room.x + room.w; x++) carve(tiles, x, y, floor);
}
function carveCorridor(tiles, ax, ay, bx, by, floor, rng) {
  // L-shaped, with the elbow chosen by the seed so no two passes bend alike.
  let x = ax, y = ay;
  const horizontalFirst = rng.chance(0.5);
  const stepX = () => { while (x !== bx) { x += Math.sign(bx - x); carve(tiles, x, y, floor); } };
  const stepY = () => { while (y !== by) { y += Math.sign(by - y); carve(tiles, x, y, floor); } };
  carve(tiles, x, y, floor);
  if (horizontalFirst) { stepX(); stepY(); } else { stepY(); stepX(); }
}
function openTiles(tiles, floor) {
  const out = [];
  for (let y = 1; y < MAP_H - 1; y++)
    for (let x = 1; x < MAP_W - 1; x++)
      if (tiles[y][x] === floor) out.push({ x, y });
  return out;
}
function farTile(rng, tiles, floor, from, minDist, taken) {
  const spots = openTiles(tiles, floor).filter(
    (p) => dist(p.x, p.y, from.x, from.y) >= minDist && !taken.has(p.x + ',' + p.y));
  if (!spots.length) return null;
  const p = rng.pick(spots);
  taken.add(p.x + ',' + p.y);
  return p;
}

/** Build one region: rooms, corridors, terrain, inhabitants, furniture. */
function buildRegion(rng, index, questKind) {
  const def = REGIONS[index];
  const tiles = blankTiles(def.wall);
  const rooms = [];
  const roomCount = rng.int(7, 10);
  for (let tries = 0; tries < 300 && rooms.length < roomCount; tries++) {
    const w = rng.int(6, 12), h = rng.int(4, 7);
    const room = { x: rng.int(1, MAP_W - w - 2), y: rng.int(1, MAP_H - h - 2), w, h };
    room.cx = room.x + Math.floor(w / 2); room.cy = room.y + Math.floor(h / 2);
    if (rooms.some((r) => room.x < r.x + r.w + 1 && room.x + room.w + 1 > r.x &&
                          room.y < r.y + r.h + 1 && room.y + room.h + 1 > r.y)) continue;
    rooms.push(room);
  }
  rooms.sort((a, b) => a.cx - b.cx);
  for (const room of rooms) carveRoom(tiles, room, def.floor);
  for (let i = 1; i < rooms.length; i++)
    carveCorridor(tiles, rooms[i - 1].cx, rooms[i - 1].cy, rooms[i].cx, rooms[i].cy, def.floor, rng);
  // A loop corridor, so fights have a second door and chases have a choice.
  if (rooms.length > 4)
    carveCorridor(tiles, rooms[1].cx, rooms[1].cy, rooms[rooms.length - 2].cx, rooms[rooms.length - 2].cy, def.floor, rng);

  const entryRoom = rooms[0], exitRoom = rooms[rooms.length - 1];
  const entry = { x: entryRoom.cx, y: entryRoom.cy };
  const exit = { x: exitRoom.cx, y: exitRoom.cy };
  const taken = new Set([entry.x + ',' + entry.y, exit.x + ',' + exit.y]);

  // Terrain that makes positioning a decision: high ground, hazards, cover.
  const floors = openTiles(tiles, def.floor);
  for (const p of floors) {
    if (taken.has(p.x + ',' + p.y) || dist(p.x, p.y, entry.x, entry.y) < 3) continue;
    const roll = rng.next();
    if (roll < 0.045) tiles[p.y][p.x] = '^';            // high ground / vents
    else if (roll < 0.045 + 0.055 + index * 0.004) tiles[p.y][p.x] = def.hazard;
    else if (roll < 0.13 && (def.wall === 'T' || def.wall === 'Y')) tiles[p.y][p.x] = def.wall;
  }
  // The quest altar clearing in region 9 stays readable: floor, ringed by ^.
  if (index === 8) {
    for (let y = exit.y - 3; y <= exit.y + 3; y++)
      for (let x = exit.x - 4; x <= exit.x + 4; x++) {
        if (x <= 0 || y <= 0 || x >= MAP_W - 1 || y >= MAP_H - 1) continue;
        tiles[y][x] = (Math.abs(x - exit.x) === 4 || Math.abs(y - exit.y) === 3) ? '^' : def.floor;
      }
  }
  tiles[entry.y][entry.x] = index === 0 ? '<' : '<';
  tiles[exit.y][exit.x] = index === 8 ? '_' : '>';

  const region = {
    index, def, tiles, rooms, entry, exit, items: [], enemies: [],
    explored: Array.from({ length: MAP_H }, () => Array(MAP_W).fill(false)),
    shop: null, shrine: null, clueStone: null, curseStone: null, visited: false,
    transformed: false,
  };

  // Inhabitants: count and kind from the biome table, kept off the doorstep.
  const enemyCount = 4 + Math.floor(index * 0.8) + rng.int(0, 2);
  for (let i = 0; i < enemyCount; i++) {
    const spot = farTile(rng, tiles, def.floor, entry, 7, taken);
    if (!spot) break;
    region.enemies.push(makeEnemy(rng.pick(def.enemies), spot.x, spot.y, index, rng));
  }
  if (index === 8) {
    const guardKind = QUESTS[questKind].guard;
    region.enemies.push(makeEnemy(guardKind, exit.x + 2, exit.y, index, rng));
    region.enemies.push(makeEnemy('summitguard', exit.x - 3, exit.y - 2, index, rng));
    region.enemies.push(makeEnemy(rng.pick(def.enemies), exit.x - 3, exit.y + 2, index, rng));
  }

  // Gear and supplies: two honest finds per region, better deeper in.
  const gearPool = GEAR.filter((g) => g.price > 0 && g.price <= 30 + index * 14);
  for (let i = 0; i < 2; i++) {
    const spot = farTile(rng, tiles, def.floor, entry, 5, taken);
    if (spot) region.items.push(makeItem(rng.pick(gearPool).id, spot.x, spot.y));
  }
  for (let i = 0; i < 2; i++) {
    const spot = farTile(rng, tiles, def.floor, entry, 4, taken);
    if (spot) region.items.push(makeItem(rng.pick(CONSUMABLES).id, spot.x, spot.y));
  }
  const goldSpot = farTile(rng, tiles, def.floor, entry, 6, taken);
  if (goldSpot) region.items.push({ kind: 'gold', id: 'gold', glyph: '$', name: 'a purse of toll-gold',
                                    amount: rng.int(12, 30) + index * 4, x: goldSpot.x, y: goldSpot.y });

  // Furniture with a job: shops, shrines, clue stones, curse stones.
  const place = (minDist) => farTile(rng, tiles, def.floor, entry, minDist, taken);
  if ([1, 4, 6].includes(index)) { const s = place(6); if (s) { region.shop = s; tiles[s.y][s.x] = '$'; } }
  if ([2, 5, 7].includes(index)) { const s = place(6); if (s) { region.shrine = s; tiles[s.y][s.x] = '_'; } }
  if ([1, 4].includes(index)) { const s = place(5); if (s) { region.clueStone = s; tiles[s.y][s.x] = '?'; } }
  if (questKind === 'curse' && [6, 7, 8].includes(index)) {
    const s = index === 8 ? { x: exit.x, y: exit.y - 2 } : place(9);
    if (s) { region.curseStone = { ...s, broken: false }; tiles[s.y][s.x] = 'C'; }
  }
  return region;
}

/** A floor item instance from a gear or consumable id. */
export function makeItem(id, x, y) {
  const gear = gearById(id);
  if (gear) return { kind: 'gear', id, glyph: gear.glyph, name: gear.name, x, y };
  const con = consumableById(id);
  return { kind: 'consumable', id, glyph: con.glyph, name: con.name, x, y };
}

// The gear answer to each quest is guaranteed to exist on the pass, in a
// region early enough to matter — the clue is true, and so is the mountain.
const QUEST_COUNTER_GEAR = {
  relic: ['frostbrand', 'frostcharm'],
  curse: ['stormlance', 'salt'],
  beast: ['emberblade', 'embercharm'],
};
const GUARANTEED_GEAR = [
  [0, 'knife'], [1, 'lantern'], [1, 'spear'], [2, 'waxcoat'], [3, 'hammer'],
  [4, 'windboots'], [5, 'glassmail'], [6, 'heartcharm'], [7, 'summitmail'],
];

/** Build the whole run: quest, nine regions, guaranteed gear, clue order. */
export function buildWorld(seedText) {
  const root = new Rng(seedText);
  const questKind = root.pick(['relic', 'curse', 'beast']);
  const regions = REGIONS.map((_, i) => buildRegion(root.fork('region-' + i), i, questKind));
  const drop = (regionIndex, id) => {
    const region = regions[regionIndex];
    const rng = root.fork('drop-' + regionIndex + '-' + id);
    const spot = farTile(rng, region.tiles, region.def.floor, region.entry, 4, new Set());
    if (spot) region.items.push(makeItem(id, spot.x, spot.y));
  };
  for (const [regionIndex, id] of GUARANTEED_GEAR) drop(regionIndex, id);
  drop(3, QUEST_COUNTER_GEAR[questKind][0]);
  drop(5, QUEST_COUNTER_GEAR[questKind][1]);
  drop(0, 'potion'); drop(2, 'potion'); drop(6, 'elixir');
  return { seedText: String(seedText), questKind, quest: QUESTS[questKind], regions };
}

/**
 * The return trip: once the quest is settled the pass changes behind you.
 * Storm hazards bloom, some floors collapse to scree, and storm-marked
 * elites wake in every region you must cross again. Called once by engine.
 */
export function transformForReturn(world, rng) {
  for (const region of world.regions) {
    if (region.transformed) continue;
    region.transformed = true;
    const floors = openTiles(region.tiles, region.def.floor);
    for (const p of floors) {
      if (dist(p.x, p.y, region.entry.x, region.entry.y) < 2) continue;
      if (dist(p.x, p.y, region.exit.x, region.exit.y) < 2) continue;
      const roll = rng.next();
      if (roll < 0.05) region.tiles[p.y][p.x] = ':';
      else if (roll < 0.09) region.tiles[p.y][p.x] = region.def.hazard;
    }
    const eliteKinds = ['stormwolf', 'awakened', 'galeimp'];
    const count = 2 + Math.floor(region.index / 3);
    for (let i = 0; i < count; i++) {
      const spot = farTile(rng, region.tiles, region.def.floor, region.entry, 8, new Set());
      if (spot) region.enemies.push(makeEnemy(rng.pick(eliteKinds), spot.x, spot.y, region.index, rng, true));
    }
  }
}
