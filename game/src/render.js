// render.js — "lantern-lit ink": a near-black pass, one warm lantern radius
// around @, each biome a two-colour ink wash, explored ground remembered in
// dim ink, and danger always in the same alarm red. The side panel carries
// everything the brief asks a glance to answer: seed, region 1-9, quest,
// true clue, gear, and the nearest enemy's intent. Pure drawing; no rules.

import { HELP_LINES, BLESSINGS } from './data.js';
import { region, tileAt, enemyAt, playerStats, telegraphTiles, describeTile, scoreOf, PACK_MAX } from './engine.js';
import { MAP_W, MAP_H, SOLID } from './world.js';
import { clamp, dist } from './rng.js';

export const VIEW_W = 1280, VIEW_H = 480;
const CELL_W = 15, CELL_H = 18, MAP_X = 10, MAP_Y = 32, COLS = 48, ROWS = 20;
const PANEL_X = MAP_X + COLS * CELL_W + 14;
const INK = '#e8e2d4', DIM = '#8a94a4', FAINT = '#4a5464', ALARM = '#ff3b30', GOLD = '#ffd23f', GOOD = '#7fe08a';

function text(ctx, str, x, y, color = INK, size = 13, bold = false) {
  ctx.fillStyle = color;
  ctx.font = (bold ? 'bold ' : '') + size + 'px "DejaVu Sans Mono", ui-monospace, monospace';
  ctx.textBaseline = 'top';
  ctx.fillText(str, x, y);
}
function wrap(str, width) {
  const words = String(str).split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    if ((line + ' ' + word).trim().length > width && line) { lines.push(line); line = word; }
    else line = (line + ' ' + word).trim();
  }
  if (line) lines.push(line);
  return lines;
}
function bar(ctx, x, y, w, frac, color, label) {
  ctx.fillStyle = '#1c2430'; ctx.fillRect(x, y, w, 11);
  ctx.fillStyle = color; ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, 11);
  text(ctx, label, x + 4, y - 1, '#0a0d12', 11, true);
}

function tileInk(state, tile, reg) {
  if (SOLID.has(tile)) return reg.def.wallInk;
  if (tile === '^') return '#ffd23f';
  if (tile === '*' || tile === '~' || tile === ':') return reg.def.hazardInk;
  if (tile === '>' || tile === '<') return '#ffffff';
  if (tile === '$') return GOLD;
  if (tile === '_') return '#e0c8ff';
  if (tile === '?') return '#7fe0ff';
  if (tile === 'C') return '#c05aff';
  return reg.def.ink;
}

function drawMap(ctx, state) {
  const reg = region(state), p = state.player;
  const camX = clamp(p.x - Math.floor(COLS / 2), 0, Math.max(0, MAP_W - COLS));
  const camY = clamp(p.y - Math.floor(ROWS / 2), 0, Math.max(0, MAP_H - ROWS));
  const telegraphs = telegraphTiles(state);
  ctx.fillStyle = '#0d1117';
  ctx.fillRect(MAP_X - 4, MAP_Y - 4, COLS * CELL_W + 8, ROWS * CELL_H + 8);
  for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLS; col++) {
    const x = camX + col, y = camY + row;
    if (x >= MAP_W || y >= MAP_H) continue;
    const px = MAP_X + col * CELL_W, py = MAP_Y + row * CELL_H;
    const visible = state.visible.has(x + ',' + y);
    const explored = reg.explored[y][x];
    if (!visible && !explored) continue;
    const tile = tileAt(state, x, y);
    if (visible && telegraphs.has(x + ',' + y)) {
      ctx.fillStyle = 'rgba(255,59,48,0.42)';
      ctx.fillRect(px - 1, py - 1, CELL_W, CELL_H);
      text(ctx, '!', px + 4, py - 3, ALARM, 11, true);
    } else if (visible) {
      const d = dist(x, y, p.x, p.y);
      const warm = Math.max(0, 1 - d / (playerStats(state).light + 1));
      ctx.fillStyle = 'rgba(255,180,84,' + (warm * 0.13).toFixed(3) + ')';
      ctx.fillRect(px - 1, py - 1, CELL_W, CELL_H);
    }
    const item = visible ? reg.items.find((i) => i.x === x && i.y === y) : null;
    const enemy = visible ? enemyAt(state, x, y) : null;
    let glyph = tile, color = tileInk(state, tile, reg);
    if (item) { glyph = item.glyph; color = item.kind === 'gold' ? GOLD : '#ffe9a8'; }
    if (enemy) { glyph = enemy.glyph; color = enemy.ink; }
    if (!visible) ctx.globalAlpha = 0.52;
    text(ctx, glyph, px + 2, py + 1, color, 15, !!enemy || tile === '>' || tile === '<');
    ctx.globalAlpha = 1;
    if (enemy && enemy.intent) text(ctx, '!', px + 9, py - 4, ALARM, 12, true);
    if (enemy && enemy.hp < enemy.maxHp) {
      ctx.fillStyle = '#33151a'; ctx.fillRect(px, py + CELL_H - 3, CELL_W - 2, 2);
      ctx.fillStyle = ALARM; ctx.fillRect(px, py + CELL_H - 3, (CELL_W - 2) * enemy.hp / enemy.maxHp, 2);
    }
  }
  // The adventurer, always the brightest glyph on the mountain.
  const px = MAP_X + (p.x - camX) * CELL_W, py = MAP_Y + (p.y - camY) * CELL_H;
  ctx.fillStyle = 'rgba(255,210,63,0.25)';
  ctx.beginPath(); ctx.arc(px + 7, py + 9, 11, 0, Math.PI * 2); ctx.fill();
  text(ctx, '@', px + 1, py, '#ffffff', 17, true);
  if (state.look) {
    const lx = MAP_X + (state.look.x - camX) * CELL_W, ly = MAP_Y + (state.look.y - camY) * CELL_H;
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.strokeRect(lx - 2, ly - 2, CELL_W + 2, CELL_H + 2);
  }
  // Region progress strip: nine regions, where you are, where the quest is.
  for (let i = 0; i < 9; i++) {
    const x = MAP_X + i * 34;
    const done = state.phase === 'return' ? i > state.regionIndex : i < state.regionIndex;
    ctx.fillStyle = i === state.regionIndex ? GOLD : done ? '#2e5d3a' : '#1c2430';
    ctx.fillRect(x, MAP_Y + ROWS * CELL_H + 8, 30, 13);
    text(ctx, String(i + 1), x + 11, MAP_Y + ROWS * CELL_H + 9, i === state.regionIndex ? '#0a0d12' : DIM, 11, true);
  }
  text(ctx, state.phase === 'return' ? 'RETURN: get back to region 1 and out (<)' : 'OUTBOUND: region 9 holds the quest',
    MAP_X + 9 * 34 + 8, MAP_Y + ROWS * CELL_H + 9, state.phase === 'return' ? ALARM : DIM, 12, true);
}

function drawPanel(ctx, state) {
  const reg = region(state), p = state.player, stats = playerStats(state);
  let y = 8;
  const line = (str, color = INK, size = 13, bold = false, dy = 17) => { text(ctx, str, PANEL_X, y, color, size, bold); y += dy; };
  line('seed "' + state.seedText + '"   turn ' + state.turn, DIM, 12, false, 15);
  line(state.weather, DIM, 12);
  line('REGION ' + (state.regionIndex + 1) + '/9  ' + reg.def.name, '#ffffff', 15, true, 19);
  line(reg.def.biome + '  ·  ' + (state.phase === 'return' ? 'RETURN STORM' : 'outbound'), reg.def.accent, 12);
  bar(ctx, PANEL_X, y, 200, p.hp / p.maxHp, p.hp > p.maxHp / 3 ? GOOD : ALARM, 'HP ' + p.hp + '/' + p.maxHp);
  bar(ctx, PANEL_X + 208, y, 130, p.stamina / p.maxStamina, '#7fd4e8', 'STA ' + p.stamina + '/' + p.maxStamina);
  y += 16;
  line('Lv ' + p.level + '  gold ' + p.gold + '  dmg ' + stats.dmg + (stats.element ? ' ' + stats.element : '') +
    '  def ' + stats.def + '  crit ' + stats.crit + '%  light ' + stats.light, INK, 12);
  const statusNames = Object.keys(p.statuses).filter((k) => p.statuses[k] > 0);
  if (statusNames.length || p.braced) line('STATUS: ' + [...statusNames, p.braced ? 'braced' : ''].filter(Boolean).join(', '), ALARM, 12, true);
  y += 2;
  line('QUEST: ' + state.world.quest.title + (state.questDone ? ' — DONE, carry it down!' : ''), GOLD, 13, true);
  for (const l of wrap(state.questDone ? 'Carrying ' + p.carrying + '. Reach region 1 and step out (<).' : state.world.quest.goal, 52)) line(l, INK, 12, false, 15);
  if (state.world.questKind === 'curse') line('Curse stones shattered: ' + state.curseStonesBroken + '/3 (regions 7, 8, 9)', '#c05aff', 12, true);
  const clue = state.cluesFound[state.cluesFound.length - 1];
  line(clue ? 'TRUE CLUE ' + state.cluesFound.length + '/3:' : 'TRUE CLUE: find a ? stone (regions 2, 5)', '#7fe0ff', 12, true, 15);
  if (clue) for (const l of wrap(clue, 52)) line(l, '#bfe8ff', 12, false, 15);
  y += 2;
  line('GEAR (decisions you carry):', GOLD, 13, true, 16);
  const slotLine = (label, gear) => line(' ' + label + ' ' + (gear ? gear.name + (gear.cursed ? ' CURSED' : '') +
    (gear.dmg ? ' dmg' + gear.dmg : '') + (gear.def ? ' def' + gear.def : '') +
    (gear.element ? ' ' + gear.element : '') + (gear.reach ? ' reach' + gear.reach : '') +
    (gear.knock ? ' knock' + gear.knock : '') + (gear.light ? ' light+' + gear.light : '') : '—'), gear && gear.cursed ? ALARM : INK, 12, false, 15);
  slotLine('weapon', p.weapon); slotLine('armor ', p.armor); slotLine('charm ', p.charm);
  line(' pack ' + p.pack.length + '/' + PACK_MAX + ': ' + (p.pack.map((i) => i.name).join(', ') || 'empty'), DIM, 11, false, 14);
  y += 2;
  const focus = state.focus && state.focus.hp > 0 ? state.focus : null;
  if (focus) {
    line('NEAREST THREAT: ' + focus.name + ' (' + focus.glyph + ') HP ' + focus.hp + '/' + focus.maxHp, ALARM, 12, true, 15);
    for (const l of wrap((focus.weak ? 'Weak to ' + focus.weak + '. ' : '') + focus.note, 52)) line(l, '#ffb8b0', 11, false, 14);
    if (focus.intent) line('INTENT: ' + focus.intent.label + '!', ALARM, 12, true, 15);
  } else {
    line('No threat in lantern light. ^ high ground +2 · choke doorways', DIM, 11, false, 14);
    line('Red tiles = telegraphed blow: step off / brace / dash / kill teller', '#ffb8b0', 11, false, 14);
  }
  return y;
}

function drawLog(ctx, state) {
  const x = MAP_X, y0 = VIEW_H - 52;
  ctx.fillStyle = '#0d1117'; ctx.fillRect(x - 4, y0 - 4, COLS * CELL_W + 8, 52);
  const colors = { info: INK, good: GOOD, bad: '#ff8a7a', quest: GOLD };
  const recent = state.log.slice(-3);
  recent.forEach((entry, i) => {
    const lines = wrap(entry.text, 96);
    text(ctx, lines[0] + (lines.length > 1 ? ' ' + lines.slice(1).join(' ') : ''), x, y0 + i * 16,
      colors[entry.kind] || INK, 12, entry.kind === 'quest');
  });
  text(ctx, 'move arrows/WASD/vi · bump=attack · . wait · z brace · Shift dash', PANEL_X, VIEW_H - 36, FAINT, 11);
  text(ctx, 'g take · i pack · q potion · f throw · x look · ? help · N seed', PANEL_X, VIEW_H - 20, FAINT, 11);
  text(ctx, 'Pure ASCII/CSS, no external assets. Credits: entrant (all).', PANEL_X, VIEW_H - 52, FAINT, 11);
}

function overlay(ctx, title, lines, accent = GOLD) {
  ctx.fillStyle = 'rgba(5,8,12,0.88)';
  ctx.fillRect(190, 40, 900, 400);
  ctx.strokeStyle = accent; ctx.lineWidth = 2; ctx.strokeRect(190, 40, 900, 400);
  text(ctx, title, 220, 58, accent, 20, true);
  lines.forEach((l, i) => text(ctx, l.text || l, 220, 96 + i * 21, l.color || INK, l.size || 14, !!l.bold));
}

function drawOverlay(ctx, state) {
  const p = state.player;
  if (state.mode === 'title') {
    overlay(ctx, 'WHEN THE MOUNTAIN CALLS', [
      { text: 'An ASCII roguelike of nine regions, one @, one quest, and a pass that changes behind you.', color: GOLD, bold: true },
      '',
      'Seed "' + state.seedText + '" sets the quest: ' + state.world.quest.title + '.',
      state.world.quest.goal,
      '',
      'A true clue (? stones, regions 2 and 5) points the way. The gear you find',
      'gets you past the danger: elements counter biomes, reach and knockback',
      'move fights onto ground you chose, cursed pieces tempt and stick.',
      '',
      'Every dangerous enemy TELEGRAPHS its blow in red a turn early.',
      'Step off the line, brace (z), dash (Shift+move), choke a doorway,',
      'take the high ground (^), or kill the teller. That choice is the game.',
      '',
      'Finish the quest in region 9, then cross the CHANGED pass back down.',
      'Death is permanent. Press any key to climb. ? for help, N for a new seed.',
    ]);
  } else if (state.mode === 'help') {
    overlay(ctx, 'HELP — how to survive the pass', [...HELP_LINES, '', 'Press any key to return.']);
  } else if (state.mode === 'pack') {
    const lines = p.pack.map((item, i) => ({
      text: (i === state.packCursor ? '> ' : '  ') + 'abcdefgh'[i] + ') ' + item.glyph + ' ' + item.name,
      color: i === state.packCursor ? GOLD : INK, bold: i === state.packCursor,
    }));
    lines.push('', 'Letter selects · Enter equip/use (takes a turn) · x drop · Esc close',
      'Equipped: ' + [p.weapon, p.armor, p.charm].filter(Boolean).map((g) => g.name).join(' · '));
    overlay(ctx, 'PACK ' + p.pack.length + '/' + PACK_MAX + ' — carrying is choosing', lines.length ? lines : ['(empty)']);
  } else if (state.mode === 'shop') {
    const lines = state.shopStock.map((s, i) => 'abcdefg'[i] + ') ' + s.glyph + ' ' + s.name + ' — ' + s.price + ' gold · ' + s.note);
    lines.push('', 'Gold: ' + p.gold + ' · letter buys · Esc leaves');
    overlay(ctx, "PEDLAR'S STALL — gear is decisions you carry", lines);
  } else if (state.mode === 'shrine') {
    const lines = BLESSINGS.map((b, i) => 'abcdef'[i] + ') ' + b.name + ' — ' + b.cost + ' gold · ' + b.note);
    lines.push('', 'Gold: ' + p.gold + ' · letter receives · Esc leaves');
    overlay(ctx, 'ROADSIDE SHRINE — blessings and curse-lifting', lines, '#e0c8ff');
  } else if (state.mode === 'dead' || state.mode === 'won') {
    const won = state.mode === 'won';
    overlay(ctx, won ? 'THE MOUNTAIN LETS YOU GO — YOU WIN' : 'DEATH ENDS THE RUN', [
      { text: state.epitaph, color: won ? GOOD : ALARM, bold: true },
      '',
      'Seed "' + state.seedText + '" · quest: ' + state.world.quest.title + (state.questDone ? ' (done)' : ' (unfinished)'),
      'Regions reached: ' + state.deepest + '/9 · kills ' + state.kills + ' · turns ' + state.turn,
      'Gold earned ' + state.goldEarned + ' · clues found ' + state.cluesFound.length + '/3 · level ' + p.level,
      'Gear at the end: ' + [p.weapon, p.armor, p.charm].filter(Boolean).map((g) => g.name).join(' · '),
      { text: 'SCORE ' + scoreOf(state), color: GOLD, bold: true, size: 18 },
      '',
      'Press N for a new seed, or R to retry this exact mountain.',
      'Permadeath is honest: the seed remembers, even if @ does not.',
    ], won ? GOOD : ALARM);
  } else if (state.mode === 'look' && state.look) {
    const desc = describeTile(state, state.look.x, state.look.y);
    ctx.fillStyle = 'rgba(5,8,12,0.9)';
    ctx.fillRect(MAP_X, VIEW_H - 96, COLS * CELL_W, 40);
    wrap('LOOK: ' + desc, 92).slice(0, 2).forEach((l, i) => text(ctx, l, MAP_X + 8, VIEW_H - 90 + i * 17, GOLD, 13));
  }
}

/** Draw the whole frame: header, map, panel, log, overlay. */
export function draw(ctx, state) {
  ctx.fillStyle = '#0a0d12';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const reg = region(state);
  text(ctx, 'WHEN THE MOUNTAIN CALLS', MAP_X, 6, GOLD, 16, true);
  text(ctx, 'region ' + (state.regionIndex + 1) + '/9 · ' + reg.def.name + ' · ' + state.world.quest.title,
    MAP_X + 310, 8, DIM, 13);
  drawMap(ctx, state);
  drawPanel(ctx, state);
  drawLog(ctx, state);
  drawOverlay(ctx, state);
}
