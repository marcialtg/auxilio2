import React from 'react';
import { TOPICS } from '../constants';

interface TopicSidebarProps {
  selectedTopicId: number | null;
  onSelectTopic: (id: number) => void;
  className?: string;
}

export const TopicSidebar: React.FC<TopicSidebarProps> = ({ selectedTopicId, onSelectTopic, className = '' }) => {
  return (
    <div className={`bg-white border-r border-slate-200 h-full flex flex-col ${className}`}>
      <div className="p-6 border-b border-slate-100 bg-slate-50">
        <h1 className="text-xl font-bold text-slate-800 tracking-tight">
          Temario <span className="text-blue-600">Auxilio Judicial</span>
        </h1>
        <p className="text-xs text-slate-500 mt-1 uppercase tracking-wider font-semibold">Cuerpo de Auxilio Judicial</p>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {TOPICS.map((topic) => (
          <button
            key={topic.id}
            onClick={() => onSelectTopic(topic.id)}
            className={`w-full text-left p-3 rounded-lg text-sm transition-all duration-200 border ${
              selectedTopicId === topic.id
                ? 'bg-blue-50 border-blue-200 text-blue-800 shadow-sm'
                : 'bg-white border-transparent text-slate-600 hover:bg-slate-50 hover:border-slate-200'
            }`}
          >
            <div className="font-semibold mb-1 truncate">{topic.title.split(':')[0]}</div>
            <div className="text-xs opacity-80 line-clamp-2 leading-relaxed">
              {topic.title.split(':')[1] || topic.title}
            </div>
          </button>
        ))}
      </div>
      <div className="p-4 border-t border-slate-100 text-xs text-center text-slate-400">
        © 2024 Preparación Digital
      </div>
    </div>
  );
};