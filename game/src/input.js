// Keyboard + mouse input (WASD/arrows, Shift/Space drift, E/F/click item).
// Keys are tracked as a set; one-shot actions
// (use item, start, restart, mute) queue as events the race loop drains.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.events = [];
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (!e.repeat) {
        if (k === 'e' || k === 'f') this.events.push('item');
        if (k === 'enter') this.events.push('start');
        if (k === 'r') this.events.push('restart');
        if (k === 'm') this.events.push('mute');
        if (k === 'p' || k === 'escape') this.events.push('pause');
      }
      this.keys.add(k);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    canvas.addEventListener('mousedown', () => this.events.push('click'));
    window.addEventListener('blur', () => this.keys.clear());
  }
  drain() { const e = this.events; this.events = []; return e; }
  drive() {
    const k = this.keys;
    const left = k.has('a') || k.has('arrowleft');
    const right = k.has('d') || k.has('arrowright');
    return {
      steer: (right ? 1 : 0) - (left ? 1 : 0),
      throttle: (k.has('w') || k.has('arrowup')) ? 1 : 0,
      braking: k.has('s') || k.has('arrowdown'),
      driftKey: k.has('shift') || k.has(' '),
    };
  }
}
