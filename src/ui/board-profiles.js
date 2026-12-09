// Named lighting setups saved per keyboard (board profiles). Kept in its own module so it
// can be tested without pulling in the lighting tab's heavier dependencies.
import { store } from "../devices.js";

export function boardProfileKey(kb) {
  return "boardProfiles." + (kb.key || kb.id);
}

export function readBoardProfiles(kb) {
  const v = store.get(boardProfileKey(kb), []);
  return Array.isArray(v) ? v : [];
}

export function writeBoardProfiles(kb, list) {
  store.set(boardProfileKey(kb), list);
}