import Link from "next/link";
import { Fragment, type ReactNode } from "react";

/**
 * Markdown mínimo y seguro para las respuestas del asistente:
 * **negrita**, *cursiva*, [enlaces](/ruta), listas con "- " o "1." y párrafos.
 * No interpreta HTML: todo se renderiza como texto de React.
 */
function inline(text: string, keyBase: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)|\*([^*]+)\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const key = `${keyBase}-${i++}`;
    if (m[1]) {
      out.push(
        <strong key={key} className="font-medium text-wine-800">
          {m[1]}
        </strong>,
      );
    } else if (m[2]) {
      const href = m[3];
      if (href.startsWith("/")) {
        out.push(
          <Link key={key} href={href} className="font-medium text-plum underline decoration-mauve-400 underline-offset-4 hover:text-wine-800">
            {m[2]}
          </Link>,
        );
      } else if (/^https?:\/\//.test(href)) {
        out.push(
          <a key={key} href={href} target="_blank" rel="noopener noreferrer" className="font-medium text-plum underline decoration-mauve-400 underline-offset-4">
            {m[2]}
          </a>,
        );
      } else {
        out.push(m[2]);
      }
    } else if (m[4]) {
      out.push(<em key={key}>{m[4]}</em>);
    }
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function RichText({ text }: { text: string }) {
  const blocks = text.trim().split(/\n{2,}/);
  return (
    <>
      {blocks.map((block, bi) => {
        const lines = block.split("\n").filter((l) => l.trim());
        const isList = lines.length > 0 && lines.every((l) => /^\s*([-•*]|\d+[.)])\s+/.test(l));
        if (isList) {
          const ordered = /^\s*\d/.test(lines[0]);
          const Tag = ordered ? "ol" : "ul";
          return (
            <Tag key={bi} className={`my-2 space-y-1.5 pl-5 ${ordered ? "list-decimal" : "list-[circle]"} marker:text-mauve-500`}>
              {lines.map((l, li) => (
                <li key={li}>{inline(l.replace(/^\s*([-•*]|\d+[.)])\s+/, ""), `${bi}-${li}`)}</li>
              ))}
            </Tag>
          );
        }
        return (
          <p key={bi} className="my-2 first:mt-0 last:mb-0">
            {lines.map((l, li) => (
              <Fragment key={li}>
                {li > 0 && <br />}
                {inline(l.replace(/^#+\s*/, ""), `${bi}-${li}`)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </>
  );
}
