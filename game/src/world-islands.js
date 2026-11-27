// The Kestrel Isles: a procedural low-poly island chain at dawn, one long
// runway on Kestrel Major, and a course of six glowing target rings that
// lead the pilot down the chain and onto final approach.
"use strict";
const WORLD = {
  waterLevel: 0,
  runway: { x: 0, z: -2600, length: 620, width: 46, headingDeg: 0 },
  islands: [],
  rings: [],
  clouds: [],
};

function buildWorld(seed) {
  const rng = makeSeededRandom(seed);
  WORLD.islands = [];
  WORLD.rings = [];
  WORLD.clouds = [];
  // Island chain laid out along -Z, the direction of flight.
  const islandSpecs = [
    { x: -420, z: -700, radius: 300, height: 95, name: "Pico Verde" },
    { x: 380, z: -1150, radius: 260, height: 130, name: "Mount Saffron" },
    { x: -260, z: -1650, radius: 220, height: 70, name: "Turtle Back" },
    { x: 300, z: -2050, radius: 190, height: 110, name: "Cinder Cone" },
    { x: 0, z: -2600, radius: 430, height: 26, name: "Kestrel Major" },
    { x: -650, z: -2900, radius: 240, height: 85, name: "West Sister" },
    { x: 640, z: -3050, radius: 270, height: 100, name: "East Sister" },
  ];
  for (const spec of islandSpecs) {
    const peaks = [];
    const peakCount = 9;
    for (let i = 0; i < peakCount; i++) {
      peaks.push(randomRange(rng, 0.72, 1.0));
    }
    WORLD.islands.push({ ...spec, peaks, jitter: rng() * Math.PI * 2 });
  }
  // Six rings: a slalom down the chain, the last one on final approach.
  const ringSpecs = [
    { x: -160, z: -620, y: 150 },
    { x: 170, z: -1080, y: 190 },
    { x: -90, z: -1520, y: 130 },
    { x: 130, z: -1920, y: 170 },
    { x: 0, z: -2280, y: 105 },
    { x: 0, z: -2560, y: 62 },
  ];
  ringSpecs.forEach((spec, index) => {
    WORLD.rings.push({ ...spec, radius: 34, index, passed: false, missed: false });
  });
  for (let i = 0; i < 26; i++) {
    WORLD.clouds.push({
      x: randomRange(rng, -1400, 1400),
      y: randomRange(rng, 200, 380),
      z: randomRange(rng, -3300, -200),
      size: randomRange(rng, 60, 170),
    });
  }
  return WORLD;
}

// Height of the ground (island surface or water) under a point, used for
// crash and landing checks. Islands are cones with a flattened top.
function groundHeightAt(x, z) {
  let height = WORLD.waterLevel;
  for (const island of WORLD.islands) {
    const dx = x - island.x, dz = z - island.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    if (dist < island.radius) {
      const t = 1 - dist / island.radius;
      const h = island.height * Math.pow(t, 0.8);
      if (h > height) height = h;
    }
  }
  return height;
}

function resetRings() {
  for (const ring of WORLD.rings) { ring.passed = false; ring.missed = false; }
}
