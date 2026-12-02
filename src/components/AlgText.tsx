import type { ReactNode } from 'react';

// Wrap compact notation too, while retaining the exact text and group suffixes for copying.
function displayParts(text: string) {
  const tokens = text.match(/[（(]*(?:\d*[RLUDFB]w?|[MESrludfbxyz])\d*['’‘`´]?(?:[)）]\d*['’‘`´]?)*|\s+|\S/gu) ?? [];
  const parts: (string | string[])[] = [];
  let group: string[] | undefined;
  let depth = 0;
  for (const token of tokens) {
    const opens = token.match(/[（(]/g)?.length ?? 0;
    const closes = token.match(/[)）]/g)?.length ?? 0;
    if (opens && !group) {
      group = [];
      parts.push(group);
    }
    if (group) {
      group.push(token);
      depth += opens - closes;
      if (depth <= 0) group = undefined;
    } else {
      parts.push(token);
    }
  }
  return parts;
}

const TOKEN_PARTS = /^([（(]*)(\d*)([RLUDFBMESrludfbxyz])(w?)(\d*['’‘`´]?)([)）]*)(.*)$/u;

/** Split a single turn token into semantic spans without changing its textContent. */
export function formatAlgToken(token: string): ReactNode {
  const compound = /^([A-Z]{2,})([0-9+'-]*)$/.exec(token)
    ?? /^([A-Za-z]+|[\\/])(\([0-6][+-],[0-6][+-]\))$/.exec(token);
  if (compound) return <><span className="alg-base">{compound[1]}</span>
    {compound[2] && <span className="alg-mod">{compound[2]}</span>}</>;
  const match = TOKEN_PARTS.exec(token);
  if (!match) return token;
  const [, open, prefix, base, wide, mod, close, tail] = match;
  return (
    <>
      {open && <span className="alg-paren">{open}</span>}
      {prefix && <span className="alg-wide">{prefix}</span>}
      <span className="alg-base">{base}</span>
      {wide && <span className="alg-wide">{wide}</span>}
      {mod && <span className="alg-mod">{mod}</span>}
      {close && <span className="alg-paren">{close}</span>}
      {tail && <span className="alg-mod">{tail}</span>}
    </>
  );
}

function renderTurn(token: string, key: number) {
  return /^\s+$/.test(token) ? token : <span key={key} className="alg-turn">{formatAlgToken(token)}</span>;
}

export function AlgText({ text, className = 'alg', puzzleNotation = false }: {
  text: string; className?: string; puzzleNotation?: boolean;
}) {
  // Keep Square-1 tuples, Megaminx face names and Clock dial turns together.
  const parts = puzzleNotation ? text.match(/(?:[a-zA-Z]+|[\\/])?\([^()]*,[^()]*\)|\s+|[^\s()/]+|[()/]/g) ?? [] : displayParts(text);
  return <code className={className}>{parts.map((part, i) => typeof part === 'string'
    ? renderTurn(part, i)
    : <span key={i} className="alg-phrase">{part.map(renderTurn)}</span>)}</code>;
}
