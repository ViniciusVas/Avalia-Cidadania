import { matrixRowId, type FormDefinition } from '../../data/specificForms';
import responseTypes from '../../data/responseTypes.json';

interface Props {
  definition: FormDefinition;
  answers: Record<string, string>;
  onChange: (id: string, value: string) => void;
}

export function FormFields({ definition, answers, onChange }: Props) {
  return <div className="space-y-5">
    <header>
      <h2 className="text-2xl font-bold break-words">{definition.title || 'Formulário sem título'}</h2>
      {definition.description && <p className="mt-2 whitespace-pre-wrap break-words text-sm text-muted-foreground">{definition.description}</p>}
    </header>
    {definition.groups.map((group, index) => <section key={group.fields[0].id} className="space-y-5 rounded-2xl border border-border bg-white p-5">
      <h3 className="break-words text-lg font-semibold">{group.title || 'Seção ' + (index + 1)}</h3>
      {group.fields.map((q, i) => {
        const required = q.required ?? group.required;
        const label = (q.label || 'Pergunta ' + (i + 1)) + (required ? ' (obrigatória)' : '');
        const type = responseTypes[q.kind as keyof typeof responseTypes];
        const options = q.kind === 'choice' ? q.options ?? group.options : 'options' in type ? type.options : undefined;
        const value = answers[q.id] ?? '';
        if (q.kind === 'matrix') return <fieldset key={q.id} className="min-w-0">
          <legend className="break-words font-medium">{label}</legend>
          <p className="mt-1 text-sm text-muted-foreground">Marque uma alternativa por linha.</p>
          <div className="mt-2 max-w-full overflow-x-auto rounded-lg border border-border">
            <table className="w-full border-separate border-spacing-0 text-sm" aria-label={label}>
              <thead className="bg-secondary text-primary"><tr>
                <th scope="col" className="sticky left-0 bg-secondary p-2 text-left">Item</th>
                {q.options?.map((option, j) => <th scope="col" key={j} className="min-w-16 p-2 font-semibold break-words">{option}</th>)}
              </tr></thead>
              <tbody>{q.rows?.map((row, j) => {
                const key = matrixRowId(q, j);
                return <tr key={key}>
                  <th scope="row" className="sticky left-0 min-w-24 max-w-44 border-t border-border bg-white p-2 text-left font-medium [overflow-wrap:anywhere]">{row}</th>
                  {q.options?.map((option, col) => <td key={col} className="border-t border-border text-center">
                    <label className="flex min-h-11 cursor-pointer items-center justify-center p-2">
                      <input type="radio" name={key} required={required} aria-label={row + ' — ' + option}
                        checked={answers[key] === option} onChange={() => onChange(key, option)} />
                    </label>
                  </td>)}
                </tr>;
              })}</tbody>
            </table>
          </div>
        </fieldset>;
        if (q.kind === 'stars') return <fieldset key={q.id}>
          <legend className="break-words font-medium">{label}</legend>
          <div className="mt-2 inline-flex flex-col gap-1">
            <div className="flex gap-1">
              {responseTypes.stars.options.map(star => <label key={star} className="cursor-pointer">
                <input className="peer sr-only" type="radio" name={q.id} required={required} checked={value === star}
                  aria-label={star + (star === '1' ? ' estrela' : ' estrelas')} onChange={() => onChange(q.id, star)} />
                <span aria-hidden="true" className={'inline-grid size-9 place-items-center rounded text-3xl peer-focus-visible:ring-2 peer-focus-visible:ring-primary ' +
                  (Number(value) >= Number(star) ? 'text-amber-600' : 'text-muted-foreground')}>{Number(value) >= Number(star) ? '★' : '☆'}</span>
              </label>)}
            </div>
            {(q.lowLabel || q.highLabel) && <div className="flex max-w-64 justify-between gap-4 text-xs text-muted-foreground">
              <span className="min-w-0 flex-1 break-words">{q.lowLabel}</span><span className="min-w-0 flex-1 break-words text-right">{q.highLabel}</span>
            </div>}
          </div>
        </fieldset>;
        if (options) return <fieldset key={q.id}>
          <legend className="break-words font-medium">{label}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {options.map((option, index) => <label key={index} className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm has-checked:border-primary has-checked:bg-secondary">
              <input type="radio" required={required} name={q.id} checked={value === option} onChange={() => onChange(q.id, option)} />{option}
            </label>)}
          </div>
        </fieldset>;
        const props = { required, value, className: 'mt-1 block w-full rounded-lg border border-border p-2 font-normal' };
        return <label key={q.id} className="block break-words font-medium">{label}
          {q.kind === 'textarea'
            ? <textarea {...props} rows={3} maxLength={4000} onChange={e => onChange(q.id, e.target.value)} />
            : <input {...props} type={q.kind} maxLength={500} onChange={e => onChange(q.id, e.target.value)} />}
        </label>;
      })}
    </section>)}
  </div>;
}
