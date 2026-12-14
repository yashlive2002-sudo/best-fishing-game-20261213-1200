// Keyboard and mouse, read into one small state each frame: held reel/raise, the rod's lean from
// A/D or the mouse's side of the screen, and the frame's presses and clicks in game coordinates.
import { W, H } from './render/view.js';

export function makeInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const clicks = [];
  let mouseDown = false;
  let mouseX = W / 2;
  let mouseMoved = false;

  const KEYMAP = {
    Space: 'strike', Enter: 'confirm', KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyR: 'recall', KeyM: 'chart',
    KeyC: 'codex', KeyL: 'log', Escape: 'back', Tab: 'more', KeyN: 'new', KeyX: 'mute',
    Digit1: 'b1', Digit2: 'b2', Digit3: 'b3',
  };

  addEventListener('keydown', (e) => {
    const name = KEYMAP[e.code];
    if (!name) return;
    e.preventDefault();
    if (!held.has(name)) pressed.add(name);
    held.add(name);
  });
  addEventListener('keyup', (e) => {
    const name = KEYMAP[e.code];
    if (name) held.delete(name);
  });
  addEventListener('blur', () => held.clear());

  function toGame(e) {
    const r = canvas.getBoundingClientRect();
    const scale = Math.min(r.width / W, r.height / H);
    const ox = r.left + (r.width - W * scale) / 2;
    const oy = r.top + (r.height - H * scale) / 2;
    return { x: (e.clientX - ox) / scale, y: (e.clientY - oy) / scale };
  }
  let uiHold = false;
  canvas.addEventListener('mousedown', (e) => {
    mouseDown = true;
    pressed.add('click');
    clicks.push(toGame(e));
  });
  addEventListener('mouseup', () => { mouseDown = false; uiHold = false; });
  canvas.addEventListener('mousemove', (e) => {
    mouseX = toGame(e).x;
    mouseMoved = true;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    /** The frame's input snapshot; call once per frame, then `endFrame`. */
    read() {
      const keySteer = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0);
      const mouse = mouseDown && !uiHold;
      const mouseSteer = mouseMoved && mouse ? Math.max(-1, Math.min(1, (mouseX - 470) / 260)) : 0;
      if (pressed.has('click') && !uiHold) pressed.add('strike');
      return {
        reel: held.has('strike') || mouse,
        up: held.has('up'),
        steer: keySteer || mouseSteer,
        recall: held.has('recall'),
        pressed: new Set(pressed),
        clicks: clicks.splice(0),
        mouseDown,
      };
    },
    endFrame() {
      pressed.clear();
    },
    /** A click the interface used (a card, a button): it does not also reel or strike. */
    consumeMouse() {
      uiHold = true;
    },
  };
}
