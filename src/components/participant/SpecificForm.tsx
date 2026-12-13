import { useState } from 'react';
import { specificForms, type SpecificType } from '../../data/specificForms';
import { api } from '../../data/api';

export function SpecificForm({ formType, code, id, onDone }: { formType: SpecificType; code: string; id: string; onDone: () => void }) {
  const { groups, title } = specificForms[formType];
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const update = (key: string, value: string) => setAnswers(prev => ({ ...prev, [key]: value }));
  return (
    <form className="space-y-5" onSubmit={async event => {
      event.preventDefault();
      if (busy) return;
      const filled = Object.fromEntries(Object.entries(answers).filter(([, value]) => value.trim()));
      if (!Object.keys(filled).length) { setError('Preencha ao menos uma resposta.'); return; }
      setBusy(true);
      setError('');
      try { await api('editions/' + encodeURIComponent(code) + '/responses', { id, answers: filled }); onDone(); }
      catch (err) { setError((err as Error).message); }
      finally { setBusy(false); }
    }}>
      <h2 className="text-2xl font-bold">{title}</h2>
      {groups.map(group => (
        <section key={group.title} className="rounded-2xl bg-white border border-[var(--border)] p-5 space-y-5">
          <h3 className="text-lg font-semibold">{group.title}{group.required && ' (obrigatório)'}</h3>
          {group.fields.map(({ id: key, label, kind }) => kind === 'choice' ? (
            <fieldset key={key}>
              <legend className="font-medium">{label}</legend>
              <div className="flex flex-wrap gap-3 mt-2">{group.options.map(option => (
                <label key={option} className="flex items-center gap-2 text-sm">
                  <input required={group.required} type="radio" name={key} checked={answers[key] === option} onChange={() => update(key, option)} />{option}
                </label>
              ))}</div>
            </fieldset>
          ) : (
            <label key={key} className="block font-medium">{label}
              {kind === 'textarea'
                ? <textarea required={group.required} maxLength={4000} className="block w-full border rounded-lg p-2 mt-1" onChange={e => update(key, e.target.value)} />
                : <input type={kind} maxLength={500} className="block w-full border rounded-lg p-2 mt-1" onChange={e => update(key, e.target.value)} />}
            </label>
          ))}
        </section>
      ))}
      {error && <p role="alert">{error}</p>}
      <button disabled={busy} className="w-full bg-[var(--primary)] text-white font-semibold rounded-xl p-3">{busy ? 'Enviando…' : 'Enviar avaliação'}</button>
    </form>
  );
}
