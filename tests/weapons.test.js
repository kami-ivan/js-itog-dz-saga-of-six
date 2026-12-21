import {
  Arm,
  Axe,
  Bow,
  Knife,
  LongBow,
  Staff,
  StormStaff,
  Sword,
  Weapon
} from '../src/index.js';

test('базовое оружие хранит характеристики и начальную прочность', () => {
  const weapon = new Weapon('Старый меч', 20, 10, 1);
  expect(weapon).toMatchObject({
    name: 'Старый меч',
    attack: 20,
    durability: 10,
    initDurability: 10,
    range: 1
  });
});

test('takeDamage уменьшает прочность и не опускает ниже нуля', () => {
  const weapon = new Weapon('Тест', 20, 10, 1);
  weapon.takeDamage(5);
  expect(weapon.durability).toBe(5);
  weapon.takeDamage(50);
  expect(weapon.durability).toBe(0);
});

test('изначально отрицательная прочность приводится к нулю', () => {
  const weapon = new Weapon('Сломанный меч', 20, -1, 1);
  expect(weapon.durability).toBe(0);
  expect(weapon.isBroken()).toBe(true);
  expect(weapon.getDamage()).toBe(0);
});

test('рука не изнашивается и всегда бьёт на 1', () => {
  const arm = new Arm();
  arm.takeDamage(20);
  expect(arm.durability).toBe(Infinity);
  expect(arm.getDamage()).toBe(1);
});

test('getDamage учитывает порог 30% прочности', () => {
  const weapon = new Weapon('Тест', 20, 100, 1);
  expect(weapon.getDamage()).toBe(20);
  weapon.takeDamage(70);
  expect(weapon.getDamage()).toBe(20);
  weapon.takeDamage(1);
  expect(weapon.getDamage()).toBe(10);
  weapon.takeDamage(100);
  expect(weapon.getDamage()).toBe(0);
});

test('isBroken true только при нулевой прочности', () => {
  const weapon = new Weapon('Тест', 10, 10, 1);
  expect(weapon.isBroken()).toBe(false);
  weapon.takeDamage(10);
  expect(weapon.isBroken()).toBe(true);
});

test.each([
  [
    Arm,
    'Рука',
    1,
    Infinity,
    1
  ],
  [
    Bow,
    'Лук',
    10,
    200,
    3
  ],
  [
    Sword,
    'Меч',
    25,
    500,
    1
  ],
  [
    Knife,
    'Нож',
    5,
    300,
    1
  ],
  [
    Staff,
    'Посох',
    8,
    300,
    2
  ],
  [
    LongBow,
    'Длинный лук',
    15,
    200,
    4
  ],
  [
    Axe,
    'Секира',
    27,
    800,
    1
  ],
  [
    StormStaff,
    'Посох Бури',
    10,
    300,
    3
  ]
])('%s имеет характеристики из таблицы', (WeaponClass, name, attack, durability, range) => {
  expect(new WeaponClass()).toMatchObject({
    name,
    attack,
    durability,
    initDurability: durability,
    range
  });
});

test('улучшенное оружие наследует базовый тип', () => {
  expect(new LongBow()).toBeInstanceOf(Bow);
  expect(new Axe()).toBeInstanceOf(Sword);
  expect(new StormStaff()).toBeInstanceOf(Staff);
});
