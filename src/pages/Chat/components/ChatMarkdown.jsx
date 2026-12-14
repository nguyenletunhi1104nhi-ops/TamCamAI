import { memo, useState } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import rehypeHighlight from "rehype-highlight";
import rehypeKatex from "rehype-katex";
import { copyPlainText } from "../../../utils/clipboard.js";

const schema = { ...defaultSchema, attributes: { ...defaultSchema.attributes,
  code: [...(defaultSchema.attributes.code || []), ["className", /^language-[\w-]+$/, "math-inline", "math-display"]] } };
const plain = value => typeof value === "string" ? value : Array.isArray(value) ? value.map(plain).join("") : value?.props?.children ? plain(value.props.children) : "";
function CodeBlock({ children }) {
  const [status, setStatus] = useState("");
  return <div className="chat-code"><div className="chat-code-toolbar"><span>Mã nguồn</span><button type="button" aria-label="Sao chép mã" onClick={async () => {
    try { await copyPlainText(plain(children)); setStatus("Đã sao chép"); } catch { setStatus("Chưa sao chép được"); }
  }}>{status || "Sao chép mã"}</button></div><pre tabIndex={0}>{children}</pre><span role="status" className="sr-only">{status}</span></div>;
}
function citationPlugin(sources) {
  return () => tree => {
    const visit = parent => {
      if (!parent.children || ["link", "code", "inlineCode"].includes(parent.type)) return;
      parent.children = parent.children.flatMap(node => {
        if (node.type !== "text") { visit(node); return [node]; }
        return node.value.split(/(\[(?:S)?\d+\])/g).filter(Boolean).map(value => {
          const citation = sources.find(source => `[${source.citationId}]` === value);
          return citation ? { type: "link", url: `#tamcam-citation-${citation.citationId}`, children: [{ type: "text", value }] } : { type: "text", value };
        });
      });
    };
    visit(tree);
  };
}
function safeUrl(value) {
  if (/^#tamcam-citation-(?:S)?\d+$/.test(value)) return value;
  try { const url = new URL(value, "https://tamcam.invalid"); return ["https:", "http:", "mailto:"].includes(url.protocol) ? value : ""; } catch { return ""; }
}
const EMPTY_SOURCES = Object.freeze([]);
export const ChatMarkdown = memo(function ChatMarkdown({ content, sources = EMPTY_SOURCES, onCitation }) {
  return <div className="chat-markdown"><Markdown skipHtml urlTransform={safeUrl}
    remarkPlugins={[remarkGfm, remarkMath, citationPlugin(sources)]}
    rehypePlugins={[[rehypeSanitize, schema], [rehypeHighlight, { detect: false, ignoreMissing: true }], [rehypeKatex, { trust: false, throwOnError: false, maxExpand: 1000, maxSize: 12 }]]}
    components={{ pre: CodeBlock,
      a: ({ href, children }) => {
        const citationId = href?.startsWith("#tamcam-citation-") ? href.slice(17) : "";
        if (sources.some(source => source.citationId === citationId)) return <button type="button" className="chat-citation" aria-label={`Xem nguồn ${citationId}`} onClick={() => onCitation?.(citationId)}>{children}</button>;
        return href ? <a href={href} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">{children}</a> : <span>{children}</span>;
      },
      img: () => null,
      table: ({ children }) => <div className="chat-table" role="region" aria-label="Bảng dữ liệu" tabIndex={0}><table>{children}</table></div>,
    }}>{String(content || "")}</Markdown></div>;
});
