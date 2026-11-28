// TUMBLEWORKS — tuning constants and the seeded random source.
// One place for every number the physics, the parts and the shots share,
// so a tweak here retunes the whole game the same way everywhere.

export const FIELD = { width: 1280, height: 720 };
export const GROUND_Y = 648;
export const GRAVITY = 0.55;
export const AIR_DRAG = 0.995;
export const CONSTRAINT_PASSES = 5;
export const STEP = 1 / 60;

export const MATERIALS = {
  wood: { color: '#b07a3e', dark: '#8a5a28', light: '#d99a55', density: 1 },
  steel: { color: '#7d8a99', dark: '#5a6675', light: '#a7b4c2', density: 2.2 },
  rope: { color: '#c9a86a', dark: '#a3854f', light: '#e2c78d', density: 0.4 },
  rubber: { color: '#3f6d4e', dark: '#2c4f38', light: '#5c9468', density: 1.1 },
  balloon: { color: '#e05252', dark: '#b03a3a', light: '#ff7b7b', density: 0.2 },
};

export const TOOL_DEFS = [
  { id: 'beam', key: '1', label: 'Beam', hint: 'Drag to lay a wooden beam' },
  { id: 'box', key: '2', label: 'Crate', hint: 'Drag to drop a wooden crate' },
  { id: 'ball', key: '3', label: 'Ball', hint: 'Click to drop a bouncy ball' },
  { id: 'wheel', key: '4', label: 'Wheel', hint: 'Click to drop a rolling wheel' },
  { id: 'rope', key: '5', label: 'Rope', hint: 'Drag to string a rope' },
  { id: 'balloon', key: '6', label: 'Balloon', hint: 'Click to float a balloon up' },
  { id: 'anchor', key: '7', label: 'Anchor', hint: 'Click to pin a fixed anchor' },
  { id: 'bomb', key: '8', label: 'Bomb', hint: 'Click to plant a bomb, it blows in 1s' },
  { id: 'grab', key: '9', label: 'Grab', hint: 'Drag parts around with the mouse' },
  { id: 'erase', key: '0', label: 'Erase', hint: 'Click a part to remove it' },
];

/** Small deterministic generator (mulberry32) so screenshot scenes replay exactly. */
export function seededRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
