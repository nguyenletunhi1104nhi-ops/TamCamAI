// Windows launchers may inject OS/user variables even when fork receives an
// explicit env object. Drop everything except this small runtime allowlist
// before loading any document parser.
export function scrubDocumentWorkerEnvironment() {
  const allowed = new Set(["SystemRoot", "WINDIR", "NODE_ENV", "ENABLE_SECONDARY_FORECAST"]);
  for (const key of Object.keys(process.env)) if (!allowed.has(key)) delete process.env[key];
}
