// App state, the lighting profiles (with the user's tweaks) and preferences.

import { store } from "../devices.js";
import { PRESETS } from "../effects.js";

export const state = {
  devices: [],
  cur: null,
  route: "keyboards",
  tab: "overview",
  prefs: Object.assign({ theme: "dark", reduced: false, demoTyping: true }, store.get("prefs", {})),
  profileId: (() => {
    const v = store.get("profile", "monsoon");
    return typeof v === "number" ? (PRESETS[v] || PRESETS[0]).id : v;
  })(),
  off: false,
  lg: "all",
  lq: "",
  lpage: 0,
  pending: [],
  lightSnap: null,
  viaValues: null,
  keymapEdit: null,
  macroEdit: null,
  keyTest: null,
  keytestLayout: store.get("keytest.layout", "100"),
};

export let profiles = [];

export const PROFILE_FIELDS = ["h", "s", "br", "speed", "fw"];

export function loadProfiles() {
  const stored = store.get("profiles", {});
  const saved = stored && typeof stored === "object" ? stored : {};
  profiles = PRESETS.map((p) => {
    const o = { ...p, fw: null };
    const s = saved[p.id];
    if (s) for (const f of PROFILE_FIELDS) if (s[f] !== undefined) o[f] = s[f];
    return o;
  });
  profilesById = new Map(profiles.map((p) => [p.id, p]));
}

export function saveProfiles() {
  const o = {};
  PRESETS.forEach((d, i) => {
    const p = profiles[i],
      diff = {};
    let any = false;
    for (const f of PROFILE_FIELDS)
      if ((p[f] ?? null) !== (f === "fw" ? null : d[f])) {
        diff[f] = p[f];
        any = true;
      }
    if (any) o[p.id] = diff;
  });
  store.set("profiles", o);
}

export let profilesById = new Map();

loadProfiles();

export const currentProfile = () => profilesById.get(state.profileId) || profiles[0];

// Applies a profile from a share link (#profile=…). Only the lighting values are taken; bad input is ignored.
export function applySharedProfile(encoded) {
  let s;
  try {
    s = JSON.parse(atob(encoded));
  } catch {
    return;
  }
  const p = profilesById.get(s?.id);
  if (!p) return;
  for (const f of ["h", "s", "br", "speed"]) if (typeof s[f] === "number") p[f] = s[f];
  if (s.fw === null || typeof s.fw === "string") p.fw = s.fw;
  state.profileId = p.id;
  saveProfiles();
  store.set("profile", p.id);
}

export function reloadStoredState() {
  const prefs = store.get("prefs", {});
  state.prefs = Object.assign(
    { theme: "dark", reduced: false, demoTyping: true },
    prefs && typeof prefs === "object" ? prefs : {},
  );
  const profile = store.get("profile", "monsoon");
  state.profileId = typeof profile === "number" ? (PRESETS[profile] || PRESETS[0]).id : profile;
  state.keytestLayout = store.get("keytest.layout", "100");
  loadProfiles();
}

export const savePrefs = () => store.set("prefs", state.prefs);
