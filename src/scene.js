import { getSprite, getFrameSize } from './sprites.js';
import { getHeroColor } from './palette.js';

const WIDTH = 640;
const HEIGHT = 176;
const GROUND_Y = 140;
const MARGIN = 40;
const BAR_Y = GROUND_Y - 44;
const MOVE_SPEED = 7;

const ANIMATION_FPS = {
  idle: 8,
  walk: 10,
  run: 12,
  attack: 12,
  block: 10,
  hurt: 10,
  death: 10
};

const ONE_SHOT = {
  attack: true,
  block: true,
  hurt: true,
  death: true
};

const states = new WeakMap();
const visuals = new WeakMap();
const facings = new WeakMap();

let viewMin = -1;
let viewMax = 11;
let lastPlayers = null;
let lastTime = 0;

function drawRect(ctx, pointX, pointY, width, height, color) {
  if (width <= 0 || height <= 0) {
    return;
  }
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(pointX), Math.round(pointY), Math.round(width), Math.round(height));
}

function drawBackground(ctx) {
  drawRect(ctx, 0, 0, WIDTH, HEIGHT, '#e6eef0');
  drawRect(ctx, 0, GROUND_Y - 14, WIDTH, 14, '#d5e0da');
  drawRect(ctx, 40, GROUND_Y - 20, 60, 6, '#d5e0da');
  drawRect(ctx, 220, GROUND_Y - 24, 80, 10, '#d5e0da');
  drawRect(ctx, 470, GROUND_Y - 18, 60, 4, '#d5e0da');
  drawRect(ctx, 0, GROUND_Y, WIDTH, HEIGHT - GROUND_Y, '#cdbb96');
  drawRect(ctx, 0, GROUND_Y, WIDTH, 1, '#a98f68');

  const pebbles = [
    [50, GROUND_Y + 12],
    [160, GROUND_Y + 20],
    [300, GROUND_Y + 10],
    [430, GROUND_Y + 22],
    [560, GROUND_Y + 14]
  ];

  for (const [pointX, pointY] of pebbles) {
    drawRect(ctx, pointX, pointY, 3, 2, '#b8a27d');
  }
}

function getPositionX(position) {
  return MARGIN + (position - viewMin) / (viewMax - viewMin) * (WIDTH - MARGIN * 2);
}

function findDirection(player, players) {
  let nearest = null;

  for (const other of players) {
    if (other === player || other.isDead()) {
      continue;
    }
    if (nearest === null || Math.abs(other.position - player.position) < Math.abs(nearest.position - player.position)) {
      nearest = other;
    }
  }

  if (nearest === null) {
    return 1;
  }
  return nearest.position < player.position ? -1 : 1;
}

function trigger(player, anim, duration) {
  states.set(player, {
    anim,
    start: performance.now(),
    duration
  });
}

function getFacing(player) {
  return facings.has(player) ? facings.get(player) : 1;
}

function getCurrentAnimation(player, now) {
  const state = states.get(player);

  if (player.isDead()) {
    if (state && state.anim === 'death') {
      return state;
    }

    const death = {
      anim: 'death',
      start: now,
      duration: Infinity
    };
    states.set(player, death);
    return death;
  }

  if (!state) {
    return {
      anim: 'idle',
      start: 0,
      duration: 0
    };
  }

  if (state.duration > 0 && now - state.start > state.duration) {
    const idle = {
      anim: 'idle',
      start: 0,
      duration: 0
    };
    states.set(player, idle);
    return idle;
  }

  return state;
}

function getFrameIndex(anim, start, frames, now) {
  const fps = ANIMATION_FPS[anim] || 8;
  const frame = Math.floor((now - start) / (1000 / fps));

  if (ONE_SHOT[anim]) {
    return Math.min(frames - 1, Math.max(0, frame));
  }
  return ((frame % frames) + frames) % frames;
}

function drawFallback(ctx, cx, player) {
  const color = getHeroColor(player.description);
  drawRect(ctx, cx - 5, GROUND_Y - 20, 10, 20, color);
  drawRect(ctx, cx - 4, GROUND_Y - 27, 8, 7, '#d9b38c');
  if (player.isDead()) {
    drawRect(ctx, cx - 10, GROUND_Y - 5, 20, 5, '#8a8578');
  }
}

function drawHealth(ctx, cx, player) {
  const ratio = player.maxLife > 0 ? player.life / player.maxLife : 0;
  const width = 20;
  let color = '#3f7d4f';

  if (ratio <= 0.25) {
    color = '#b0413e';
  } else if (ratio <= 0.5) {
    color = '#c8873f';
  }

  drawRect(ctx, cx - width / 2 - 1, BAR_Y - 1, width + 2, 5, '#3a3a34');
  drawRect(ctx, cx - width / 2, BAR_Y, width * ratio, 3, color);
}

function drawHero(ctx, cx, player, now) {
  const animation = getCurrentAnimation(player, now);
  const sprite = getSprite(player.description, animation.anim);
  const direction = player.isDead() ? 1 : getFacing(player);
  const frame = getFrameSize();

  if (sprite === null) {
    drawFallback(ctx, cx, player);
  } else {
    const index = getFrameIndex(animation.anim, animation.start, sprite.frames, now);
    ctx.save();
    ctx.translate(Math.round(cx), 0);
    if (direction < 0) {
      ctx.scale(-1, 1);
    }

    if (player.isDead()) {
      ctx.filter = 'grayscale(1) brightness(0.7)';
      ctx.globalAlpha = 0.55;
    }

    ctx.drawImage(
      sprite.image,
      index * frame.width, 0, frame.width, frame.height,
      -frame.width / 2, GROUND_Y - 84, frame.width, frame.height
    );
    ctx.restore();
  }

  if (!player.isDead()) {
    drawHealth(ctx, cx, player);
  }
}

function prepareView(players) {
  if (players !== lastPlayers) {
    lastPlayers = players;
    const positions = players.map((player) => player.position);
    let min = Math.min(...positions);
    let max = Math.max(...positions);

    if (max - min < 8) {
      const middle = (min + max) / 2;
      min = middle - 4;
      max = middle + 4;
    } else {
      min -= 1;
      max += 1;
    }

    viewMin = min;
    viewMax = max;
    for (const player of players) {
      visuals.set(player, player.position);
      facings.set(player, findDirection(player, players));
    }
    lastTime = 0;
    return;
  }

  for (const player of players) {
    if (player.position < viewMin + 1) {
      viewMin = player.position - 1;
    }
    if (player.position > viewMax - 1) {
      viewMax = player.position + 1;
    }
  }
}

function updateVisuals(players, dt) {
  const step = MOVE_SPEED * dt;

  for (const player of players) {
    let value = visuals.has(player) ? visuals.get(player) : player.position;

    if (player.isDead()) {
      visuals.set(player, player.position);
      continue;
    }

    const diff = player.position - value;
    if (Math.abs(diff) <= step) {
      value = player.position;
    } else {
      value += Math.sign(diff) * step;
    }
    visuals.set(player, value);
  }
}

export function animateTurn(turn) {
  const { actor, from, to, attack } = turn;

  let actorFacing = null;
  if (to > from) {
    actorFacing = 1;
  } else if (to < from) {
    actorFacing = -1;
  }

  if (attack && attack.enemy) {
    const toEnemy = attack.enemy.position - actor.position;
    if (toEnemy !== 0) {
      actorFacing = Math.sign(toEnemy);
    }

    const toActor = actor.position - attack.enemy.position;
    if (toActor !== 0) {
      facings.set(attack.enemy, Math.sign(toActor));
    }
  }

  if (actorFacing !== null) {
    facings.set(actor, actorFacing);
  }

  if (!attack || attack.status === 'out-of-range') {
    trigger(actor, Math.abs(to - from) > 1 ? 'run' : 'walk', 600);
    return;
  }

  trigger(actor, 'attack', 350);

  const target = attack.enemy;
  if (!target) {
    return;
  }

  if (attack.status === 'blocked') {
    trigger(target, 'block', 300);
  } else if (attack.status === 'dodged') {
    trigger(target, 'idle', 250);
  } else if (attack.status === 'hit') {
    trigger(target, 'hurt', 300);

    if (target.isDead()) {
      trigger(target, 'death', Infinity);
    }
  }
}

export function settleScene(players) {
  lastPlayers = players;
  for (const player of players) {
    visuals.set(player, player.position);

    const dead = player.isDead();
    states.set(player, {
      anim: dead ? 'death' : 'idle',
      start: 0,
      duration: dead ? Infinity : 0
    });
  }
}

export function isBusy() {
  const now = performance.now();
  if (!lastPlayers) {
    return false;
  }

  for (const player of lastPlayers) {
    const value = visuals.get(player);
    if (value !== undefined && Math.abs(value - player.position) > 0.02) {
      return true;
    }

    const state = states.get(player);
    if (state && state.anim !== 'death' && now - state.start < state.duration) {
      return true;
    }
  }
  return false;
}

export function drawScene(canvas, players) {
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const now = performance.now();
  const dt = lastTime === 0 ? 0 : Math.min(0.15, (now - lastTime) / 1000);
  lastTime = now;

  drawBackground(ctx);

  if (players.length === 0) {
    return;
  }

  prepareView(players);
  updateVisuals(players, dt);

  const groups = new Map();
  for (const player of players) {
    if (!groups.has(player.position)) {
      groups.set(player.position, []);
    }
    groups.get(player.position).push(player);
  }

  for (const [position, group] of groups) {
    group.forEach((player, index) => {
      const offset = (index - (group.length - 1) / 2) * 24;
      const value = visuals.has(player) ? visuals.get(player) : player.position;
      const cx = Math.max(22, Math.min(WIDTH - 22, getPositionX(value) + offset));
      drawHero(ctx, cx, player, now);
    });

    const labelX = getPositionX(position);
    const labelText = String(position);
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    const chipWidth = Math.max(16, Math.round(ctx.measureText(labelText).width) + 8);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.fillRect(Math.round(labelX - chipWidth / 2), GROUND_Y + 6, chipWidth, 12);
    ctx.fillStyle = '#3a2f1e';
    ctx.fillText(labelText, labelX, GROUND_Y + 15);
  }
}
