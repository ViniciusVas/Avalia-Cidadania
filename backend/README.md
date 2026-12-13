# Avalia Cidadania

Requer Node.js 22.9+ e PostgreSQL. Execute os comandos abaixo na pasta backend. Use um banco vazio dedicado à aplicação e uma conta com permissão para criar tabelas.

1. Copie `.env.example` para `.env` e ajuste `DATABASE_URL` com o usuário, senha, host, porta e nome do seu banco.
2. Execute `npm ci`, `npm run generate` e `npm run migrate`.
3. Execute `npm start`. A porta padrão da API é 3001, configurável por `API_PORT`.

Durante o desenvolvimento, o Vite encaminha /api para localhost na porta 3001. Para outro destino, defina API_TARGET no ambiente do Vite. Para servir a aplicação pelo próprio Express, execute `pnpm install --frozen-lockfile` e `pnpm run build` na raiz e abra http://localhost:3001.

Comece em **Painel Admin → Nova Avaliação**. Compartilhe o código ou QR Code com os participantes. Ao abrir o dashboard, os indicadores são calculados a partir das respostas gravadas. A série mensal agrupa pela data da edição. Cada resposta tem o mesmo peso nas médias.

| Método | Caminho | Finalidade |
| --- | --- | --- |
| POST | /api/editions | Cadastra projeto, edição, instituição e data |
| GET | /api/editions/:code | Consulta uma atividade pelo código |
| POST | /api/editions/:code/responses | Grava uma resposta individual. Repetir o mesmo UUID e conteúdo mantém uma única resposta |
| GET | /api/dashboard | Consulta edições e indicadores consolidados |

As rotas de participante e de gestão são públicas.
