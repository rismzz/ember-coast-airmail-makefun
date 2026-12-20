// Ember Coast Air Mail — shared tuning: aircraft limits, palette, mission table.
export const WORLD = {
  seaLevel: 0,
  bound: 5200,          // soft world radius; a headwind pushes you home past it
  viewDistance: 3400,   // terrain is drawn this far ahead of the camera
  gridStep: 130,        // terrain patch size in metres
};

export const PLANE = {
  cruiseSpeed: 63,      // m/s the airframe settles at on mid throttle
  maxSpeed: 118,
  stallSpeed: 26,
  rotateSpeed: 34,      // speed where the wing starts to lift on the runway
  maxBank: 1.05,        // radians of roll the ailerons will hold
  maxPitch: 0.52,
  turnRate: 0.62,       // heading change per second at full bank, scaled by speed
  fuelBurn: 0.55,       // percent per second at full throttle
  gearDrag: 0.16,
};

export const PALETTE = {
  skyTop: '#2b3a67', skyMid: '#7a5a8c', skyLow: '#e8845c', horizon: '#f7b267',
  sun: '#ffd98a', seaDeep: '#14506e', seaShallow: '#2e8aa6', foam: '#cfeef2',
  sand: '#e8c98a', grass: '#5f9e52', forest: '#2f6b3e', rock: '#8a6f5c',
  snow: '#f4ede2', ink: '#17202b', brass: '#d9a441', cream: '#fff3dd',
  ring: '#ffc94d', ringNext: '#ffe9a8', danger: '#ff5d47', ok: '#7ee08a',
};

export const MISSIONS = [
  {
    id: 'rings', name: 'Dawn Ring Run', icon: '◎',
    brief: 'Thread 10 brass rings over the Ember Coast before the light goes.',
    detail: 'Centre of each ring scores more. A missed ring can be re-flown.',
    par: 150,
  },
  {
    id: 'mail', name: 'Island Mail Drop', icon: '✉',
    brief: 'Drop 5 mail parcels onto the glowing pads of three villages.',
    detail: 'Press SPACE to release. Parcels drift with the wind under canopy.',
    par: 210,
  },
  {
    id: 'landing', name: 'Sunset Landing', icon: '27',
    brief: 'Fly to Gullwing Field, line up on runway 27 and put her down gently.',
    detail: 'Gear down (G), slow and flat. Sink, alignment and bank are graded.',
    par: 180,
  },
  {
    id: 'free', name: 'Free Flight', icon: '∞',
    brief: 'No orders. Buzz the lighthouse, chase balloons, land anywhere flat.',
    detail: 'Score for low passes, balloon pops and smooth touchdowns.',
    par: 0,
  },
];

export const KEYS_HELP = [
  ['↑ / W', 'nose down'], ['↓ / S', 'nose up (pull)'],
  ['← → / A D', 'bank & turn'], ['Shift / Ctrl', 'throttle up / down'],
  ['Mouse drag', 'steer'], ['SPACE', 'drop parcel'],
  ['G', 'landing gear'], ['B', 'wheel brake'],
  ['C', 'camera ×3'], ['P', 'pause'],
  ['M', 'mute'], ['R', 'restart mission'], ['Esc', 'mission menu'],
];
