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

## Leitura de QR Code pela câmera no Wi-Fi

O leitor usa a câmera traseira quando o navegador tem permissão e confia no HTTPS da aplicação. No Windows, execute o comando abaixo na pasta `backend` com PowerShell 7.4 ou superior, substituindo o IP pelo IPv4 do computador na rede dos participantes.

```powershell
./configurar-https.ps1 -Endereco 192.168.1.10
```

O comando configura o `.env` e mostra o endereço HTTPS, o caminho do certificado público `Avalia-Cidadania-CA.cer`, sua impressão digital SHA-256 e a validade. A chave privada do servidor fica no perfil local do usuário que executou o comando. A chave da autoridade certificadora é descartada após a emissão.

Gere o frontend com `pnpm run build` na raiz e reinicie o backend com `npm start` na pasta `backend`. A porta HTTPS padrão é 3443, configurável com `-Porta`. O servidor precisa estar acessível nessa porta a partir do Wi-Fi dos participantes. Na criação e nos detalhes da avaliação, o QR Code contém o link direto para participar. Ele usa o protocolo e a porta do painel. Quando o painel está em `localhost`, o link usa o IP da rede.

Entregue o arquivo **Avalia-Cidadania-CA.cer** aos participantes por um canal de confiança. Cada aparelho precisa confiar nele uma vez.

- **Android** — Nas configurações, procure **Instalar um certificado**, selecione **Certificado de CA** e escolha o arquivo. Os nomes dos menus variam conforme o fabricante. [Ajuda do Android](https://support.google.com/pixelphone/answer/2844832?hl=pt-BR)
- **iPhone** — Abra e instale o perfil do certificado. Em **Ajustes → Geral → Sobre → Certificados Confiáveis**, ative a confiança total para **Avalia Cidadania CA Local**. [Instruções da Apple](https://support.apple.com/pt-br/102390)

No celular conectado ao mesmo Wi-Fi, abra o endereço HTTPS exibido, toque em **Sou Participante → Ler QR Code**, autorize a câmera e enquadre o código. O leitor abre a avaliação automaticamente.

Se o IP do servidor mudar ou o certificado estiver perto de vencer, execute o comando com o IP atual e `-Renovar`, reinicie o backend e distribua o novo certificado público. Para usar uma autoridade já confiável nos aparelhos, configure diretamente as três variáveis `LAN_HTTPS_*` em `.env` com o endereço e o certificado correspondentes.
