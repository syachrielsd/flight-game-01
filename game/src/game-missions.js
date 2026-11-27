// Mission flow for Solstice Run: thread all six dawn rings down the
// Kestrel Isles, then put the K-7 on the Kestrel Major runway. Rings pay
// points, a smooth touchdown pays more, and fuel and hull are the sortie's
// two budgets — finishing with both intact is the real win.
"use strict";
function createMission(audio) {
  const mission = {
    state: "title", // title -> flying -> done
    score: 0, ringsPassed: 0, ringsMissed: 0,
    message: "FOLLOW THE GOLD RING",
    resultTitle: "", resultLines: [],
    elapsed: 0,
  };

  mission.startSortie = function startSortie(plane) {
    resetRings();
    mission.score = 0; mission.ringsPassed = 0; mission.ringsMissed = 0;
    mission.elapsed = 0; mission.state = "flying";
    mission.message = "FOLLOW THE GOLD RING";
    Object.assign(plane, createPlane());
  };

  mission.update = function update(plane, dt) {
    if (mission.state !== "flying") return;
    mission.elapsed += dt;
    for (const ring of WORLD.rings) {
      if (ring.passed || ring.missed) continue;
      const dz = plane.z - ring.z;
      if (Math.abs(dz) < 7 && plane.speed > 5) {
        const dx = plane.x - ring.x, dy = plane.y - ring.y;
        if (Math.sqrt(dx * dx + dy * dy) < ring.radius) {
          ring.passed = true; mission.ringsPassed++;
          const centreBonus = Math.round(300 - Math.sqrt(dx * dx + dy * dy) * 4);
          mission.score += Math.max(120, centreBonus);
          mission.message = `RING ${mission.ringsPassed} OF ${WORLD.rings.length} — CLEAN!`;
          audio.ringChime();
        }
      }
      if (plane.z < ring.z - 26 && !ring.passed) {
        ring.missed = true; mission.ringsMissed++;
        mission.message = "RING MISSED — CARRY ON TO THE NEXT";
      }
    }
    if (plane.landed) {
      mission.state = "done";
      const onRunway = plane.y > 20;
      const landingBonus = onRunway ? Math.max(0, 900 - Math.round(Math.abs(plane.verticalSpeed) * 22)) : 150;
      mission.score += landingBonus;
      mission.score += Math.round(plane.fuel * 4);
      mission.score += Math.round((100 - plane.damage) * 2);
      mission.resultTitle = onRunway ? "TOUCHDOWN ON KESTREL MAJOR" : "DITCHED IN THE LAGOON";
      mission.resultLines = [
        `Rings threaded: ${mission.ringsPassed} of ${WORLD.rings.length}`,
        `Landing bonus: ${landingBonus}   Fuel left: ${Math.round(plane.fuel)}%`,
        `Hull intact: ${Math.round(100 - plane.damage)}%   Sortie time: ${mission.elapsed.toFixed(1)}s`,
        `FINAL SCORE: ${mission.score}`,
        mission.ringsPassed === WORLD.rings.length && onRunway
          ? "A perfect dawn run. The isles are yours."
          : "Press R to fly the dawn run again.",
      ];
      audio.thud(); audio.fanfare();
    }
    if (plane.crashed) {
      mission.state = "done";
      mission.resultTitle = "THE K-7 IS DOWN";
      mission.resultLines = [
        `Rings threaded: ${mission.ringsPassed} of ${WORLD.rings.length}`,
        "Too fast, too steep, or terra firma in the way.",
        `FINAL SCORE: ${mission.score}`,
        "Press R to fly the dawn run again.",
      ];
      audio.thud();
    }
  };

  mission.drawTitle = function drawTitle(ctx, W, H, time) {
    ctx.save();
    ctx.fillStyle = "rgba(8,14,26,0.55)"; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffd34d"; ctx.font = "bold 74px Georgia, serif";
    ctx.fillText("SOLSTICE RUN", W / 2, 190);
    ctx.fillStyle = "#eaf4ff"; ctx.font = "26px Georgia, serif";
    ctx.fillText("Dawn flight over the Kestrel Isles in the Kestrel K-7", W / 2, 238);
    ctx.font = "20px monospace"; ctx.fillStyle = "#cfe6ff";
    ctx.fillText("Thread all 6 glowing rings, then land on the runway of Kestrel Major.", W / 2, 320);
    ctx.fillText("MOUSE or ARROWS / WASD — pitch & bank      W / S — throttle", W / 2, 356);
    ctx.fillText("SHIFT / CTRL — throttle      B — brake on the ground      R — restart", W / 2, 386);
    if (Math.floor(time * 1.6) % 2 === 0) {
      ctx.fillStyle = "#ffd34d"; ctx.font = "bold 26px monospace";
      ctx.fillText("PRESS ENTER OR CLICK TO TAKE OFF", W / 2, 470);
    }
    ctx.restore();
  };

  mission.drawDebrief = function drawDebrief(ctx, W, H) {
    ctx.save();
    ctx.fillStyle = "rgba(8,14,26,0.62)"; ctx.fillRect(W / 2 - 330, 190, 660, 300);
    ctx.strokeStyle = "#ffd34d"; ctx.lineWidth = 3; ctx.strokeRect(W / 2 - 330, 190, 660, 300);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffd34d"; ctx.font = "bold 36px Georgia, serif";
    ctx.fillText(mission.resultTitle, W / 2, 252);
    ctx.fillStyle = "#eaf4ff"; ctx.font = "20px monospace";
    mission.resultLines.forEach((line, i) => ctx.fillText(line, W / 2, 306 + i * 36));
    ctx.restore();
  };
  return mission;
}
