// Cockpit instruments and HUD: airspeed, altitude, heading tape, an
// artificial horizon, vertical speed, fuel and damage bars, ring count
// and score — everything the pilot (and the screenshots) need at a glance.
"use strict";
function drawDial(ctx, x, y, r, label, valueText, needleAngle, accent) {
  ctx.save();
  ctx.fillStyle = "rgba(10,18,28,0.82)";
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.strokeStyle = "rgba(230,240,250,0.75)"; ctx.lineWidth = 2;
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 7), y + Math.sin(a) * (r - 7));
    ctx.lineTo(x + Math.cos(a) * (r - 2), y + Math.sin(a) * (r - 2));
    ctx.stroke();
  }
  ctx.strokeStyle = "#ffd34d"; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(needleAngle) * (r - 9), y + Math.sin(needleAngle) * (r - 9)); ctx.stroke();
  ctx.fillStyle = "#eaf4ff"; ctx.font = `bold ${Math.round(r * 0.4)}px monospace`;
  ctx.textAlign = "center"; ctx.fillText(valueText, x, y + r * 0.34);
  ctx.fillStyle = "#9fc3e8"; ctx.font = `${Math.round(r * 0.24)}px monospace`;
  ctx.fillText(label, x, y + r * 0.62);
  ctx.restore();
}

function drawHud(ctx, W, H, plane, mission) {
  const knots = Math.round(plane.speed * 1.94);
  const feet = Math.max(0, Math.round((plane.y - 2.2) * 3.28));
  const hdg = Math.round(headingDegrees(plane));
  const vsi = Math.round(plane.verticalSpeed * 196.85 / 10) * 10;

  // Artificial horizon, bottom centre: pitch ladder and bank pointer.
  const hx = W / 2, hy = H - 118, hr = 62;
  ctx.save();
  ctx.beginPath(); ctx.arc(hx, hy, hr, 0, 7); ctx.clip();
  ctx.fillStyle = "#3f74a8"; ctx.fillRect(hx - hr, hy - hr, hr * 2, hr * 2);
  ctx.translate(hx, hy); ctx.rotate(-plane.roll);
  ctx.fillStyle = "#8a6b46";
  ctx.fillRect(-hr * 1.6, plane.pitch * 90, hr * 3.2, hr * 1.6);
  ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 2;
  for (const off of [-30, -15, 15, 30]) {
    ctx.beginPath(); ctx.moveTo(-16, off + plane.pitch * 90); ctx.lineTo(16, off + plane.pitch * 90); ctx.stroke();
  }
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = "#ffd34d"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(hx, hy, hr, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(hx - 30, hy); ctx.lineTo(hx - 10, hy); ctx.moveTo(hx + 10, hy); ctx.lineTo(hx + 30, hy); ctx.stroke();
  ctx.fillStyle = "#ffd34d";
  ctx.beginPath(); ctx.moveTo(hx, hy - hr + 6); ctx.lineTo(hx - 6, hy - hr + 18); ctx.lineTo(hx + 6, hy - hr + 18); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#eaf4ff"; ctx.font = "bold 13px monospace"; ctx.textAlign = "center";
  ctx.fillText("ATTITUDE", hx, hy + hr + 18);
  ctx.restore();

  // Airspeed (left) and altimeter (right) dials.
  drawDial(ctx, 108, H - 118, 62, "AIRSPEED KT", String(knots),
    Math.PI * 0.75 + Math.min(1, knots / 230) * Math.PI * 1.5, "#39d5e8");
  drawDial(ctx, W - 108, H - 118, 62, "ALTITUDE FT", String(feet),
    Math.PI * 0.75 + ((feet % 1000) / 1000) * Math.PI * 2, "#69d97a");

  // Heading tape across the top.
  ctx.save();
  ctx.fillStyle = "rgba(10,18,28,0.82)"; ctx.fillRect(W / 2 - 190, 16, 380, 44);
  ctx.strokeStyle = "#39d5e8"; ctx.lineWidth = 2; ctx.strokeRect(W / 2 - 190, 16, 380, 44);
  ctx.fillStyle = "#eaf4ff"; ctx.font = "bold 15px monospace"; ctx.textAlign = "center";
  for (let d = -60; d <= 60; d += 15) {
    let label = (hdg + d + 360) % 360;
    const x = W / 2 + d * 2.6;
    const names = { 0: "N", 90: "E", 180: "S", 270: "W" };
    ctx.fillText(names[label] || String(label).padStart(3, "0"), x, 38);
    ctx.fillRect(x, 46, 2, 8);
  }
  ctx.fillStyle = "#ffd34d";
  ctx.beginPath(); ctx.moveTo(W / 2, 62); ctx.lineTo(W / 2 - 7, 72); ctx.lineTo(W / 2 + 7, 72); ctx.closePath(); ctx.fill();
  ctx.font = "bold 17px monospace"; ctx.fillText(`HDG ${String(hdg).padStart(3, "0")}°`, W / 2, 92);
  ctx.restore();

  // Mission panel: score, rings, VSI, throttle, fuel and damage.
  ctx.save();
  ctx.fillStyle = "rgba(10,18,28,0.82)"; ctx.fillRect(18, 16, 252, 128);
  ctx.strokeStyle = "#ffd34d"; ctx.lineWidth = 2; ctx.strokeRect(18, 16, 252, 128);
  ctx.fillStyle = "#ffd34d"; ctx.font = "bold 17px monospace"; ctx.textAlign = "left";
  ctx.fillText(`SCORE ${mission.score}`, 32, 42);
  ctx.fillStyle = "#eaf4ff"; ctx.font = "bold 15px monospace";
  ctx.fillText(`RINGS ${mission.ringsPassed} / ${WORLD.rings.length}`, 32, 66);
  ctx.fillText(`VSI ${vsi >= 0 ? "+" : ""}${vsi} FPM`, 32, 88);
  ctx.fillText(`THR ${Math.round(plane.throttle * 100)}%`, 32, 110);
  const bar = (label, value, y, color) => {
    ctx.fillStyle = "#9fc3e8"; ctx.font = "12px monospace"; ctx.fillText(label, 150, y + 4);
    ctx.fillStyle = "rgba(255,255,255,0.18)"; ctx.fillRect(196, y - 6, 62, 10);
    ctx.fillStyle = color; ctx.fillRect(196, y - 6, 62 * Math.max(0, Math.min(1, value / 100)), 10);
  };
  bar("FUEL", plane.fuel, 62, plane.fuel < 25 ? "#d8544f" : "#69d97a");
  bar("HULL", 100 - plane.damage, 84, plane.damage > 50 ? "#d8544f" : "#39d5e8");
  ctx.fillStyle = "#9fc3e8"; ctx.font = "12px monospace";
  ctx.fillText(mission.message, 32, 132);
  ctx.restore();

  // Stall and gear warnings, centre screen, impossible to miss.
  ctx.save(); ctx.textAlign = "center";
  if (plane.speed < FLIGHT.stallSpeed && !plane.onGround) {
    ctx.fillStyle = (Math.floor(performance.now() / 300) % 2) ? "#ff5a4f" : "#ffd34d";
    ctx.font = "bold 30px monospace"; ctx.fillText("STALL", W / 2, 150);
  }
  if (plane.fuel <= 0) {
    ctx.fillStyle = "#ff5a4f"; ctx.font = "bold 20px monospace";
    ctx.fillText("FUEL EMPTY — GLIDE!", W / 2, 178);
  }
  ctx.restore();
}
