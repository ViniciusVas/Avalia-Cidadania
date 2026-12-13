import { useState, useSyncExternalStore } from 'react';
import { adminRoutes, formEditorRoute } from './components/admin/routes';
import { ParticipantFlow } from './components/participant/ParticipantFlow';
import { AdminLayout, AdminView } from './components/admin/AdminLayout';
import { Dashboard } from './components/admin/Dashboard';
import { EvaluationsList } from './components/admin/EvaluationsList';
import { EvaluationDetail } from './components/admin/EvaluationDetail';
import { CreateEvaluation } from './components/admin/CreateEvaluation';
import { Evaluation } from './data/model';
import cldfLogo from './assets/cldf-logo.png';

type AppView = 'home' | 'participant';

const PROJECTS_INFO = [
  { name: 'Conhecendo o Parlamento', emoji: '🏛️', color: 'bg-blue-600' },
  { name: 'Nosso Parlamento', emoji: '📜', color: 'bg-indigo-600' },
  { name: 'Cidadania em Movimento', emoji: '🚀', color: 'bg-emerald-600' },
  { name: 'Interação', emoji: '🤝', color: 'bg-purple-600' },
  { name: 'Projeto Polis', emoji: '⚖️', color: 'bg-amber-600' },
];

function Home({ onParticipant, onAdmin }: { onParticipant: () => void; onAdmin: () => void }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0F2D4A] via-[#1A4B7A] to-[#1A3A6A] text-white flex flex-col">
      {/* Hero */}
      <header className="flex-1 flex flex-col items-center justify-center text-center px-6 py-16">
        {/* Institutional logo */}
        <div className="w-full max-w-xs bg-white rounded-2xl flex items-center justify-center mb-6 shadow-xl overflow-hidden">
          <img src={cldfLogo} alt="Câmara Legislativa do Distrito Federal" className="w-full h-auto" />
        </div>

        <div className="mb-2">
          <span className="text-xs font-semibold bg-white/20 rounded-full px-3 py-1 tracking-wider uppercase font-[Outfit]">
            Elegis · CLDF
          </span>
        </div>
        <h1 className="text-4xl sm:text-5xl font-extrabold font-[Outfit] mt-3 leading-tight">
          Avalia<span className="text-emerald-400"> Cidadania</span>
        </h1>
        <p className="text-white/70 mt-3 text-base sm:text-lg max-w-md leading-relaxed">
          Plataforma de avaliação interativa da Escola do Legislativo do Distrito Federal
        </p>

        {/* CTA buttons */}
        <div className="mt-8 flex flex-col sm:flex-row gap-3 w-full max-w-sm">
          <button
            onClick={onParticipant}
            className="flex-1 bg-white text-[#1A4B7A] font-bold font-[Outfit] text-base py-4 rounded-2xl hover:bg-white/95 active:scale-95 transition-all duration-150 shadow-lg flex items-center justify-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            Sou Participante
          </button>
          <button
            onClick={onAdmin}
            className="flex-1 border-2 border-white/40 text-white font-bold font-[Outfit] text-base py-4 rounded-2xl hover:bg-white/10 active:scale-95 transition-all duration-150 flex items-center justify-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            Painel Admin
          </button>
        </div>
      </header>

      {/* Projects strip */}
      <section className="bg-black/20 backdrop-blur-sm px-6 py-8 border-t border-white/10">
        <p className="text-center text-xs font-semibold text-white/50 uppercase tracking-widest mb-5 font-[Outfit]">Projetos Elegis</p>
        <div className="flex flex-wrap gap-2.5 justify-center max-w-2xl mx-auto">
          {PROJECTS_INFO.map(p => (
            <div key={p.name} className="flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-xl px-3 py-2 border border-white/10">
              <span className="text-base">{p.emoji}</span>
              <span className="text-xs font-medium text-white/80 font-[Outfit]">{p.name}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="text-center py-5 text-white/40 text-xs border-t border-white/10">
        © {new Date().getFullYear()} Câmara Legislativa do Distrito Federal · Escola do Legislativo
      </footer>
    </div>
  );
}

function AdminPanel({ route, onExit }: { route: string; onExit: () => void }) {
  const [selectedEval, setSelectedEval] = useState<Evaluation | null>(null);
  const editor = route.startsWith(formEditorRoute) ? route.slice(formEditorRoute.length) : '';
  const adminView = editor || route === adminRoutes.create ? 'create'
    : route === adminRoutes.evaluations ? 'evaluations' : 'dashboard';

  function handleNavigate(view: AdminView) {
    location.hash = adminRoutes[view === 'detail' ? 'evaluations' : view];
    setSelectedEval(null);
  }

  return (
    <AdminLayout activeView={adminView} onNavigate={handleNavigate} onExit={onExit}>
      {adminView === 'dashboard' && <Dashboard onNavigate={handleNavigate} />}
      {adminView === 'evaluations' && !selectedEval && (
        <EvaluationsList onDetail={setSelectedEval} />
      )}
      {adminView === 'evaluations' && selectedEval && (
        <EvaluationDetail evaluation={selectedEval} onBack={() => setSelectedEval(null)} />
      )}
      {adminView === 'create' && <CreateEvaluation editor={editor} onBack={() => handleNavigate('dashboard')} />}
    </AdminLayout>
  );
}

function subscribeRoute(update: () => void) {
  window.addEventListener('hashchange', update);
  return () => window.removeEventListener('hashchange', update);
}

export default function App() {
  const route = useSyncExternalStore(subscribeRoute, () => location.hash);
  const [view, setView] = useState<AppView>(new URLSearchParams(location.search).has('code') ? 'participant' : 'home');

  if (route === adminRoutes.dashboard || route.startsWith('#/admin/')) {
    return <AdminPanel route={route} onExit={() => { setView('home'); location.hash = ''; }} />;
  }
  if (view === 'participant') return <ParticipantFlow onExit={() => setView('home')} />;

  return <Home onParticipant={() => setView('participant')} onAdmin={() => { location.hash = adminRoutes.dashboard; }} />;
}
