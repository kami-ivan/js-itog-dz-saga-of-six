import { jest } from '@jest/globals';
import { Mage, play, Player, Warrior } from '../src/index.js';

afterEach(() => jest.restoreAllMocks());

test('без бойцов победителя нет', () => {
  const onLine = jest.fn();
  expect(play([], { onLine })).toBeNull();
  expect(onLine).toHaveBeenCalledTimes(1);
  expect(onLine).toHaveBeenCalledWith('Победителя нет.');
});

test('при большом расстоянии бойцы успевают сблизиться и закончить бой', () => {
  const first = new Player(0, 'Первый');
  const second = new Player(2010, 'Второй');
  jest.spyOn(Math, 'random').mockReturnValue(0);

  const winner = play([first, second], { onLine: () => {} });
  expect(winner).not.toBeNull();
  expect(first.isDead()).not.toBe(second.isDead());
  expect(winner.isDead()).toBe(false);
});

test('play проводит бой, печатает журнал и возвращает победителя', () => {
  const warrior = new Warrior(0, 'Воин');
  const mage = new Mage(1, 'Маг');
  jest.spyOn(Math, 'random').mockReturnValue(0);
  const lines = [];
  const winner = play([warrior, mage], { onLine: (line) => lines.push(line) });

  expect(winner).not.toBeNull();
  expect(lines[0]).toBe('Раунд 1');
  expect(lines[lines.length - 1]).toMatch(/^Победитель:/);
});

test('play с одним бойцом сразу объявляет его победителем', () => {
  const warrior = new Warrior(0, 'Один');
  const lines = [];
  const winner = play([warrior], { onLine: (line) => lines.push(line) });
  expect(winner).toBe(warrior);
  expect(lines).toContain('Победитель: Один.');
});

test('play пишет журнал в консоль по умолчанию', () => {
  const warrior = new Warrior(0, 'Воин');
  const mage = new Mage(1, 'Маг');
  const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
  jest.spyOn(Math, 'random').mockReturnValue(0);

  play([warrior, mage]);

  const lines = logSpy.mock.calls.map(([line]) => line);
  expect(lines[0]).toBe('Раунд 1');
  expect(lines.filter((line) => line.startsWith('Победитель:'))).toHaveLength(1);
  expect(lines[1]).toContain('Воин переходит');
  expect(lines[2]).toContain('Маг переходит');
});

test('пропуск хода не создаёт лишней записи и не мешает победе', () => {
  const first = new Player(0, 'Первый');
  const second = new Player(0, 'Второй');
  first.life = 1;
  jest.spyOn(first, 'turn').mockReturnValueOnce(null);
  jest.spyOn(Math, 'random').mockReturnValue(0);
  const lines = [];
  const winner = play([first, second], { onLine: (line) => lines.push(line) });

  expect(winner).toBe(second);
  expect(lines).toHaveLength(3);
  expect(lines[2]).toBe('Победитель: Второй.');
});

test('play логирует все исходы хода и фиксирует ничью по лимиту', () => {
  const statuses = [
    'out-of-range',
    'blocked',
    'dodged',
    'hit'
  ];
  const lines = [];
  const first = new Player(0, 'Первый');
  const second = new Player(1, 'Второй');
  const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});

  jest.spyOn(first, 'tryAttack').mockImplementation((enemy) => ({
    status: statuses.shift(),
    enemy,
    damage: 5,
    magicSpent: 0
  }));

  jest.spyOn(second, 'tryAttack').mockImplementation((enemy) => ({
    status: 'hit',
    enemy,
    damage: 5,
    magicSpent: 0
  }));

  const winner = play([first, second], { maxRounds: 4, onLine: (line) => lines.push(line) });
  expect(winner).toBeNull();
  expect(logSpy).not.toHaveBeenCalled();
  expect(lines).toHaveLength(13);
  expect(lines).toContain('Раунд 1');

  expect(lines.some((line) => line.endsWith('Второй вне досягаемости.'))).toBe(true);
  expect(lines.some((line) => line.endsWith('Второй блокирует удар.'))).toBe(true);
  expect(lines.some((line) => line.endsWith('Второй уклоняется.'))).toBe(true);
  expect(lines.some((line) => line.endsWith('Второй получает 5 урона.'))).toBe(true);
  expect(lines[lines.length - 1]).toBe('Победителя нет.');
});
