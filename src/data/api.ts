import { useEffect, useState } from 'react';
import type { Evaluation } from './model';

export async function api<T>(path: string, body?: object, method = 'POST'): Promise<T> {
  const response = await fetch('/api/' + path, body ? {
    method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  } : undefined);
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.error || 'Serviço indisponível. Tente novamente.');
  return data;
}
interface Report {
  specificEvaluations: Evaluation[];
  evaluations: Evaluation[];
  projects: { name: string; satisfacao: number; aprendizagem: number }[];
  months: { mes: string; avaliacoes: number; satisfacao: number }[];
  scores: { nota: string; count: number }[];
  satisfaction: number;
  learning: number;
  participants: number;
}
export function useReport() {
  const [report, setReport] = useState<Report>();
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    api<Report>('dashboard').then(data => { if (active) setReport(data); })
      .catch(err => { if (active) setError(err.message); });
    return () => { active = false; };
  }, []);
  return { report, error };
}
