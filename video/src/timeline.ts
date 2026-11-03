// Frame numbers at 30 fps. One continuous camera move from the hook into
// the game, then back onto the plate for the craft notes, then the outro.
export const T = {
  // Hook: plates flick past until the first round's plate lands.
  hookIn: 0,
  swaps: [16, 25, 34, 43],
  zoomOut: 54,
  zoomFrames: 24,

  // Round 1: correct.
  tap1: 92,
  // Round 2: Lanjut, new plate, wrong answer.
  tapNext: 128,
  tap2: 170,

  // Craft notes.
  zoomIn: 212,
  geometry: 236,
  spring: 282,
  sound: 324,

  // Outro.
  outro: 366,
  end: 450,
};

export const pressFrames = 5;
