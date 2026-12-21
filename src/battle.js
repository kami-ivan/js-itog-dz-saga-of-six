function getRoundLimit(players) {
  if (players.length < 2) {
    return 0;
  }

  const positions = players.map((player) => player.position);
  const distance = Math.max(...positions) - Math.min(...positions);
  // На большом поле бойцам нужно время, чтобы дойти друг до друга.
  return 1000 + Math.ceil(distance);
}

export class Battle {
  constructor(players, maxRounds) {
    this.players = players;
    this.survivors = this.getAlivePlayers();
    this.maxRounds = maxRounds ?? getRoundLimit(this.survivors);

    this.round = 0;
    this.index = 0;
    this.roundActive = false;
    this.finished = false;
    this.winner = null;
  }

  getAlivePlayers() {
    return this.players.filter((player) => !player.isDead());
  }

  finish() {
    this.finished = true;
    const alive = this.getAlivePlayers();
    this.winner = alive.length === 1 ? alive[0] : null;
    const line = this.winner ? `Победитель: ${this.winner.name}.` : 'Победителя нет.';

    return {
      done: false,
      line,
      winner: this.winner,
      turn: null
    };
  }

  next() {
    if (this.finished) {
      return {
        done: true,
        line: null,
        winner: this.winner,
        turn: null
      };
    }

    if (!this.roundActive) {
      if (this.survivors.length <= 1 || this.round >= this.maxRounds) {
        return this.finish();
      }
      this.round += 1;
      this.roundActive = true;
      this.index = 0;

      return {
        done: false,
        line: `Раунд ${this.round}`,
        winner: null,
        turn: null
      };
    }

    while (this.index < this.players.length && this.players[this.index].isDead()) {
      this.index += 1;
    }

    if (this.index >= this.players.length) {
      this.roundActive = false;
      return this.next();
    }

    const player = this.players[this.index];
    this.index += 1;
    const turn = player.turn(this.survivors, null);
    this.survivors = this.getAlivePlayers();

    if (!turn) {
      return this.next();
    }

    return {
      done: false,
      line: turn.line,
      winner: null,
      turn
    };
  }
}

export function play(players, options = {}) {
  const onLine = options.onLine ?? console.log;
  const battle = new Battle(players, options.maxRounds);
  let step = battle.next();

  while (!step.done) {
    if (step.line !== null) {
      onLine(step.line);
    }
    step = battle.next();
  }

  return step.winner;
}
