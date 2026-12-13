import { useEffect, useMemo, useState } from 'react';
import { api } from '../../data/api';
import { Evaluation } from '../../data/model';
import { Badge } from '../ui/Badge';
import { EvaluationQrCode } from './EvaluationQrCode';
import { StarRating } from '../ui/StarRating';

const PROJECT_BADGE: Record<string, 'default' | 'accent' | 'blue' | 'yellow' | 'red'> = {
  'Conhecendo o Parlamento': 'blue',
  'Nosso Parlamento': 'default',
  'Cidadania em Movimento': 'accent',
  'Interação': 'yellow',
  'Projeto Polis': 'red',
};

import { getSpecificForm, matrixRowId } from '../../data/specificForms';
import { evaluationReport, type ParticipantResponse } from '../../data/evaluationReport';

function EvaluationResponses({ evaluation }: { evaluation: Evaluation }) {
  const { code } = evaluation;
  const definition = getSpecificForm(evaluation);
  const [rows, setRows] = useState<ParticipantResponse[]>();
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    api<ParticipantResponse[]>('editions/' + encodeURIComponent(code) + '/responses')
      .then(data => { if (active) setRows(data); })
      .catch(err => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [code]);
  const report = useMemo(() => rows && evaluationReport(evaluation, rows), [evaluation, rows]);
  return (
    <>
    <section aria-labelledby="ai-report-title" className="bg-[var(--card)] rounded-2xl shadow-sm border border-[var(--border)] p-5">
      <h2 id="ai-report-title" className="font-bold font-[Outfit]">Relatório de IA</h2>
      <p className="mt-3 text-sm leading-relaxed break-words" role="status">{report ?? (error || 'Carregando resumo…')}</p>
    </section>
    <section className="bg-[var(--card)] rounded-2xl shadow-sm border border-[var(--border)] p-5">
      <h2 className="font-bold font-[Outfit]">Avaliações individuais{rows && ' (' + rows.length + ')'}</h2>
      {!rows && <p className="mt-3 text-sm" role="status">{error || 'Carregando respostas…'}</p>}
      {rows?.length === 0 && <p className="mt-3 text-sm">Nenhum participante respondeu a esta avaliação.</p>}
      {rows?.map((row, index) => (
        <details key={row.id} className="mt-3 rounded-xl border border-[var(--border)] p-3 text-sm">
          <summary className="cursor-pointer font-semibold">
            Resposta {rows.length - index} · {new Date(row.createdAt).toLocaleString('pt-BR')}
          </summary>
          {row.answers && definition ? <div className="mt-4 space-y-4">{definition.groups.map(group => (
            <section key={group.fields[0].id}><h3 className="font-semibold">{group.title}</h3>
              <dl>{group.fields.map(field => <div key={field.id} className="mt-2">
                <dt>{field.label}</dt><dd className="whitespace-pre-wrap break-words text-[var(--primary)]">
                  {field.kind === 'matrix' ? <dl className="ml-3">{field.rows?.map((item, index) => <div key={index} className="my-1">
                    <dt className="font-medium">{item}</dt><dd>{row.answers?.[matrixRowId(field, index)] || 'Sem resposta'}</dd>
                  </div>)}</dl> : field.kind === 'stars' && row.answers?.[field.id]
                    ? row.answers[field.id] + ' de 5 estrelas' : row.answers?.[field.id] || 'Sem resposta'}
                </dd>
              </div>)}</dl>
            </section>
          ))}</div> : <dl className="mt-3 grid gap-3 sm:grid-cols-2">
            <div><dt>Satisfação</dt><dd className="font-semibold">{row.satisfaction} de 5</dd></div>
            <div><dt>Aprendizagem</dt><dd className="font-semibold">{row.learning} de 5</dd></div>
            <div className="sm:col-span-2"><dt>Parte mais apreciada</dt><dd>{row.enjoyed}</dd></div>
            <div className="sm:col-span-2"><dt>Sugestão de melhoria</dt><dd className="whitespace-pre-wrap break-words">{row.improvement || 'Sem sugestão'}</dd></div>
          </dl>}
        </details>
      ))}
    </section>
    </>
  );
}

export function EvaluationDetail({ evaluation, onBack }: { evaluation: Evaluation; onBack: () => void }) {


  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-2xl">
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="p-2 rounded-xl border border-[var(--border)] hover:bg-[var(--secondary)] transition-colors">
          <svg className="w-4 h-4 text-[var(--foreground)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div>
          <h1 className="text-xl font-bold font-[Outfit] text-[var(--foreground)]">Detalhes da Avaliação</h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-0.5">Código: <span className="font-mono font-bold text-[var(--primary)]">{evaluation.code}</span></p>
        </div>
      </div>

      {/* Info card */}
      <div className="bg-[var(--card)] rounded-2xl shadow-sm border border-[var(--border)] p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="font-bold font-[Outfit] text-[var(--foreground)]">Informações da Atividade</h2>
          <Badge variant={PROJECT_BADGE[evaluation.project] ?? 'default'}>{evaluation.project}</Badge>
        </div>
        <div className="grid grid-cols-2 gap-4 text-sm">
          {[
            ...(evaluation.program ? [{ label: 'Programa', value: evaluation.program }] : []),
            { label: 'Edição', value: evaluation.edition },
            { label: 'Data', value: new Date(evaluation.date + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }) },
            { label: 'Instituição', value: evaluation.institution },
            { label: 'Participantes', value: `${evaluation.participantCount} alunos` },
          ].map(({ label, value }) => (
            <div key={label}>
              <p className="text-[var(--muted-foreground)] text-xs font-medium">{label}</p>
              <p className="font-semibold text-[var(--foreground)] mt-0.5">{value}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-[var(--card)] rounded-2xl shadow-sm border border-[var(--border)] p-5">
        <EvaluationQrCode code={evaluation.code} />
      </div>

      {evaluation.formType !== 'traditional' ? <p className="font-semibold">{getSpecificForm(evaluation)?.title}</p> : <>
      {/* Scores */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-[var(--card)] rounded-2xl shadow-sm border border-[var(--border)] p-5 text-center">
          <p className="text-xs text-[var(--muted-foreground)] font-medium mb-2">Satisfação Geral</p>
          <p className="text-4xl font-bold font-[Outfit] text-[var(--foreground)]">{evaluation.satisfaction}</p>
          <div className="flex justify-center mt-2">
            <StarRating value={Math.round(evaluation.satisfaction)} readonly size="md" />
          </div>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">em escala de 1 a 5</p>
        </div>
        <div className="bg-[var(--card)] rounded-2xl shadow-sm border border-[var(--border)] p-5 text-center">
          <p className="text-xs text-[var(--muted-foreground)] font-medium mb-2">Aprendizagem</p>
          <p className="text-4xl font-bold font-[Outfit] text-[var(--foreground)]">{evaluation.learning}</p>
          <div className="flex justify-center mt-2">
            <StarRating value={Math.round(evaluation.learning)} readonly size="md" />
          </div>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">em escala de 1 a 5</p>
        </div>
      </div>

      {/* Qualitative */}
      <div className="bg-[var(--card)] rounded-2xl shadow-sm border border-[var(--border)] p-5 space-y-4">
        <h2 className="font-bold font-[Outfit] text-[var(--foreground)]">Respostas Qualitativas</h2>
        <div>
          <p className="text-xs text-[var(--muted-foreground)] font-medium">Parte mais apreciada</p>
          <div className="mt-1.5 inline-flex items-center gap-2 bg-emerald-50 text-emerald-800 px-3 py-1.5 rounded-xl text-sm font-medium">
            <span>⭐</span>
            {evaluation.enjoyed}
          </div>
        </div>
        <div>
          <p className="text-xs text-[var(--muted-foreground)] font-medium">Sugestão de melhoria</p>
          <div className="mt-1.5 bg-[var(--background)] border border-[var(--border)] rounded-xl p-3 text-sm text-[var(--foreground)] italic">
            "{evaluation.improvement}"
          </div>
        </div>
      </div>

      </>}
      <EvaluationResponses evaluation={evaluation} key={evaluation.code} />
    </div>
  );
}
