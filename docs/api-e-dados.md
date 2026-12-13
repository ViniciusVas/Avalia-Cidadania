# Referência da API e do banco

[Início](../README.md) · [Operação do servidor](../backend/README.md)

A API Express aceita corpos JSON de até 1 MB. Envie `Content-Type: application/json`. As respostas JSON e o HTML usam UTF-8. Datas de edição seguem `AAAA-MM-DD`. Os exemplos abaixo usam valores fictícios. Use o código e os IDs devolvidos pelo seu servidor.

## Rotas

| Método e caminho | Entrada | Resultado |
| --- | --- | --- |
| GET `/api/institutions` | Sem parâmetros | Lista ordenada de instituições do catálogo e de edições anteriores, com nomes equivalentes unificados |
| GET `/api/participant-hosts` | Requisição local | Lista de IPv4 privados do servidor quando a conexão vem do loopback. Para as demais origens de conexão, devolve lista vazia |
| GET `/api/form-templates` | Sem parâmetros | Modelos personalizados com `id`, `version` e `definition` |
| POST `/api/form-templates` | Definição do formulário | Modelo criado, HTTP 201 |
| PUT `/api/form-templates/:id` | `{ "version": 1, "definition": { … } }` | Modelo atualizado com versão incrementada |
| DELETE `/api/form-templates/:id` | `{ "version": 1 }` | `{ "deleted": true }` |
| POST `/api/editions` | Programa, projeto, edição, instituição, data e tipo | Edição criada com `id` e `code`, HTTP 201 |
| GET `/api/editions/:code` | Código de participação | Dados da edição e definição aplicável. A consulta aceita letras minúsculas |
| GET `/api/editions/:code/responses` | Código de participação | Respostas individuais da edição, das mais recentes para as mais antigas |
| POST `/api/editions/:code/responses` | UUID v4 e respostas conforme o tipo | `{ "id": "…" }` com HTTP 200 |
| GET `/api/dashboard` | Sem parâmetros | Edições, contagens e indicadores |

### Criar um formulário e usá-lo em uma edição

Envie a definição abaixo a `POST /api/form-templates`.

```json
{
  "title": "Avaliação da oficina",
  "description": "Conte como foi a atividade.",
  "groups": [{
    "title": "Experiência",
    "fields": [
      { "id": "q-nota", "label": "Como você avalia a oficina?", "kind": "stars", "required": true },
      { "id": "q-melhoria", "label": "O que podemos melhorar?", "kind": "textarea", "required": false }
    ]
  }]
}
```

Cada pergunta personalizada tem um ID único iniciado por `q-`, seguido de até 64 letras ASCII, dígitos ou hífens. Os tipos são `text`, `textarea`, `date`, `choice`, `yesno`, `rating`, `stars` e `matrix`. Escolhas e matrizes recebem `options`. Matrizes recebem também `rows`. Estrelas aceitam `lowLabel` e `highLabel`. O servidor valida até 40 perguntas no total, o título de até 200 caracteres, a descrição de até 2.000 e o enunciado de até 500.

Em seguida, envie a `POST /api/editions` um programa e um projeto que formem um par válido no catálogo. Substitua `templateId` e `templateVersion` pelos valores recebidos.

```json
{
  "program": "Conhecendo o Parlamento",
  "project": "Projeto Infância Cidadã",
  "edition": "Oficina da manhã",
  "institution": "Escola de exemplo",
  "date": "2026-12-10",
  "formType": "custom",
  "templateId": "ID-DEVOLVIDO-PELA-API",
  "templateVersion": 1
}
```

Para o tradicional, use `formType: "traditional"` ou omita a propriedade. Para um institucional, use `pic2026`, `mostraPolis`, `conhecendoParlamento`, `polisPrimeiraInfancia` ou `polisMulher`. Somente `custom` requer o ID e a versão do modelo. Edições novas recebem um código aleatório de seis caracteres. A consulta também aceita códigos antigos já cadastrados.

### Enviar uma resposta

Use o `code` retornado na criação em `POST /api/editions/:code/responses`. Para o formulário personalizado acima, envie um objeto como este.

```json
{
  "id": "cc946dd7-4b9e-44ab-aa75-cc986e39c5d6",
  "answers": { "q-nota": "5", "q-melhoria": "Ter mais tempo para o debate." }
}
```

Todas as respostas em `answers` são strings. Omita a chave de um campo opcional em branco. Para matrizes, use uma chave por linha. Se houver `rowIds` na definição, use o ID explícito. Caso contrário, use o ID da pergunta seguido de ponto e do índice da linha a partir de zero, como `q-visita.0`. Envie o texto exato da alternativa. Formulários com `allowEmpty` admitem envio sem conteúdo quando nenhuma pergunta obrigatória o impede. Nos demais, ao menos uma pergunta deve ser respondida.

No tradicional, o corpo tem outra estrutura. As duas notas são inteiros de 1 a 5, `enjoyed` deve pertencer ao catálogo e `improvement` é opcional, com até 4.000 caracteres.

```json
{
  "id": "2f536442-b1e6-4e3a-b627-1ee3647a9481",
  "satisfaction": 5,
  "learning": 4,
  "enjoyed": "Debate sobre cidadania",
  "improvement": "Reservar tempo para perguntas."
}
```

Gere um UUID v4 por envio. Ao repetir uma tentativa após falha de conexão, reutilize o mesmo UUID e conteúdo. O servidor confirma a resposta já gravada. Na mesma tabela de respostas, reutilizar o UUID com dados diferentes gera conflito.

### Interpretar o dashboard

`evaluations` contém edições tradicionais com `participantCount`, médias e síntese qualitativa. `specificEvaluations` contém as demais edições e seus totais de respostas. `participants`, `satisfaction` e `learning` agregam respostas tradicionais. `projects` agrupa médias por projeto, `months` agrupa edições e satisfação pelo mês da atividade e `scores` conta as ocorrências de cada nota de satisfação. O frontend reúne as duas listas de edições na tela **Avaliações**.

## Persistência

| Tabela do PostgreSQL | Dados e relações |
| --- | --- |
| `FormTemplate` | ID, versão e definição JSON do modelo reutilizável. Uma atualização exige a versão atual |
| `Edition` | Código único, projeto, programa, edição, data, instituição, tipo e cópia JSON da definição quando aplicável |
| `Response` | Uma resposta tradicional por UUID, com referência a `Edition.id`, duas notas, alternativa, sugestão e data de criação |
| `PicResponse` | Uma resposta institucional ou personalizada por UUID, com referência a `Edition.id`, objeto JSON de respostas e data de criação |

As duas tabelas de respostas têm índice por edição. Alterar ou apagar um modelo afeta sua disponibilidade para novos cadastros. O histórico usa a definição salva na edição. Para instituições com edições institucionais antigas sem essa cópia, a aplicação consulta o catálogo pelo tipo. O QR Code deriva do endereço e do código da edição. O relatório de IA deriva das respostas carregadas ao abrir os detalhes.

## Erros que o cliente deve tratar

Os erros tratados pela aplicação têm o formato `{ "error": "mensagem" }`. `400` indica entrada inválida, campo obrigatório ausente, alternativa desconhecida ou combinação incorreta de programa e projeto. `404` indica código ou rota desconhecida. Em `409`, confira se o modelo foi alterado ou excluído, ou se o UUID da resposta já foi gravado com outros dados. `413` pode indicar que o corpo excedeu o limite do parser. `500` indica falha de processamento ou de acesso ao banco. `503` pode ocorrer se a geração do código de edição esgotar as tentativas.

O contrato executado está em [server.js](../backend/server.js). A estrutura das tabelas está no [esquema Prisma](../backend/prisma/schema.prisma) e as alterações de estrutura e dados estão nas [migrações](../backend/prisma/migrations).
