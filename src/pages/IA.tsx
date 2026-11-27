/**
 * PAGE IA - ASSISTANT INTELLIGENT
 * Chat IA basé sur les vraies analyses.
 * Gestion propre de l'indisponibilité OpenAI.
 */

import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MessageSquare, Upload, AlertCircle, Sparkles, Send,
  FileSpreadsheet, LogIn, WifiOff, Loader, Clock, CheckCircle2, X
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useLayoutContext } from '../layouts/MainLayout';

const BASE_URL = import.meta.env.VITE_API_URL || 'https://api.autobi.app';

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('auth_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

interface Message {
  role: 'user' | 'ai' | 'error';
  content: string;
  timestamp: Date;
}

interface AnalysisItem {
  id: number;
  file_name: string;
  status: string;
  tokens_consumed: number;
  created_at: string | null;
}

export const IA: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { onRequestAuth } = useLayoutContext();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [analyses, setAnalyses] = useState<AnalysisItem[]>([]);
  const [isLoadingAnalyses, setIsLoadingAnalyses] = useState(true);
  const [selectedAnalysis, setSelectedAnalysis] = useState<AnalysisItem | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [serviceUnavailable, setServiceUnavailable] = useState(false);
  const [serviceError, setServiceError] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthenticated) loadAnalyses();
    else setIsLoadingAnalyses(false);
  }, [isAuthenticated]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const loadAnalyses = async () => {
    setIsLoadingAnalyses(true);
    try {
      const res = await fetch(`${BASE_URL}/analysis/`, { headers: getAuthHeaders() });
      if (!res.ok) throw new Error('Erreur chargement');
      const data = await res.json();
      setAnalyses(data.filter((a: AnalysisItem) => a.status.toLowerCase() === 'completed'));
    } catch (error) {
      console.error('Erreur chargement analyses:', error);
    } finally {
      setIsLoadingAnalyses(false);
    }
  };

  const handleSend = async () => {
    if (!input.trim() || !selectedAnalysis || isLoading) return;

    const userMessage: Message = { role: 'user', content: input.trim(), timestamp: new Date() };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);
    setServiceUnavailable(false);

    try {
      const res = await fetch(`${BASE_URL}/analysis/${selectedAnalysis.id}/ask`, {
        method: 'POST',
        headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: input.trim() }),
      });

      const data = await res.json();

      if (!res.ok || data.service_unavailable) {
        setServiceUnavailable(true);
        setServiceError(data.detail || "Le service d'analyse IA est actuellement indisponible.");
        setMessages(prev => [...prev, {
          role: 'error',
          content: data.detail || "Le service d'analyse IA est actuellement indisponible. Veuillez réessayer plus tard.",
          timestamp: new Date(),
        }]);
        return;
      }

      setMessages(prev => [...prev, { role: 'ai', content: data.answer, timestamp: new Date() }]);

    } catch (error: any) {
      setServiceUnavailable(true);
      setServiceError("Impossible de contacter le service. Vérifiez votre connexion.");
      setMessages(prev => [...prev, {
        role: 'error',
        content: "Impossible de contacter le service. Vérifiez votre connexion internet.",
        timestamp: new Date(),
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const handleSelectAnalysis = (analysis: AnalysisItem) => {
    setSelectedAnalysis(analysis);
    setMessages([]);
    setInput('');
    setServiceUnavailable(false);
    setServiceError(null);
  };

  const handleChangeAnalysis = () => {
    setSelectedAnalysis(null);
    setMessages([]);
    setInput('');
    setServiceUnavailable(false);
    setServiceError(null);
  };

  // ---- NON CONNECTÉ ----
  if (!isAuthenticated) {
    return (
      <div className="w-full max-w-5xl mx-auto h-full max-h-[calc(100dvh-5rem)] overflow-hidden flex flex-col p-4 sm:p-6 md:p-8">
        <div className="flex items-center gap-3 mb-4 sm:mb-6 min-w-0 shrink-0">
          <MessageSquare className="text-base-content/60" size={22} />
          <h1 className="text-lg sm:text-xl font-bold leading-tight">Assistant IA</h1>
        </div>

        {/* Aperçu de l'assistant IA flouté + invitation à se connecter */}
        <div className="relative h-72 min-h-72 max-h-72 flex-none overflow-hidden rounded-xl">
          <div className="h-full overflow-hidden space-y-4 blur-sm opacity-50 pointer-events-none select-none" aria-hidden="true">
            <div className="alert border border-info/30 bg-info/5 items-start">
              <Sparkles className="text-info flex-shrink-0" size={20} />
              <div className="min-w-0">
                <h3 className="font-semibold">Assistant IA</h3>
                <p className="text-sm">
                  Sélectionnez une analyse pour poser des questions sur vos données.
                  L'IA répondra en se basant sur les données de cette analyse.
                </p>
              </div>
            </div>

            <div className="card bg-base-100 border border-base-300 shadow-sm">
              <div className="card-body p-4 sm:p-6">
                <h2 className="text-lg font-semibold mb-4">Choisissez une analyse</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {[
                    { name: 'ventes_2024.xlsx', date: '15 janvier 2025' },
                    { name: 'rapport_mensuel.xlsx', date: '8 janvier 2025' },
                  ].map((item, index) => (
                    <div key={index} className="p-3 sm:p-4 border-2 border-base-300 rounded-lg min-w-0">
                      <div className="flex items-start gap-3 min-w-0">
                        <FileSpreadsheet className="text-success flex-shrink-0 mt-1" size={22} />
                        <div className="min-w-0">
                          <h3 className="font-semibold break-words">{item.name}</h3>
                          <p className="text-xs text-base-content/50 flex items-center gap-1 mt-1">
                            <Clock size={10} />{item.date}
                          </p>
                          <span className="badge badge-success badge-sm mt-2">
                            <CheckCircle2 size={10} />Terminée
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="card bg-base-100 border border-base-300 shadow-sm overflow-hidden">
              <div className="card-body p-4 sm:p-6 space-y-4">
                <div className="flex justify-end">
                  <div className="bg-success text-success-content rounded-xl p-3 max-w-[80%] text-sm">
                    Résume les principaux insights de cette analyse.
                  </div>
                </div>
                <div className="flex justify-start">
                  <div className="bg-base-200 rounded-xl p-3 max-w-[85%] text-sm">
                    <div className="flex items-center gap-2 mb-2">
                      <Sparkles size={14} className="text-success" />
                      <span className="text-xs font-semibold text-success">Assistant IA</span>
                    </div>
                    Je peux vous aider à comprendre les tendances, les indicateurs et les résultats de votre analyse.
                  </div>
                </div>
                <div className="flex gap-2 border-t border-base-300 pt-4">
                  <div className="input input-bordered flex-1 text-base-content/40">Posez votre question...</div>
                  <div className="btn btn-success"><Send size={18} /></div>
                </div>
              </div>
            </div>
          </div>

          {/* Carte de connexion, comme sur History.tsx */}
          <div className="absolute inset-0 flex items-center justify-center p-2 sm:p-4 bg-base-100/25 backdrop-blur-[2px]">
            <div className="bg-base-100 border border-base-300 rounded-2xl shadow-lg p-5 sm:p-8 text-center max-w-sm w-full mx-2 sm:mx-4">
              <div className="inline-flex items-center justify-center w-14 h-14 bg-success/10 rounded-full mb-4">
                <LogIn className="text-success" size={28} />
              </div>
              <h3 className="text-lg sm:text-xl font-bold mb-2">Connexion requise</h3>
              <p className="text-base-content/60 text-sm mb-5">
                Connectez-vous pour accéder à l'assistant IA et poser des questions sur vos analyses.
              </p>
              <button onClick={onRequestAuth} className="btn btn-success w-full">
                <LogIn size={18} />Se connecter
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isLoadingAnalyses) return (
    <div className="p-4 sm:p-8 flex justify-center items-center">
      <span className="loading loading-spinner loading-lg text-success"></span>
    </div>
  );

  // ---- AUCUNE ANALYSE ----
  if (analyses.length === 0) {
    return (
      <div className="p-3 sm:p-6 lg:p-8 max-w-5xl mx-auto w-full min-w-0">
        <div className="card bg-base-100 border border-base-300 shadow-sm">
          <div className="card-body text-center py-12 sm:py-16 px-4 sm:px-6">
            <AlertCircle className="mx-auto mb-4 text-warning" size={48} />
            <h2 className="text-xl font-semibold mb-2">Aucune analyse disponible</h2>
            <p className="text-base-content/70 mb-6 max-w-sm mx-auto">
              Vous devez d'abord effectuer au moins une analyse pour pouvoir
              poser des questions à l'assistant IA.
            </p>
            <button onClick={() => navigate('/analysis')} className="btn btn-success mx-auto w-full sm:w-auto">
              <Upload size={18} />Lancer une analyse
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---- SÉLECTION D'ANALYSE ----
  if (!selectedAnalysis) {
    return (
      <div className="p-3 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-4 sm:space-y-6 w-full min-w-0">
        <div className="alert border border-info/30 bg-info/5 items-start">
          <Sparkles className="text-info flex-shrink-0" size={20} />
          <div className="min-w-0">
            <h3 className="font-semibold">Assistant IA</h3>
            <p className="text-sm">
              Sélectionnez une analyse pour poser des questions sur vos données.
              L'IA répondra en se basant uniquement sur les données de cette analyse.
            </p>
          </div>
        </div>

        <div className="card bg-base-100 border border-base-300 shadow-sm">
          <div className="card-body p-4 sm:p-6">
            <h2 className="text-lg font-semibold mb-4">Choisissez une analyse</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {analyses.map((analysis) => (
                <div
                  key={analysis.id}
                  onClick={() => handleSelectAnalysis(analysis)}
                  className="p-3 sm:p-4 border-2 border-base-300 rounded-lg cursor-pointer hover:border-success hover:bg-success/5 transition-all min-w-0"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <FileSpreadsheet className="text-success flex-shrink-0 mt-1" size={22} />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold break-words [overflow-wrap:anywhere]">{analysis.file_name}</h3>
                      {analysis.created_at && (
                        <p className="text-xs text-base-content/50 flex items-center gap-1 mt-1">
                          <Clock size={10} />
                          {new Date(analysis.created_at).toLocaleDateString('fr-FR', {
                            day: '2-digit', month: 'long', year: 'numeric'
                          })}
                        </p>
                      )}
                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                        <span className="badge badge-success badge-sm flex items-center gap-1">
                          <CheckCircle2 size={10} />Terminée
                        </span>
                        {analysis.tokens_consumed > 0 && (
                          <span className="text-xs text-base-content/40">
                            {analysis.tokens_consumed} jeton{analysis.tokens_consumed > 1 ? 's' : ''}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ---- CHAT ACTIF ----
  return (
    <div className="p-3 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-3 sm:space-y-4 w-full min-w-0">

      {/* Analyse sélectionnée */}
      <div className="card bg-success/5 border border-success/30 shadow-sm">
        <div className="card-body p-3 sm:py-3 sm:px-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 min-w-0">
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <Sparkles className="text-success flex-shrink-0 mt-0.5 sm:mt-0" size={18} />
              <div className="min-w-0">
                <span className="text-sm font-medium">Analyse : </span>
                <span className="font-semibold break-words [overflow-wrap:anywhere]">{selectedAnalysis.file_name}</span>
                {selectedAnalysis.created_at && (
                  <span className="block sm:inline sm:ml-2 text-xs text-base-content/50">
                    ({new Date(selectedAnalysis.created_at).toLocaleDateString('fr-FR')})
                  </span>
                )}
              </div>
            </div>
            <button onClick={handleChangeAnalysis} className="btn btn-ghost btn-sm min-h-10 w-full sm:w-auto shrink-0">
              Changer
            </button>
          </div>
        </div>
      </div>

      {/* Bannière service indisponible */}
      {serviceUnavailable && (
        <div className="alert alert-warning items-start">
          <WifiOff size={18} className="shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-sm">Service IA indisponible</p>
            <p className="text-xs mt-0.5 break-words">{serviceError}</p>
          </div>
          <button
            onClick={() => { setServiceUnavailable(false); setServiceError(null); }}
            className="btn btn-ghost btn-xs shrink-0"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Zone de chat */}
      <div className="card bg-base-100 border border-base-300 shadow-sm overflow-hidden">
        <div className="card-body p-0 flex flex-col h-[min(560px,calc(100dvh-13rem))] min-h-[380px] sm:h-[560px] sm:min-h-0">

          {/* Messages */}
          <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-6 space-y-4">
            {messages.length === 0 ? (
              <div className="text-center py-6 sm:py-10">
                <MessageSquare className="mx-auto mb-4 text-base-content/30" size={44} />
                <h3 className="text-base sm:text-lg font-semibold mb-2 break-words">
                  Posez vos questions sur {selectedAnalysis.file_name}
                </h3>
                <p className="text-base-content/50 mb-6 text-sm">
                  L'IA analysera les données de ce fichier pour vous répondre
                </p>
                <div className="max-w-sm mx-auto space-y-2">
                  <p className="text-xs font-medium text-base-content/50 mb-2">Suggestions :</p>
                  {[
                    'Résume les principaux insights de cette analyse',
                    'Quelles sont les tendances observées ?',
                    'Quelles recommandations peux-tu faire ?',
                    'Quelles sont les valeurs les plus importantes ?',
                  ].map((suggestion, idx) => (
                    <button
                      key={idx}
                      onClick={() => setInput(suggestion)}
                      className="block w-full text-left px-3 sm:px-4 py-2.5 bg-base-200 hover:bg-base-300 rounded-lg text-sm transition-colors"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {messages.map((msg, idx) => (
                  <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[92%] sm:max-w-[78%] min-w-0 p-3 sm:p-4 rounded-xl break-words [overflow-wrap:anywhere] ${
                      msg.role === 'user'
                        ? 'bg-success text-success-content'
                        : msg.role === 'error'
                        ? 'bg-warning/10 border border-warning/30'
                        : 'bg-base-200'
                    }`}>
                      {msg.role === 'ai' && (
                        <div className="flex items-center gap-2 mb-2">
                          <Sparkles size={14} className="text-success" />
                          <span className="text-xs font-semibold text-success">Assistant IA</span>
                        </div>
                      )}
                      {msg.role === 'error' && (
                        <div className="flex items-center gap-2 mb-2">
                          <WifiOff size={14} className="text-warning" />
                          <span className="text-xs font-semibold text-warning">Service indisponible</span>
                        </div>
                      )}
                      <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                      <p className={`text-xs mt-2 ${msg.role === 'user' ? 'text-success-content/60' : 'text-base-content/40'}`}>
                        {msg.timestamp.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                ))}
                {isLoading && (
                  <div className="flex justify-start">
                    <div className="bg-base-200 p-4 rounded-xl">
                      <div className="flex items-center gap-2">
                        <span className="loading loading-dots loading-sm"></span>
                        <span className="text-sm text-base-content/60">L'IA réfléchit...</span>
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </>
            )}
          </div>

          {/* Saisie */}
          <div className="border-t border-base-300 p-3 sm:p-4 shrink-0">
            <div className="flex gap-2 min-w-0">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Posez votre question sur cette analyse..."
                className="input input-bordered flex-1 min-w-0"
                disabled={isLoading}
              />
              <button
                onClick={handleSend}
                disabled={!input.trim() || isLoading}
                className="btn btn-success shrink-0"
                aria-label="Envoyer le message"
              >
                {isLoading
                  ? <span className="loading loading-spinner loading-sm" />
                  : <Send size={18} />
                }
              </button>
            </div>
            <p className="text-xs text-base-content/40 mt-2 break-words">
              💡 Basé sur l'analyse de <strong>{selectedAnalysis.file_name}</strong>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
