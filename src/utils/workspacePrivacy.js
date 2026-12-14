// Invitation fragments contain a one-time secret. Do not initialize automatic
// analytics on these entry pages, even before React removes the fragment.
export const isWorkspaceInvitationEntry = location =>
  /^\/workspaces\/[^/]+\/invitations\/[^/]+\/?$/.test(location?.pathname || "");
