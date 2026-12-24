import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export const MarkdownContent = ({ content }) => {
  if (!content) return null;

  return (
    <div className="prose prose-invert max-w-none text-gray-200 text-sm leading-relaxed" style={{ color: '#E2E8F0', fontSize: '14px', lineHeight: '1.65' }}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          // ── 1. Clean Markdown Headings ──────────────────────────────────
          h1: ({ children }) => (
            <h1 className="text-xl font-bold text-white mt-4 mb-2 pb-1 border-b border-gray-800" style={{ fontSize: '1.25rem', fontWeight: 700, color: '#FFFFFF', marginTop: '1rem', marginBottom: '0.5rem', paddingBottom: '0.25rem', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-lg font-bold text-white mt-4 mb-2 pb-1 border-b border-gray-800/80" style={{ fontSize: '1.125rem', fontWeight: 700, color: '#FFFFFF', marginTop: '1rem', marginBottom: '0.5rem', paddingBottom: '0.25rem', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-base font-semibold text-emerald-400 mt-3 mb-1.5 flex items-center gap-1.5" style={{ fontSize: '1rem', fontWeight: 600, color: '#34D399', marginTop: '0.75rem', marginBottom: '0.375rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
              {children}
            </h3>
          ),

          // ── 2. Paragraphs & Text ────────────────────────────────────────
          p: ({ children }) => <p className="mb-2.5 last:mb-0 text-gray-300" style={{ marginBottom: '0.625rem', color: '#D1D5DB' }}>{children}</p>,

          // ── 3. Bullet & Numbered Lists ──────────────────────────────────
          ul: ({ children }) => <ul className="list-disc pl-5 my-2 space-y-1 text-gray-300" style={{ listStyleType: 'disc', paddingLeft: '1.25rem', margin: '0.5rem 0', color: '#D1D5DB' }}>{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal pl-5 my-2 space-y-1 text-gray-300" style={{ listStyleType: 'decimal', paddingLeft: '1.25rem', margin: '0.5rem 0', color: '#D1D5DB' }}>{children}</ol>,
          li: ({ children }) => <li className="leading-relaxed" style={{ lineHeight: '1.65', marginBottom: '4px' }}>{children}</li>,

          // ── 4. Responsive GFM Tables (Dark Theme) ───────────────────────
          table: ({ children }) => (
            <div className="overflow-x-auto my-3 rounded-lg border border-gray-800 bg-[#161B22]/60 shadow-sm" style={{ overflowX: 'auto', margin: '0.75rem 0', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(22, 27, 34, 0.6)' }}>
              <table className="min-w-full text-left text-xs divide-y divide-gray-800" style={{ width: '100%', textAlign: 'left', fontSize: '12px', borderCollapse: 'collapse' }}>
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-[#0D1117] text-gray-300 uppercase tracking-wider font-semibold text-[11px]" style={{ background: '#0D1117', color: '#D1D5DB', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600, fontSize: '11px' }}>
              {children}
            </thead>
          ),
          tbody: ({ children }) => (
            <tbody className="divide-y divide-gray-800/60 bg-transparent" style={{ background: 'transparent' }}>
              {children}
            </tbody>
          ),
          th: ({ children }) => <th className="px-3.5 py-2.5 text-gray-300" style={{ padding: '10px 14px', color: '#D1D5DB', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>{children}</th>,
          td: ({ children }) => {
            const rawText = String(children);
            // Auto-color table cells if they contain positive / negative values
            const isPositive = /\b(buy|bullish|overbought)\b|\+\d+(\.\d+)?/i.test(rawText);
            const isNegative = /\b(sell|bearish|oversold)\b|-\d+(\.\d+)?/i.test(rawText);

            let colorClass = "text-gray-300";
            let colorStyle = { color: '#D1D5DB', padding: '10px 14px', borderBottom: '1px solid rgba(255,255,255,0.06)', whiteSpace: 'nowrap' };
            if (isPositive) {
              colorClass = "text-emerald-400 font-medium";
              colorStyle = { ...colorStyle, color: '#34D399', fontWeight: 500 };
            }
            if (isNegative) {
              colorClass = "text-rose-400 font-medium";
              colorStyle = { ...colorStyle, color: '#FB7185', fontWeight: 500 };
            }

            return <td className={`px-3.5 py-2.5 whitespace-nowrap ${colorClass}`} style={colorStyle}>{children}</td>;
          },

          // ── 5. Smart Strong / Bold Formatting (Auto Green / Red) ────────
          strong: ({ children }) => {
            const text = String(children);
            
            // Positive patterns: BUY, Bullish, Positive pips (+15), Upside
            const isPositive = /\b(buy|bullish|upside|support|oversold)\b|\+\d+(\.\d+)?/i.test(text);
            // Negative patterns: SELL, Bearish, Negative pips (-20), Downside
            const isNegative = /\b(sell|bearish|downside|resistance|overbought)\b|-\d+(\.\d+)?/i.test(text);

            if (isPositive) {
              return (
                <strong className="text-emerald-400 font-bold bg-emerald-500/10 px-1 py-0.5 rounded" style={{ color: '#00E676', fontWeight: 700, background: 'rgba(0, 230, 118, 0.1)', padding: '2px 4px', borderRadius: '4px' }}>
                  {children}
                </strong>
              );
            }
            if (isNegative) {
              return (
                <strong className="text-rose-400 font-bold bg-rose-500/10 px-1 py-0.5 rounded" style={{ color: '#FF5252', fontWeight: 700, background: 'rgba(255, 82, 82, 0.1)', padding: '2px 4px', borderRadius: '4px' }}>
                  {children}
                </strong>
              );
            }
            return <strong className="text-white font-bold" style={{ color: '#FFFFFF', fontWeight: 700 }}>{children}</strong>;
          },

          // ── 6. External Links ───────────────────────────────────────────
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-cyan-400 hover:text-cyan-300 hover:underline font-medium"
              style={{ color: '#00E5FF', fontWeight: 500, textDecoration: 'none' }}
            >
              {children}
            </a>
          ),

          // ── 7. Blockquotes & Disclaimers ────────────────────────────────
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-emerald-500/50 pl-3.5 my-2.5 italic text-gray-400 bg-gray-900/40 py-1 rounded-r" style={{ borderLeft: '2px solid rgba(16, 185, 129, 0.5)', paddingLeft: '14px', margin: '10px 0', fontStyle: 'italic', color: '#9CA3AF', background: 'rgba(17, 24, 39, 0.4)', padding: '4px 10px', borderRadius: '0 4px 4px 0' }}>
              {children}
            </blockquote>
          ),

          // ── 8. Code & Badges ───────────────────────────────────────────
          code: ({ children }) => (
            <code className="bg-[#0D1117] text-emerald-300 px-1.5 py-0.5 rounded text-xs border border-gray-800 font-mono" style={{ background: '#0D1117', color: '#81D9FF', padding: '2px 6px', borderRadius: '4px', fontSize: '12px', border: '1px solid rgba(255,255,255,0.1)', fontFamily: '"Roboto", "Roboto Fallback", sans-serif' }}>
              {children}
            </code>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};

export default MarkdownContent;
