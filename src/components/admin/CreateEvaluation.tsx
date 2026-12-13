import { api } from '../../data/api';
import { useEffect, useRef, useState } from 'react';
import { EvaluationQrCode } from './EvaluationQrCode';
import { PROGRAMS, INSTITUTIONS } from '../../data/model';
import { FormTypePicker } from './FormTypePicker';
import { FormEditorPage } from './FormEditorPage';
import { adminRoutes, formEditorRoute } from './routes';
import type { FormTemplate } from '../../data/specificForms';

type CreatedEdition = { code: string };

export function CreateEvaluation({ editor, onBack }: { editor: string; onBack: () => void }) {
  const [template, setTemplate] = useState<FormTemplate>();
  const [templates, setTemplates] = useState<FormTemplate[]>([]);
  const [templatesReady, setTemplatesReady] = useState(false);
  const [templateError, setTemplateError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const openedFromDraft = useRef(false);
  useEffect(() => {
    let active = true;
    api<FormTemplate[]>('form-templates').then(rows => {
      if (active) setTemplates(rows);
    }).catch(err => { if (active) setTemplateError(err.message); })
      .finally(() => { if (active) setTemplatesReady(true); });
    return () => { active = false; };
  }, []);
  const [form, setForm] = useState({
    formType: 'traditional', program: '', project: '',
    edition: '',
    date: new Date().toISOString().slice(0, 10),
    institution: '',
    customInstitution: '',
  });
  const [created, setCreated] = useState<CreatedEdition | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [institutions, setInstitutions] = useState(INSTITUTIONS);
  const [listError, setListError] = useState('');
  useEffect(() => {
    if (created) return;
    let active = true;
    api<string[]>('institutions').then(names => {
      if (active) { setInstitutions(names); setListError(''); }
    }).catch(() => {
      if (active) setListError('Não foi possível carregar as instituições cadastradas.');
    });
    return () => { active = false; };
  }, [created]);

  function validate() {
    const e: Record<string, string> = {};
    if (!form.program) e.program = 'Selecione o programa';
    if (!form.project) e.project = 'Selecione o projeto';
    if (!form.edition.trim()) e.edition = 'Informe a edição';
    if (!form.date) e.date = 'Informe a data';
    if (!form.institution) e.institution = 'Selecione a instituição';
    if (form.institution === '__custom__' && !form.customInstitution.trim()) e.institution = 'Informe o nome da instituição';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  const [busy, setBusy] = useState(false);
  async function handleSubmit() {
    if (!validate()) return;
    if (busy) return;
    setBusy(true);
    try {
      const edition = await api<CreatedEdition>('editions', { ...form,
        ...(template && { formType: 'custom', templateId: template.id, templateVersion: template.version }),
        institution: form.institution === '__custom__' ? form.customInstitution : form.institution });
      setCreated(edition);
      setTemplate(undefined);
    } catch (err) { setErrors({ submit: (err as Error).message }); }
    finally { setBusy(false); }
  }

  function selectForm(formType: string, selected?: FormTemplate) {
    setTemplate(selected);
    setForm(current => ({ ...current, formType }));
  }
  function closeEditor() {
    if (openedFromDraft.current) history.back();
    else location.replace(adminRoutes.create);
  }
  if (editor) {
    const existing = templates.find(t => t.id === editor);
    if (editor !== 'novo' && !existing) return <div className="p-6 space-y-4">
      <p role="status">{!templatesReady ? 'Carregando formulário…' : templateError || 'Formulário não encontrado.'}</p>
      <button className="text-primary font-semibold" onClick={closeEditor}>Voltar à nova avaliação</button>
    </div>;
    return <FormEditorPage key={editor} template={existing} onBack={closeEditor} onSave={saved => {
      setTemplates(rows => [...rows.filter(t => t.id !== saved.id), saved]);
      selectForm(saved.id, saved);
      closeEditor();
    }} />;
  }

  if (created) {
    return (
      <div className="p-4 sm:p-6 space-y-5 max-w-lg">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2 rounded-xl border border-[var(--border)] hover:bg-[var(--secondary)] transition-colors">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div>
            <h1 className="text-xl font-bold font-[Outfit] text-[var(--foreground)]">Avaliação Criada!</h1>
            <p className="text-xs text-[var(--muted-foreground)]">Compartilhe o código ou QR Code com os participantes</p>
          </div>
        </div>

        <div className="bg-[var(--card)] rounded-2xl shadow-sm border border-[var(--border)] p-6 text-center space-y-5">
          <div>
            <p className="text-sm text-[var(--muted-foreground)] mb-2">Código da Avaliação</p>
            <div className="bg-gradient-to-r from-[var(--primary)] to-blue-900 text-white font-mono font-bold text-3xl tracking-widest py-4 px-6 rounded-2xl inline-block">
              {created.code}
            </div>
          </div>

          <div className="border-t border-[var(--border)] pt-5">
            <EvaluationQrCode code={created.code} />
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm bg-[var(--background)] rounded-xl p-4 text-left">
            <div>
              <p className="text-[var(--muted-foreground)] text-xs">Projeto</p>
              <p className="font-semibold mt-0.5">{form.project}</p>
              <p className="text-xs">{form.program}</p>
            </div>
            <div>
              <p className="text-[var(--muted-foreground)] text-xs">Edição</p>
              <p className="font-semibold mt-0.5">{form.edition}</p>
            </div>
            <div>
              <p className="text-[var(--muted-foreground)] text-xs">Data</p>
              <p className="font-semibold mt-0.5">{new Date(form.date + 'T12:00:00').toLocaleDateString('pt-BR')}</p>
            </div>
            <div>
              <p className="text-[var(--muted-foreground)] text-xs">Instituição</p>
              <p className="font-semibold mt-0.5 text-xs leading-tight">{form.institution === '__custom__' ? form.customInstitution : form.institution}</p>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => navigator.clipboard?.writeText(created.code)}
              className="flex-1 border-2 border-[var(--primary)] text-[var(--primary)] font-semibold font-[Outfit] py-3 rounded-xl hover:bg-[var(--secondary)] transition-colors text-sm"
            >
              Copiar Código
            </button>
            <button
              onClick={() => { setCreated(null); setForm({ formType: 'traditional', program: '', project: '', edition: '', date: new Date().toISOString().slice(0, 10), institution: '', customInstitution: '' }); }}
              className="flex-1 bg-gradient-to-r from-[var(--primary)] to-blue-900 text-white font-semibold font-[Outfit] py-3 rounded-xl hover:opacity-90 transition-opacity text-sm"
            >
              Nova Avaliação
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-lg">
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="p-2 rounded-xl border border-[var(--border)] hover:bg-[var(--secondary)] transition-colors">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div>
          <h1 className="text-xl font-bold font-[Outfit] text-[var(--foreground)]">Nova Avaliação</h1>
          <p className="text-xs text-[var(--muted-foreground)]">Preencha os dados para gerar o código</p>
        </div>
      </div>

      <div className="bg-[var(--card)] rounded-2xl shadow-sm border border-[var(--border)] p-5 space-y-4">
        <fieldset disabled={busy}>
          <FormTypePicker value={form.formType} templates={templates} onDeleting={setDeleting} onSelect={selectForm}
            onOpen={page => { openedFromDraft.current = true; location.hash = formEditorRoute + page; }}
            onDelete={id => setTemplates(rows => rows.filter(t => t.id !== id))} />
          {templateError && <p role="alert" className="text-sm text-red-700">{templateError}</p>}
        </fieldset>
        {/* Programa */}
        <div>
          <label className="block text-sm font-semibold text-[var(--foreground)] mb-1.5">Programa *</label>
          <select
            value={form.program}
            onChange={e => setForm(f => ({ ...f, program: e.target.value, project: '' }))}
            className={`w-full border-2 rounded-xl px-4 py-3 text-sm focus:outline-none transition-colors bg-[var(--background)] text-[var(--foreground)]
              ${errors.program ? 'border-red-400' : 'border-[var(--border)] focus:border-[var(--primary)]'}`}
          >
            <option value="">Selecione o programa</option>
            {PROGRAMS.map(({ name: p }) => <option key={p} value={p}>{p}</option>)}
          </select>
          {errors.program && <p className="text-red-500 text-xs mt-1">{errors.program}</p>}
        </div>
        {/* Projeto */}
        <div>
          <label className="block text-sm font-semibold text-[var(--foreground)] mb-1.5">Projeto *</label>
          <select
            disabled={!form.program}
            value={form.project}
            onChange={e => setForm(f => ({ ...f, project: e.target.value }))}
            className={`w-full border-2 rounded-xl px-4 py-3 text-sm focus:outline-none transition-colors bg-[var(--background)] text-[var(--foreground)]
              ${errors.project ? 'border-red-400' : 'border-[var(--border)] focus:border-[var(--primary)]'}`}
          >
            <option value="">Selecione o projeto</option>
            {PROGRAMS.find(p => p.name === form.program)?.projects.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          {errors.project && <p className="text-red-500 text-xs mt-1">{errors.project}</p>}
        </div>

        {/* Edição */}
        <div>
          <label className="block text-sm font-semibold text-[var(--foreground)] mb-1.5">Edição *</label>
          <input
            type="text"
            value={form.edition}
            onChange={e => setForm(f => ({ ...f, edition: e.target.value }))}
            placeholder="ex: 1ª Edição 2025"
            className={`w-full border-2 rounded-xl px-4 py-3 text-sm focus:outline-none transition-colors bg-[var(--background)]
              ${errors.edition ? 'border-red-400' : 'border-[var(--border)] focus:border-[var(--primary)]'}`}
          />
          {errors.edition && <p className="text-red-500 text-xs mt-1">{errors.edition}</p>}
        </div>

        {/* Data */}
        <div>
          <label className="block text-sm font-semibold text-[var(--foreground)] mb-1.5">Data da Atividade *</label>
          <input
            type="date"
            value={form.date}
            onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
            className={`w-full border-2 rounded-xl px-4 py-3 text-sm focus:outline-none transition-colors bg-[var(--background)]
              ${errors.date ? 'border-red-400' : 'border-[var(--border)] focus:border-[var(--primary)]'}`}
          />
          {errors.date && <p className="text-red-500 text-xs mt-1">{errors.date}</p>}
        </div>

        {/* Instituição */}
        <div>
          <label className="block text-sm font-semibold text-[var(--foreground)] mb-1.5">Instituição *</label>
          <select
            value={form.institution}
            onChange={e => setForm(f => ({ ...f, institution: e.target.value }))}
            className={`w-full border-2 rounded-xl px-4 py-3 text-sm focus:outline-none transition-colors bg-[var(--background)] text-[var(--foreground)]
              ${errors.institution ? 'border-red-400' : 'border-[var(--border)] focus:border-[var(--primary)]'}`}
          >
            <option value="">Selecione a instituição</option>
            {institutions.map(i => <option key={i} value={i}>{i}</option>)}
            <option value="__custom__">Outra instituição...</option>
          </select>
          {listError && <p role="alert">{listError}</p>}
          {errors.institution && <p className="text-red-500 text-xs mt-1">{errors.institution}</p>}
        </div>

        {form.institution === '__custom__' && (
          <div>
            <label className="block text-sm font-semibold text-[var(--foreground)] mb-1.5">Nome da Instituição</label>
            <input
              type="text"
              value={form.customInstitution}
              onChange={e => setForm(f => ({ ...f, customInstitution: e.target.value }))}
              placeholder="Digite o nome da instituição"
              className="w-full border-2 border-[var(--border)] rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[var(--primary)] transition-colors bg-[var(--background)]"
            />
          </div>
        )}

        {errors.submit && <p role="alert">{errors.submit}</p>}
        <button
          disabled={busy || deleting} onClick={handleSubmit}
          className="w-full bg-gradient-to-r from-[var(--primary)] to-blue-900 text-white font-bold font-[Outfit] text-base py-4 rounded-2xl hover:opacity-90 active:scale-95 transition-all duration-150 shadow-md mt-2"
        >
          Gerar Código e QR Code →
        </button>
      </div>
    </div>
  );
}
