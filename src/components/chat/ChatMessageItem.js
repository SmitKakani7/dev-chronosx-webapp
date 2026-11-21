import React from 'react';
import { MarkdownContent } from './MarkdownContent';

export const ChatMessageItem = ({ message, onSendQuery }) => {
  const isUser = message?.sender === 'user' || message?.role === 'user';
  const text = message?.text || message?.content || '';

  if (isUser) {
    return (
      <div className="flex justify-end my-3" style={{ display: 'flex', justifyContent: 'flex-end', margin: '12px 0' }}>
        <div
          className="max-w-[80%] bg-[#00E676]/15 text-white border border-[#00E676]/30 rounded-2xl rounded-tr-sm px-4 py-3 shadow-md"
          style={{
            maxWidth: '80%',
            background: 'rgba(0, 230, 118, 0.15)',
            color: '#FFFFFF',
            border: '1px solid rgba(0, 230, 118, 0.3)',
            borderRadius: '16px 4px 16px 16px',
            padding: '12px 16px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
          }}
        >
          <p className="text-sm leading-relaxed" style={{ margin: 0, fontSize: '14px', lineHeight: '1.6' }}>{text}</p>
        </div>
      </div>
    );
  }

  const dynamicOptions = message?.dynamic_options || message?.dynamicOptions || [];
  const followUpQuestions = message?.follow_up_questions || message?.followUpQuestions || [];

  return (
    <div className="flex flex-col items-start my-4 w-full" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', margin: '16px 0', width: '100%' }}>
      {/* 1. Main AI Markdown Bubble */}
      <div
        className="w-full bg-[#161B22] border border-gray-800/80 rounded-2xl rounded-tl-sm p-4 sm:p-5 shadow-lg"
        style={{
          width: '100%',
          background: '#161B22',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: '4px 16px 16px 16px',
          padding: '16px 20px',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.35)'
        }}
      >
        <MarkdownContent content={text} />
      </div>

      {/* 2. Dynamic Decision Options (Rendered if present) */}
      {dynamicOptions && dynamicOptions.length > 0 && (
        <div className="mt-3 w-full" style={{ marginTop: '12px', width: '100%' }}>
          <p
            className="text-xs uppercase tracking-wider text-gray-400 font-semibold mb-2"
            style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#9CA3AF', fontWeight: 600, marginBottom: '8px' }}
          >
            Suggested Analysis Options:
          </p>
          <div
            className="grid grid-cols-1 sm:grid-cols-2 gap-2"
            style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '8px' }}
          >
            {dynamicOptions.map((opt, idx) => {
              const label = typeof opt === 'string' ? opt : (opt.label || opt.value || `Option ${idx + 1}`);
              const val = typeof opt === 'string' ? opt : (opt.value || opt.label);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onSendQuery && onSendQuery(val)}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#0D1117] hover:bg-[#1C2128] border border-gray-800 hover:border-emerald-500/50 text-gray-200 text-xs font-medium transition-all duration-150 group"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    background: '#0D1117',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    color: '#E2E8F0',
                    fontSize: '12px',
                    fontWeight: 500,
                    cursor: 'pointer',
                    textAlign: 'left'
                  }}
                >
                  <span>{label}</span>
                  <span className="text-gray-500 group-hover:text-emerald-400 transition-colors" style={{ color: '#10B981', marginLeft: '8px' }}>→</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Dynamic Follow-Up Questions (Rendered if present) */}
      {followUpQuestions && followUpQuestions.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2" style={{ marginTop: '12px', display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {followUpQuestions.map((q, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onSendQuery && onSendQuery(q)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0D1117] hover:bg-emerald-500/10 border border-gray-800 hover:border-emerald-500/40 text-gray-300 hover:text-emerald-400 text-xs transition-colors"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: '999px',
                background: '#0D1117',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                color: '#D1D5DB',
                fontSize: '12px',
                cursor: 'pointer'
              }}
            >
              <span>💡</span>
              <span>{q}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ChatMessageItem;
