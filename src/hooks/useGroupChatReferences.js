import { useEffect, useState } from "react";
import { collection, documentId, limit, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../firebase/firebase";

// One listener per ten unique visible references, not one per message/card.
// Never read private retention or another workspace; no persistent caching.
export function useGroupChatReferences(uid, wid, kind, referenceIds, enabled) {
  const key = [...new Set(referenceIds.filter(id => typeof id === "string" && /^[\w-]{1,128}$/.test(id)))].sort().slice(0, 120).join(",");
  const scope = `${uid}:${wid}:${kind}:${key}`;
  const [store, setStore] = useState(null);
  useEffect(() => {
    setStore({ scope, items: {} });
    if (!enabled || !key) return;
    let live = true;
    const ids = key.split(","), stops = [];
    for (let index = 0; index < ids.length; index += 10) {
      const chunk = ids.slice(index, index + 10);
      const path = kind === "reply" ? ["workspaces", wid, "channels", "general", "messages"] : ["workspaces", wid, kind === "task" ? "tasks" : "members"];
      const clauses = [where(documentId(), "in", chunk), ...(kind === "task" ? [where("workspaceId", "==", wid)] : []), limit(10)];
      stops.push(onSnapshot(query(collection(db, ...path), ...clauses), { includeMetadataChanges: true }, snap => {
        if (!live) return;
        const values = Object.fromEntries(chunk.map(id => [id, null]));
        if (!snap.metadata.fromCache) snap.docs.forEach(d => { values[d.id] = { ...d.data(), id: d.id }; });
        setStore(s => s?.scope === scope ? { scope, items: { ...s.items, ...values } } : s);
      }, () => { if (live) setStore(s => s?.scope === scope ? { scope, items: { ...s.items, ...Object.fromEntries(chunk.map(id => [id, null])) } } : s); }));
    }
    return () => { live = false; stops.forEach(stop => stop()); };
  }, [scope, enabled]);
  return store?.scope === scope ? store.items : {};
}
