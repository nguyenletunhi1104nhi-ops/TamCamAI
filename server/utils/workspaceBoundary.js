// Fail closed on explicit group scope, including nested context/action payloads.
// Human document text is data, never parsed as an instruction or a scope claim.
export function hasUnsupportedWorkspaceScope(value, depth = 0) {
  if (!value || typeof value !== "object") return false;
  if (depth > 24) return true;
  if (Array.isArray(value)) return value.some(item => hasUnsupportedWorkspaceScope(item, depth + 1));
  for (const [key, item] of Object.entries(value)) {
    if (["workspaceId", "groupId", "activeWorkspaceId"].includes(key) && item != null && item !== "" && item !== "personal") return true;
    if (key === "scope" && (item === "group" || item?.type === "group")) return true;
    if (key === "resourcePath" && typeof item === "string" && item.startsWith("workspaces/")) return true;
    if (hasUnsupportedWorkspaceScope(item, depth + 1)) return true;
  }
  return false;
}
export function rejectUnsupportedWorkspaceScope(req, res, next) {
  if (hasUnsupportedWorkspaceScope(req.body) || hasUnsupportedWorkspaceScope(req.query) || req.headers["x-tamcam-workspace-id"]) {
    return res.status(501).json({ success: false, error: "FEATURE_NOT_SUPPORTED", message: "Chức năng này chưa hỗ trợ không gian nhóm." });
  }
  next();
}
