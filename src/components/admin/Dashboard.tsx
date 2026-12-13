import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, Legend, PieChart, Pie, Cell,
} from 'recharts';
import { useReport } from '../../data/api';
import { StatCard } from '../ui/StatCard';
import { StarRating } from '../ui/StarRating';

const PIE_COLORS = ['#dc2626', '#f97316', '#eab308', '#22c55e', '#3b82f6'];

export function Dashboard({ onNavigate }: { onNavigate: (v: any) => void }) {
  const { report, error } = useReport();
  if (!report) return <p className="p-6" role="status">{error || 'Carregando indicadores…'}</p>;
  const { evaluations: EVALUATIONS, projects: SATISFACTION_BY_PROJECT, months: MONTHLY_TREND, scores: SCORE_DISTRIBUTION,
    participants: totalParticipants, satisfaction: avgSat, learning: avgLearn } = report;
  const totalEvals = EVALUATIONS.length;
  return (
    <div className="p-4 sm:p-6 space-y-6">
      {/* Page header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold font-[Outfit] text-[var(--foreground)]">Dashboard</h1>
          <p className="text-[var(--muted-foreground)] text-sm mt-0.5">Visão geral das avaliações — Elegis/CLDF</p>
        </div>
        <button
          onClick={() => onNavigate('create')}
          className="flex items-center gap-2 bg-gradient-to-r from-[var(--primary)] to-blue-900 text-white text-sm font-semibold font-[Outfit] px-4 py-2.5 rounded-xl hover:opacity-90 transition-opacity shadow-sm"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Nova Avaliação
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>}
          label="Total de Avaliações"
          value={totalEvals}
          sub={`${totalParticipants} participantes`}
          color="bg-[var(--primary)]"
        />
        <StatCard
          icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" /></svg>}
          label="Média de Satisfação"
          value={avgSat}
          sub="em escala de 1 a 5"
          color="bg-amber-500"
        />
        <StatCard
          icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>}
          label="Média de Aprendizagem"
          value={avgLearn}
          sub="em escala de 1 a 5"
          color="bg-emerald-600"
        />
        <StatCard
          icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>}
          label="Projetos Avaliados"
          value={new Set(EVALUATIONS.map(e => e.project)).size}
          sub="com edições cadastradas"
          color="bg-purple-600"
        />
      </div>

      {/* Charts row 1 */}
      <div className="grid lg:grid-cols-2 gap-4 sm:gap-5">
        {/* Bar chart: satisfaction by project */}
        <div className="bg-[var(--card)] rounded-2xl shadow-sm border border-[var(--border)] p-5">
          <h2 className="font-bold font-[Outfit] text-[var(--foreground)] mb-1">Satisfação por Projeto</h2>
          <p className="text-xs text-[var(--muted-foreground)] mb-4">Média de satisfação e aprendizagem</p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={SATISFACTION_BY_PROJECT} margin={{ left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
              <YAxis domain={[4, 5]} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
              <Tooltip
                contentStyle={{ borderRadius: 10, border: '1px solid var(--border)', fontSize: 12 }}
                formatter={(val: any) => [Number(val).toFixed(2), '']}
                labelFormatter={(_: any, payload: any) => payload?.[0]?.payload?.fullName ?? ''}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="satisfacao" name="Satisfação" fill="#1A4B7A" radius={[4, 4, 0, 0]} />
              <Bar dataKey="aprendizagem" name="Aprendizagem" fill="#1A9E5C" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Line chart: monthly trend */}
        <div className="bg-[var(--card)] rounded-2xl shadow-sm border border-[var(--border)] p-5">
          <h2 className="font-bold font-[Outfit] text-[var(--foreground)] mb-1">Evolução das Avaliações</h2>
          <p className="text-xs text-[var(--muted-foreground)] mb-4">Avaliações e média de satisfação por mês</p>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={MONTHLY_TREND} margin={{ left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="mes" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
              <YAxis yAxisId="left" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
              <YAxis yAxisId="right" orientation="right" domain={[4, 5]} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
              <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid var(--border)', fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line yAxisId="left" type="monotone" dataKey="avaliacoes" name="Avaliações" stroke="#6366f1" strokeWidth={2} dot={{ r: 4 }} />
              <Line yAxisId="right" type="monotone" dataKey="satisfacao" name="Satisfação" stroke="#f59e0b" strokeWidth={2} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Charts row 2 */}
      <div className="grid lg:grid-cols-3 gap-4 sm:gap-5">
        {/* Pie: score distribution */}
        <div className="bg-[var(--card)] rounded-2xl shadow-sm border border-[var(--border)] p-5">
          <h2 className="font-bold font-[Outfit] text-[var(--foreground)] mb-1">Distribuição das Notas</h2>
          <p className="text-xs text-[var(--muted-foreground)] mb-2">Por estrelas (satisfação)</p>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={SCORE_DISTRIBUTION} dataKey="count" nameKey="nota" cx="50%" cy="50%" outerRadius={70} label={(props: any) => props.count > 0 ? `${props.nota}★ (${props.count})` : ''} labelLine={false}>
                {SCORE_DISTRIBUTION.map((_, i) => <Cell key={i} fill={PIE_COLORS[i]} />)}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid var(--border)', fontSize: 12 }} formatter={(v: any) => [`${v} avaliações`, 'Quantidade']} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Recent evaluations */}
        <div className="lg:col-span-2 bg-[var(--card)] rounded-2xl shadow-sm border border-[var(--border)] p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-bold font-[Outfit] text-[var(--foreground)]">Avaliações Recentes</h2>
              <p className="text-xs text-[var(--muted-foreground)]">Últimas atividades registradas</p>
            </div>
            <button onClick={() => onNavigate('evaluations')} className="text-xs font-semibold text-[var(--primary)] hover:underline">
              Ver todas →
            </button>
          </div>
          <div className="space-y-2.5 overflow-auto">
            {EVALUATIONS.slice(-5).reverse().map(ev => (
              <div key={ev.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-[var(--background)] transition-colors cursor-pointer" onClick={() => onNavigate('evaluations')}>
                <div className="w-9 h-9 bg-[var(--secondary)] rounded-xl flex items-center justify-center flex-shrink-0">
                  <svg className="w-4 h-4 text-[var(--primary)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[var(--foreground)] truncate">{ev.project}</p>
                  <p className="text-xs text-[var(--muted-foreground)] truncate">{ev.institution}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <StarRating value={Math.round(ev.satisfaction)} readonly size="sm" />
                  <p className="text-xs text-[var(--muted-foreground)] mt-0.5">{new Date(ev.date + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
