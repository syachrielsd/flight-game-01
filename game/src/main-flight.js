// Solstice Run — entry point. Wires the world, plane, renderer, HUD,
// input and audio into one loop, and poses deterministic scenes for the
// maker's screenshots (?shot=start|play|end, as listed in shots.json).
"use strict";
(function mainFlight() {
  const canvas = document.getElementById("game-canvas");
  const renderer = createRenderer(canvas);
  const input = createInput(canvas);
  const audio = createAudioEngine();
  buildWorld(20261126);
  const plane = createPlane();
  const mission = createMission(audio);

  const params = new URLSearchParams(location.search);
  const shot = params.get("shot");
  if (shot === "play") {
    // Mid-course pose: four rings flown, diving gently at the gold fifth
    // ring with the Kestrel Major runway beyond it.
    mission.state = "flying";
    WORLD.rings.forEach((ring, i) => { if (i < 4) ring.passed = true; });
    mission.ringsPassed = 4; mission.score = 1080;
    mission.message = "RING 5 AHEAD — RUNWAY BEYOND";
    Object.assign(plane, { x: 26, y: 128, z: -2160, pitch: -0.06, roll: 0.16, speed: 74, throttle: 0.72, fuel: 71 });
  } else if (shot === "end") {
    // Final approach pose: on glide slope to the runway, last ring behind.
    mission.state = "flying";
    WORLD.rings.forEach((ring, i) => { if (i < 5) ring.passed = true; });
    mission.ringsPassed = 5; mission.score = 1390;
    mission.message = "ON FINAL — RUNWAY 27, WIND CALM";
    Object.assign(plane, { x: 6, y: 94, z: -1975, pitch: -0.08, roll: 0.04, speed: 55, throttle: 0.34, fuel: 58 });
  } else {
    // Title pose: the K-7 cruising toward the first ring at dawn.
    Object.assign(plane, { x: -30, y: 175, z: -260, roll: 0.1, speed: 66, throttle: 0.66 });
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const time = now / 1000;
    if (mission.state === "title" && input.consumeStart()) { audio.start(); mission.startSortie(plane); }
    if (mission.state === "done" && input.consumeRestart()) { mission.startSortie(plane); }
    if (mission.state === "flying" && !shot) {
      updatePlane(plane, input, dt);
      mission.update(plane, dt);
      audio.update(plane);
      if (input.keys["KeyB"] && plane.onGround) plane.speed = Math.max(0, plane.speed - dt * 30);
    }
    renderer.render(plane, mission, time);
    drawHud(renderer.ctx, renderer.W, renderer.H, plane, mission);
    if (mission.state === "title") mission.drawTitle(renderer.ctx, renderer.W, renderer.H, time);
    if (mission.state === "done") mission.drawDebrief(renderer.ctx, renderer.W, renderer.H);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
