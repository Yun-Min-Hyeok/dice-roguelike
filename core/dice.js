(function (Q) {
  class Dice {
    constructor(random) {
      this.random = random;
      this.locked = Array(Q.rules.dice).fill(false);
      this.values = [];
    }
    roll(reset = false) {
      if (reset) this.locked.fill(false);
      this.values = this.locked.map((held, i) =>
        held ? this.values[i] : Math.floor(this.random() * Q.rules.sides) + 1);
    }
    toggle(index) {
      if (Number.isInteger(index) && index in this.locked)
        this.locked[index] = !this.locked[index];
    }
  }
  Q.Dice = Dice;
})(DQ);
