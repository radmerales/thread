const KEY = "thread:map-settings:v1";

export interface MapSettings {
  scaleByDepth: boolean;
  depthFactor: number;
}

export const DEFAULT_MAP_SETTINGS: MapSettings = {
  scaleByDepth: true,
  depthFactor: 0.8,
};

export function loadMapSettings(): MapSettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_MAP_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<MapSettings>;
    const factor = Number(parsed.depthFactor);
    return {
      scaleByDepth:
        typeof parsed.scaleByDepth === "boolean"
          ? parsed.scaleByDepth
          : DEFAULT_MAP_SETTINGS.scaleByDepth,
      depthFactor:
        Number.isFinite(factor) && factor > 0 && factor < 1
          ? factor
          : DEFAULT_MAP_SETTINGS.depthFactor,
    };
  } catch {
    return DEFAULT_MAP_SETTINGS;
  }
}

export function saveMapSettings(settings: MapSettings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    /* storage can be unavailable */
  }
}
