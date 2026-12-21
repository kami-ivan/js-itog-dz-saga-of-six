import { jest } from '@jest/globals';
import {
  Arm,
  Archer,
  Axe,
  Bow,
  Crossbowman,
  Demiurge,
  Dwarf,
  Knife,
  LongBow,
  Mage,
  Player,
  Staff,
  StormStaff,
  Sword,
  Warrior
} from '../src/index.js';

afterEach(() => jest.restoreAllMocks());

test.each([
  [
    Player,
    100,
    20,
    1,
    10,
    5,
    10,
    'Игрок',
    Arm
  ],
  [
    Warrior,
    120,
    20,
    2,
    10,
    5,
    10,
    'Воин',
    Sword
  ],
  [
    Archer,
    80,
    35,
    1,
    5,
    10,
    10,
    'Лучник',
    Bow
  ],
  [
    Mage,
    70,
    100,
    1,
    5,
    8,
    10,
    'Маг',
    Staff
  ],
  [
    Dwarf,
    130,
    20,
    2,
    15,
    5,
    20,
    'Гном',
    Axe
  ],
  [
    Crossbowman,
    85,
    35,
    1,
    8,
    20,
    15,
    'Арбалетчик',
    LongBow
  ],
  [
    Demiurge,
    80,
    120,
    1,
    6,
    8,
    12,
    'Демиург',
    StormStaff
  ]
])('%p получает характеристики и начальное оружие', (
  PlayerClass, life, magic, speed, attack, agility, luck, description, WeaponClass
) => {
  const player = new PlayerClass(5, 'Боец');
  expect(player).toMatchObject({
    life,
    magic,
    speed,
    attack,
    agility,
    luck,
    description,
    position: 5,
    name: 'Боец'
  });
  expect(player.weapon).toBeInstanceOf(WeaponClass);
});

test('улучшенные классы наследуют базовые', () => {
  expect(new Dwarf(0, 'Гном')).toBeInstanceOf(Warrior);
  expect(new Crossbowman(0, 'Арбалетчик')).toBeInstanceOf(Archer);
  expect(new Demiurge(0, 'Демиург')).toBeInstanceOf(Mage);
});

test('getLuck считает коэффициент от удачи и случайного числа', () => {
  jest.spyOn(Math, 'random').mockReturnValue(0.5);
  const player = new Player(0, 'Боец');
  expect(player.getLuck()).toBeCloseTo(0.6);
});

test('базовый getDamage зависит от дистанции и дальности оружия', () => {
  const player = new Player(0, 'Боец');
  player.weapon = new Bow();
  jest.spyOn(player, 'getLuck').mockReturnValue(0.5);
  expect(player.getDamage(2)).toBeCloseTo(5);
  expect(player.getDamage(4)).toBe(0);
});

test('takeDamage снижает здоровье и isDead срабатывает на нуле', () => {
  const player = new Player(0, 'Боец');
  player.takeDamage(30);
  expect(player.life).toBe(70);
  player.takeDamage(100);
  expect(player.life).toBe(0);
  expect(player.isDead()).toBe(true);
});

test('движение ограничено скоростью и учитывает направление', () => {
  const warrior = new Warrior(6, 'Воин');
  warrior.moveLeft(5);
  expect(warrior.position).toBe(4);
  warrior.moveRight(2);
  expect(warrior.position).toBe(6);
  warrior.moveRight(1);
  expect(warrior.position).toBe(7);
  warrior.move(-5);
  expect(warrior.position).toBe(5);
});

test('порог блока строгий', () => {
  const player = new Player(0, 'Боец');
  const luck = jest.spyOn(player, 'getLuck').mockReturnValue(0.9);
  expect(player.isAttackBlocked()).toBe(false);
  luck.mockReturnValue(0.91);
  expect(player.isAttackBlocked()).toBe(true);
});

test('порог уклонения строгий', () => {
  const player = new Player(0, 'Боец');
  const luck = jest.spyOn(player, 'getLuck').mockReturnValue(0.92);
  expect(player.dodged()).toBe(false);
  luck.mockReturnValue(0.93);
  expect(player.dodged()).toBe(true);
});

test('takeAttack: блок изнашивает оружие, уклонение без урона, иначе урон', () => {
  const warrior = new Warrior(0, 'Воин');
  const block = jest.spyOn(warrior, 'isAttackBlocked').mockReturnValue(true);
  const dodge = jest.spyOn(warrior, 'dodged').mockReturnValue(true);
  expect(warrior.takeAttack(20)).toBe('blocked');
  expect(warrior.weapon.durability).toBe(480);
  expect(dodge).not.toHaveBeenCalled();
  block.mockReturnValue(false);
  expect(warrior.takeAttack(20)).toBe('dodged');
  expect(warrior.life).toBe(120);
  dodge.mockReturnValue(false);
  expect(warrior.takeAttack(20)).toBe('hit');
  expect(warrior.life).toBe(100);
});

test('checkWeapon меняет сломанное оружие по цепочке класса', () => {
  const warrior = new Warrior(0, 'Воин');
  warrior.weapon.takeDamage(500);
  expect(warrior.checkWeapon()).toBe(true);
  expect(warrior.weapon).toBeInstanceOf(Knife);
  warrior.weapon.takeDamage(300);
  expect(warrior.checkWeapon()).toBe(true);
  expect(warrior.weapon).toBeInstanceOf(Arm);
  expect(warrior.checkWeapon()).toBe(false);
});

test('воин при здоровье ниже половины и удаче > 0.8 уводит урон в ману', () => {
  const warrior = new Warrior(0, 'Воин');
  warrior.life = 50;
  jest.spyOn(warrior, 'getLuck').mockReturnValue(0.9);
  warrior.takeDamage(5);
  expect(warrior.life).toBe(50);
  expect(warrior.magic).toBe(15);
});

test('воин без нужной удачи получает урон в здоровье', () => {
  const warrior = new Warrior(0, 'Воин');
  warrior.life = 50;
  jest.spyOn(warrior, 'getLuck').mockReturnValue(0.8);
  warrior.takeDamage(5);
  expect(warrior.life).toBe(45);
  expect(warrior.magic).toBe(20);
});

test('маг при мане больше половины берёт половину урона и тратит 12 маны', () => {
  const mage = new Mage(0, 'Маг');
  mage.takeDamage(50);
  expect(mage.life).toBe(45);
  expect(mage.magic).toBe(88);
});

test('маг при мане не больше половины берёт полный урон', () => {
  const mage = new Mage(0, 'Маг');
  mage.magic = 50;
  mage.takeDamage(20);
  expect(mage.life).toBe(50);
  expect(mage.magic).toBe(50);
});

test('гном уменьшает каждый шестой удар при удаче > 0.5', () => {
  const dwarf = new Dwarf(0, 'Гном');
  jest.spyOn(dwarf, 'getLuck').mockReturnValue(0.6);
  for (let hit = 0; hit < 6; hit += 1) {
    dwarf.takeDamage(10);
  }
  expect(dwarf.life).toBe(75);
});

test('лучник бьёт сильнее с ростом дистанции в пределах дальности', () => {
  const archer = new Archer(0, 'Лучник');
  jest.spyOn(archer, 'getLuck').mockReturnValue(0.5);
  expect(archer.getDamage(1)).toBeCloseTo(2.5);
  expect(archer.getDamage(3)).toBeCloseTo(7.5);
  expect(archer.getDamage(4)).toBe(0);
});

test('демиург усиливает урон в 1.5 при мане > 0 и удаче > 0.6', () => {
  const demiurge = new Demiurge(0, 'Демиург');
  const luck = jest.spyOn(demiurge, 'getLuck').mockReturnValue(0.7);
  expect(demiurge.getDamage(1)).toBeCloseTo(16.8);
  luck.mockReturnValue(0.6);
  expect(demiurge.getDamage(1)).toBeCloseTo(9.6);
  demiurge.magic = 0;
  luck.mockReturnValue(0.7);
  expect(demiurge.getDamage(1)).toBeCloseTo(11.2);
});

test('tryAttack вне дальности ничего не меняет', () => {
  const warrior = new Warrior(0, 'Воин');
  const enemy = new Archer(2, 'Лучник');
  const result = warrior.tryAttack(enemy);
  expect(result.status).toBe('out-of-range');
  expect(warrior.weapon.durability).toBe(500);
  expect(enemy.life).toBe(80);
});

test('tryAttack при совпадении позиций отбрасывает цель и удваивает урон', () => {
  const warrior = new Warrior(0, 'Воин');
  const enemy = new Archer(0, 'Лучник');
  jest.spyOn(warrior, 'getLuck').mockReturnValue(0.5);
  jest.spyOn(enemy, 'isAttackBlocked').mockReturnValue(false);
  jest.spyOn(enemy, 'dodged').mockReturnValue(false);
  const result = warrior.tryAttack(enemy);
  expect(result.status).toBe('hit');
  expect(result.damage).toBeCloseTo(35);
  expect(enemy.position).toBe(1);
  expect(enemy.life).toBeCloseTo(45);
});

test('chooseEnemy выбирает живого врага с минимальным здоровьем', () => {
  const player = new Player(0, 'Игрок');
  const weak = new Archer(1, 'Слабый');
  weak.life = 30;
  const strong = new Warrior(2, 'Сильный');
  const dead = new Mage(3, 'Мёртвый');
  dead.life = 0;
  expect(player.chooseEnemy([
    player,
    weak,
    strong,
    dead
  ])).toBe(weak);
  expect(player.chooseEnemy([player])).toBeNull();
});

test('turn двигает бойца к врагу и атакует', () => {
  const log = jest.spyOn(console, 'log').mockImplementation(() => {});
  const warrior = new Warrior(0, 'Воин');
  const enemy = new Archer(2, 'Лучник');
  jest.spyOn(warrior, 'getLuck').mockReturnValue(0.5);
  jest.spyOn(enemy, 'isAttackBlocked').mockReturnValue(false);
  jest.spyOn(enemy, 'dodged').mockReturnValue(false);
  const turn = warrior.turn([warrior, enemy]);
  expect(turn.from).toBe(0);
  expect(turn.to).toBe(2);
  expect(turn.attack.status).toBe('hit');
  expect(turn.line).toBe('Воин переходит с 0 на 2; Лучник получает 35 урона.');
  expect(log).toHaveBeenCalledTimes(1);
  expect(log).toHaveBeenCalledWith(turn.line);
});

test('ход без противника не создаёт строку в журнале', () => {
  const player = new Player(0, 'Игрок');
  const onLine = jest.fn();
  expect(player.turn([player], onLine)).toBeNull();
  expect(onLine).not.toHaveBeenCalled();
});

test('сообщение при совпадении позиций учитывает потерю здоровья и маны мага', () => {
  const warrior = new Warrior(1, 'Воин');
  const mage = new Mage(1, 'Маг');
  const onLine = jest.fn();
  jest.spyOn(warrior, 'getLuck').mockReturnValue(0.5);
  jest.spyOn(mage, 'getLuck').mockReturnValue(0.2);

  const turn = warrior.turn([warrior, mage], onLine);
  expect(onLine).toHaveBeenCalledTimes(1);
  expect(onLine).toHaveBeenCalledWith(turn.line);
  expect(turn.line).toContain('остаётся на позиции 1');
  expect(turn.line).toContain('Маг получает 17.5 урона и тратит 12 маны');
});

test('при защите воина журнал учитывает только потраченную ману', () => {
  const player = new Player(0, 'Игрок');
  const warrior = new Warrior(1, 'Воин');
  warrior.life = 50;
  jest.spyOn(player, 'getLuck').mockReturnValue(0.5);
  jest.spyOn(warrior, 'isAttackBlocked').mockReturnValue(false);
  jest.spyOn(warrior, 'dodged').mockReturnValue(false);
  jest.spyOn(warrior, 'getLuck').mockReturnValue(0.9);

  const turn = player.turn([player, warrior], null);
  expect(turn.line).toBe('Игрок переходит с 0 на 1; Воин тратит 11 маны.');
  expect(warrior.life).toBe(50);
  expect(warrior.magic).toBe(9);
});

test.each([
  Warrior,
  Archer,
  Mage,
  Dwarf,
  Crossbowman,
  Demiurge
])('%p после двух блоков со сломанным оружием остаётся с рукой', (PlayerClass) => {
  const player = new PlayerClass(0, 'Боец');
  jest.spyOn(player, 'isAttackBlocked').mockReturnValue(true);

  player.takeAttack(1000);
  expect(player.weapon).toBeInstanceOf(Knife);
  player.takeAttack(1000);
  expect(player.weapon).toBeInstanceOf(Arm);
  expect(player.life).toBe(player.maxLife);
});
