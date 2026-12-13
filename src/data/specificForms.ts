import pic from './pic2026.json';
import mostra from './mostraPolis.json';

interface Group {
  title: string;
  required?: boolean;
  options: string[];
  fields: { id: string; label: string; kind: string }[];
}
export const specificForms = {
  pic2026: { title: 'Avaliação PIC 2026', groups: pic as Group[] },
  mostraPolis: { title: 'Mostra Educação Política na Prática', groups: mostra as Group[] },
};
export type SpecificType = keyof typeof specificForms;
