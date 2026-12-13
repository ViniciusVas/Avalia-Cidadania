import { FormFields } from './FormFields';
import { useState } from 'react';
import type { FormDefinition } from '../../data/specificForms';
import { api } from '../../data/api';

export function SpecificForm({ definition, code, id, onDone }: { definition: FormDefinition; code: string; id: string; onDone: () => void }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const update = (key: string, value: string) => setAnswers(prev => ({ ...prev, [key]: value }));
  return (
    <form className="space-y-5" onSubmit={async event => {
      event.preventDefault();
      if (busy) return;
      const filled = Object.fromEntries(Object.entries(answers).filter(([, value]) => value.trim()));
      if (!definition.allowEmpty && !Object.keys(filled).length) { setError('Preencha ao menos uma resposta.'); return; }
      setBusy(true);
      setError('');
      try { await api('editions/' + encodeURIComponent(code) + '/responses', { id, answers: filled }); onDone(); }
      catch (err) { setError((err as Error).message); }
      finally { setBusy(false); }
    }}>
      <FormFields definition={definition} answers={answers} onChange={update} />
      {error && <p role="alert">{error}</p>}
      <button disabled={busy} className="w-full bg-[var(--primary)] text-white font-semibold rounded-xl p-3">{busy ? 'Enviando…' : 'Enviar avaliação'}</button>
    </form>
  );
}
