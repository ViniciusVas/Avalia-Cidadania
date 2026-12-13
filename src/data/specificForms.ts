import institutionalForms from './institutionalForms.json';

export interface FormQuestion {
  id: string;
  label: string;
  kind: string;
  required?: boolean;
  options?: string[];
  rows?: string[];
  rowIds?: string[];
  lowLabel?: string;
  highLabel?: string;
}
export function matrixRowId(question: FormQuestion, index: number) {
  return question.rowIds?.[index] ?? question.id + '.' + index;
}
export interface Group {
  title: string;
  required?: boolean;
  options: string[];
  fields: FormQuestion[];
}
export type SpecificType = keyof typeof institutionalForms;
export interface FormDefinition { title: string; description?: string; allowEmpty?: boolean; groups: Group[] }
export const specificForms: Record<SpecificType, FormDefinition> = institutionalForms;
export interface FormTemplate { id: string; version: number; definition: FormDefinition }
export function getSpecificForm(edition: import('./model').Evaluation) {
  if (edition.formType === 'traditional') return null;
  return edition.formDefinition ?? (edition.formType === 'custom' ? null : specificForms[edition.formType]);
}
