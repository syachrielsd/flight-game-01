// Seeded random number generator so the Kestrel Isles are the same on every flight.
"use strict";
function makeSeededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  };
}
function randomRange(rng, low, high) { return low + rng() * (high - low); }
