import { Battle } from './battle.js';
import { formatNumber } from './format.js';
import { animateTurn, drawScene, isBusy, settleScene } from './scene.js';
import { loadSprites } from './sprites.js';
import { getHeroColor } from './palette.js';
import {
  Archer,
  Crossbowman,
  Demiurge,
  Dwarf,
  Mage,
  Warrior
} from './players.js';
import { Arm, Axe, Bow, Knife, LongBow, Staff, StormStaff, Sword } from './weapons.js';

const roster = document.querySelector('#roster-body');
const journal = document.querySelector('#journal');
const scene = document.querySelector('#scene');
const weaponBody = document.querySelector('#weapon-body');
const statusText = document.querySelector('#status');
const newButton = document.querySelector('#new-battle');
const stepButton = document.querySelector('#step');
const autoButton = document.querySelector('#auto');
const allButton = document.querySelector('#show-all');

const setup = [
  [Warrior, 'Рагнар'],
  [Archer, 'Эйрик'],
  [Mage, 'Вёльва'],
  [Dwarf, 'Двалин'],
  [Crossbowman, 'Сигурд'],
  [Demiurge, 'Один']
];

let players = [];
let log = [];
let battle = null;
let changes = [];
let autoTimer = null;
let autoOn = false;

function createPlayers() {
  const slots = [
    0,
    2,
    4,
    6,
    8,
    10,
    12,
    14
  ];

  for (let i = slots.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = slots[i];
    slots[i] = slots[j];
    slots[j] = temp;
  }

  const chosen = slots.slice(0, setup.length).sort((left, right) => left - right);
  return setup.map(([PlayerClass, name], index) => new PlayerClass(chosen[index], name));
}

function createEmptyChanges() {
  return setup.map(() => ({
    life: 0,
    magic: 0,
    position: 0,
    weapon: false
  }));
}

function takeSnapshot() {
  return players.map((player) => ({
    life: player.life,
    magic: player.magic,
    position: player.position,
    weapon: player.weapon.name
  }));
}

function computeChanges(before) {
  return players.map((player, index) => ({
    life: player.life - before[index].life,
    magic: player.magic - before[index].magic,
    position: player.position - before[index].position,
    weapon: player.weapon.name !== before[index].weapon
  }));
}

function createDeltaSpan(value, kind) {
  const span = document.createElement('span');
  span.className = `delta delta--${kind}`;
  span.textContent = `(${value > 0 ? '+' : ''}${formatNumber(value)})`;
  return span;
}

function appendDelta(cell, value, kind) {
  if (value === 0) {
    return;
  }
  cell.append(' ', createDeltaSpan(value, kind));
}

function renderRoster() {
  roster.replaceChildren();
  players.forEach((player, index) => {
    const change = changes[index];
    const row = document.createElement('tr');
    const cells = [];

    const nameCell = document.createElement('td');
    const swatch = document.createElement('span');
    swatch.className = 'swatch';
    swatch.style.background = getHeroColor(player.description);
    nameCell.append(swatch, ' ', player.name);
    cells.push(nameCell);

    const lifeCell = document.createElement('td');
    lifeCell.textContent = formatNumber(player.life);
    appendDelta(lifeCell, change.life, change.life < 0 ? 'bad' : 'good');
    cells.push(lifeCell);

    const magicCell = document.createElement('td');
    magicCell.textContent = formatNumber(player.magic);
    appendDelta(magicCell, change.magic, change.magic < 0 ? 'bad' : 'good');
    cells.push(magicCell);

    const positionCell = document.createElement('td');
    positionCell.textContent = formatNumber(player.position);
    appendDelta(positionCell, change.position, 'neutral');
    cells.push(positionCell);

    const weaponCell = document.createElement('td');
    weaponCell.textContent = `${player.weapon.name} · ${formatNumber(player.weapon.getDamage())}`;
    if (change.weapon) {
      const note = document.createElement('span');
      note.className = 'delta delta--neutral';
      note.textContent = '(сменилось)';
      weaponCell.append(' ', note);
    }
    cells.push(weaponCell);

    const statusCell = document.createElement('td');
    statusCell.textContent = player.isDead() ? 'пал' : 'жив';
    cells.push(statusCell);

    for (const cell of cells) {
      row.append(cell);
    }
    if (player.isDead()) {
      row.classList.add('is-out');
    }
    roster.append(row);
  });

  drawScene(scene, players);
}

function renderJournal() {
  journal.textContent = log.join('\n');
}

function updateAutoLabel() {
  autoButton.textContent = autoOn ? 'Пауза' : 'Авто';
}

function stopAuto() {
  autoOn = false;
  if (autoTimer !== null) {
    clearTimeout(autoTimer);
    autoTimer = null;
  }
  updateAutoLabel();
}

function advanceAuto() {
  if (!autoOn) {
    return;
  }
  if (isBusy()) {
    autoTimer = setTimeout(advanceAuto, 60);
    return;
  }

  if (!stepBattle()) {
    stopAuto();
    return;
  }
  autoTimer = setTimeout(advanceAuto, 80);
}

function startAuto() {
  if (autoOn) {
    return;
  }
  autoOn = true;
  updateAutoLabel();
  advanceAuto();
}

function toggleAuto() {
  if (autoOn) {
    stopAuto();
  } else {
    startAuto();
  }
}

function startBattle() {
  stopAuto();
  players = createPlayers();
  log = [];
  battle = new Battle(players);
  changes = createEmptyChanges();
  statusText.textContent = 'Дружина готова к битве';

  renderRoster();
  renderJournal();
}

function stepBattle() {
  if (battle === null) {
    return false;
  }

  const before = takeSnapshot();
  const step = battle.next();
  if (step.done) {
    battle = null;
    return false;
  }

  if (step.line !== null) {
    log.push(step.line);
  }
  if (step.turn !== null) {
    animateTurn(step.turn);
  }

  changes = computeChanges(before);
  renderRoster();
  renderJournal();
  if (step.line !== null) {
    journal.scrollTop = journal.scrollHeight;
  }

  if (step.winner !== null) {
    statusText.textContent = `Победитель битвы: ${step.winner.name}`;
  } else if (step.line === 'Победителя нет.') {
    statusText.textContent = 'Победителя нет';
  } else {
    statusText.textContent = 'Бой идёт';
  }
  return true;
}

function showAllLines() {
  stopAuto();

  while (stepBattle()) {
    // stepBattle возвращает false после записи результата
  }

  settleScene(players);

  drawScene(scene, players);
}

function renderWeaponHelp() {
  const weaponClasses = [
    Arm,
    Bow,
    Sword,
    Knife,
    Staff,
    LongBow,
    Axe,
    StormStaff
  ];

  weaponBody.replaceChildren();

  for (const WeaponClass of weaponClasses) {
    const weapon = new WeaponClass();
    const row = document.createElement('tr');
    const values = [
      weapon.name,
      formatNumber(weapon.attack),
      weapon.durability === Infinity ? '∞' : weapon.durability,
      weapon.range
    ];

    for (const value of values) {
      const cell = document.createElement('td');
      cell.textContent = value;
      row.append(cell);
    }
    weaponBody.append(row);
  }
}

newButton.addEventListener('click', startBattle);
stepButton.addEventListener('click', stepBattle);
autoButton.addEventListener('click', toggleAuto);
allButton.addEventListener('click', showAllLines);

renderWeaponHelp();

loadSprites()
  .then(() => startBattle())
  .catch(() => startBattle());

setInterval(() => drawScene(scene, players), 80);
