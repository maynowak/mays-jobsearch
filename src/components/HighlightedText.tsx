import type { ReactNode } from 'react';
import { findHrSearchTermRanges } from '../lib/hrSearchIndex';

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

interface Props {
  text: string;
  terms: string[];
  highlightMode?: 'exact' | 'hr-search';
}

/** Safe React-text highlighting; never injects HTML. */
export default function HighlightedText({ text, terms, highlightMode = 'exact' }: Props): ReactNode {
  if (terms.length === 0) return <>{text}</>;
  if (highlightMode === 'hr-search') {
    const ranges = findHrSearchTermRanges(text, terms);
    if (ranges.length === 0) return <>{text}</>;
    const nodes: ReactNode[] = [];
    let cursor = 0;
    ranges.forEach((range, index) => {
      if (range.start > cursor) {
        nodes.push(<span key={`search-text-${cursor}`}>{text.slice(cursor, range.start)}</span>);
      }
      nodes.push(
        <mark key={`search-mark-${range.start}-${index}`} className="search-highlight">
          {text.slice(range.start, range.end)}
        </mark>,
      );
      cursor = range.end;
    });
    if (cursor < text.length) {
      nodes.push(<span key={`search-text-${cursor}`}>{text.slice(cursor)}</span>);
    }
    return <>{nodes}</>;
  }
  const escaped = terms
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp);
  if (escaped.length === 0) return <>{text}</>;
  const parts = text.split(new RegExp(`(${escaped.join("|")})`, "gi"));
  return (
    <>
      {parts.map((part, index) =>
        terms.some((term) => part.toLowerCase() === term.toLowerCase()) ? (
          <mark key={`${part}-${index}`} className="search-highlight">{part}</mark>
        ) : (
          <span key={`${part}-${index}`}>{part}</span>
        )
      )}
    </>
  );
}
