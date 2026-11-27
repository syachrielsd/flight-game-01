// Flight model for the Kestrel K-7 tourer: throttle, lift, stall, banked
// turns and drag, kept arcade-true so the plane answers at every speed.
"use strict";
function createPlane() {
  return {
    x: 0, y: 170, z: 120,
    heading: 0, // stored as radians; 0 faces -Z, the way the island chain runs
    pitch: 0, roll: 0,
    speed: 62, throttle: 0.62,
    verticalSpeed: 0,
    fuel: 100, damage: 0,
    onGround: false, crashed: false, landed: false,
    gearDown: true,
  };
}

const FLIGHT = {
  minSpeed: 0, maxSpeed: 118, stallSpeed: 34,
  gravitySink: 9.5, enginePower: 26,
};

function updatePlane(plane, input, dt) {
  if (plane.crashed || plane.landed) return;
  // Throttle: W/S or Shift/Control, mouse button pushes it up gently.
  if (input.keys["KeyW"] || input.keys["ShiftLeft"] || input.keys["ShiftRight"]) plane.throttle += dt * 0.55;
  if (input.keys["KeyS"] || input.keys["ControlLeft"] || input.keys["ControlRight"]) plane.throttle -= dt * 0.55;
  if (input.mouseDown) plane.throttle += dt * 0.3;
  plane.throttle = Math.max(0, Math.min(1, plane.throttle));

  // Stick: arrows / WASD pitch and bank; the mouse position blends in.
  let pitchInput = 0, rollInput = 0;
  if (input.keys["ArrowUp"] || input.keys["KeyI"]) pitchInput -= 1;
  if (input.keys["ArrowDown"] || input.keys["KeyK"]) pitchInput += 1;
  if (input.keys["ArrowLeft"] || input.keys["KeyA"]) rollInput -= 1;
  if (input.keys["ArrowRight"] || input.keys["KeyD"]) rollInput += 1;
  if (input.mouseActive) {
    rollInput += (input.mouseX - 0.5) * 1.7;
    pitchInput += (input.mouseY - 0.5) * 1.4;
  }
  rollInput = Math.max(-1, Math.min(1, rollInput));
  pitchInput = Math.max(-1, Math.min(1, pitchInput));

  const authority = Math.min(1, plane.speed / 46 + 0.25); // controls bite with airflow
  plane.roll += (rollInput * 1.05 - plane.roll) * Math.min(1, dt * 4.2);
  plane.pitch += (pitchInput * 0.42 - plane.pitch) * Math.min(1, dt * 3.4) * authority;

  // Bank turns the nose; pitch trades speed for height.
  plane.heading -= Math.sin(plane.roll) * dt * (0.35 + plane.speed / 130);
  const targetSpeed = FLIGHT.minSpeed + plane.throttle * (FLIGHT.maxSpeed - FLIGHT.minSpeed);
  plane.speed += (targetSpeed - plane.speed) * dt * 0.55;
  plane.speed -= Math.sin(plane.pitch) * dt * 16;

  const lift = Math.max(0, (plane.speed - FLIGHT.stallSpeed) / 40);
  let climb = Math.sin(plane.pitch) * plane.speed * 0.62 + (lift - 0.55) * 7;
  if (plane.speed < FLIGHT.stallSpeed) climb -= (FLIGHT.stallSpeed - plane.speed) * 0.55; // stall sink
  plane.verticalSpeed = climb;
  plane.y += climb * dt;

  const forwardX = -Math.sin(plane.heading), forwardZ = -Math.cos(plane.heading);
  plane.x += forwardX * plane.speed * dt;
  plane.z += forwardZ * plane.speed * dt;

  // Fuel burns faster at full throttle; an empty tank means a glide home.
  plane.fuel = Math.max(0, plane.fuel - dt * (0.55 + plane.throttle * 1.5));
  if (plane.fuel <= 0) plane.throttle = Math.max(0, plane.throttle - dt * 0.4);

  const ground = groundHeightAt(plane.x, plane.z);
  const runway = WORLD.runway;
  const overRunway = Math.abs(plane.x - runway.x) < runway.width / 2 + 6 &&
    Math.abs(plane.z - runway.z) < runway.length / 2;
  if (plane.y <= ground + 2.2) {
    plane.y = ground + 2.2;
    const gentle = plane.verticalSpeed > -11 && plane.speed < 78;
    if (overRunway && ground > 4 && gentle && Math.abs(Math.sin(plane.roll)) < 0.35) {
      plane.landed = true; plane.onGround = true;
    } else if (ground <= 0.5 && plane.verticalSpeed > -13) {
      plane.landed = true; plane.onGround = true; // water ditching, counted as a wet arrival
      plane.damage = Math.min(100, plane.damage + 35);
    } else {
      plane.crashed = true;
      plane.damage = 100;
    }
  }
}

function headingDegrees(plane) {
  let deg = (-plane.heading * 180 / Math.PI) % 360;
  if (deg < 0) deg += 360;
  return deg;
}
