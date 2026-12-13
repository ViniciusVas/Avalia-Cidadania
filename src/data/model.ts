import catalog from './catalog.json';
export const { programs: PROGRAMS, institutions: INSTITUTIONS, enjoyed: ENJOYED_OPTIONS } = catalog;
export type Project = string;
export interface Evaluation {
  id: string;
  code: string;
  formType: 'traditional' | import('./specificForms').SpecificType;
  program: string | null;
  project: Project;
  edition: string;
  date: string;
  institution: string;
  satisfaction: number;
  learning: number;
  enjoyed: string;
  improvement: string;
  participantCount: number;
}

