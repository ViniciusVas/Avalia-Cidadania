import mostraGroups from '../src/data/mostraPolis.json' with { type: 'json' };
import picGroups from '../src/data/pic2026.json' with { type: 'json' };
import { isDeepStrictEqual } from 'node:util';
import express from 'express';
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { fileURLToPath } from 'node:url';
import catalog from '../src/data/catalog.json' with { type: 'json' };

const formsByType = { pic2026: picGroups, mostraPolis: mostraGroups };
const db = new PrismaClient();
const app = express();
app.use(express.json({ limit: '48kb' }));
const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
function field(value, max = 200) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) fail(400, 'Campo obrigatório ou muito longo.');
  return value.trim();
}
async function editionByCode(code) {
  const edition = await db.edition.findUnique({ where: { code: code.trim().toUpperCase() } });
  if (!edition) fail(404, 'Código de avaliação não encontrado.');
  return edition;
}
const serialize = edition => ({ ...edition, date: edition.date.toISOString().slice(0, 10) });
app.get('/api/institutions', async (_req, res) => {
  const rows = await db.edition.findMany({
    distinct: ['institution'], select: { institution: true }, orderBy: { institution: 'asc' },
  });
  const names = new Map();
  for (const name of [...catalog.institutions, ...rows.map(row => row.institution)]) {
    const label = name.trim().replace(/\s+/g, ' ');
    const key = label.normalize('NFC').toLocaleLowerCase('pt-BR');
    if (!names.has(key)) names.set(key, label);
  }
  res.json([...names.values()].sort((a, b) => a.localeCompare(b, 'pt-BR')));
});
app.post('/api/editions', async (req, res) => {
  const { program, project, date, formType = 'traditional' } = req.body ?? {};
  if (!catalog.programs.find(item => item.name === program)?.projects.includes(project)) fail(400, 'Selecione um projeto do programa informado.');
  const day = new Date(date + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(day) || day.toISOString().slice(0,10) !== date) fail(400, 'Data inválida.');
  if (formType !== 'traditional' && !Object.hasOwn(formsByType, formType)) fail(400, 'Tipo de avaliação inválido.');
  const data = { formType, program, project, date: day, edition: field(req.body.edition), institution: field(req.body.institution) };
  const code = 'AC-' + randomUUID().toUpperCase();
  res.status(201).json(serialize(await db.edition.create({ data: { ...data, code } })));
});
app.get('/api/editions/:code', async (req, res) => res.json(serialize(await editionByCode(req.params.code))));
app.get('/api/editions/:code/responses', async (req, res) => {
  const edition = await editionByCode(req.params.code);
  if (edition.formType !== 'traditional') {
    return res.json(await db.picResponse.findMany({
      where: { editionId: edition.id }, select: { id: true, answers: true, createdAt: true },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    }));
  }
  res.json(await db.response.findMany({
    where: { editionId: edition.id },
    select: { id: true, createdAt: true, satisfaction: true, learning: true, enjoyed: true, improvement: true },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  }));
});
function validateForm(input, groups) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) fail(400, 'Respostas inválidas.');
  const answers = {};
  for (const group of groups) {
    for (const { id, kind } of group.fields) {
      if (!Object.hasOwn(input, id)) {
        if (group.required) fail(400, 'Preencha os itens obrigatórios.');
        continue;
      }
      const value = field(input[id], kind === 'textarea' ? 4000 : 500);
      if (kind === 'choice' && !group.options.includes(value)) fail(400, 'Alternativa inválida.');
      if (kind === 'date') {
        const day = new Date(value + 'T00:00:00Z');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || isNaN(day) || day.toISOString().slice(0,10) !== value) fail(400, 'Data inválida.');
      }
      answers[id] = value;
    }
  }
  if (!Object.keys(answers).length || Object.keys(answers).length !== Object.keys(input).length) fail(400, 'Confira as respostas do formulário.');
  return answers;
}
app.post('/api/editions/:code/responses', async (req, res) => {
  const edition = await editionByCode(req.params.code);
  const { id, satisfaction, learning, enjoyed, improvement = '' } = req.body ?? {};
  if (!/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(id)) fail(400, 'Identificador inválido.');
  let data;
  const specific = edition.formType !== 'traditional';
  if (specific) {
    data = { id, editionId: edition.id, answers: validateForm(req.body.answers, formsByType[edition.formType]) };
  } else {
    if (![satisfaction, learning].every(n => Number.isInteger(n) && n >= 1 && n <= 5) ||
      !catalog.enjoyed.includes(enjoyed) || typeof improvement !== 'string' || improvement.length > 4000) fail(400, 'Confira as notas e as respostas.');
    data = { id, editionId: edition.id, satisfaction, learning, enjoyed, improvement: improvement.trim() };
  }
  const model = specific ? db.picResponse : db.response;
  try { await model.create({ data }); }
  catch (err) {
    if (err.code !== 'P2002') throw err;
    const saved = await model.findUnique({ where: { id } });
    if (!saved || Object.keys(data).some(k => !isDeepStrictEqual(saved[k], data[k]))) fail(409, 'Resposta já registrada com outros dados.');
  }
  res.json({ id });
});
const mean = (rows, key) => rows.length ? +(rows.reduce((sum, row) => sum + row[key], 0) / rows.length).toFixed(2) : 0;
app.get('/api/dashboard', async (_req, res) => {
  const editions = await db.edition.findMany({ where: { formType: 'traditional' }, orderBy: [{ date: 'asc' }, { id: 'asc' }], include: { responses: { orderBy: { createdAt: 'asc' } } } });
  const all = editions.flatMap(e => e.responses);
  const evaluations = editions.map(({ responses, ...edition }) => {
    const counts = new Map();
    for (const r of responses) counts.set(r.enjoyed, (counts.get(r.enjoyed) ?? 0) + 1);
    return { ...serialize(edition), participantCount: responses.length, satisfaction: mean(responses, 'satisfaction'), learning: mean(responses, 'learning'),
      enjoyed: [...counts].sort((a,b) => b[1]-a[1])[0]?.[0] ?? 'Sem respostas', improvement: responses.map(r => r.improvement).filter(Boolean).join('\n') || 'Sem sugestões' };
  });
  const projects = [...new Set(editions.map(e => e.project))].map(name => {
    const rows = editions.filter(e => e.project === name).flatMap(e => e.responses);
    return { name, satisfacao: mean(rows, 'satisfaction'), aprendizagem: mean(rows, 'learning') };
  });
  const months = [...new Set(evaluations.map(e => e.date.slice(0,7)))].map(mes => {
    const group = editions.filter(e => e.date.toISOString().startsWith(mes));
    return { mes, avaliacoes: group.length, satisfacao: mean(group.flatMap(e => e.responses), 'satisfaction') };
  });
  const forms = await db.edition.findMany({ where: { formType: { not: 'traditional' } }, include: { _count: { select: { picResponses: true } } } });
  const specificEvaluations = forms.map(({ _count, ...edition }) => ({ ...serialize(edition), participantCount: _count.picResponses }));
  res.json({ specificEvaluations, evaluations, projects, months, scores: [1,2,3,4,5].map(nota => ({ nota: String(nota), count: all.filter(r => r.satisfaction === nota).length })),
    satisfaction: mean(all, 'satisfaction'), learning: mean(all, 'learning'), participants: all.length });
});
app.use('/api', (_req, res) => res.status(404).json({ error: 'Rota desconhecida.' }));
app.use(express.static(fileURLToPath(new URL('../dist/', import.meta.url))));
app.use((err, _req, res, _next) => {
  if (!err.status) console.error(err);
  res.status(err.status || 500).json({ error: err.status ? err.message : 'Falha ao acessar o banco de dados.' });
});
async function connectDatabase() {
  try {
    await db.$connect();
  } catch (err) {
    if (err.errorCode !== 'P1001' || process.platform !== 'win32') throw err;
    const address = new URL(process.env.DATABASE_URL);
    if (address.hostname !== '127.0.0.1' || address.port !== '55432' || address.pathname !== '/avalia') throw err;
    const { join } = await import('node:path');
    const { existsSync } = await import('node:fs');
    const { spawnSync } = await import('node:child_process');
    const base = join(process.env.LOCALAPPDATA, 'AvaliaCidadania');
    const data = join(base, 'postgres-data');
    const control = join(process.env.ProgramFiles, 'PostgreSQL', '18', 'bin', 'pg_ctl.exe');
    if (!existsSync(control) || !existsSync(join(data, 'PG_VERSION'))) throw err;
    console.log('Iniciando o PostgreSQL local...');
    const result = spawnSync(control, ['-D', data, '-l', join(base, 'postgres.log'), '-w', 'start'], {
      windowsHide: true, stdio: 'ignore',
    });
    try {
      await db.$connect();
    } catch (retryError) {
      if (result.status !== 0) console.error('Confira o log do PostgreSQL em', join(base, 'postgres.log'));
      throw retryError;
    }
  }
}
try {
  await connectDatabase();
} catch (err) {
  console.error('Falha na conexão com o banco:', err.errorCode || err.name);
  process.exit(1);
}
const port = process.env.API_PORT || 3001;
const url = `http://localhost:${port}`;
app.listen(port)
  .once('listening', () => console.log(`Avalia Cidadania disponível em ${url}`))
  .on('error', async err => {
    await db.$disconnect();
    if (err.code === 'EADDRINUSE') {
      try {
        const response = await fetch(`http://127.0.0.1:${port}/api/dashboard`, { signal: AbortSignal.timeout(4000) });
        const data = await response.json();
        if (response.ok && Array.isArray(data.evaluations) && Array.isArray(data.specificEvaluations)) {
          console.log(`Avalia Cidadania já está rodando. Abra ${url}`);
          return;
        }
      } catch { /* A porta ocupada pode pertencer a outro serviço. */ }
      console.error(`Porta ${port} ocupada. Não foi possível confirmar o funcionamento do Avalia Cidadania.`);
    } else {
      console.error(err.message);
    }
    process.exitCode = 1;
  });
