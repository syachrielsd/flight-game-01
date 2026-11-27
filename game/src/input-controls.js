// Keyboard and mouse input: keys steer and work the throttle, the mouse
// position acts like a stick (move it to pitch and bank), click adds throttle.
"use strict";
function createInput(canvas) {
  const input = {
    keys: Object.create(null),
    mouseX: 0.5, mouseY: 0.5, mouseDown: false, mouseActive: false,
    startPressed: false, restartPressed: false,
  };
  window.addEventListener("keydown", (event) => {
    input.keys[event.code] = true;
    if (event.code === "Enter" || event.code === "Space") input.startPressed = true;
    if (event.code === "KeyR") input.restartPressed = true;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) event.preventDefault();
  });
  window.addEventListener("keyup", (event) => { input.keys[event.code] = false; });
  canvas.addEventListener("mousemove", (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (event.clientX - rect.left) / rect.width;
    input.mouseY = (event.clientY - rect.top) / rect.height;
    input.mouseActive = true;
  });
  canvas.addEventListener("mousedown", () => { input.mouseDown = true; input.startPressed = true; });
  window.addEventListener("mouseup", () => { input.mouseDown = false; });
  input.consumeStart = function consumeStart() { const v = input.startPressed; input.startPressed = false; return v; };
  input.consumeRestart = function consumeRestart() { const v = input.restartPressed; input.restartPressed = false; return v; };
  return input;
}
