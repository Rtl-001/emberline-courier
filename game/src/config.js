// Course layout for Emberline Courier: one valley run, eight rings, one strip.
export const COURSE = {
  length: 5400,
  startAltitude: 126,
  startSpeed: 64,
  minSpeed: 32,
  maxSpeed: 122,
  ringRadius: 27,
  runwayZ: 4720,
  runwayLength: 460,
  runwayHalfWidth: 17,
  runwayElevation: 14,
  fuelSeconds: 165,
};

export const RINGS = [
  { z: 620, x: -34, y: 124 },
  { z: 1180, x: 42, y: 142 },
  { z: 1740, x: -58, y: 112 },
  { z: 2320, x: 18, y: 158 },
  { z: 2880, x: 66, y: 126 },
  { z: 3420, x: -44, y: 146 },
  { z: 3960, x: 8, y: 104 },
  { z: 4380, x: -16, y: 88 },
];

export const MISSION_TEXT = "Thread 8 ember rings, then land on the strip.";

export const SCORE = {
  ring: 250,
  cleanLanding: 900,
  roughLanding: 420,
  fuelBonusPerSecond: 4,
  hullBonusPerPoint: 3,
};
