// Chase-camera renderer: a small painter's-algorithm 3D engine on a 2D
// canvas. Dawn sky, sun, sea, flat-shaded islands, the runway, glowing
// rings and the Kestrel K-7 in frame, all projected from one camera.
"use strict";
const SUN_DIR = (() => { const v = [0.45, 0.62, 0.4]; const l = Math.hypot(...v); return v.map((x) => x / l); })();

function createRenderer(canvas) {
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height, FOCAL = 640;
  let cam = null;

  function setCamera(plane) {
    const fx = -Math.sin(plane.heading), fz = -Math.cos(plane.heading);
    const back = 36, up = 11;
    const pos = [plane.x - fx * back, plane.y + up, plane.z - fz * back];
    const look = [plane.x + fx * 120, plane.y + Math.sin(plane.pitch) * 40 - 2, plane.z + fz * 120];
    let f = [look[0] - pos[0], look[1] - pos[1], look[2] - pos[2]];
    const fl = Math.hypot(...f); f = f.map((v) => v / fl);
    let r = [-f[2], 0, f[0]]; const rl = Math.hypot(...r) || 1; r = r.map((v) => v / rl);
    const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    // Roll the camera with the plane so banks feel like flying.
    const cr = Math.cos(plane.roll * 0.55), sr = Math.sin(plane.roll * 0.55);
    const r2 = r.map((v, i) => v * cr + u[i] * sr);
    const u2 = u.map((v, i) => v * cr - r[i] * sr);
    cam = { pos, f, r: r2, u: u2 };
  }

  function project(p) {
    const d = [p[0] - cam.pos[0], p[1] - cam.pos[1], p[2] - cam.pos[2]];
    const z = d[0] * cam.f[0] + d[1] * cam.f[1] + d[2] * cam.f[2];
    if (z < 2) return null;
    const x = d[0] * cam.r[0] + d[1] * cam.r[1] + d[2] * cam.r[2];
    const y = d[0] * cam.u[0] + d[1] * cam.u[1] + d[2] * cam.u[2];
    return { x: W / 2 + (x / z) * FOCAL, y: H / 2 - (y / z) * FOCAL, z };
  }

  function drawSky(plane) {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "#2c4a7c"); grad.addColorStop(0.42, "#7d9cc4");
    grad.addColorStop(0.62, "#f2b879"); grad.addColorStop(0.72, "#e88f5a");
    grad.addColorStop(1, "#31536e");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
    // The low dawn sun, ahead-left of the course.
    const sun = project([plane.x - 500, 300, plane.z - 2600]);
    if (sun) {
      const g2 = ctx.createRadialGradient(sun.x, sun.y, 4, sun.x, sun.y, 130);
      g2.addColorStop(0, "rgba(255,236,190,0.95)"); g2.addColorStop(0.25, "rgba(255,196,110,0.55)");
      g2.addColorStop(1, "rgba(255,170,90,0)");
      ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(sun.x, sun.y, 130, 0, 7); ctx.fill();
      ctx.fillStyle = "#fff3cf"; ctx.beginPath(); ctx.arc(sun.x, sun.y, 26, 0, 7); ctx.fill();
    }
  }

  function collectWorldFaces(plane, time) {
    const faces = [];
    const push = (pts, color) => faces.push({ pts, color });
    // Sea: one sheet under the whole course, plus a ring to the horizon.
    push([[plane.x - 3200, 0, plane.z - 120], [plane.x + 3200, 0, plane.z - 120],
          [plane.x + 3200, 0, plane.z - 4600], [plane.x - 3200, 0, plane.z - 4600]], "#2c688c");
    for (let i = 0; i < 10; i++) {
      const a0 = (i / 10) * Math.PI * 2, a1 = ((i + 1) / 10) * Math.PI * 2;
      const cx = plane.x, cz = plane.z - 1200;
      push([[cx + Math.cos(a0) * 300, 0, cz + Math.sin(a0) * 300],
            [cx + Math.cos(a1) * 300, 0, cz + Math.sin(a1) * 300],
            [cx + Math.cos(a1) * 4200, 0, cz + Math.sin(a1) * 4200],
            [cx + Math.cos(a0) * 4200, 0, cz + Math.sin(a0) * 4200]],
           i % 2 ? "#2e6b8a" : "#2a6484");
    }
    // Islands: faceted cones with a plateau, lit by the sun direction.
    for (const island of WORLD.islands) {
      const sides = 10;
      for (let i = 0; i < sides; i++) {
        const a0 = island.jitter + (i / sides) * Math.PI * 2;
        const a1 = island.jitter + ((i + 1) / sides) * Math.PI * 2;
        const p0 = island.peaks[i], p1 = island.peaks[(i + 1) % sides];
        const base0 = [island.x + Math.cos(a0) * island.radius, -2, island.z + Math.sin(a0) * island.radius];
        const base1 = [island.x + Math.cos(a1) * island.radius, -2, island.z + Math.sin(a1) * island.radius];
        const top0 = [island.x + Math.cos(a0) * island.radius * 0.3, island.height * p0, island.z + Math.sin(a0) * island.radius * 0.3];
        const top1 = [island.x + Math.cos(a1) * island.radius * 0.3, island.height * p1, island.z + Math.sin(a1) * island.radius * 0.3];
        const light = 0.62 + 0.38 * Math.max(0, Math.cos(a0 + 0.7));
        const green = island.height > 40 && island.name !== "Kestrel Major";
        push([base0, base1, top1, top0], shadeColor(green ? "#4d7d43" : "#8a7a52", light));
        push([top0, top1, [island.x, island.height * 1.02 + 4, island.z]], shadeColor(green ? "#5d8f4e" : "#9a8a5e", light + 0.08));
      }
      // Sandy beach rim.
      ctxSeaFoam(faces, island);
    }
    drawRunwayFaces(faces);
    // Clouds as soft white billboards made of three discs each.
    for (const cloud of WORLD.clouds) {
      faces.push({ pts: [], color: "rgba(255,244,230,0.85)", cloud });
    }
    return faces;
  }

  function ctxSeaFoam(faces, island) {
    const sides = 10;
    for (let i = 0; i < sides; i++) {
      const a0 = island.jitter + (i / sides) * Math.PI * 2;
      const a1 = island.jitter + ((i + 1) / sides) * Math.PI * 2;
      faces.push({ pts: [
        [island.x + Math.cos(a0) * island.radius * 1.04, 0.6, island.z + Math.sin(a0) * island.radius * 1.04],
        [island.x + Math.cos(a1) * island.radius * 1.04, 0.6, island.z + Math.sin(a1) * island.radius * 1.04],
        [island.x + Math.cos(a1) * island.radius * 0.97, 1.6, island.z + Math.sin(a1) * island.radius * 0.97],
        [island.x + Math.cos(a0) * island.radius * 0.97, 1.6, island.z + Math.sin(a0) * island.radius * 0.97],
      ], color: "#e8ddba" });
    }
  }

  function drawRunwayFaces(faces) {
    const rw = WORLD.runway, y = 27;
    const x0 = rw.x - rw.width / 2, x1 = rw.x + rw.width / 2;
    const z0 = rw.z - rw.length / 2, z1 = rw.z + rw.length / 2;
    faces.push({ pts: [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], color: "#3c4148" });
    faces.push({ pts: [[x0 - 26, y - 0.4, z0 - 30], [x1 + 26, y - 0.4, z0 - 30], [x1 + 26, y - 0.4, z1 + 30], [x0 - 26, y - 0.4, z1 + 30]], color: "#7d8a5a" });
    for (let i = 0; i < 9; i++) {
      const dz = z0 + 40 + i * 62;
      faces.push({ pts: [[rw.x - 2.2, y + 0.15, dz], [rw.x + 2.2, y + 0.15, dz], [rw.x + 2.2, y + 0.15, dz + 26], [rw.x - 2.2, y + 0.15, dz + 26]], color: "#f5f2e6" });
    }
    // Threshold bars at the near end (the end the pilot lands toward).
    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue;
      faces.push({ pts: [[rw.x + i * 6 - 2, y + 0.15, z1 - 26], [rw.x + i * 6 + 2, y + 0.15, z1 - 26], [rw.x + i * 6 + 2, y + 0.15, z1 - 4], [rw.x + i * 6 - 2, y + 0.15, z1 - 4]], color: "#f5f2e6" });
    }
  }

  function drawFaces(faces) {
    const drawn = [];
    for (const face of faces) {
      if (face.cloud) { drawn.push({ cloud: face.cloud, z: distToCam([face.cloud.x, face.cloud.y, face.cloud.z]) }); continue; }
      const proj = face.pts.map(project);
      if (proj.some((p) => !p)) continue;
      const z = proj.reduce((sum, p) => sum + p.z, 0) / proj.length;
      drawn.push({ proj, color: face.color, z });
    }
    drawn.sort((a, b) => b.z - a.z);
    for (const item of drawn) {
      if (item.cloud) {
        const p = project([item.cloud.x, item.cloud.y, item.cloud.z]);
        if (!p) continue;
        const s = (item.cloud.size / p.z) * FOCAL * 0.5;
        ctx.fillStyle = "rgba(255,246,235,0.8)";
        for (const [ox, oy, os] of [[0, 0, 1], [-0.7, 0.12, 0.66], [0.7, 0.1, 0.72]]) {
          ctx.beginPath(); ctx.ellipse(p.x + ox * s, p.y + oy * s, s * os, s * os * 0.36, 0, 0, 7); ctx.fill();
        }
        continue;
      }
      ctx.fillStyle = item.color;
      ctx.beginPath();
      ctx.moveTo(item.proj[0].x, item.proj[0].y);
      for (let i = 1; i < item.proj.length; i++) ctx.lineTo(item.proj[i].x, item.proj[i].y);
      ctx.closePath(); ctx.fill();
    }
  }

  function distToCam(p) {
    return Math.hypot(p[0] - cam.pos[0], p[1] - cam.pos[1], p[2] - cam.pos[2]);
  }

  function drawRings(plane, time) {
    for (const ring of WORLD.rings) {
      const isNext = !ring.passed && !ring.missed && WORLD.rings.find((r) => !r.passed && !r.missed) === ring;
      const pulse = isNext ? 1 + Math.sin(time * 5) * 0.05 : 1;
      const color = ring.passed ? "#69d97a" : ring.missed ? "#8b93a0" : isNext ? "#ffd34d" : "#39d5e8";
      ctx.strokeStyle = color; ctx.lineWidth = isNext ? 7 : 5;
      ctx.shadowColor = color; ctx.shadowBlur = isNext ? 18 : 8;
      ctx.beginPath();
      let started = false;
      for (let i = 0; i <= 28; i++) {
        const a = (i / 28) * Math.PI * 2;
        const p = project([ring.x + Math.cos(a) * ring.radius * pulse, ring.y + Math.sin(a) * ring.radius * pulse, ring.z]);
        if (!p) { started = false; continue; }
        if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke(); ctx.shadowBlur = 0;
      if (isNext) { // beacon diamond above the next ring
        const p = project([ring.x, ring.y + ring.radius + 26 + Math.sin(time * 3) * 4, ring.z]);
        if (p) {
          ctx.fillStyle = "#ffd34d";
          ctx.beginPath(); ctx.moveTo(p.x, p.y - 12); ctx.lineTo(p.x + 9, p.y); ctx.lineTo(p.x, p.y + 12); ctx.lineTo(p.x - 9, p.y); ctx.closePath(); ctx.fill();
        }
      }
    }
  }

  function drawAircraft(plane, propAngle) {
    const fx = -Math.sin(plane.heading), fz = -Math.cos(plane.heading);
    const rx = fz, rz = -fx; // right vector on the water plane
    const local = aircraftFaces(propAngle);
    const faces = local.map((face) => ({
      color: face.color,
      pts: face.pts.map(([lx, ly, lz]) => {
        // Apply pitch and roll in plane space, then heading into the world.
        const y1 = ly * Math.cos(plane.pitch) - lz * Math.sin(plane.pitch);
        const z1 = ly * Math.sin(plane.pitch) + lz * Math.cos(plane.pitch);
        const x2 = lx * Math.cos(plane.roll) - y1 * Math.sin(plane.roll);
        const y2 = lx * Math.sin(plane.roll) + y1 * Math.cos(plane.roll);
        return [plane.x + rx * x2 + fx * -z1, plane.y + y2, plane.z + rz * x2 + fz * -z1];
      }),
    }));
    drawFaces(faces);
  }

  function render(plane, state, time) {
    setCamera(plane);
    drawSky(plane);
    drawFaces(collectWorldFaces(plane, time));
    drawRings(plane, time);
    drawAircraft(plane, time * 40 + plane.throttle * 30);
    // Warm dawn vignette.
    const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
    v.addColorStop(0, "rgba(20,10,0,0)"); v.addColorStop(1, "rgba(24,12,4,0.28)");
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }

  return { render, project, ctx, W, H };
}
