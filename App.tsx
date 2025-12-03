import React, { useState, useCallback, useEffect } from 'react';
import { TopicSidebar } from './components/TopicSidebar';
import { MarkdownRenderer } from './components/MarkdownRenderer';
import { TOPICS } from './constants';
import { Topic } from './types';
import { generateTopicContentStream, StreamCallbacks } from './services/geminiService';
import { AppState, GenerationStatus } from './types';
import { BookOpen, RefreshCw, AlertCircle, Link as LinkIcon, Menu, X, Download } from 'lucide-react';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>({
    selectedTopicId: null,
    contents: {},
    status: GenerationStatus.IDLE,
  });
  
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Derived state
  const currentTopic = TOPICS.find(t => t.id === state.selectedTopicId);
  const currentContent = state.selectedTopicId ? state.contents[state.selectedTopicId] : null;

  // Handles the generation logic.
  // We accept 'topic' explicitly to ensure we use the correct object even if state hasn't updated yet.
  const triggerGeneration = useCallback(async (topic: Topic, continueGeneration = false) => {
    setState(prev => ({ ...prev, status: GenerationStatus.LOADING, error: undefined }));
    
    // We use a local variable for the buffer instead of a Ref to ensure 
    // that simultaneous generations (if they occurred) wouldn't mix text.
    let localMarkdownBuffer = "";
    
    // Check if we are continuing or starting fresh
    const existingContent = state.contents[topic.id];
    
    if (continueGeneration && existingContent) {
      localMarkdownBuffer = existingContent.markdown;
    } 

    const callbacks: StreamCallbacks = {
      onChunk: (text) => {
        localMarkdownBuffer += text;
        
        // Update state with the new chunk
        setState(prev => ({
          ...prev,
          contents: {
            ...prev.contents,
            [topic.id]: {
              topicId: topic.id,
              markdown: localMarkdownBuffer,
              lastUpdated: Date.now(),
              groundingUrls: prev.contents[topic.id]?.groundingUrls || []
            }
          }
        }));
      },
      onComplete: (fullText, urls) => {
         setState(prev => ({
            ...prev,
            status: GenerationStatus.SUCCESS,
            contents: {
              ...prev.contents,
              [topic.id]: {
                topicId: topic.id,
                markdown: localMarkdownBuffer, // Use the local buffer which is guaranteed to be current
                lastUpdated: Date.now(),
                // Merge new URLs with existing ones
                groundingUrls: Array.from(new Set([
                  ...(prev.contents[topic.id]?.groundingUrls || []), 
                  ...urls
                ]))
              }
            }
          }));
      },
      onError: (err) => {
        setState(prev => ({ 
          ...prev, 
          status: GenerationStatus.ERROR, 
          error: err.message 
        }));
      }
    };

    // Decide what text context to pass to the service
    const textContext = continueGeneration && existingContent ? existingContent.markdown : null;
    
    await generateTopicContentStream(topic.title, topic.description, textContext, callbacks);

  }, [state.contents]);

  const handleSelectTopic = (id: number) => {
    // 1. Set the new topic ID
    setState(prev => ({ ...prev, selectedTopicId: id, error: undefined }));
    
    // 2. Close sidebar on mobile
    if (window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }

    // 3. Auto-generate if content is missing
    const hasContent = !!state.contents[id];
    if (!hasContent) {
      const topicToGenerate = TOPICS.find(t => t.id === id);
      if (topicToGenerate) {
        // Trigger generation immediately
        triggerGeneration(topicToGenerate, false);
      }
    }
  };

  const wordCount = currentContent?.markdown ? currentContent.markdown.split(/\s+/).length : 0;

  // Auto-close sidebar on mobile on resize
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) setIsSidebarOpen(true);
      else setIsSidebarOpen(false);
    }
    window.addEventListener('resize', handleResize);
    handleResize(); // Init
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div className="flex h-screen w-full bg-slate-50 overflow-hidden">
      
      {/* Mobile Sidebar Toggle */}
      <div className="md:hidden fixed top-0 left-0 w-full bg-white z-20 border-b border-slate-200 p-4 flex items-center justify-between">
         <div className="flex items-center gap-2">
             <BookOpen className="w-5 h-5 text-blue-600" />
             <span className="font-bold text-slate-800">Auxilio Judicial</span>
         </div>
         <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 text-slate-600">
           {isSidebarOpen ? <X /> : <Menu />}
         </button>
      </div>

      {/* Sidebar */}
      <div className={`
        fixed md:relative z-10 h-full w-80 shadow-xl md:shadow-none transform transition-transform duration-300 ease-in-out
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        pt-16 md:pt-0
      `}>
        <TopicSidebar selectedTopicId={state.selectedTopicId} onSelectTopic={handleSelectTopic} />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-full pt-16 md:pt-0 w-full">
        {currentTopic ? (
          <>
            {/* Toolbar */}
            <div className="bg-white border-b border-slate-200 px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 sticky top-0 z-0 shadow-sm">
              <div>
                <h2 className="text-xl md:text-2xl font-serif font-bold text-slate-900 leading-tight">
                  {currentTopic.title}
                </h2>
                <p className="text-sm text-slate-500 mt-1 line-clamp-1">
                  {currentTopic.description}
                </p>
              </div>
              
              <div className="flex items-center gap-3">
                {currentContent && (
                    <span className="text-xs font-mono text-slate-400 bg-slate-100 px-2 py-1 rounded">
                      {wordCount} palabras
                    </span>
                )}
                
                <button
                  onClick={() => triggerGeneration(currentTopic, false)}
                  disabled={state.status === GenerationStatus.LOADING}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors
                    ${state.status === GenerationStatus.LOADING 
                      ? 'bg-slate-100 text-slate-400 cursor-not-allowed' 
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'}`}
                >
                   {state.status === GenerationStatus.LOADING ? (
                     <>
                       <RefreshCw className="w-4 h-4 animate-spin" /> Cargando...
                     </>
                   ) : (
                     <>
                       <RefreshCw className="w-4 h-4" /> Actualizar
                     </>
                   )}
                </button>

                 {currentContent && state.status !== GenerationStatus.LOADING && (
                   <button
                    onClick={() => triggerGeneration(currentTopic, true)}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-green-50 text-green-700 border border-green-200 hover:bg-green-100 transition-colors"
                   >
                     <Download className="w-4 h-4" /> Ampliar
                   </button>
                 )}
              </div>
            </div>

            {/* Content Body */}
            <div className="flex-1 overflow-y-auto bg-slate-50/50 p-4 md:p-8 lg:px-12 scroll-smooth">
              <div className="max-w-4xl mx-auto bg-white min-h-[500px] shadow-sm border border-slate-200 rounded-xl p-8 md:p-12 relative">
                
                {state.error && (
                  <div className="bg-red-50 border border-red-100 text-red-700 p-4 rounded-lg mb-6 flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">Error de conexión</p>
                      <p className="text-sm">{state.error}</p>
                    </div>
                  </div>
                )}

                {/* If we have content, OR we are currently loading it, show the container */}
                {currentContent || state.status === GenerationStatus.LOADING ? (
                  <>
                     {currentContent && <MarkdownRenderer content={currentContent.markdown} />}
                     
                     {/* Loading Indicator at bottom (or only thing visible if starting) */}
                     {state.status === GenerationStatus.LOADING && (
                      <div className="mt-8 py-8 flex flex-col items-center justify-center gap-3 text-slate-500 animate-pulse border-t border-dashed border-slate-100">
                        <div className="flex gap-2">
                           <span className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></span>
                           <span className="w-2 h-2 bg-blue-500 rounded-full animate-bounce delay-75"></span>
                           <span className="w-2 h-2 bg-blue-500 rounded-full animate-bounce delay-150"></span>
                        </div>
                        <span className="text-sm font-medium text-blue-600">
                           {currentContent ? 'Cargando más contenido...' : 'Cargando tema...'}
                        </span>
                      </div>
                    )}

                    {/* Grounding Sources */}
                    {currentContent?.groundingUrls && currentContent.groundingUrls.length > 0 && (
                      <div className="mt-12 pt-8 border-t-2 border-slate-100">
                        <h4 className="flex items-center gap-2 text-sm font-bold text-slate-700 mb-4">
                          <LinkIcon className="w-4 h-4" /> Fuentes y Referencias
                        </h4>
                        <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {currentContent.groundingUrls.map((url, idx) => (
                            <li key={idx}>
                              <a 
                                href={url} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="text-xs text-blue-500 hover:text-blue-700 hover:underline flex items-center truncate"
                              >
                                <span className="w-1.5 h-1.5 bg-slate-300 rounded-full mr-2 flex-shrink-0"></span>
                                {url}
                              </a>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                ) : (
                  // Fallback (should rarely be seen due to auto-gen)
                  <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 py-20">
                     <p>Inicializando...</p>
                  </div>
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center bg-slate-50 text-slate-400 p-8">
             <div className="w-24 h-24 bg-white shadow-sm rounded-full flex items-center justify-center mb-6">
                <BookOpen className="w-12 h-12 text-blue-500 opacity-80" />
             </div>
             <h2 className="text-2xl font-bold text-slate-700 mb-2">Temario Auxilio Judicial</h2>
             <p className="max-w-lg text-center leading-relaxed">
               Selecciona un tema del menú lateral para acceder al contenido.
             </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default App;