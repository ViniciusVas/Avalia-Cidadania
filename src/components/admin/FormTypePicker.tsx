import { useState } from 'react';
import { api } from '../../data/api';
import { specificForms, type FormTemplate } from '../../data/specificForms';

const inputClass = 'mt-1 block w-full rounded-xl border border-[var(--border)] bg-white px-3 py-2 text-sm font-normal';
const actionClass = 'rounded-lg border border-[var(--border)] px-3 py-2 text-sm font-semibold text-[var(--primary)] hover:bg-[var(--secondary)] disabled:opacity-50';
export function FormTypePicker({ value, templates, onSelect, onOpen, onDelete, onDeleting }: {
  value: string; templates: FormTemplate[]; onSelect: (value: string, template?: FormTemplate) => void;
  onOpen: (editor: string) => void; onDelete: (id: string) => void; onDeleting: (deleting: boolean) => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const selected = templates.find(t => t.id === value);
  function confirm(deleting: boolean) { setConfirming(deleting); onDeleting(deleting); }
  async function remove() {
    if (!selected || busy) return;
    setBusy(true);
    setError('');
    try {
      await api('form-templates/' + selected.id, { version: selected.version }, 'DELETE');
      onDelete(selected.id);
      onSelect('traditional');
      confirm(false);
    } catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }
  return <div className="space-y-3">
    <label className="block text-sm font-semibold">Tipo de avaliação
      <select className={inputClass} disabled={confirming} value={value} onChange={e => onSelect(e.target.value, templates.find(t => t.id === e.target.value))}>
        <option value="traditional">Tradicional — indicadores do dashboard</option>
        <optgroup label="Formulários institucionais">
          {Object.entries(specificForms).map(([id, form]) => <option key={id} value={id}>{form.title}</option>)}
        </optgroup>
        {templates.length > 0 && <optgroup label="Formulários personalizados">{templates.map(t => <option key={t.id} value={t.id}>{t.definition.title}</option>)}</optgroup>}
      </select>
    </label>
    {!confirming && <div className="flex flex-wrap gap-2">
      <button className={actionClass} onClick={() => onOpen('novo')}>Novo formulário</button>
      {selected && <><button className={actionClass} onClick={() => onOpen(selected.id)}>Editar</button>
        <button className={actionClass} onClick={() => confirm(true)}>Excluir</button></>}
    </div>}
    {confirming && selected && <div className="space-y-2">
      <p className="text-sm">Excluir “{selected.definition.title}” dos modelos disponíveis? As edições já criadas continuarão acessíveis.</p>
      <button disabled={busy} className={actionClass} onClick={remove}>Confirmar exclusão</button>{' '}
      <button disabled={busy} className={actionClass} onClick={() => confirm(false)}>Cancelar</button>
    </div>}
    {error && <p role="alert" className="text-red-700 text-sm">{error}</p>}
  </div>;
}
