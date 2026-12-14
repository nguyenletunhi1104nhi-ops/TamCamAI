import { Children, cloneElement, isValidElement, useEffect, useId, useRef, useState, useCallback } from "react";
import { ChevronDown, FileText, LoaderCircle } from "lucide-react";
import { auth } from "../../../firebase/firebase";
import { useAuthUser } from "../../../hooks/useAuthUser";
import { previewDocumentSource } from "../../../services/documentRagApi";
import { uiLabel } from "../../../utils/uiLabels.js";

function linkCitationNodes(nodes, sources, onOpen) {
  return Children.map(nodes, node => {
    if (typeof node === "string") return node.split(/(\[(?:S)?\d+\])/g).map((part, index) => {
      const source = sources.find(item => `[${item.citationId}]` === part);
      return source ? <button key={index} type="button" onClick={() => onOpen(source.citationId)}
        className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-md px-1 font-medium text-pink-700 underline decoration-pink-200 underline-offset-2 hover:bg-pink-50 focus-visible:outline-2 focus-visible:outline-pink-500 active:bg-pink-100"
        aria-label={`Xem nguồn ${source.citationId}: ${source.fileName}`}>{part}</button> : part;
    });
    if (isValidElement(node) && node.props.children) return cloneElement(node, {}, linkCitationNodes(node.props.children, sources, onOpen));
    return node;
  });
}

function SourcePreview({ source, open, panelId }) {
  const user = useAuthUser();
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const owner = user?.uid;
    setResult(null); setError("");
    if (!owner) { setLoading(false); setError("Bạn hãy đăng nhập để kiểm tra quyền truy cập nguồn."); return; }
    if (!source.documentId || !source.chunkId) { setLoading(false); setError("Nguồn từ hội thoại cũ chưa có mã tài liệu/đoạn trích để kiểm chứng. Hãy hỏi lại về tài liệu này."); return; }
    setLoading(true);
    (async () => {
      try {
        const authToken = await auth.currentUser.getIdToken();
        if (controller.signal.aborted || auth.currentUser?.uid !== owner) return;
        const value = await previewDocumentSource({ documentId: source.documentId, chunkId: source.chunkId,
          sourceHash: source.sourceHash || "", authToken, signal: controller.signal });
        if (!controller.signal.aborted && auth.currentUser?.uid === owner) setResult({ ...value, owner });
      } catch (failure) {
        if (controller.signal.aborted || auth.currentUser?.uid !== owner) return;
        setError(failure.status === 404 || failure.status === 403 ? "Nguồn không còn tồn tại hoặc bạn không còn quyền truy cập."
          : failure.status === 409 ? "Tài liệu đã thay đổi. Hãy hỏi lại để lấy nguồn mới nhất."
          : failure.status === 401 ? "Phiên đăng nhập đã hết hạn. Bạn hãy đăng nhập lại."
          : "Chưa tải được nguồn. Bạn hãy kiểm tra kết nối và thử lại.");
      } finally { if (!controller.signal.aborted) setLoading(false); }
    })();
    return () => controller.abort();
  }, [open, user?.uid, source.documentId, source.chunkId, source.sourceHash, attempt]);
  if (!open) return null;
  const current = result?.owner === user?.uid ? result : null;
  return <div id={panelId} role="region" aria-label={`Đoạn trích ${source.fileName}`} className="border-t border-gray-100 p-3 text-sm leading-6 text-gray-700 sm:p-4">
    {loading && <p role="status" className="flex items-center gap-2"><LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" />Đang kiểm tra và tải nguồn…</p>}
    {error && <div role="alert"><p>{error}</p>{source.documentId && source.chunkId && <button type="button" className="mt-2 min-h-10 rounded-lg px-2 font-medium text-pink-700 underline focus-visible:outline-2 focus-visible:outline-pink-500" onClick={() => setAttempt(value => value + 1)}>Thử tải nguồn lại</button>}</div>}
    {current && <>
      <div className="mb-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-500">
        <span>{uiLabel(current.documentType) || current.fileName.split(".").pop()?.toUpperCase() || "Tài liệu"}</span>
        {current.page ? <span>Trang {current.page}</span> : <span>Chưa có thông tin số trang</span>}
        {current.lineStart && <span>Từ dòng {current.lineStart} của văn bản trích xuất</span>}
      </div>
      {current.heading && <p className="mb-2 font-medium text-gray-800">{current.heading}</p>}
      <blockquote className="max-h-64 overflow-y-auto whitespace-pre-wrap break-words border-l-2 border-pink-200 pl-3">{current.excerpt}</blockquote>
      <p className="mt-3 text-xs leading-5 text-gray-500">Đoạn trích được tải lại sau khi kiểm tra quyền truy cập. Hệ thống hiện chỉ lưu văn bản trích xuất, chưa lưu file gốc để mở lại.</p>
    </>}
  </div>;
}

export function SourceReferences({ sources = [], children }) {
  const [expanded, setExpanded] = useState(null);
  const id = useId();
  const buttons = useRef(new Map());
  const unique = sources.filter((source, index) => source?.fileName && sources.findIndex(item => item.citationId === source.citationId && item.documentId === source.documentId && item.chunkId === source.chunkId) === index).slice(0, 6);
  useEffect(() => {
    if (expanded) { buttons.current.get(expanded)?.focus(); buttons.current.get(expanded)?.scrollIntoView?.({ block: "nearest" }); }
  }, [expanded]);
  const open = useCallback(citationId => setExpanded(citationId), []);
  return <>
    {typeof children === "function" ? children(open) : linkCitationNodes(children, unique, open)}
    {unique.length > 0 && <div className="mt-3 space-y-2 text-sm" aria-label="Nguồn tham chiếu">
      <p className="text-xs font-medium text-gray-500">Nguồn tham chiếu ({unique.length})</p>
      {unique.map((source, index) => {
        const panelId = `${id}-source-${index}`;
        const citationId = source.citationId || `legacy-${index}`;
        return <div key={`${source.documentId}-${source.chunkId}-${index}`} className="min-w-0 overflow-hidden rounded-xl border border-gray-200 bg-white">
          <button ref={node => { if (node) buttons.current.set(citationId, node); else buttons.current.delete(citationId); }} type="button"
            aria-expanded={expanded === citationId} aria-controls={panelId}
            onClick={() => setExpanded(value => value === citationId ? null : citationId)}
            className="flex min-h-11 w-full items-center gap-2 p-3 text-left transition hover:bg-gray-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-pink-500 active:bg-gray-100">
            <FileText size={16} className="shrink-0 text-gray-500" aria-hidden="true" />
            <span className="min-w-0 flex-1 break-words text-xs leading-5 text-gray-700">{source.citationId ? `[${source.citationId}] ` : ""}{source.fileName}{source.page ? ` · trang ${source.page}` : ""}{source.lineStart ? ` · dòng ${source.lineStart}` : ""}</span>
            <ChevronDown size={16} aria-hidden="true" className={`shrink-0 text-gray-400 transition ${expanded === citationId ? "rotate-180" : ""}`} />
          </button>
          {expanded === citationId && <SourcePreview source={source} open panelId={panelId} />}
        </div>;
      })}
    </div>}
  </>;
}
