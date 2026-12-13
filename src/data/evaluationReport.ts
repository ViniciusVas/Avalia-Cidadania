import type { Evaluation } from './model';
import { getSpecificForm, matrixRowId } from './specificForms';

export type ParticipantResponse = Pick<Evaluation, 'id' | 'satisfaction' | 'learning' | 'enjoyed' | 'improvement'> & {
  createdAt: string;
  answers?: Record<string, string>;
};

const decimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
const stopWords = new Set('ainda algo aos apenas aquela aquele aqui assim ate bem cada com como da das de dela dele depois dessa desse dias do dos durante ela elas ele eles em entre era essa essas esse esses esta estava este eu foi foram gente ha isso isto ja la mais mas me mesmo meu minha muito na nas nem no nos num numa o os ou para pela pelas pelo pelos por porque pra que se sem ser seu sim sua tambem tem ter tinha tudo um uma uns umas'.split(' '));

function excerpt(text: string, limit: number) {
  const clean = text.trim().replace(/\s+/g, ' ');
  if (clean.length <= limit) return clean;
  const part = clean.slice(0, limit - 1);
  const space = part.lastIndexOf(' ');
  return (space > limit / 2 ? part.slice(0, space) : part) + '…';
}

// Select the original comment closest to the TF-IDF centroid using cosine similarity.
type Comment = { text: string; question?: string };

function representativeComment(comments: Comment[]) {
  if (comments.length < 2) return comments[0];
  const frequency = new Map<string, number>();
  const documents = comments.map(comment => {
    const words = comment.text.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/\p{M}/gu, '').match(/[a-z]+/g) ?? [];
    const terms = new Map<string, number>();
    for (const word of words) {
      if (word.length > 2 && !stopWords.has(word)) terms.set(word, (terms.get(word) ?? 0) + 1);
    }
    for (const word of terms.keys()) frequency.set(word, (frequency.get(word) ?? 0) + 1);
    return terms;
  });
  const centroid = new Map<string, number>();
  for (const terms of documents) {
    let lengthSquared = 0;
    for (const [word, count] of terms) {
      const idf = 1 + Math.log((1 + documents.length) / (1 + frequency.get(word)!));
      const weight = (1 + Math.log(count)) * idf;
      terms.set(word, weight);
      lengthSquared += weight * weight;
    }
    for (const [word, weight] of terms) {
      const normalized = weight / Math.sqrt(lengthSquared);
      terms.set(word, normalized);
      centroid.set(word, (centroid.get(word) ?? 0) + normalized);
    }
  }
  let best = 0;
  let bestScore = -1;
  documents.forEach((terms, index) => {
    let score = 0;
    for (const [word, weight] of terms) score += weight * centroid.get(word)!;
    if (score > bestScore) { bestScore = score; best = index; }
  });
  return comments[best];
}

function distribution(label: string, values: string[]) {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  const ordered = [...counts].sort((a, b) => b[1] - a[1]);
  const [top, count] = ordered[0];
  const question = 'Em “' + excerpt(label, 72) + '”, ';
  if (ordered[1]?.[1] === count) return question + 'houve empate entre as alternativas mais escolhidas.';
  return question + count + ' de ' + values.length + (values.length === 1 ? ' resposta indicou' : ' respostas indicaram') + ' “' + excerpt(top, 48) + '”.';
}

export function evaluationReport(evaluation: Evaluation, rows: ParticipantResponse[]): string {
  if (!rows.length) return 'O relatório ficará disponível quando a avaliação receber a primeira resposta.';
  const count = rows.length;
  const total = count + (count === 1 ? ' resposta' : ' respostas');
  const sentences: string[] = [];
  const comments: Comment[] = [];
  if (evaluation.formType === 'traditional') {
    const mean = (key: 'satisfaction' | 'learning') => decimal.format(rows.reduce((sum, row) => sum + row[key], 0) / count);
    sentences.push('Com ' + total + ', a média de satisfação foi ' + mean('satisfaction') + ' de 5 e a de aprendizagem foi ' + mean('learning') + ' de 5.');
    sentences.push(distribution('Parte mais apreciada', rows.map(row => row.enjoyed)));
    for (const row of rows) if (row.improvement?.trim()) comments.push({ text: row.improvement.trim() });
  } else {
    const definition = getSpecificForm(evaluation);
    const highlights: { question: string; text: string; answered: number }[] = [];
    let hasOtherAnswers = false;
    for (const group of definition?.groups ?? []) {
      for (const field of group.fields) {
        const items = field.kind === 'matrix'
          ? (field.rows ?? []).map((label, index) => ({ label, id: matrixRowId(field, index) }))
          : [field];
        for (const item of items) {
          const values = rows.map(row => row.answers?.[item.id]?.trim()).filter((v): v is string => !!v);
          if (!values.length) continue;
          if (field.kind === 'textarea' || field.kind === 'text') {
            const profileField = /\b(nome|cpf|telefone|celular|contato|e-?mail|idade|endereço|matrícula|unidade escolar|região administrativa|função do responsável|série\/ano)\b/iu.test(field.label);
            if (profileField) hasOtherAnswers = true;
            else for (const value of values) comments.push({ text: value, question: item.label });
          } else if (field.kind === 'date') {
            hasOtherAnswers = true;
          } else {
            const text = ['rating', 'stars'].includes(field.kind)
              ? 'A média em “' + excerpt(item.label, 72) + '” foi ' + decimal.format(values.reduce((sum, v) => sum + Number(v), 0) / values.length) + ' de 5 (' + values.length + (values.length === 1 ? ' nota).' : ' notas).')
              : distribution(item.label, values);
            highlights.push({ question: field.id, text, answered: values.length });
          }
        }
      }
    }
    sentences.push('A avaliação recebeu ' + total + '.');
    highlights.sort((a, b) => b.answered - a.answered);
    if (highlights.length) {
      sentences.push(highlights[0].text);
      if (!comments.length && highlights.length > 1) {
        const second = highlights.find(h => h.question !== highlights[0].question) ?? highlights[1];
        sentences.push(second.text);
      }
    } else if (!comments.length) {
      sentences.push(hasOtherAnswers ? 'Foram preenchidos apenas campos descritivos do formulário.' : 'As perguntas ficaram em branco.');
    }
  }
  const comment = representativeComment(comments);
  if (comment) {
    const context = comment.question ? 'Sobre “' + excerpt(comment.question, 64) + '”, um participante' : 'Um participante';
    sentences.push(context + ' escreveu “' + excerpt(comment.text, 120) + '”.');
  }
  return sentences.join(' ');
}
