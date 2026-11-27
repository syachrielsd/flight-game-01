// The Kestrel K-7, a fictional dawn-patrol tourer built from flat-shaded
// polygons: cream fuselage, teal wings, a lit canopy and a spinning prop.
"use strict";
function shadeColor(hex, factor) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * factor));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * factor));
  const b = Math.min(255, Math.round((n & 255) * factor));
  return `rgb(${r},${g},${b})`;
}

// Local-space faces: [ [x,y,z], ... ] with a base colour. +Z is the tail,
// -Z the nose, matching the flight model's forward vector.
function aircraftFaces(propAngle) {
  const cream = "#f3e3c2", teal = "#1f8a8c", dark = "#274b5c", glass = "#bfe8ff", red = "#d8544f";
  const faces = [];
  const quad = (a, b, c, d, color) => faces.push({ pts: [a, b, c, d], color });
  const tri = (a, b, c, color) => faces.push({ pts: [a, b, c], color });
  // Fuselage: a tapered box from nose (-7) to tail (7).
  quad([-1.1, -0.8, -7], [1.1, -0.8, -7], [0.7, -0.5, 7], [-0.7, -0.5, 7], shadeColor(cream, 0.82));
  quad([-1.1, 0.9, -7], [1.1, 0.9, -7], [0.7, 0.6, 7], [-0.7, 0.6, 7], cream);
  quad([-1.1, -0.8, -7], [-1.1, 0.9, -7], [-0.7, 0.6, 7], [-0.7, -0.5, 7], shadeColor(cream, 0.95));
  quad([1.1, -0.8, -7], [1.1, 0.9, -7], [0.7, 0.6, 7], [0.7, -0.5, 7], shadeColor(cream, 0.9));
  // Canopy glass, lit from inside.
  quad([-0.75, 0.9, -2.6], [0.75, 0.9, -2.6], [0.55, 0.75, 0.6], [-0.55, 0.75, 0.6], glass);
  quad([-0.75, 0.9, -2.6], [-0.55, 0.75, 0.6], [-0.62, 1.45, -0.9], glass);
  quad([0.75, 0.9, -2.6], [0.55, 0.75, 0.6], [0.62, 1.45, -0.9], glass);
  tri([-0.75, 0.9, -2.6], [0.75, 0.9, -2.6], [0, 1.5, -1.1], shadeColor(glass, 1.05));
  // Main wing and tail feathers.
  quad([-9.5, 0.1, -0.6], [9.5, 0.1, -0.6], [9.5, 0.1, 1.3], [-9.5, 0.1, 1.3], teal);
  quad([-9.5, 0.1, -0.6], [-9.5, 0.28, 0.3], [9.5, 0.28, 0.3], [9.5, 0.1, -0.6], shadeColor(teal, 1.12));
  quad([-3.6, 0.55, 6.2], [3.6, 0.55, 6.2], [3.6, 0.55, 7.4], [-3.6, 0.55, 7.4], teal);
  tri([0, 0.6, 5.6], [0, 3.1, 7.2], [0, 0.6, 7.4], red);
  // Nose, spinner and the two prop blades (they spin with propAngle).
  quad([-1.1, -0.8, -7], [1.1, -0.8, -7], [1.1, 0.9, -7], [-1.1, 0.9, -7], dark);
  const c = Math.cos(propAngle), s = Math.sin(propAngle);
  const blade = (dx, dy) => [dx * 3.4, dy * 3.4, -7.5];
  quad([0, 0, -7.5], blade(c, s), blade(c * 0.92, s * 0.92), [0, 0, -7.5], "#3a3f4a");
  quad([0, 0, -7.5], blade(-c, -s), blade(-c * 0.92, -s * 0.92), [0, 0, -7.5], "#3a3f4a");
  // Fixed gear legs and wheels.
  quad([-1.5, -0.8, -1.8], [-1.3, -0.8, -1.8], [-1.3, -2.0, -1.6], [-1.5, -2.0, -1.6], dark);
  quad([1.5, -0.8, -1.8], [1.3, -0.8, -1.8], [1.3, -2.0, -1.6], [1.5, -2.0, -1.6], dark);
  quad([-1.9, -2.5, -2.1], [-1.0, -2.5, -2.1], [-1.0, -1.9, -1.2], [-1.9, -1.9, -1.2], "#22252c");
  quad([1.0, -2.5, -2.1], [1.9, -2.5, -2.1], [1.9, -1.9, -1.2], [1.0, -1.9, -1.2], "#22252c");
  return faces;
}
