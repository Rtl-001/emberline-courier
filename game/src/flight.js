import { COURSE, RINGS, SCORE } from "./config.js";
import { heightAt } from "./world.js";

export function createFlight() {
  return {
    mode: "flying",
    x: 0,
    y: COURSE.startAltitude,
    z: 0,
    speed: COURSE.startSpeed,
    throttle: 0.58,
    pitch: 0,
    roll: 0,
    verticalSpeed: 0,
    heading: 90,
    fuel: COURSE.fuelSeconds,
    hull: 100,
    score: 0,
    ringsHit: 0,
    ringsMissed: 0,
    nextRing: 0,
    elapsed: 0,
    message: "Line up on the first ember ring.",
    messageUntil: 5,
    landingGrade: "",
    propAngle: 0,
    frozen: false,
  };
}

export function stepFlight(state, input, dt) {
  if (state.mode !== "flying" || state.frozen) {
    state.propAngle += dt * 24;
    return;
  }

  state.elapsed += dt;
  state.throttle = clamp(state.throttle + input.throttleDelta * dt * 0.55, 0, 1);
  const targetSpeed = COURSE.minSpeed + state.throttle * (COURSE.maxSpeed - COURSE.minSpeed);
  state.speed += (targetSpeed - state.speed) * Math.min(1, dt * 0.9);

  state.pitch = approach(state.pitch, input.pitch, dt * 2.4);
  state.roll = approach(state.roll, input.roll, dt * 2.8);

  const liftSink = state.speed < 46 ? (46 - state.speed) * 0.22 : 0;
  state.verticalSpeed = state.pitch * state.speed * 0.34 - liftSink;
  state.y += state.verticalSpeed * dt;
  state.x += state.roll * state.speed * dt * 0.62;
  state.z += state.speed * dt;
  state.heading = normalizeHeading(90 + state.roll * 24 + state.pitch * 2);
  state.propAngle += dt * (18 + state.throttle * 55);

  state.fuel = Math.max(0, state.fuel - dt * (0.55 + state.throttle * 0.75));
  if (state.fuel <= 0) {
    state.throttle = 0;
    say(state, "Fuel dry — glide for the strip.", 3);
  }

  checkRings(state);
  checkGround(state);
}

export function restartFlight(state) {
  Object.assign(state, createFlight());
}

export function presetForShot(state, shot) {
  if (shot === "ring") {
    state.z = 430;
    state.x = -22;
    state.y = 122;
    state.speed = 72;
    state.elapsed = 18;
    state.throttle = 0.62;
    state.roll = -0.18;
    state.pitch = 0.04;
    state.verticalSpeed = 2.1;
    state.message = "First ring ahead — thread the ember circle.";
    state.messageUntil = 999;
  } else if (shot === "runway") {
    state.z = 4540;
    state.x = 4;
    state.y = 58;
    state.speed = 54;
    state.elapsed = 96;
    state.throttle = 0.34;
    state.roll = 0.08;
    state.pitch = -0.16;
    state.verticalSpeed = -3.4;
    state.nextRing = RINGS.length;
    state.ringsHit = 7;
    state.ringsMissed = 1;
    state.score = 7 * SCORE.ring;
    state.fuel = 61;
    state.hull = 92;
    state.message = "Strip in sight — settle speed and line up.";
    state.messageUntil = 999;
  } else if (shot === "landing") {
    state.z = COURSE.runwayZ + 210;
    state.x = 1;
    state.y = COURSE.runwayElevation + 3;
    state.speed = 24;
    state.elapsed = 118;
    state.throttle = 0.08;
    state.roll = 0.02;
    state.pitch = 0;
    state.nextRing = RINGS.length;
    state.ringsHit = 8;
    state.score = 8 * SCORE.ring + SCORE.cleanLanding + 220;
    state.fuel = 48;
    state.hull = 96;
    state.mode = "landed";
    state.landingGrade = "Clean landing";
    state.message = "Clean landing — courier run complete.";
    state.messageUntil = 999;
  } else if (shot === "hud") {
    state.z = 2050;
    state.x = -34;
    state.y = 151;
    state.speed = 88;
    state.elapsed = 47;
    state.throttle = 0.76;
    state.roll = 0.34;
    state.pitch = 0.1;
    state.verticalSpeed = 4.6;
    state.nextRing = 3;
    state.ringsHit = 3;
    state.score = 3 * SCORE.ring;
    state.fuel = 104;
    state.hull = 88;
    state.message = "Bank right — ring four is climbing.";
    state.messageUntil = 999;
  }
  state.frozen = true;
}

function checkRings(state) {
  const ring = RINGS[state.nextRing];
  if (!ring || state.z < ring.z) return;
  const dx = state.x - ring.x;
  const dy = state.y - ring.y;
  if (Math.hypot(dx, dy) <= COURSE.ringRadius) {
    state.ringsHit += 1;
    state.score += SCORE.ring;
    say(state, `Ring ${state.ringsHit} threaded. +${SCORE.ring}`, 2.4);
  } else {
    state.ringsMissed += 1;
    state.hull = Math.max(0, state.hull - 3);
    say(state, "Ring missed — keep the run alive.", 2.4);
  }
  state.nextRing += 1;
}

function checkGround(state) {
  const ground = heightAt(state.x, state.z);
  const clearance = state.y - ground;
  const onStrip =
    state.z >= COURSE.runwayZ &&
    state.z <= COURSE.runwayZ + COURSE.runwayLength &&
    Math.abs(state.x) <= COURSE.runwayHalfWidth;

  if (clearance > 4) return;

  if (onStrip && state.verticalSpeed > -9 && state.speed < 78) {
    const clean = state.verticalSpeed > -4.5 && state.speed < 62 && Math.abs(state.x) < 9;
    state.mode = "landed";
    state.landingGrade = clean ? "Clean landing" : "Rough landing";
    state.score += clean ? SCORE.cleanLanding : SCORE.roughLanding;
    state.score += Math.round(state.fuel * SCORE.fuelBonusPerSecond + state.hull * SCORE.hullBonusPerPoint);
    state.y = COURSE.runwayElevation + 3;
    state.speed = Math.min(state.speed, 18);
    say(state, `${state.landingGrade} — courier run complete.`, 999);
    return;
  }

  state.mode = "crashed";
  state.hull = Math.max(0, state.hull - 55);
  state.y = ground + 3;
  state.speed = 0;
  say(state, onStrip ? "Too fast for the strip — run ended." : "Terrain strike — run ended.", 999);
}

function say(state, text, seconds) {
  state.message = text;
  state.messageUntil = state.elapsed + seconds;
}

function approach(value, target, amount) {
  if (value < target) return Math.min(target, value + amount);
  return Math.max(target, value - amount);
}

function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}

function normalizeHeading(degrees) {
  return ((degrees % 360) + 360) % 360;
}
