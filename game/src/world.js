import { COURSE } from "./config.js";

// Deterministic valley: a low flight corridor with rising shoulders on both sides.
export function heightAt(x, z) {
  const valley = 16 + 7 * Math.sin(z * 0.0038) + 4 * Math.sin(z * 0.011 + 1.7);
  const shoulder = Math.pow(Math.max(0, Math.abs(x) - 70) / 95, 1.65) * 58;
  const ridge = 10 * Math.sin(x * 0.045 + z * 0.0022) + 6 * Math.sin(z * 0.017 - x * 0.012);
  let height = valley + shoulder + Math.max(0, ridge) * (Math.abs(x) > 80 ? 1 : 0.35);

  const runwayBlend = smoothBand(z, COURSE.runwayZ - 130, COURSE.runwayZ + 30);
  const stripBlend = 1 - smoothBand(Math.abs(x), COURSE.runwayHalfWidth + 8, COURSE.runwayHalfWidth + 70);
  const flat = runwayBlend * stripBlend;
  height = height * (1 - flat) + COURSE.runwayElevation * flat;
  return Math.max(4, height);
}

export function riverX(z) {
  return 74 * Math.sin(z * 0.0019 + 0.6) - 18;
}

export function treesInRange(zStart, zEnd) {
  const trees = [];
  const firstBand = Math.floor(zStart / 90);
  const lastBand = Math.ceil(zEnd / 90);
  for (let band = firstBand; band <= lastBand; band += 1) {
    for (let slot = 0; slot < 5; slot += 1) {
      const seed = band * 37 + slot * 101;
      const z = band * 90 + hash01(seed) * 74;
      if (z < zStart || z > zEnd) continue;
      const side = hash01(seed + 7) < 0.5 ? -1 : 1;
      const x = side * (44 + hash01(seed + 13) * 190);
      if (Math.abs(x - riverX(z)) < 14) continue;
      trees.push({ x, z, size: 7 + hash01(seed + 29) * 9, tone: hash01(seed + 41) });
    }
  }
  return trees;
}

export function cloudsInRange(zStart, zEnd) {
  const clouds = [];
  const firstBand = Math.floor(zStart / 260);
  const lastBand = Math.ceil(zEnd / 260);
  for (let band = firstBand; band <= lastBand; band += 1) {
    const seed = band * 131 + 17;
    const z = band * 260 + hash01(seed) * 180;
    if (z < zStart || z > zEnd) continue;
    clouds.push({
      x: -260 + hash01(seed + 3) * 520,
      y: 190 + hash01(seed + 5) * 95,
      z,
      width: 70 + hash01(seed + 11) * 130,
    });
  }
  return clouds;
}

export function hash01(seed) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function smoothBand(value, low, high) {
  if (value <= low) return 0;
  if (value >= high) return 1;
  const t = (value - low) / (high - low);
  return t * t * (3 - 2 * t);
}
