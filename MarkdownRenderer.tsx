import React from 'react';

// A simple recursive Markdown parser/renderer for the generated content
// In a production app, we would use 'react-markdown'
interface MarkdownRendererProps {
  content: string;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content }) => {
  if (!content) return null;

  // Process the content to wrap simple elements
  // This is a naive implementation for demo purposes to look good
  const lines = content.split('\n');
  
  return (
    <div className="prose prose-slate max-w-none prose-headings:font-serif prose-headings:text-slate-800 prose-p:text-slate-600 prose-a:text-blue-600">
      {lines.map((line, index) => {
        // Headers
        if (line.startsWith('### ')) return <h3 key={index} className="text-xl font-bold mt-6 mb-3 text-slate-800">{line.replace('### ', '')}</h3>;
        if (line.startsWith('## ')) return <h2 key={index} className="text-2xl font-bold mt-8 mb-4 pb-2 border-b border-slate-200 text-slate-900">{line.replace('## ', '')}</h2>;
        if (line.startsWith('# ')) return <h1 key={index} className="text-3xl font-bold mt-2 mb-6 text-slate-900">{line.replace('# ', '')}</h1>;
        
        // Lists
        if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
          return (
            <div key={index} className="flex items-start ml-4 mb-2">
              <span className="mr-2 mt-1.5 w-1.5 h-1.5 bg-blue-500 rounded-full flex-shrink-0"></span>
              <span className="text-slate-700 leading-relaxed">{parseInline(line.replace(/^[-*]\s/, ''))}</span>
            </div>
          );
        }

        // Ordered Lists (basic support)
        if (/^\d+\.\s/.test(line.trim())) {
           return (
            <div key={index} className="flex items-start ml-4 mb-2">
              <span className="mr-2 font-bold text-slate-400 font-mono">{line.match(/^\d+\./)?.[0]}</span>
              <span className="text-slate-700 leading-relaxed">{parseInline(line.replace(/^\d+\.\s/, ''))}</span>
            </div>
          );
        }

        // Empty lines
        if (line.trim() === '') return <div key={index} className="h-4"></div>;

        // Paragraphs
        return <p key={index} className="mb-4 leading-relaxed text-lg text-slate-700">{parseInline(line)}</p>;
      })}
    </div>
  );
};

// Helper to parse bold/italic
const parseInline = (text: string): React.ReactNode => {
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i} className="font-semibold text-slate-900 bg-yellow-50/50 px-0.5 rounded">{part.slice(2, -2)}</strong>;
    }
    return part;
  });
};