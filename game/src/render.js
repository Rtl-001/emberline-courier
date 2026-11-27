import { COURSE, MISSION_TEXT, RINGS } from "./config.js";
import { cloudsInRange, heightAt, riverX, treesInRange } from "./world.js";

const VIEW = { width: 1280, height: 800, horizon: 318, focal: 560 };

export function drawScene(ctx, state, ui) {
  drawSky(ctx, state);
  drawTerrain(ctx, state);
  drawRunway(ctx, state);
  drawRings(ctx, state);
  drawPlaneShadow(ctx, state);
  drawPlane(ctx, state);
  drawHud(ctx, state, ui);
  if (ui.paused) drawCenterPanel(ctx, "Paused", "P resumes. R restarts the courier run.");
  if (ui.help) drawHelp(ctx);
  if (state.mode === "landed") drawEndPanel(ctx, state, "Courier run complete");
  if (state.mode === "crashed") drawEndPanel(ctx, state, "Run ended");
}

function project(state, x, y, z) {
  const dz = z - state.z;
  if (dz < 3) return null;
  const scale = VIEW.focal / dz;
  return {
    x: VIEW.width / 2 + (x - state.x) * scale,
    y: VIEW.horizon - (y - state.y) * scale + state.pitch * 34,
    scale,
    dz,
  };
}

function drawSky(ctx, state) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, "#5f9fd0");
  sky.addColorStop(0.42, "#a8cfe8");
  sky.addColorStop(0.62, "#f4d9a7");
  sky.addColorStop(1, "#d9b77c");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  ctx.fillStyle = "rgba(255, 244, 190, 0.95)";
  ctx.beginPath();
  ctx.arc(1052, 116, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255, 244, 190, 0.22)";
  ctx.beginPath();
  ctx.arc(1052, 116, 86, 0, Math.PI * 2);
  ctx.fill();

  for (const cloud of cloudsInRange(state.z + 80, state.z + 1500)) {
    const p = project(state, cloud.x, cloud.y, cloud.z);
    if (!p) continue;
    const w = cloud.width * p.scale * 0.55;
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ellipse(ctx, p.x, p.y, w, w * 0.24);
    ellipse(ctx, p.x - w * 0.34, p.y + 5, w * 0.52, w * 0.17);
    ellipse(ctx, p.x + w * 0.34, p.y + 6, w * 0.58, w * 0.18);
    ellipse(ctx, p.x - w * 0.08, p.y - w * 0.1, w * 0.42, w * 0.16);
  }

  ctx.fillStyle = "rgba(84, 105, 139, 0.55)";
  ctx.beginPath();
  ctx.moveTo(0, VIEW.horizon + 8);
  for (let x = 0; x <= VIEW.width; x += 80) {
    const peak = VIEW.horizon - 34 - 46 * Math.abs(Math.sin(x * 0.011 + state.z * 0.0004));
    ctx.lineTo(x, peak);
  }
  ctx.lineTo(VIEW.width, VIEW.horizon + 8);
  ctx.closePath();
  ctx.fill();
}

function drawTerrain(ctx, state) {
  const rows = [];
  for (let dz = 980; dz >= 14; dz = dz > 220 ? dz - 54 : dz - 16) rows.push(dz);
  const xs = [];
  for (let x = -320; x <= 320; x += 32) xs.push(x);

  for (let r = 0; r < rows.length - 1; r += 1) {
    const zFar = state.z + rows[r];
    const zNear = state.z + rows[r + 1];
    for (let c = 0; c < xs.length - 1; c += 1) {
      const x0 = state.x + xs[c];
      const x1 = state.x + xs[c + 1];
      const p00 = project(state, x0, heightAt(x0, zFar), zFar);
      const p10 = project(state, x1, heightAt(x1, zFar), zFar);
      const p11 = project(state, x1, heightAt(x1, zNear), zNear);
      const p01 = project(state, x0, heightAt(x0, zNear), zNear);
      if (!p00 || !p10 || !p11 || !p01) continue;
      const midH = heightAt((x0 + x1) / 2, (zFar + zNear) / 2);
      ctx.fillStyle = terrainColor(midH, rows[r]);
      ctx.strokeStyle = ctx.fillStyle;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(p00.x, p00.y);
      ctx.lineTo(p10.x, p10.y);
      ctx.lineTo(p11.x, p11.y);
      ctx.lineTo(p01.x, p01.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  const edgeSpan = (VIEW.width / 2) / (VIEW.focal / 14);
  const nearLeft = project(state, state.x - edgeSpan, heightAt(state.x - edgeSpan, state.z + 14), state.z + 14);
  const nearRight = project(state, state.x + edgeSpan, heightAt(state.x + edgeSpan, state.z + 14), state.z + 14);
  if (nearLeft && nearRight && Math.min(nearLeft.y, nearRight.y) < VIEW.height) {
    ctx.fillStyle = terrainColor(heightAt(state.x, state.z + 14), 14);
    ctx.beginPath();
    ctx.moveTo(0, nearLeft.y);
    ctx.lineTo(VIEW.width, nearRight.y);
    ctx.lineTo(VIEW.width, VIEW.height);
    ctx.lineTo(0, VIEW.height);
    ctx.closePath();
    ctx.fill();
  }

  drawRiver(ctx, state);
  for (const tree of treesInRange(state.z + 20, state.z + 900)) {
    const ground = heightAt(tree.x, tree.z);
    const base = project(state, tree.x, ground, tree.z);
    const top = project(state, tree.x, ground + tree.size, tree.z);
    if (!base || !top || base.y > VIEW.height + 40) continue;
    const w = Math.max(2, tree.size * base.scale * 0.42);
    ctx.fillStyle = tree.tone > 0.5 ? "#2f6b3a" : "#3d7d43";
    ctx.beginPath();
    ctx.moveTo(base.x - w, base.y);
    ctx.lineTo(top.x, top.y);
    ctx.lineTo(base.x + w, base.y);
    ctx.closePath();
    ctx.fill();
  }
}

function drawRiver(ctx, state) {
  ctx.strokeStyle = "rgba(64, 145, 190, 0.85)";
  ctx.lineWidth = 5;
  ctx.beginPath();
  let started = false;
  for (let dz = 900; dz >= 20; dz -= 45) {
    const z = state.z + dz;
    const p = project(state, riverX(z), heightAt(riverX(z), z) + 0.4, z);
    if (!p) continue;
    if (!started) {
      ctx.moveTo(p.x, p.y);
      started = true;
    } else {
      ctx.lineTo(p.x, p.y);
    }
  }
  ctx.stroke();
}

function drawRunway(ctx, state) {
  const z0 = COURSE.runwayZ;
  const z1 = COURSE.runwayZ + COURSE.runwayLength;
  const hw = COURSE.runwayHalfWidth;
  const nearZ = Math.max(z0, state.z + 4);
  if (nearZ >= z1) return;
  ctx.fillStyle = "#343a42";
  for (let z = z1; z > nearZ; z -= 38) {
    const zNext = Math.max(nearZ, z - 38);
    const slice = [
      project(state, -hw, COURSE.runwayElevation, z),
      project(state, hw, COURSE.runwayElevation, z),
      project(state, hw, COURSE.runwayElevation, zNext),
      project(state, -hw, COURSE.runwayElevation, zNext),
    ];
    if (slice.some((p) => !p)) continue;
    polygon(ctx, slice);
  }
  const farLeft = project(state, -hw, COURSE.runwayElevation, z1);
  const farRight = project(state, hw, COURSE.runwayElevation, z1);
  const nearLeft = project(state, -hw, COURSE.runwayElevation, nearZ);
  const nearRight = project(state, hw, COURSE.runwayElevation, nearZ);
  if (farLeft && farRight && nearLeft && nearRight) {
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(nearLeft.x, nearLeft.y);
    ctx.lineTo(farLeft.x, farLeft.y);
    ctx.moveTo(nearRight.x, nearRight.y);
    ctx.lineTo(farRight.x, farRight.y);
    ctx.stroke();
  }

  for (let i = 0; i < 7; i += 1) {
    const z = z0 + 26 + i * 58;
    const a = project(state, -2.2, COURSE.runwayElevation + 0.2, z);
    const b = project(state, 2.2, COURSE.runwayElevation + 0.2, z);
    if (!a || !b) continue;
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.lineWidth = Math.max(2, a.scale * 0.7);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  ctx.fillStyle = "#ffd166";
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i += 1) {
      const p = project(state, side * (hw + 3), COURSE.runwayElevation + 1.2, z0 + i * 82);
      if (!p) continue;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(2, p.scale * 0.55), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawRings(ctx, state) {
  RINGS.forEach((ring, index) => {
    const p = project(state, ring.x, ring.y, ring.z);
    if (!p || p.dz > 1350) return;
    const radius = COURSE.ringRadius * p.scale;
    if (radius < 5 || radius > 620) return;
    const isNext = index === state.nextRing && state.mode === "flying";
    const done = index < state.nextRing;
    if (done && p.dz < 320) return;
    ctx.save();
    ctx.globalAlpha = done ? 0.28 : 1;
    ctx.lineWidth = Math.max(3, radius * 0.09);
    ctx.strokeStyle = isNext ? "#ffb703" : "#ff7b54";
    ctx.shadowColor = isNext ? "#ffb703" : "transparent";
    ctx.shadowBlur = isNext ? 22 : 0;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, radius, radius * 0.94, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.lineWidth = Math.max(1.5, radius * 0.035);
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, radius * 0.88, radius * 0.83, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (isNext) {
      ctx.fillStyle = "#fff3bf";
      ctx.font = `800 ${Math.max(16, radius * 0.3)}px Trebuchet MS, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(index + 1), p.x, p.y);
      ctx.textBaseline = "alphabetic";
    }
    ctx.restore();
  });
}

function drawPlaneShadow(ctx, state) {
  const ground = heightAt(state.x, state.z + 10);
  const p = project(state, state.x, ground + 0.3, state.z + 16);
  if (!p) return;
  const clearance = Math.max(0, state.y - ground);
  const alpha = Math.max(0.08, 0.34 - clearance * 0.0016);
  ctx.fillStyle = `rgba(20, 28, 20, ${alpha})`;
  ellipse(ctx, p.x, p.y, 86 * p.scale * 0.24 + 22, 12 * p.scale * 0.24 + 4);
}

function drawPlane(ctx, state) {
  const cx = VIEW.width / 2;
  const cy = 598 + Math.sin(state.elapsed * 2.1) * 3 - state.pitch * 18;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(state.roll * 0.42);

  const wing = ctx.createLinearGradient(-190, 0, 190, 0);
  wing.addColorStop(0, "#d94f30");
  wing.addColorStop(0.5, "#f4a259");
  wing.addColorStop(1, "#d94f30");
  ctx.fillStyle = wing;
  ctx.beginPath();
  ctx.moveTo(-196, 26);
  ctx.lineTo(-58, -8);
  ctx.lineTo(58, -8);
  ctx.lineTo(196, 26);
  ctx.lineTo(176, 48);
  ctx.lineTo(48, 22);
  ctx.lineTo(-48, 22);
  ctx.lineTo(-176, 48);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#bc3f26";
  ctx.beginPath();
  ctx.moveTo(-26, -46);
  ctx.lineTo(0, -92);
  ctx.lineTo(26, -46);
  ctx.lineTo(14, -18);
  ctx.lineTo(-14, -18);
  ctx.closePath();
  ctx.fill();

  const body = ctx.createLinearGradient(0, -96, 0, 74);
  body.addColorStop(0, "#fff1d6");
  body.addColorStop(0.55, "#f6bd60");
  body.addColorStop(1, "#c7512f");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -104);
  ctx.bezierCurveTo(34, -72, 38, -18, 30, 34);
  ctx.bezierCurveTo(24, 64, 10, 78, 0, 78);
  ctx.bezierCurveTo(-10, 78, -24, 64, -30, 34);
  ctx.bezierCurveTo(-38, -18, -34, -72, 0, -104);
  ctx.fill();

  ctx.fillStyle = "#20344d";
  ctx.beginPath();
  ctx.ellipse(0, -42, 20, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(160, 220, 255, 0.75)";
  ctx.beginPath();
  ctx.ellipse(-6, -52, 8, 14, -0.25, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(30, 30, 30, 0.3)";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(0, -108, 56, 8, Math.sin(state.propAngle) * 0.12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(30, 30, 30, 0.55)";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-52, -108 + Math.sin(state.propAngle) * 5);
  ctx.lineTo(52, -108 - Math.sin(state.propAngle) * 5);
  ctx.stroke();

  ctx.fillStyle = "#ff3b30";
  ctx.beginPath();
  ctx.arc(-190, 34, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#34c759";
  ctx.beginPath();
  ctx.arc(190, 34, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(255,255,255,0.88)";
  ctx.font = "700 15px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("EMBERLINE", 0, 58);
  ctx.restore();
}

function drawHud(ctx, state, ui) {
  panel(ctx, 22, 20, 430, 86);
  ctx.fillStyle = "#ffd166";
  ctx.font = "800 27px Trebuchet MS, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("EMBERLINE COURIER", 42, 56);
  ctx.fillStyle = "#eaf6ff";
  ctx.font = "600 16px Trebuchet MS, sans-serif";
  ctx.fillText(MISSION_TEXT, 42, 84);

  drawCompass(ctx, state);
  drawInstruments(ctx, state);

  panel(ctx, 954, 20, 304, 174);
  hudLine(ctx, "SCORE", String(state.score), 982, 58);
  hudLine(ctx, "RINGS", `${state.ringsHit} hit · ${state.ringsMissed} missed`, 982, 92);
  hudLine(ctx, "TIME", formatTime(state.elapsed), 982, 126);
  meter(ctx, "FUEL", state.fuel / COURSE.fuelSeconds, 982, 146, "#ffd166");
  meter(ctx, "HULL", state.hull / 100, 982, 172, "#7bf1a8");

  if (state.elapsed < state.messageUntil) {
    panel(ctx, 340, 112, 600, 48);
    ctx.fillStyle = "#fff3bf";
    ctx.font = "700 22px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(state.message, 640, 143);
  }

  drawNextTarget(ctx, state);
  drawThrottle(ctx, state);
  ctx.fillStyle = "rgba(6, 14, 28, 0.72)";
  ctx.fillRect(0, 762, VIEW.width, 38);
  ctx.fillStyle = "#dbeafe";
  ctx.font = "600 16px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Arrows pitch/roll · W/S throttle · hold mouse to steer · P pause · H help · R restart · M mute", 640, 787);
  if (ui.muted) {
    ctx.fillStyle = "#ffd166";
    ctx.fillText("MUTED", 1190, 787);
  }
}

function drawCompass(ctx, state) {
  panel(ctx, 482, 20, 316, 58);
  ctx.fillStyle = "#eaf6ff";
  ctx.font = "800 20px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`HDG ${String(Math.round(state.heading)).padStart(3, "0")}°`, 640, 48);
  ctx.font = "600 13px Trebuchet MS, sans-serif";
  for (let offset = -40; offset <= 40; offset += 10) {
    const heading = normalizeHeading(state.heading + offset);
    const x = 640 + offset * 3.2;
    ctx.fillText(String(Math.round(heading)).padStart(3, "0"), x, 69);
  }
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.moveTo(640, 76);
  ctx.lineTo(632, 88);
  ctx.lineTo(648, 88);
  ctx.closePath();
  ctx.fill();
}

function drawInstruments(ctx, state) {
  panel(ctx, 22, 126, 238, 250);
  gauge(ctx, 82, 190, "SPD", Math.round(state.speed), "kt");
  gauge(ctx, 196, 190, "ALT", Math.round(state.y * 3.28), "ft");
  drawHorizon(ctx, 141, 292, state);
  ctx.fillStyle = "#eaf6ff";
  ctx.font = "700 16px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`V/S ${state.verticalSpeed >= 0 ? "+" : ""}${Math.round(state.verticalSpeed * 60)} fpm`, 141, 356);
}

function gauge(ctx, x, y, label, value, unit) {
  ctx.fillStyle = "#0b1b33";
  ctx.beginPath();
  ctx.arc(x, y, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ffd166";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = "#ffd166";
  ctx.font = "800 13px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(label, x, y - 14);
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 24px Trebuchet MS, sans-serif";
  ctx.fillText(String(value), x, y + 12);
  ctx.fillStyle = "#9fd8ff";
  ctx.font = "600 12px Trebuchet MS, sans-serif";
  ctx.fillText(unit, x, y + 29);
}

function drawHorizon(ctx, x, y, state) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, 42, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(x, y);
  ctx.rotate(-state.roll * 0.5);
  ctx.fillStyle = "#5f9fd0";
  ctx.fillRect(-60, -60 + state.pitch * 22, 120, 60);
  ctx.fillStyle = "#8a5a33";
  ctx.fillRect(-60, state.pitch * 22, 120, 60);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-60, state.pitch * 22);
  ctx.lineTo(60, state.pitch * 22);
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = "#ffd166";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, 42, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(x - 24, y);
  ctx.lineTo(x - 6, y);
  ctx.moveTo(x + 6, y);
  ctx.lineTo(x + 24, y);
  ctx.stroke();
}

function drawNextTarget(ctx, state) {
  const ring = RINGS[state.nextRing];
  const label = ring ? `NEXT RING ${state.nextRing + 1} · ${Math.max(0, Math.round(ring.z - state.z))} m` : `RUNWAY · ${Math.max(0, Math.round(COURSE.runwayZ - state.z))} m`;
  panel(ctx, 470, 690, 340, 46);
  ctx.fillStyle = "#fff3bf";
  ctx.font = "800 19px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(label, 640, 720);
}

function drawThrottle(ctx, state) {
  panel(ctx, 1040, 690, 218, 46);
  ctx.fillStyle = "#eaf6ff";
  ctx.font = "700 13px Trebuchet MS, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("THROTTLE", 1058, 710);
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.fillRect(1058, 718, 180, 9);
  ctx.fillStyle = "#ffd166";
  ctx.fillRect(1058, 718, 180 * state.throttle, 9);
}

function drawHelp(ctx) {
  panel(ctx, 330, 210, 620, 300);
  ctx.fillStyle = "#ffd166";
  ctx.font = "800 30px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("How to fly", 640, 262);
  ctx.fillStyle = "#eaf6ff";
  ctx.font = "600 20px Trebuchet MS, sans-serif";
  const lines = [
    "Arrow keys pitch and roll. W and S work the throttle.",
    "Hold the mouse on the game to steer toward the pointer.",
    "Thread each glowing ring in order for 250 points.",
    "Watch fuel and hull; slow flight sinks, hard ground ends the run.",
    "After ring eight, line up on the strip and land gently.",
    "P pauses, H closes help, R restarts, M mutes sound.",
  ];
  lines.forEach((line, index) => ctx.fillText(line, 640, 306 + index * 34));
}

function drawEndPanel(ctx, state, title) {
  panel(ctx, 360, 250, 560, 230);
  ctx.fillStyle = "#ffd166";
  ctx.font = "800 34px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(title, 640, 308);
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 28px Trebuchet MS, sans-serif";
  ctx.fillText(`Score ${state.score}`, 640, 354);
  ctx.font = "600 20px Trebuchet MS, sans-serif";
  ctx.fillText(`Rings ${state.ringsHit}/8 · Hull ${Math.round(state.hull)}% · Fuel ${Math.round(state.fuel)}s`, 640, 392);
  ctx.fillText(state.landingGrade || state.message, 640, 426);
  ctx.fillStyle = "#9fd8ff";
  ctx.fillText("Press R to fly the courier run again.", 640, 458);
}

function drawCenterPanel(ctx, title, body) {
  panel(ctx, 440, 300, 400, 150);
  ctx.fillStyle = "#ffd166";
  ctx.font = "800 34px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(title, 640, 358);
  ctx.fillStyle = "#eaf6ff";
  ctx.font = "600 19px Trebuchet MS, sans-serif";
  ctx.fillText(body, 640, 398);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = "rgba(6, 17, 34, 0.78)";
  ctx.strokeStyle = "rgba(255, 209, 102, 0.55)";
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();
}

function hudLine(ctx, label, value, x, y) {
  ctx.fillStyle = "#9fd8ff";
  ctx.font = "800 13px Trebuchet MS, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(label, x, y - 8);
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 22px Trebuchet MS, sans-serif";
  ctx.fillText(value, x + 76, y);
}

function meter(ctx, label, ratio, x, y, color) {
  ctx.fillStyle = "#9fd8ff";
  ctx.font = "800 12px Trebuchet MS, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(label, x, y + 4);
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.fillRect(x + 52, y - 7, 190, 10);
  ctx.fillStyle = color;
  ctx.fillRect(x + 52, y - 7, 190 * clamp(ratio, 0, 1), 10);
}

function terrainColor(height, dz) {
  const farFade = clamp(dz / 1000, 0, 1) * 0.22;
  if (height > 74) return mix("#7d8f6a", "#c9d6c5", farFade);
  if (height > 48) return mix("#5f8f4e", "#b7c99b", farFade);
  if (height > 28) return mix("#79a856", "#cfe0ae", farFade);
  return mix("#93b95f", "#d9e6b3", farFade);
}

function polygon(ctx, points) {
  ctx.beginPath();
  points.forEach((p, index) => (index === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.fill();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function formatTime(seconds) {
  const total = Math.floor(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

function normalizeHeading(degrees) {
  return ((degrees % 360) + 360) % 360;
}

function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}

function mix(a, b, t) {
  const ca = parseColor(a);
  const cb = parseColor(b);
  return `rgb(${Math.round(ca[0] + (cb[0] - ca[0]) * t)}, ${Math.round(ca[1] + (cb[1] - ca[1]) * t)}, ${Math.round(ca[2] + (cb[2] - ca[2]) * t)})`;
}

function parseColor(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
