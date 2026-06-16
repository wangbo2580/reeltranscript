import { Fragment, type ReactNode } from "react";

// Minimal, dependency-free Markdown -> JSX renderer for trusted legal content.
// Supports: # ## ### headings, paragraphs, - lists, | pipe | tables,
// **bold**, [text](url) links, > blockquotes, and --- (ignored).

function renderInline(text: string, keyBase: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  // Split on **bold** and [text](url), keeping delimiters.
  const regex = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g;
  const parts = text.split(regex);
  parts.forEach((part, i) => {
    if (!part) return;
    const key = `${keyBase}-${i}`;
    const boldMatch = /^\*\*([^*]+)\*\*$/.exec(part);
    if (boldMatch) {
      nodes.push(<strong key={key}>{boldMatch[1]}</strong>);
      return;
    }
    const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (linkMatch) {
      const href = linkMatch[2];
      const external = /^https?:\/\//.test(href);
      nodes.push(
        <a
          key={key}
          href={href}
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        >
          {linkMatch[1]}
        </a>,
      );
      return;
    }
    nodes.push(<Fragment key={key}>{part}</Fragment>);
  });
  return nodes;
}

function splitRow(line: string): string[] {
  return line
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((c) => c.trim());
}

export function Markdown({ source }: { source: string }) {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    // Blank line
    if (trimmed === "") {
      i += 1;
      continue;
    }

    // Horizontal rule — skip (sections are visually separated by spacing)
    if (/^---+$/.test(trimmed)) {
      i += 1;
      continue;
    }

    // Headings
    if (trimmed.startsWith("### ")) {
      blocks.push(<h3 key={key++}>{renderInline(trimmed.slice(4), `h3-${key}`)}</h3>);
      i += 1;
      continue;
    }
    if (trimmed.startsWith("## ")) {
      blocks.push(<h2 key={key++}>{renderInline(trimmed.slice(3), `h2-${key}`)}</h2>);
      i += 1;
      continue;
    }
    if (trimmed.startsWith("# ")) {
      blocks.push(
        <h1 key={key++} className="mb-2 text-3xl font-extrabold tracking-[-0.03em] text-ink">
          {renderInline(trimmed.slice(2), `h1-${key}`)}
        </h1>,
      );
      i += 1;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith("> ")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("> ")) {
        quoteLines.push(lines[i].trim().slice(2));
        i += 1;
      }
      blocks.push(
        <blockquote
          key={key++}
          className="my-4 border-l-2 border-iris/50 pl-4 italic text-muted"
        >
          {renderInline(quoteLines.join(" "), `bq-${key}`)}
        </blockquote>,
      );
      continue;
    }

    // Table
    if (trimmed.startsWith("|")) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        tableLines.push(lines[i].trim());
        i += 1;
      }
      if (tableLines.length >= 2) {
        const header = splitRow(tableLines[0]);
        const bodyRows = tableLines.slice(2).map(splitRow); // skip separator row
        blocks.push(
          <div key={key++} className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  {header.map((h, hi) => (
                    <th key={hi}>{renderInline(h, `th-${key}-${hi}`)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {bodyRows.map((row, ri) => (
                  <tr key={ri}>
                    {row.map((cell, ci) => (
                      <td key={ci}>{renderInline(cell, `td-${key}-${ri}-${ci}`)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>,
        );
      }
      continue;
    }

    // Unordered list
    if (/^[-*] /.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*] /.test(lines[i].trim())) {
        items.push(lines[i].trim().slice(2));
        i += 1;
      }
      blocks.push(
        <ul key={key++}>
          {items.map((it, ii) => (
            <li key={ii}>{renderInline(it, `li-${key}-${ii}`)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s/, ""));
        i += 1;
      }
      blocks.push(
        <ol key={key++} className="mb-4 list-decimal pl-5 text-muted leading-[1.7]">
          {items.map((it, ii) => (
            <li key={ii} className="mb-1">
              {renderInline(it, `ol-${key}-${ii}`)}
            </li>
          ))}
        </ol>,
      );
      continue;
    }

    // Paragraph (gather until blank line / block start)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^(#{1,3} |[-*] |\d+\.\s|\||> |---+$)/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    blocks.push(<p key={key++}>{renderInline(paraLines.join(" "), `p-${key}`)}</p>);
  }

  return <>{blocks}</>;
}
