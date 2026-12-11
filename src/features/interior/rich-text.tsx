// Bold-only Markdown: AI answers use **text** for emphasis and occasional # headings.
export const renderText = (t: string) => t.split(/\*\*(.+?)\*\*/g).map((part, i) => i % 2 ? <strong key={i}>{part}</strong> : part.replace(/^#{1,4}\s+/gm, ''));
