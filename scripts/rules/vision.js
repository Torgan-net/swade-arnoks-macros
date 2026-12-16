/** Règles pures de la vision d'un jeton (reprises de macro-token_vision 5.2.1, SalieriC, inspirée de Sky-Captain-13). */

const SWIM_LEVELS = { none: 0, dim: 0.5, dark: 0.75, pitch: 1 };
const PRESETS = { candle: "#fffcbb", fire: "#f8c377", magnesium: "#e52424", white: "#FFFFFF" };
const LIGHTS = {
  candle: { bright: 2, angle: 360 },
  lantern: { bright: 4, angle: 360 },
  torch: { bright: 4, angle: 360 },
  bullseye: { bright: 4, angle: 52.5 },
  flLight: { bright: 10, angle: 52.5 }
};
const ILLUMINATION = { none: 1000, dim: 25, dark: 10, pitch: 0 };

export function sceneDarkness(scene) {
  const level = scene.flags?.swim?.config?.illuminationLevel;
  return level && level in SWIM_LEVELS ? SWIM_LEVELS[level] : scene.darkness;
}

export function illuminationFor(darkness) {
  if (darkness <= 0.1) return "none";
  if (darkness <= 0.5) return "dim";
  if (darkness <= 0.75) return "dark";
  return "pitch";
}

/**
 * @param {{lightSource, visionType, illuminationType, preset, picked, current}} input
 * @returns {{updates: object, activeLight: boolean}}
 */
export function computeVision({ lightSource, visionType, illuminationType, preset, picked, current }) {
  let colour = picked;
  if (preset in PRESETS) colour = PRESETS[preset];

  let lightDim = current.lightDim;
  let lightBright = current.lightBright;
  let lightAngle = current.lightAngle;
  let lightColour = current.lightColor;
  let activeLight = current.lightBright >= 1 || current.lightDim >= 1;

  if (lightSource === "none") {
    lightDim = 0; lightBright = 0; activeLight = false;
  } else if (lightSource in LIGHTS) {
    lightDim = 0;
    lightBright = LIGHTS[lightSource].bright;
    lightAngle = LIGHTS[lightSource].angle;
    lightColour = colour;
    activeLight = true;
  }

  const detection = [
    { id: "basicSight", enabled: false, range: 0 },
    { id: "seeHeat", enabled: false, range: 0 }
  ];
  let range = 0;
  let angle = current.sightAngle;
  let mode = current.visionMode;

  if (illuminationType in ILLUMINATION) {
    range = ILLUMINATION[illuminationType];
    angle = 360;
    detection[0].range = range;
    detection[0].enabled = true;
  }

  const atLeast = (value, min) => (value >= min ? value : min);
  if (visionType === "none" || (visionType === "lowLiVis" && illuminationType === "pitch")) {
    mode = "basic";
    detection[0].range = atLeast(detection[0].range, 1);
    detection[0].enabled = true;
  } else if (visionType === "lowLiVis") {
    mode = "darkvision";
    range = atLeast(range, 25);
    angle = 360;
    detection[0].range = atLeast(detection[0].range, 25);
    detection[0].enabled = true;
  } else if (visionType === "infraVis") {
    range = 25;
    angle = 360;
    mode = "infraVision";
    detection[0].range = 0;
    detection[0].enabled = false;
    detection[1].range = 25;
    detection[1].enabled = true;
  } else if (visionType === "darkVis") {
    mode = "darkvision";
    range = atLeast(range, 10);
    angle = 360;
    detection[0].range = atLeast(detection[0].range, 10);
    detection[0].enabled = true;
  } else if (visionType === "niViDi") {
    mode = "lightAmplification";
    range = atLeast(range, 25);
    angle = 360;
    detection[0].range = atLeast(detection[0].range, 25);
    detection[0].enabled = true;
  }

  if (illuminationType === "nochange" && visionType === "nochange") range = current.sightRange;

  return {
    activeLight,
    updates: {
      detectionModes: detection,
      light: { angle: lightAngle, bright: lightBright, color: lightColour, dim: lightDim },
      sight: { angle, range, visionMode: mode, enabled: visionType === "nochange" ? current.sightEnabled : true }
    }
  };
}
