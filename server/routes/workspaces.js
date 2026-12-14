import { Router } from "express";
import { getAuth } from "firebase-admin/auth";
import { getAdminFirestore, getAdminFieldValue, getFirebaseAdminApp } from "../utils/serverFirebase.js";
import { createWorkspaceService } from "../utils/workspaceService.js";
import { createGroupChatService } from "../utils/groupChatService.js";
import { createRequestLimiter } from "../utils/requestLimits.js";

export function createWorkspaceRouter({ serviceFactory = () => createWorkspaceService({ db: getAdminFirestore(),
  timestamp: () => getAdminFieldValue().serverTimestamp(), lookupUser: uid => getAuth(getFirebaseAdminApp()).getUser(uid) }),
  enabled = () => process.env.WORKSPACES_ENABLED === "true",
  chatEnabled = () => process.env.GROUP_CHAT_ENABLED === "true",
  chatServiceFactory = () => createGroupChatService({ db: getAdminFirestore(), timestamp: () => getAdminFieldValue().serverTimestamp() }) } = {}) {
  const router = Router();
  router.use((req, res, next) => { res.set("Cache-Control", "private, no-store");
    if (!enabled()) return res.status(501).json({ error: "FEATURE_NOT_SUPPORTED", message: "Không gian nhóm chưa được bật trên môi trường này." });
    next(); });
  const route = fn => async (req, res) => {
    try { res.json({ success: true, result: await fn(serviceFactory(), req) }); }
    catch (error) {
      const status = error.status || 503;
      res.status(status).json({ success: false, error: error.status ? error.code : "SERVICE_UNAVAILABLE",
        message: status === 404 ? "Không tìm thấy dữ liệu hoặc bạn không còn quyền truy cập." : "Không thể thực hiện thao tác. Hãy kiểm tra quyền, dữ liệu hoặc thử lại." });
    }
  };
  router.get("/", route((s, r) => s.list(r.authUser)));
  router.post("/", route((s, r) => s.create(r.authUser, r.body)));
  router.get("/:wid", route((s, r) => s.read(r.authUser, r.params.wid, r.query)));
  router.get("/:wid/tasks/:tid", route((s, r) => s.getTask(r.authUser, r.params.wid, r.params.tid)));
  router.post("/:wid/invitations", route((s, r) => s.invite(r.authUser, r.params.wid, r.body)));
  router.post("/:wid/invitations/:iid/accept", route((s, r) => s.accept(r.authUser, r.params.wid, r.params.iid, r.body)));
  router.post("/:wid/tasks", route((s, r) => s.createTask(r.authUser, r.params.wid, r.body)));
  router.post("/:wid/tasks/:tid/assign", route((s, r) => s.assign(r.authUser, r.params.wid, r.params.tid, r.body)));
  router.post("/:wid/tasks/:tid/progress", route((s, r) => s.progress(r.authUser, r.params.wid, r.params.tid, r.body)));
  router.post("/:wid/members/:uid/revoke", route((s, r) => s.revoke(r.authUser, r.params.wid, r.params.uid, r.body)));
  router.use("/:wid/chat", (req, res, next) => chatEnabled() ? next() : res.status(501).json({ error: "FEATURE_NOT_SUPPORTED", message: "Chat nhóm chưa được bật trên môi trường này." }));
  const chatRoute = fn => route((_workspace, req) => fn(chatServiceFactory(), req));
  const sendLimit = createRequestLimiter({ limit: 30 }), changeLimit = createRequestLimiter({ limit: 30 }), readLimit = createRequestLimiter({ limit: 20 });
  router.get("/:wid/chat", chatRoute((s, r) => s.open(r.authUser, r.params.wid)));
  router.post("/:wid/chat/messages", sendLimit, chatRoute((s, r) => s.send(r.authUser, r.params.wid, r.body)));
  router.post("/:wid/chat/messages/:mid/edit", changeLimit, chatRoute((s, r) => s.edit(r.authUser, r.params.wid, r.params.mid, r.body)));
  router.post("/:wid/chat/messages/:mid/delete", changeLimit, chatRoute((s, r) => s.remove(r.authUser, r.params.wid, r.params.mid, r.body)));
  router.post("/:wid/chat/read", readLimit, chatRoute((s, r) => s.markRead(r.authUser, r.params.wid, r.body)));
  router.use((req, res) => res.status(404).json({ error: "RESOURCE_NOT_FOUND" }));
  return router;
}
