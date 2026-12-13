import { api } from '../../data/api';
import { useCallback, useEffect, useState } from 'react';
import { createUuid } from '../../data/uuid';
import { QrReader } from './QrReader';
import { type Evaluation, ENJOYED_OPTIONS } from '../../data/model';
import { StarRating } from '../ui/StarRating';

import { SpecificForm } from './SpecificForm';
import { getSpecificForm } from '../../data/specificForms';

type Step = 'specific' | 'code' | 'activity' | 'q1' | 'q2' | 'q3' | 'q4' | 'done';

const STEPS: Step[] = ['code', 'activity', 'q1', 'q2', 'q3', 'q4', 'done'];
const QUESTION_STEPS: Step[] = ['q1', 'q2', 'q3', 'q4'];

function ProgressBar({ step }: { step: Step }) {
  const qi = QUESTION_STEPS.indexOf(step);
  if (qi === -1) return null;
  const pct = ((qi + 1) / QUESTION_STEPS.length) * 100;
  return (
    <div className="w-full">
      <div className="flex justify-between text-xs text-[var(--muted-foreground)] mb-1.5 font-medium">
        <span>Pergunta {qi + 1} de {QUESTION_STEPS.length}</span>
        <span>{Math.round(pct)}%</span>
      </div>
      <div className="h-2 bg-[var(--muted)] rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-[var(--primary)] to-[var(--accent)] rounded-full transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

interface CardProps { children: React.ReactNode; className?: string }
function Card({ children, className = '' }: CardProps) {
  return (
    <div className={`bg-[var(--card)] rounded-3xl shadow-lg border border-[var(--border)] p-6 sm:p-8 ${className}`}>
      {children}
    </div>
  );
}

export function ParticipantFlow({ onExit }: { onExit: () => void }) {
  const [step, setStep] = useState<Step>('code');
  const [code, setCode] = useState(new URLSearchParams(location.search).get('code') || '');
  const [lookup, setLookup] = useState<string | null>(() => code.trim() || null);
  const [readerOpen, setReaderOpen] = useState(false);
  const [codeError, setCodeError] = useState('');
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [satisfaction, setSatisfaction] = useState(0);
  const [learning, setLearning] = useState(0);
  const [enjoyed, setEnjoyed] = useState('');
  const [improvement, setImprovement] = useState('');

  const [id] = useState(createUuid);
  const [busy, setBusy] = useState(false);
  const enterCode = useCallback((value: string) => {
    const normalized = value.trim().toUpperCase();
    if (!normalized) { setCodeError('Informe o código da avaliação.'); return; }
    setCode(normalized);
    setReaderOpen(false);
    setCodeError('');
    setLookup(normalized);
  }, []);
  useEffect(() => {
    if (!lookup) return;
    let active = true;
    api<Evaluation>('editions/' + encodeURIComponent(lookup)).then(found => {
      if (active) { setEvaluation(found); setCodeError(''); setStep('activity'); }
    }).catch(err => { if (active) setCodeError(err.message); })
      .finally(() => { if (active) setLookup(null); });
    return () => { active = false; };
  }, [lookup]);

  async function next() {
    if (step === 'q4' && evaluation) {
      if (busy) return;
      setBusy(true);
      try {
        await api('editions/' + evaluation.code + '/responses', { id, satisfaction, learning, enjoyed, improvement });
        setCodeError('');
      } catch (err) { setCodeError((err as Error).message); return; }
      finally { setBusy(false); }
    }
    if (step === 'activity' && evaluation && evaluation.formType !== 'traditional') { setStep('specific'); return; }
    const idx = STEPS.indexOf(step);
    setStep(STEPS[idx + 1]);
  }

  const projectColors: Record<string, string> = {
    'Conhecendo o Parlamento': 'from-blue-600 to-blue-800',
    'Nosso Parlamento': 'from-indigo-600 to-indigo-800',
    'Cidadania em Movimento': 'from-emerald-600 to-emerald-800',
    'Interação': 'from-purple-600 to-purple-800',
    'Projeto Polis': 'from-amber-600 to-orange-700',
  };

  const definition = evaluation && getSpecificForm(evaluation);
  const gradClass = evaluation ? (projectColors[evaluation.project] ?? 'from-[var(--primary)] to-blue-900') : 'from-[var(--primary)] to-blue-900';

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F0F4F8] to-[#E2EAF4] flex flex-col">
      {/* Header */}
      <header className={`bg-gradient-to-r ${gradClass} text-white px-5 py-4 flex items-center gap-3`}>
        <button onClick={onExit} className="p-2 rounded-xl hover:bg-white/20 transition-colors" aria-label="Voltar">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div>
          <p className="text-xs font-medium opacity-80 font-[Outfit]">Avalia Cidadania</p>
          <h1 className="text-base font-bold font-[Outfit] leading-tight">
            {step === 'code' ? 'Entrar na Avaliação' :
             step === 'activity' ? 'Confirmar Atividade' :
             step === 'done' ? 'Concluído' : 'Responder Avaliação'}
          </h1>
        </div>
        {step !== 'code' && evaluation && (
          <span className="ml-auto text-xs bg-white/20 rounded-full px-3 py-1 font-medium">{evaluation.code}</span>
        )}
      </header>

      <main className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-lg">
          {/* Progress */}
          {QUESTION_STEPS.includes(step) && (
            <div className="mb-4">
              <ProgressBar step={step} />
            </div>
          )}

          {/* STEP: CODE */}
          {step === 'code' && (
            <Card>
              <div className="text-center mb-6">
                <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-[var(--primary)] to-blue-900 rounded-2xl flex items-center justify-center">
                  <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h2 className="text-2xl font-bold font-[Outfit] text-[var(--foreground)]">Bem-vindo!</h2>
                <p className="text-[var(--muted-foreground)] mt-2 text-sm leading-relaxed">
                  Digite o código de avaliação fornecido pelo(a) mediador(a) para começar.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-[var(--foreground)] mb-2">Código da Avaliação</label>
                  <input
                    type="text"
                    value={code}
                    onChange={e => { setCode(e.target.value.toUpperCase()); setCodeError(''); }}
                    disabled={!!lookup}
                    onKeyDown={e => e.key === 'Enter' && enterCode(code)}
                    placeholder="Ex.: K7M4PX"
                    className="w-full border-2 border-[var(--border)] rounded-xl px-4 py-3.5 text-lg font-mono font-bold text-center tracking-widest focus:outline-none focus:border-[var(--primary)] transition-colors bg-[var(--background)]"
                  />
                  {codeError && <p className="text-red-500 text-sm mt-2 text-center font-medium">{codeError}</p>}
                </div>

                <button
                  disabled={!!lookup}
                  onClick={() => enterCode(code)}
                  className="w-full bg-gradient-to-r from-[var(--primary)] to-blue-900 text-white font-bold font-[Outfit] text-lg py-4 rounded-2xl hover:opacity-90 active:scale-95 transition-all duration-150 shadow-md"
                >
                  {lookup ? 'Consultando…' : 'Entrar →'}
                </button>

                <div className="flex items-center gap-3">
                  <div className="flex-1 h-px bg-[var(--border)]" />
                  <span className="text-xs text-[var(--muted-foreground)]">ou acesse por</span>
                  <div className="flex-1 h-px bg-[var(--border)]" />
                </div>

                {readerOpen ? <QrReader onRead={enterCode} onClose={() => setReaderOpen(false)} /> :
                <button type="button" disabled={!!lookup} onClick={() => { setCodeError(''); setReaderOpen(true); }} className="w-full border-2 border-[var(--border)] rounded-2xl py-3.5 flex items-center justify-center gap-2 font-semibold text-[var(--primary)] hover:bg-[var(--secondary)] transition-colors">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                  </svg>
                  Ler QR Code
                </button>}
              </div>

              <p className="text-xs text-[var(--muted-foreground)] text-center mt-5">
                Escola do Legislativo do DF — Elegis/CLDF
              </p>
            </Card>
          )}

          {/* STEP: ACTIVITY */}
          {step === 'activity' && evaluation && (
            <Card>
              <div className="text-center mb-6">
                <span className="inline-block bg-emerald-100 text-emerald-700 text-xs font-bold px-3 py-1 rounded-full mb-3 font-[Outfit]">
                  Atividade encontrada ✓
                </span>
                <h2 className="text-xl font-bold font-[Outfit]">Confirme sua atividade</h2>
              </div>

              <div className="space-y-3 bg-[var(--background)] rounded-2xl p-4">
                {[
                  ...(evaluation.program ? [{ label: 'Programa', value: evaluation.program }] : []),
                  { label: 'Projeto', value: evaluation.project },
                  { label: 'Edição', value: evaluation.edition },
                  { label: 'Data', value: new Date(evaluation.date + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }) },
                  { label: 'Instituição', value: evaluation.institution },
                ].map(({ label, value }) => (
                  <div key={label} className="flex justify-between items-start gap-4">
                    <span className="text-sm text-[var(--muted-foreground)] font-medium flex-shrink-0">{label}</span>
                    <span className="text-sm font-semibold text-[var(--foreground)] text-right">{value}</span>
                  </div>
                ))}
              </div>

              <button
                onClick={next}
                className="w-full mt-6 bg-gradient-to-r from-[var(--primary)] to-blue-900 text-white font-bold font-[Outfit] text-lg py-4 rounded-2xl hover:opacity-90 active:scale-95 transition-all duration-150 shadow-md"
              >
                Confirmar e Responder →
              </button>
            </Card>
          )}

          {/* STEP: Q1 - Satisfação */}
          {step === 'specific' && evaluation && definition && <SpecificForm definition={definition} code={evaluation.code} id={id} onDone={() => setStep('done')} />}
          {step === 'q1' && (
            <Card>
              <div className="text-center space-y-6">
                <div>
                  <div className="w-12 h-12 mx-auto mb-3 bg-amber-100 rounded-xl flex items-center justify-center">
                    <span className="text-2xl">😊</span>
                  </div>
                  <h2 className="text-xl font-bold font-[Outfit] text-[var(--foreground)]">Como foi sua satisfação geral?</h2>
                  <p className="text-[var(--muted-foreground)] text-sm mt-1">Avalie sua experiência com a atividade</p>
                </div>

                <div className="flex flex-col items-center gap-4">
                  <StarRating value={satisfaction} onChange={setSatisfaction} size="lg" />
                  <div className="flex justify-between w-full text-xs text-[var(--muted-foreground)] px-2">
                    <span>Muito ruim</span>
                    <span>Excelente</span>
                  </div>
                  {satisfaction > 0 && (
                    <div className="bg-[var(--secondary)] rounded-xl px-4 py-2 text-[var(--primary)] font-bold font-[Outfit]">
                      {['', 'Muito ruim 😞', 'Ruim 😕', 'Regular 😐', 'Bom 🙂', 'Excelente 😄'][satisfaction]}
                    </div>
                  )}
                </div>

                <button
                  onClick={next}
                  disabled={satisfaction === 0}
                  className="w-full bg-gradient-to-r from-[var(--primary)] to-blue-900 text-white font-bold font-[Outfit] text-lg py-4 rounded-2xl hover:opacity-90 active:scale-95 transition-all duration-150 shadow-md disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Próximo →
                </button>
              </div>
            </Card>
          )}

          {/* STEP: Q2 - Aprendizagem */}
          {step === 'q2' && (
            <Card>
              <div className="text-center space-y-6">
                <div>
                  <div className="w-12 h-12 mx-auto mb-3 bg-blue-100 rounded-xl flex items-center justify-center">
                    <span className="text-2xl">🎓</span>
                  </div>
                  <h2 className="text-xl font-bold font-[Outfit] text-[var(--foreground)]">O quanto você aprendeu?</h2>
                  <p className="text-[var(--muted-foreground)] text-sm mt-1">Avalie seu aprendizado durante a atividade</p>
                </div>

                <div className="flex flex-col items-center gap-4">
                  <StarRating value={learning} onChange={setLearning} size="lg" />
                  <div className="flex justify-between w-full text-xs text-[var(--muted-foreground)] px-2">
                    <span>Nada</span>
                    <span>Muito</span>
                  </div>
                  {learning > 0 && (
                    <div className="bg-blue-50 rounded-xl px-4 py-2 text-blue-700 font-bold font-[Outfit]">
                      {['', 'Não aprendi nada 📖', 'Aprendi pouco 📗', 'Aprendi algo 📘', 'Aprendi bastante 📙', 'Aprendi muito! 📚'][learning]}
                    </div>
                  )}
                </div>

                <button
                  onClick={next}
                  disabled={learning === 0}
                  className="w-full bg-gradient-to-r from-[var(--primary)] to-blue-900 text-white font-bold font-[Outfit] text-lg py-4 rounded-2xl hover:opacity-90 active:scale-95 transition-all duration-150 shadow-md disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Próximo →
                </button>
              </div>
            </Card>
          )}

          {/* STEP: Q3 - O que mais gostou */}
          {step === 'q3' && (
            <Card>
              <div className="space-y-5">
                <div className="text-center">
                  <div className="w-12 h-12 mx-auto mb-3 bg-emerald-100 rounded-xl flex items-center justify-center">
                    <span className="text-2xl">⭐</span>
                  </div>
                  <h2 className="text-xl font-bold font-[Outfit] text-[var(--foreground)]">Qual parte você mais gostou?</h2>
                  <p className="text-[var(--muted-foreground)] text-sm mt-1">Selecione uma opção</p>
                </div>

                <div className="grid gap-2.5">
                  {ENJOYED_OPTIONS.map(opt => (
                    <button
                      key={opt}
                      onClick={() => setEnjoyed(opt)}
                      className={`w-full text-left px-4 py-3.5 rounded-xl border-2 font-medium transition-all duration-150 text-sm
                        ${enjoyed === opt
                          ? 'border-[var(--accent)] bg-emerald-50 text-emerald-800'
                          : 'border-[var(--border)] hover:border-[var(--primary)] hover:bg-[var(--secondary)] text-[var(--foreground)]'
                        }`}
                    >
                      <span className="mr-2">{enjoyed === opt ? '✓' : '○'}</span>
                      {opt}
                    </button>
                  ))}
                </div>

                <button
                  onClick={next}
                  disabled={!enjoyed}
                  className="w-full bg-gradient-to-r from-[var(--primary)] to-blue-900 text-white font-bold font-[Outfit] text-lg py-4 rounded-2xl hover:opacity-90 active:scale-95 transition-all duration-150 shadow-md disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Próximo →
                </button>
              </div>
            </Card>
          )}

          {/* STEP: Q4 - Melhoria */}
          {step === 'q4' && (
            <Card>
              <div className="space-y-5">
                <div className="text-center">
                  <div className="w-12 h-12 mx-auto mb-3 bg-purple-100 rounded-xl flex items-center justify-center">
                    <span className="text-2xl">💡</span>
                  </div>
                  <h2 className="text-xl font-bold font-[Outfit] text-[var(--foreground)]">O que poderia ser melhorado?</h2>
                  <p className="text-[var(--muted-foreground)] text-sm mt-1">Compartilhe sua sugestão (opcional)</p>
                </div>

                <textarea
                  value={improvement}
                  onChange={e => setImprovement(e.target.value)}
                  placeholder="Escreva sua sugestão aqui..."
                  rows={4}
                  className="w-full border-2 border-[var(--border)] rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[var(--primary)] transition-colors bg-[var(--background)] resize-none"
                />

                {codeError && <p role="alert">{codeError}</p>}
                <button disabled={busy}
                  onClick={next}
                  className="w-full bg-gradient-to-r from-[var(--primary)] to-blue-900 text-white font-bold font-[Outfit] text-lg py-4 rounded-2xl hover:opacity-90 active:scale-95 transition-all duration-150 shadow-md"
                >
                  Enviar Avaliação ✓
                </button>
              </div>
            </Card>
          )}

          {/* STEP: DONE */}
          {step === 'done' && (
            <Card>
              <div className="text-center space-y-5 py-4">
                <div className="w-20 h-20 mx-auto bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-full flex items-center justify-center shadow-lg">
                  <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-2xl font-bold font-[Outfit] text-[var(--foreground)]">Obrigado por participar!</h2>
                  <p className="text-[var(--muted-foreground)] mt-2 leading-relaxed">
                    Suas respostas foram registradas com sucesso.<br />
                    Sua opinião ajuda a melhorar os projetos da Escola do Legislativo do DF.
                  </p>
                </div>

                {evaluation?.formType === 'traditional' && <div className="bg-[var(--secondary)] rounded-2xl p-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[var(--muted-foreground)]">Satisfação</span>
                    <span className="font-bold text-amber-500">{'★'.repeat(satisfaction)}{'☆'.repeat(5 - satisfaction)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--muted-foreground)]">Aprendizagem</span>
                    <span className="font-bold text-amber-500">{'★'.repeat(learning)}{'☆'.repeat(5 - learning)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--muted-foreground)]">Parte favorita</span>
                    <span className="font-semibold text-[var(--foreground)] text-right max-w-[60%]">{enjoyed}</span>
                  </div>
                </div>}

                <button
                  onClick={onExit}
                  className="w-full border-2 border-[var(--primary)] text-[var(--primary)] font-bold font-[Outfit] py-3.5 rounded-2xl hover:bg-[var(--secondary)] transition-colors"
                >
                  Voltar ao Início
                </button>
              </div>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
