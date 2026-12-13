import { specificForms } from '../../data/specificForms';
import { useReport } from '../../data/api';
import { useState } from 'react';
import { Evaluation } from '../../data/model';
import { Badge } from '../ui/Badge';
import { StarRating } from '../ui/StarRating';

const PROJECT_BADGE: Record<string, 'default' | 'accent' | 'blue' | 'yellow' | 'red'> = {
  'Conhecendo o Parlamento': 'blue',
  'Nosso Parlamento': 'default',
  'Cidadania em Movimento': 'accent',
  'Interação': 'yellow',
  'Projeto Polis': 'red',
};

export function EvaluationsList({ onDetail }: { onDetail: (ev: Evaluation) => void }) {
  const [search, setSearch] = useState('');
  const [filterProject, setFilterProject] = useState('');
  const [filterInstitution, setFilterInstitution] = useState('');
  const [sortField, setSortField] = useState<'date' | 'satisfaction' | 'learning'>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const { report, error } = useReport();
  if (!report) return <p className="p-6" role="status">{error || 'Carregando avaliações…'}</p>;
  const editions = [...report.evaluations, ...report.specificEvaluations];
  const filtered = editions
    .filter(e =>
      (!filterProject || e.project === filterProject) &&
      (!filterInstitution || e.institution.toLowerCase().includes(filterInstitution.toLowerCase())) &&
      (!search || e.code.toLowerCase().includes(search.toLowerCase()) || e.project.toLowerCase().includes(search.toLowerCase()) || e.institution.toLowerCase().includes(search.toLowerCase()))
    )
    .sort((a, b) => {
      const mul = sortDir === 'asc' ? 1 : -1;
      if (sortField === 'date') return mul * (new Date(a.date).getTime() - new Date(b.date).getTime());
      if (sortField === 'satisfaction') return mul * ((a.satisfaction ?? -1) - (b.satisfaction ?? -1));
      return mul * ((a.learning ?? -1) - (b.learning ?? -1));
    });

  function toggleSort(field: typeof sortField) {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('desc'); }
  }

  return (
    <div className="p-4 sm:p-6 space-y-5">
      <div>
        <h1 className="text-2xl font-bold font-[Outfit] text-[var(--foreground)]">Avaliações</h1>
        <p className="text-[var(--muted-foreground)] text-sm mt-0.5">{filtered.length} registros encontrados</p>
      </div>

      {/* Filters */}
      <div className="bg-[var(--card)] rounded-2xl shadow-sm border border-[var(--border)] p-4 space-y-3">
        <div className="flex gap-3 flex-wrap">
          <input
            type="text"
            placeholder="Buscar por código, projeto, instituição..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="flex-1 min-w-[200px] border border-[var(--border)] rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[var(--primary)] transition-colors bg-[var(--background)]"
          />
          <select
            value={filterProject}
            onChange={e => setFilterProject(e.target.value)}
            className="border border-[var(--border)] rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-[var(--primary)] transition-colors bg-[var(--background)] text-[var(--foreground)]"
          >
            <option value="">Todos os projetos</option>
            {[...new Set(editions.map(ev => ev.project))].sort().map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          <input
            type="text"
            placeholder="Filtrar instituição..."
            value={filterInstitution}
            onChange={e => setFilterInstitution(e.target.value)}
            className="border border-[var(--border)] rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[var(--primary)] transition-colors bg-[var(--background)] w-44"
          />
          {(search || filterProject || filterInstitution) && (
            <button onClick={() => { setSearch(''); setFilterProject(''); setFilterInstitution(''); }} className="text-sm text-[var(--primary)] font-medium hover:underline">
              Limpar filtros
            </button>
          )}
        </div>
      </div>

      {/* Table desktop */}
      <div className="hidden sm:block bg-[var(--card)] rounded-2xl shadow-sm border border-[var(--border)] overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[var(--muted)] text-[var(--muted-foreground)]">
            <tr>
              <th className="text-left px-4 py-3 font-semibold">Código</th>
              <th className="text-left px-4 py-3 font-semibold">Projeto</th>
              <th className="text-left px-4 py-3 font-semibold">Instituição</th>
              <th className="text-left px-4 py-3 font-semibold cursor-pointer hover:text-[var(--foreground)]" onClick={() => toggleSort('date')}>
                Data {sortField === 'date' ? (sortDir === 'desc' ? '↓' : '↑') : ''}
              </th>
              <th className="text-left px-4 py-3 font-semibold cursor-pointer hover:text-[var(--foreground)]" onClick={() => toggleSort('satisfaction')}>
                Satisfação {sortField === 'satisfaction' ? (sortDir === 'desc' ? '↓' : '↑') : ''}
              </th>
              <th className="text-left px-4 py-3 font-semibold cursor-pointer hover:text-[var(--foreground)]" onClick={() => toggleSort('learning')}>
                Aprendizagem {sortField === 'learning' ? (sortDir === 'desc' ? '↓' : '↑') : ''}
              </th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {filtered.map(ev => (
              <tr key={ev.id} className="hover:bg-[var(--background)] transition-colors cursor-pointer" onClick={() => onDetail(ev)}>
                <td className="px-4 py-3 font-mono text-xs font-semibold text-[var(--primary)]">{ev.code}</td>
                <td className="px-4 py-3"><Badge variant={PROJECT_BADGE[ev.project] ?? 'default'}>{ev.project}</Badge></td>
                <td className="px-4 py-3 text-[var(--foreground)] max-w-[160px] truncate">{ev.institution}</td>
                <td className="px-4 py-3 text-[var(--muted-foreground)] whitespace-nowrap">
                  {new Date(ev.date + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}
                </td>
                {ev.formType !== 'traditional' ? <td colSpan={2} className="px-4 py-3">{specificForms[ev.formType].title}</td> : <>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    <StarRating value={Math.round(ev.satisfaction)} readonly size="sm" />
                    <span className="text-xs text-[var(--muted-foreground)]">{ev.satisfaction}</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    <StarRating value={Math.round(ev.learning)} readonly size="sm" />
                    <span className="text-xs text-[var(--muted-foreground)]">{ev.learning}</span>
                  </div>
                </td>
                </>}
                <td className="px-4 py-3">
                  <button className="text-[var(--primary)] hover:bg-[var(--secondary)] p-1.5 rounded-lg transition-colors">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="text-center py-12 text-[var(--muted-foreground)]">
            <svg className="w-12 h-12 mx-auto mb-3 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            <p className="font-medium">Nenhuma avaliação encontrada</p>
          </div>
        )}
      </div>

      {/* Cards mobile */}
      <div className="sm:hidden space-y-3">
        {filtered.map(ev => (
          <div key={ev.id} onClick={() => onDetail(ev)} className="bg-[var(--card)] rounded-2xl border border-[var(--border)] p-4 cursor-pointer hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between gap-2 mb-3">
              <div>
                <span className="font-mono text-xs font-bold text-[var(--primary)]">{ev.code}</span>
                <p className="text-sm font-semibold text-[var(--foreground)] mt-0.5">{ev.institution}</p>
              </div>
              <Badge variant={PROJECT_BADGE[ev.project] ?? 'default'}>{ev.project}</Badge>
            </div>
            <div className="flex gap-4 text-xs text-[var(--muted-foreground)]">
              <span>{new Date(ev.date + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}</span>
              {ev.formType !== 'traditional' ? <span>{specificForms[ev.formType].title}</span> : <>
              <span className="flex items-center gap-1">😊 <StarRating value={Math.round(ev.satisfaction)} readonly size="sm" /></span>
              <span className="flex items-center gap-1">🎓 <StarRating value={Math.round(ev.learning)} readonly size="sm" /></span></>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
