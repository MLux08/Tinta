import React, { useState, useRef, useEffect } from 'react';
import { PenTool, Send, Feather } from 'lucide-react';

type Message = {
  id: string;
  role: 'user' | 'bot';
  text: string;
  time: string;
};

// Parseo básico de Markdown para Negritas y saltos de línea
const formatText = (text: string) => {
  let formatted = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  formatted = formatted.replace(/\*(.*?)\*/g, '<em>$1</em>');
  return formatted.replace(/\n/g, '<br>');
};

const getTime = () => {
  const now = new Date();
  return `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
};

export default function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isWaitingForResponse, setIsWaitingForResponse] = useState(false);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Mensaje Inicial
  useEffect(() => {
    const greeting = "¡Hola, Escribano! Mi tinta burbujea de emoción al verte entrar en el laboratorio. ✒️✨\n\nSoy el **Tintero de Cervantes** y huelo a vainilla y papel viejo. Viví en la pluma del gran Miguel y estoy listo para ayudarte a dominar las palabras. ¿Qué historia o regla mágica quieres explorar hoy en nuestro cuaderno imaginario?";
    setMessages([{
      id: 'init',
      role: 'bot',
      text: greeting,
      time: getTime()
    }]);
  }, []);

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, [messages, isWaitingForResponse]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || isWaitingForResponse) return;

    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    
    setIsWaitingForResponse(true);

    const newUserMsg: Message = { id: Date.now().toString(), role: 'user', text, time: getTime() };
    setMessages(prev => [...prev, newUserMsg]);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Error en la comunicación mágica');
      }

      const data = await response.json();
      const botMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'bot',
        text: data.reply,
        time: getTime()
      };
      setMessages(prev => [...prev, botMsg]);
    } catch (error: unknown) {
      console.error("Error API:", error);
      
      const err = error as Error;
      let errorMessage = err.message || "¡Por todos los pergaminos! 💨 Una ráfaga de viento ha secado mi tinta por un segundo y no he podido entenderte.";
      
      // Si el error detectado parece ser de configuración, damos instrucciones precisas.
      if (errorMessage.includes('clave API') || errorMessage.includes('API key')) {
        errorMessage += "\n\n⚠️ **Parece que hay un problema con la configuración de la clave API:**\n\n1. Ve a los **Ajustes** (Settings) de esta aplicación.\n2. Busca **Secretos** (Secrets).\n3. Revisa la variable `GEMINI_API_KEY`.\n4. Asegúrate de que contenga tu clave real y no un marcador de posición (como 'MY_GEMINI_API_KEY').";
      }

      const errorMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'bot',
        text: errorMessage,
        time: getTime()
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsWaitingForResponse(false);
      setTimeout(() => textareaRef.current?.focus(), 10);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${e.target.scrollHeight}px`;
    if (e.target.scrollHeight > 150) {
      e.target.style.overflowY = 'auto';
    } else {
      e.target.style.overflowY = 'hidden';
    }
  };

  return (
    <div className="flex flex-col bg-slate-950 text-slate-200 font-sans h-screen overflow-hidden">
      {/* TOP NAVIGATION BAR */}
      <header className="h-16 border-b border-slate-800 bg-slate-900/50 flex items-center justify-between px-8 shrink-0 backdrop-blur-md relative z-20">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/50 flex items-center justify-center shadow-[0_0_15px_rgba(245,158,11,0.2)]">
            <PenTool className="text-amber-500 w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-amber-400 font-serif">El Tintero de Cervantes</h1>
            <p className="text-[10px] text-slate-500 uppercase tracking-[0.2em] font-semibold">Laboratorio de Lengua Española</p>
          </div>
        </div>
        <div className="flex items-center gap-4 md:gap-6">
          <div className="hidden md:flex flex-col items-end border-r border-slate-700 pr-6">
            <span className="text-[9px] text-slate-500 uppercase tracking-widest">Conexión de Tinta</span>
            <span className="text-xs text-emerald-400 flex items-center gap-2 font-bold">
              <span className="w-2 h-2 bg-emerald-500 rounded-full shadow-[0_0_8px_#10b981] animate-pulse"></span> FLUÍDA
            </span>
          </div>
          <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-bold text-amber-500">
            ME
          </div>
        </div>
      </header>

      {/* MAIN LAYOUT */}
      <main className="flex-grow flex overflow-hidden relative">
        {/* LEFT SIDEBAR: PROGRESS & STATS */}
        <aside className="hidden lg:flex w-72 shrink-0 border-r border-slate-800 bg-slate-900/30 p-6 flex-col gap-8 relative z-10 overflow-y-auto">
          <section>
            <h3 className="text-[11px] text-slate-500 uppercase tracking-widest mb-4 font-bold">Hitos del Escribano</h3>
            <div className="space-y-3">
              <div className="bg-slate-800/50 border border-slate-700 p-3 rounded-xl flex items-center gap-3">
                <div className="text-2xl">✨</div>
                <div>
                  <p className="text-xs font-bold text-slate-200">Gotas de Oro</p>
                  <p className="text-[10px] text-slate-500">14 acumuladas</p>
                </div>
              </div>
              <div className="bg-slate-800/50 border border-slate-700 p-3 rounded-xl flex items-center gap-3">
                <div className="text-2xl">💧</div>
                <div>
                  <p className="text-xs font-bold text-slate-200">Manchas de Tinta</p>
                  <p className="text-[10px] text-slate-500">2 por revisar</p>
                </div>
              </div>
            </div>
          </section>

          <section>
            <h3 className="text-[11px] text-slate-500 uppercase tracking-widest mb-4 font-bold">Reto Mágico Actual</h3>
            <div className="p-4 bg-amber-500/5 border border-amber-500/20 rounded-2xl">
              <p className="text-sm italic text-amber-200/90 leading-relaxed font-serif">
                "Encuentra tres sinónimos para la palabra 'Alboroto' sin usar la letra 'S'."
              </p>
              <div className="mt-4 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-amber-500 w-1/3"></div>
              </div>
            </div>
          </section>
        </aside>

        {/* CENTER: CHAT INTERFACE */}
        <section className="flex-grow flex flex-col relative bg-slate-950 z-0">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,_#1e293b_0%,_transparent_50%)] opacity-30 pointer-events-none"></div>
          
          <div ref={chatContainerRef} className="flex-grow p-4 md:p-8 space-y-6 overflow-y-auto flex flex-col w-full mx-auto relative z-10 scroll-smooth">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              const label = isUser ? 'TÚ (ESCRIBANO)' : 'EL TINTERO';

              return (
                <div key={msg.id} className={`flex flex-col ${isUser ? 'items-end self-end' : 'items-start'} gap-2 max-w-[85%] md:max-w-[80%] message-in`}>
                  <div
                    className={`p-5 ${isUser ? 'bg-teal-800/40 border-teal-700/50 rounded-tr-none' : 'bg-slate-900 border-slate-800 rounded-tl-none'} border rounded-2xl shadow-xl msg-content text-[15px] leading-relaxed`}
                    dangerouslySetInnerHTML={{ __html: formatText(msg.text) }}
                  />
                  <span className={`text-[10px] text-slate-500 uppercase tracking-widest font-bold ${isUser ? 'mr-1' : 'ml-1'}`}>{label} • {msg.time}</span>
                </div>
              );
            })}
            
            {/* Espacio invisible al final para asegurar el scroll */}
            <div className="h-4 shrink-0"></div>
          </div>

          {/* Indicador "Escribiendo" */}
          {isWaitingForResponse && (
            <div className="absolute bottom-32 left-8 md:left-1/2 lg:left-8 md:-translate-x-1/2 lg:translate-x-0 flex items-center gap-3 bg-slate-900 border border-slate-800 p-4 rounded-xl shadow-xl z-20">
              <Feather className="text-amber-500 animate-bounce w-4 h-4" />
              <span className="text-xs text-amber-200/70 font-medium tracking-wide">El Tintero está mezclando palabras...</span>
              <div className="flex gap-1.5 ml-1">
                <span className="w-1.5 h-1.5 bg-amber-400 rounded-full typing-dot"></span>
                <span className="w-1.5 h-1.5 bg-amber-400 rounded-full typing-dot"></span>
                <span className="w-1.5 h-1.5 bg-amber-400 rounded-full typing-dot"></span>
              </div>
            </div>
          )}

          {/* INPUT AREA */}
          <div className="shrink-0 bg-slate-900/80 border-t border-slate-800 p-4 lg:p-6 backdrop-blur-xl relative z-20">
            <div className="max-w-3xl mx-auto flex gap-3 lg:gap-4 items-end">
              <div className="flex-grow relative">
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={handleInput}
                  onKeyDown={handleKeyDown}
                  rows={1}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 lg:px-6 py-3 lg:py-4 focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 text-slate-100 transition-all resize-none overflow-hidden placeholder-slate-500"
                  placeholder="Moja tu pluma aquí, Escribano..."
                  disabled={isWaitingForResponse}
                  style={{ minHeight: '3.5rem' }}
                />
              </div>
              <button
                onClick={handleSend}
                disabled={isWaitingForResponse || !input.trim()}
                className="w-14 h-14 shrink-0 bg-amber-600 hover:bg-amber-500 rounded-xl flex items-center justify-center transition-transform active:scale-95 shadow-lg shadow-amber-900/20 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send className="text-white w-6 h-6 rotate-45 translate-x-[-2px] translate-y-[-1px]" />
              </button>
            </div>
          </div>
        </section>

        {/* RIGHT SIDEBAR: CONTEXT */}
        <aside className="hidden xl:flex w-64 shrink-0 border-l border-slate-800 bg-slate-900/30 p-6 flex-col gap-6 relative z-10 overflow-y-auto">
          <div className="bg-slate-800/40 p-4 rounded-2xl border border-slate-700/50">
            <h4 className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mb-3">Vocabulario del día</h4>
            <ul className="space-y-2">
              <li className="text-xs text-amber-200/70">📜 Epopeya</li>
              <li className="text-xs text-amber-200/70">📜 Metáfora</li>
              <li className="text-xs text-amber-200/70">📜 Estrofa</li>
            </ul>
          </div>

          <div className="mt-auto flex flex-col items-center text-center">
            <div className="w-24 h-24 relative mb-4">
              <div className="absolute inset-0 bg-amber-500 blur-2xl opacity-10 animate-pulse"></div>
              <div className="relative w-full h-full border-2 border-amber-500/20 rounded-full flex items-center justify-center">
                <PenTool className="w-10 h-10 text-amber-500/50" />
              </div>
            </div>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Inspiración al 85%</p>
          </div>
        </aside>
      </main>
    </div>
  );
}
