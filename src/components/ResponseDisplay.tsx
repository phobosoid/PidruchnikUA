import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, AlertCircle } from 'lucide-react';

interface ResponseDisplayProps {
  content: string;
  error?: string | null;
}

export const ResponseDisplay: React.FC<ResponseDisplayProps> = ({ content, error }) => {
  if (error) {
    return (
      <div className="p-6 rounded-2xl bg-red-50 border border-red-100 flex items-start gap-4 text-red-700 animate-in fade-in slide-in-from-top-4">
        <AlertCircle className="shrink-0 mt-1" size={20} />
        <div>
          <p className="font-semibold">Сталася помилка</p>
          <p className="text-sm opacity-90">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <AnimatePresence mode="wait">
      {content && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 md:p-8 relative"
        >
          <div className="absolute top-0 right-0 p-6 opacity-5 pointer-events-none">
            <Sparkles size={80} className="text-indigo-600" />
          </div>

          <div className="prose prose-slate max-w-none 
            prose-headings:text-slate-900 prose-headings:font-sans
            prose-p:text-slate-700 prose-p:leading-relaxed
            prose-strong:text-slate-900 prose-strong:font-semibold
            prose-code:text-indigo-600 prose-code:bg-indigo-50 prose-code:px-1 prose-code:rounded
            prose-li:text-slate-700
            prose-blockquote:border-l-indigo-500 prose-blockquote:bg-indigo-50/50 prose-blockquote:px-6 prose-blockquote:py-1 prose-blockquote:rounded-r-xl
          ">
            <ReactMarkdown
              remarkPlugins={[remarkMath]}
              rehypePlugins={[rehypeKatex]}
            >
              {content}
            </ReactMarkdown>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
