import { formatNumber } from './format.js';
import {
  Arm,
  Axe,
  Bow,
  Knife,
  LongBow,
  Staff,
  StormStaff,
  Sword
} from './weapons.js';

export class Player {
  constructor(position, name) {
    this.life = 100;
    this.maxLife = 100;
    this.magic = 20;
    this.maxMagic = 20;

    this.speed = 1;
    this.attack = 10;
    this.agility = 5;
    this.luck = 10;

    this.description = 'Игрок';
    this.weapon = new Arm();
    this.weaponChain = [Arm];
    this.position = position;
    this.name = name;
  }

  getLuck() {
    return (Math.random() * 100 + this.luck) / 100;
  }

  getDamage(distance) {
    if (distance > this.weapon.range) {
      return 0;
    }
    return (this.attack + this.weapon.getDamage()) * this.getLuck() / (distance || 1);
  }

  takeDamage(damage) {
    this.life = Math.max(0, this.life - damage);
  }

  isDead() {
    return this.life === 0;
  }

  moveLeft(distance) {
    this.position -= Math.min(Math.abs(distance), this.speed);
  }

  moveRight(distance) {
    this.position += Math.min(Math.abs(distance), this.speed);
  }

  move(distance) {
    if (distance < 0) {
      this.moveLeft(distance);
    } else {
      this.moveRight(distance);
    }
  }

  isAttackBlocked() {
    return this.getLuck() > (100 - this.luck) / 100;
  }

  dodged() {
    return this.getLuck() > (100 - this.agility - this.speed * 3) / 100;
  }

  takeAttack(damage) {
    if (this.isAttackBlocked()) {
      this.weapon.takeDamage(damage);
      this.checkWeapon();
      return 'blocked';
    }

    if (this.dodged()) {
      return 'dodged';
    }

    this.takeDamage(damage);
    return 'hit';
  }

  checkWeapon() {
    if (!this.weapon.isBroken()) {
      return false;
    }
    const currentIndex = this.weaponChain.findIndex((WeaponClass) => this.weapon instanceof WeaponClass);
    const nextIndex = Math.min(currentIndex + 1, this.weaponChain.length - 1);
    this.weapon = new this.weaponChain[nextIndex]();
    return true;
  }

  tryAttack(enemy) {
    this.checkWeapon();
    const distance = Math.abs(this.position - enemy.position) || 1;

    if (distance > this.weapon.range) {
      return {
        status: 'out-of-range',
        enemy,
        damage: 0,
        magicSpent: 0
      };
    }

    this.weapon.takeDamage(10 * this.getLuck());
    const samePosition = this.position === enemy.position;
    let damage = this.getDamage(distance);
    if (samePosition) {
      enemy.moveRight(1);
      damage *= 2;
    }

    const lifeBefore = enemy.life;
    const magicBefore = enemy.magic;
    const status = enemy.takeAttack(damage);
    this.checkWeapon();

    return {
      status,
      enemy,
      damage: lifeBefore - enemy.life,
      magicSpent: magicBefore - enemy.magic
    };
  }

  chooseEnemy(players) {
    let enemy = null;

    for (const player of players) {
      if (player === this || player.isDead()) {
        continue;
      }
      if (enemy === null || player.life < enemy.life) {
        enemy = player;
      }
    }

    return enemy;
  }

  moveToEnemy(enemy) {
    this.move(enemy.position - this.position);
  }

  describeAttack(attack) {
    const { status, enemy, damage, magicSpent } = attack;

    switch (status) {
      case 'out-of-range':
        return `${enemy.name} вне досягаемости`;
      case 'blocked':
        return `${enemy.name} блокирует удар`;
      case 'dodged':
        return `${enemy.name} уклоняется`;
    }

    const effects = [];
    if (damage > 0) {
      effects.push(`получает ${formatNumber(damage)} урона`);
    }
    if (magicSpent > 0) {
      effects.push(`тратит ${formatNumber(magicSpent)} маны`);
    }

    return effects.length > 0
      ? `${enemy.name} ${effects.join(' и ')}`
      : `${enemy.name} не получает урона`;
  }

  turn(players, onLine = console.log) {
    const enemy = this.chooseEnemy(players);
    if (enemy === null) {
      return null;
    }

    const from = this.position;
    this.moveToEnemy(enemy);
    const to = this.position;
    const attack = this.tryAttack(enemy);

    const movement = from === to
      ? `${this.name} остаётся на позиции ${from}`
      : `${this.name} переходит с ${from} на ${to}`;
    const line = `${movement}; ${this.describeAttack(attack)}.`;
    if (onLine) {
      onLine(line);
    }

    return {
      actor: this,
      from,
      to,
      attack,
      line
    };
  }
}

export class Warrior extends Player {
  constructor(position, name) {
    super(position, name);
    this.life = 120;
    this.maxLife = 120;
    this.speed = 2;

    this.description = 'Воин';
    this.weapon = new Sword();
    this.weaponChain = [
      Sword,
      Knife,
      Arm
    ];
  }

  takeDamage(damage) {
    const canUseMagic = this.life < this.maxLife / 2 && this.magic > 0 && this.getLuck() > 0.8;
    if (canUseMagic) {
      this.magic = Math.max(0, this.magic - damage);
      return;
    }
    super.takeDamage(damage);
  }
}

export class Archer extends Player {
  constructor(position, name) {
    super(position, name);
    this.life = 80;
    this.maxLife = 80;
    this.magic = 35;
    this.maxMagic = 35;
    this.attack = 5;
    this.agility = 10;

    this.description = 'Лучник';
    this.weapon = new Bow();
    this.weaponChain = [
      Bow,
      Knife,
      Arm
    ];
  }

  getDamage(distance) {
    if (distance > this.weapon.range) {
      return 0;
    }
    return (this.attack + this.weapon.getDamage()) * this.getLuck() * distance / this.weapon.range;
  }
}

export class Mage extends Player {
  constructor(position, name) {
    super(position, name);
    this.life = 70;
    this.maxLife = 70;
    this.magic = 100;
    this.maxMagic = 100;
    this.attack = 5;
    this.agility = 8;

    this.description = 'Маг';
    this.weapon = new Staff();
    this.weaponChain = [
      Staff,
      Knife,
      Arm
    ];
  }

  takeDamage(damage) {
    if (damage > 0 && this.magic > this.maxMagic / 2) {
      this.magic -= 12;
      super.takeDamage(damage / 2);
      return;
    }
    super.takeDamage(damage);
  }
}

export class Dwarf extends Warrior {
  constructor(position, name) {
    super(position, name);
    this.life = 130;
    this.maxLife = 130;
    this.attack = 15;
    this.luck = 20;

    this.description = 'Гном';
    this.weapon = new Axe();
    this.weaponChain = [
      Axe,
      Knife,
      Arm
    ];
    this.hitsTaken = 0;
  }

  takeDamage(damage) {
    this.hitsTaken += 1;
    const reduced = this.hitsTaken % 6 === 0 && this.getLuck() > 0.5;
    super.takeDamage(reduced ? damage / 2 : damage);
  }
}

export class Crossbowman extends Archer {
  constructor(position, name) {
    super(position, name);
    this.life = 85;
    this.maxLife = 85;
    this.attack = 8;
    this.agility = 20;
    this.luck = 15;

    this.description = 'Арбалетчик';
    this.weapon = new LongBow();
    this.weaponChain = [
      LongBow,
      Knife,
      Arm
    ];
  }
}

export class Demiurge extends Mage {
  constructor(position, name) {
    super(position, name);
    this.life = 80;
    this.maxLife = 80;
    this.magic = 120;
    this.maxMagic = 120;
    this.attack = 6;
    this.luck = 12;

    this.description = 'Демиург';
    this.weapon = new StormStaff();
    this.weaponChain = [
      StormStaff,
      Knife,
      Arm
    ];
  }

  getDamage(distance) {
    const baseDamage = super.getDamage(distance);
    if (baseDamage > 0 && this.magic > 0 && this.getLuck() > 0.6) {
      return baseDamage * 1.5;
    }
    return baseDamage;
  }
}
