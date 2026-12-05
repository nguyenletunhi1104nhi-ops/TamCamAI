const openedInThisTab = new Set();

export function hasEnteredApp(userId, storage) {
  if (!userId) return false;
  if (openedInThisTab.has(userId)) return true;
  try { return (storage ?? globalThis.sessionStorage)?.getItem(`tamcam-welcome:${userId}`) === "entered"; }
  catch { return false; }
}

export function enterApp(userId, storage) {
  if (!userId) return;
  openedInThisTab.add(userId);
  try { (storage ?? globalThis.sessionStorage)?.setItem(`tamcam-welcome:${userId}`, "entered"); }
  catch { /* The in-memory marker still allows navigation when storage is unavailable. */ }
}

export function leaveApp(userId, storage) {
  if (!userId) return;
  openedInThisTab.delete(userId);
  try { (storage ?? globalThis.sessionStorage)?.removeItem(`tamcam-welcome:${userId}`); }
  catch { /* Logging out still succeeds if tab storage is unavailable. */ }
}

export function welcomeDestination(next) {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") && next.split(/[?#]/)[0] !== "/welcome"
    ? next : "/dashboard";
}
