import React from "react";

// Minimal, safe markdown for chat bubbles: **bold**, *italic*, `code`,
// "#"-headings, "-"/"*"/"•"/"1." list items. No raw HTML is ever injected.

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*|_[^_\s][^_]*_)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    const key = `${keyPrefix}-${i++}`;
    if (tok.startsWith("**")) {
      out.push(<strong key={key} className="font-bold">{tok.slice(2, -2)}</strong>);
    } else if (tok.startsWith("`")) {
      out.push(
        <code key={key} className="rounded bg-[#173B32]/10 px-1 py-0.5 font-mono text-[0.85em]">
          {tok.slice(1, -1)}
        </code>
      );
    } else {
      out.push(<em key={key}>{tok.slice(1, -1)}</em>);
    }
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export default function ChatMarkdown({ text }: { text: string }) {
  const lines = (text || "").replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];
  let list: React.ReactNode[] = [];

  const flushList = () => {
    if (list.length) {
      blocks.push(
        <ul key={`ul-${blocks.length}`} className="my-1.5 space-y-1 pl-1">
          {list}
        </ul>
      );
      list = [];
    }
  };

  lines.forEach((raw, idx) => {
    const line = raw.trimEnd();
    const bullet = line.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)$/);
    if (bullet) {
      const indent = /^\s{2,}/.test(line);
      list.push(
        <li key={`li-${idx}`} className={`flex gap-2 ${indent ? "pl-5" : ""}`}>
          <span aria-hidden className="select-none text-[#173B32]/60">•</span>
          <span className="min-w-0">{renderInline(bullet[1], `li${idx}`)}</span>
        </li>
      );
      return;
    }
    flushList();
    if (!line.trim()) {
      blocks.push(<div key={`sp-${idx}`} className="h-2" />);
      return;
    }
    const heading = line.match(/^#{1,4}\s+(.*)$/);
    if (heading) {
      blocks.push(
        <p key={`h-${idx}`} className="mt-1 font-bold">
          {renderInline(heading[1], `h${idx}`)}
        </p>
      );
      return;
    }
    blocks.push(<p key={`p-${idx}`}>{renderInline(line, `p${idx}`)}</p>);
  });
  flushList();

  return <div className="break-words font-sans">{blocks}</div>;
}
