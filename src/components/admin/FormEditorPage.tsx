import { useState, type FormEvent } from 'react';
import { api } from '../../data/api';
import { createUuid } from '../../data/uuid';
import type { FormDefinition, FormQuestion, FormTemplate, Group } from '../../data/specificForms';
import responseTypes from '../../data/responseTypes.json';
import { FormFields } from '../participant/FormFields';

const input = 'mt-1.5 block w-full rounded-lg border border-border bg-white px-3 py-2.5 text-sm font-normal focus:border-primary focus:outline-2 focus:outline-offset-1 focus:outline-primary';
const action = 'rounded-lg border border-border bg-white px-3 py-2 text-sm font-semibold text-primary hover:bg-secondary disabled:opacity-40';
const card = 'min-w-0 rounded-2xl border border-border bg-white p-4 sm:p-6';
const fieldLabel = 'block text-sm font-semibold';

type Section = { key: string; title: string; fields: FormQuestion[] };
function blankQuestion(): FormQuestion {
  return { id: 'q-' + createUuid(), label: '', kind: 'text', required: false };
}
function blankSection(): Section {
  return { key: createUuid(), title: '', fields: [blankQuestion()] };
}
function existingSection(group: Group): Section {
  return {
    key: createUuid(), title: group.title,
    fields: group.fields.map(q => ({
      ...q, required: q.required ?? !!group.required,
      options: q.kind === 'choice' || q.kind === 'matrix' ? [...(q.options ?? group.options)] : undefined,
    })),
  };
}
function move<T>(items: T[], index: number, direction: number) {
  const copy = [...items];
  copy.splice(index + direction, 0, ...copy.splice(index, 1));
  return copy;
}

function ItemActions({ name, index, total, onMove, onRemove }: {
  name: string; index: number; total: number; onMove: (direction: number) => void; onRemove: () => void;
}) {
  if (total < 2) return null;
  return <div className="flex items-center gap-1">
    <button type="button" className={action} aria-label={'Mover ' + name + ' para cima'} disabled={index === 0} onClick={() => onMove(-1)}>↑</button>
    <button type="button" className={action} aria-label={'Mover ' + name + ' para baixo'} disabled={index === total - 1} onClick={() => onMove(1)}>↓</button>
    <button type="button" className="rounded-lg px-2 py-2 text-sm text-red-700 hover:bg-red-50" aria-label={'Remover ' + name} onClick={onRemove}>Remover</button>
  </div>;
}

function ListEditor({ title, label, items, min, max, maxLength, onChange }: {
  title: string; label: string; items: string[]; min: number; max: number; maxLength: number; onChange: (values: string[]) => void;
}) {
  return <fieldset className="space-y-2">
    <legend className="mb-1 text-sm font-semibold">{title}</legend>
    {items.map((value, index) => <div key={index} className="flex items-center gap-2">
      <input required maxLength={maxLength} aria-label={label + ' ' + (index + 1)} placeholder={label + ' ' + (index + 1)}
        className={input} value={value} onChange={e => onChange(items.map((old, i) => i === index ? e.target.value : old))} />
      {items.length > min && <button type="button" aria-label={'Remover ' + label.toLowerCase() + ' ' + (index + 1)} className={action}
        onClick={() => onChange(items.filter((_, i) => i !== index))}>×</button>}
    </div>)}
    <button type="button" className={action} disabled={items.length >= max} onClick={() => onChange([...items, ''])}>Adicionar {label.toLowerCase()}</button>
  </fieldset>;
}

function QuestionEditor({ question, number, onChange, actions }: {
  question: FormQuestion; number: number; onChange: (patch: Partial<FormQuestion>) => void; actions: React.ReactNode;
}) {
  const options = question.options ?? ['', ''];
  const type = responseTypes[question.kind as keyof typeof responseTypes];
  return <div className="space-y-4 rounded-xl border border-border bg-background/60 p-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-sm font-bold text-primary">Pergunta {number}</h3>
      {actions}
    </div>
    <label className={fieldLabel}>Enunciado
      <input required maxLength={500} className={input} value={question.label} onChange={e => onChange({ label: e.target.value })} />
    </label>
    <div className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
      <label className={fieldLabel}>Tipo de resposta
        <select className={input} value={question.kind} onChange={e => onChange({ kind: e.target.value })}>
          {Object.entries(responseTypes).map(([kind, type]) => <option key={kind} value={kind}>{type.label}</option>)}
        </select>
      </label>
      <label className="flex items-center gap-2 py-2.5 text-sm"><input type="checkbox" className="accent-primary"
        checked={!!question.required} onChange={e => onChange({ required: e.target.checked })} />Obrigatória</label>
    </div>
    {question.kind === 'matrix' && <ListEditor title="Itens a avaliar (linhas)" label="Linha" items={question.rows ?? ['']} min={1} max={40} maxLength={500}
      onChange={rows => onChange({ rows })} />}
    {(question.kind === 'choice' || question.kind === 'matrix') && <ListEditor title={question.kind === 'matrix' ? 'Alternativas da escala (colunas)' : 'Alternativas'}
      label="Alternativa" items={options} min={2} max={30} maxLength={200} onChange={options => onChange({ options })} />}
    {question.kind === 'stars' && <div className="grid gap-3 sm:grid-cols-2">
      <label className={fieldLabel}>Rótulo de 1 estrela (opcional)
        <input className={input} maxLength={200} value={question.lowLabel ?? ''} onChange={e => onChange({ lowLabel: e.target.value })} />
      </label>
      <label className={fieldLabel}>Rótulo de 5 estrelas (opcional)
        <input className={input} maxLength={200} value={question.highLabel ?? ''} onChange={e => onChange({ highLabel: e.target.value })} />
      </label>
    </div>}
    {'options' in type && <p className="text-sm text-muted-foreground">{type.options.join(' · ')}</p>}
  </div>;
}

export function FormEditorPage({ template, onSave, onBack }: {
  template?: FormTemplate; onSave: (template: FormTemplate) => void; onBack: () => void;
}) {
  const [title, setTitle] = useState(template?.definition.title ?? '');
  const [description, setDescription] = useState(template?.definition.description ?? '');
  const [sections, setSections] = useState<Section[]>(() => template?.definition.groups.map(existingSection) ?? [blankSection()]);
  const [preview, setPreview] = useState(false);
  const [sample, setSample] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const count = sections.reduce((n, section) => n + section.fields.length, 0);
  function update(key: string, patch: Partial<Section>) {
    setSections(current => current.map(section => section.key === key ? { ...section, ...patch } : section));
  }
  function definition(forPreview = false): FormDefinition {
    return { title: title.trim(), description: description.trim(), groups: sections.map(section => ({
      title: section.title.trim(), options: [], fields: section.fields.map(q => ({
        id: q.id, kind: q.kind, label: q.label.trim(), required: !!q.required,
        ...((q.kind === 'choice' || q.kind === 'matrix') && { options: (q.options ?? ['', '']).map((s, i) => s.trim() || (forPreview ? 'Alternativa ' + (i + 1) : '')) }),
        ...(q.kind === 'matrix' && { rows: (q.rows ?? ['']).map((s, i) => s.trim() || (forPreview ? 'Linha ' + (i + 1) : '')) }),
        ...(q.kind === 'stars' && { lowLabel: q.lowLabel?.trim(), highLabel: q.highLabel?.trim() }),
      })),
    })) };
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const form = definition();
    if (!form.title) { setError('Informe o nome do formulário.'); return; }
    for (const [index, section] of form.groups.entries()) {
      if (!section.title) { setError('Informe o título da seção ' + (index + 1) + '.'); return; }
      for (const [i, q] of section.fields.entries()) {
        const where = ' na pergunta ' + (i + 1) + ' de “' + section.title + '”.';
        if (!q.label) { setError('Informe o enunciado' + where); return; }
        if (q.rows && (q.rows.includes('') || new Set(q.rows).size !== q.rows.length)) {
          setError('Preencha itens diferentes em cada linha' + where); return;
        }
        if (q.options?.includes('') || (q.options && new Set(q.options).size !== q.options.length)) {
          setError('Preencha alternativas diferentes' + where); return;
        }
      }
    }
    setError('');
    setBusy(true);
    try {
      const saved = template
        ? await api<FormTemplate>('form-templates/' + template.id, { definition: form, version: template.version }, 'PUT')
        : await api<FormTemplate>('form-templates', form);
      onSave(saved);
    } catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }
  return <article className="mx-auto w-full max-w-5xl space-y-6 p-4 sm:p-8">
    <header className="space-y-3">
      <button type="button" onClick={onBack} disabled={busy} className="text-sm font-semibold text-primary">← Nova avaliação</button>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">{template ? 'Editar formulário' : 'Novo formulário'}</h1>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={action} disabled={busy} onClick={() => { setPreview(!preview); setSample({}); }}>
            {preview ? 'Voltar à edição' : 'Pré-visualizar'}
          </button>
          {!preview && <button type="submit" form="form-editor" disabled={busy} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white">
            {busy ? 'Salvando…' : 'Salvar formulário'}
          </button>}
        </div>
      </div>
    </header>
    {preview ? <div className="mx-auto max-w-2xl space-y-4">
      <p className="text-sm font-semibold text-muted-foreground">Pré-visualização do participante</p>
      <FormFields definition={definition(true)} answers={sample} onChange={(id, value) => setSample(prev => ({ ...prev, [id]: value }))} />
    </div> : <form id="form-editor" onSubmit={save}>
      <fieldset disabled={busy} className="grid min-w-0 items-start gap-5 xl:grid-cols-[13rem_minmax(0,1fr)]">
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 xl:col-span-2">{error}</p>}
        <aside className={card + ' space-y-3 xl:sticky xl:top-5'}>
          <h2 className="font-bold">Estrutura</h2>
          <p className="text-xs text-muted-foreground">{sections.length} {sections.length === 1 ? 'seção' : 'seções'} · {count} {count === 1 ? 'pergunta' : 'perguntas'}</p>
          <nav aria-label="Seções do formulário" className="grid gap-1">
            {sections.map((s, i) => <button type="button" key={s.key} className="truncate rounded-lg bg-secondary px-3 py-2 text-left text-sm text-primary"
              onClick={() => document.getElementById(s.key)?.focus()}>{s.title || 'Seção ' + (i + 1)}</button>)}
          </nav>
          <button type="button" disabled={count >= 40} className={action} onClick={() => {
            const section = blankSection();
            setSections(prev => [...prev, section]);
            requestAnimationFrame(() => document.getElementById(section.key)?.focus());
          }}>Adicionar seção</button>
        </aside>
        <div className="min-w-0 space-y-5">
          <section className={card + ' space-y-4'}>
            <h2 className="text-lg font-bold">Dados do formulário</h2>
            <label className={fieldLabel}>Nome do formulário
              <input autoFocus required maxLength={200} className={input} value={title} onChange={e => setTitle(e.target.value)} />
            </label>
            <label className={fieldLabel}>Instruções ao participante <span className="font-normal text-muted-foreground">(opcional)</span>
              <textarea rows={2} maxLength={2000} className={input} value={description} onChange={e => setDescription(e.target.value)} />
            </label>
          </section>
          {sections.map((section, index) => <section key={section.key} className={card + ' space-y-4'}>
            <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-bold">Seção {index + 1}</h2>
              <ItemActions name={'seção ' + (index + 1)} index={index} total={sections.length}
                onMove={dir => setSections(prev => move(prev, index, dir))}
                onRemove={() => setSections(prev => prev.filter(s => s.key !== section.key))} />
            </div>
            <label className={fieldLabel}>Título da seção
              <input id={section.key} required maxLength={200} className={input + ' scroll-mt-28'} value={section.title} onChange={e => update(section.key, { title: e.target.value })} />
            </label>
            {section.fields.map((q, i) => <QuestionEditor key={q.id} question={q} number={i + 1}
              onChange={patch => update(section.key, { fields: section.fields.map(f => f.id === q.id ? { ...f, ...patch } : f) })}
              actions={<ItemActions name={'pergunta ' + (i + 1)} index={i} total={section.fields.length}
                onMove={dir => update(section.key, { fields: move(section.fields, i, dir) })}
                onRemove={() => update(section.key, { fields: section.fields.filter(f => f.id !== q.id) })} />} />)}
            <button type="button" className={action} disabled={count >= 40}
              onClick={() => update(section.key, { fields: [...section.fields, blankQuestion()] })}>Adicionar pergunta</button>
          </section>)}
        </div>
      </fieldset>
    </form>}
  </article>;
}
