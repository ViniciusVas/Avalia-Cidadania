# Instalação e operação do Avalia Cidadania

[Início](../README.md) · [Manual de uso](../docs/manual-de-uso.md) · [API e dados](../docs/api-e-dados.md)

## Primeira instalação

Use Node.js 22.12 ou superior da série 22, npm, pnpm 10.34.3 e um PostgreSQL em execução. Crie um banco dedicado e um usuário com permissão para aplicar as migrações. A instalação do frontend usa o lockfile do pnpm na raiz. O backend usa o lockfile do npm em `backend/`.

Na raiz do repositório, para uma instalação nova em PowerShell, crie a configuração local.

```powershell
Copy-Item -LiteralPath backend/.env.example -Destination backend/.env
```

Preencha `DATABASE_URL` em `backend/.env` com a conexão desse banco. Em instalações existentes, use o arquivo já configurado. Depois execute, ainda na raiz:

```powershell
pnpm install --frozen-lockfile
npm --prefix backend ci
npm --prefix backend run generate
npm --prefix backend run migrate
pnpm run build
npm start
```

Mantenha o processo do servidor em execução e abra [a página inicial](http://localhost:3001). Para verificar a conexão ao banco, consulte [a lista de instituições](http://localhost:3001/api/institutions). Uma instalação nova já oferece o catálogo institucional. As edições e os modelos personalizados passam a existir conforme o operador os cadastra.

## Desenvolvimento e configuração

Com a API em execução, use `pnpm run dev` em outro terminal na raiz para iniciar o frontend com recarga automática. No ambiente Figma Make, use o servidor de desenvolvimento já iniciado. O Vite encaminha `/api` ao backend. A porta de desenvolvimento 8443 usa HTTP por padrão. Para testar a aplicação compilada junto da API, use o Express na porta 3001.

| Variável | Onde é lida | Finalidade |
| --- | --- | --- |
| `DATABASE_URL` | Backend e Prisma | Conexão com PostgreSQL |
| `API_PORT` | Backend | Porta HTTP, padrão 3001 |
| `LAN_HTTPS_ORIGIN` | Backend | Origem HTTPS da rede local, incluindo a porta quando necessária |
| `LAN_HTTPS_CERT`, `LAN_HTTPS_KEY` | Backend | Caminhos para o certificado e a chave PEM do servidor |
| `API_TARGET` | Processo do Vite | Destino do proxy, padrão `http://127.0.0.1:3001` |
| `PORT`, `FIGMA_DEV_SERVER_HOST` | Processo do Vite | Porta e interface do frontend, padrões 8443 e `0.0.0.0` |
| `FIGMA_PUBLIC_URL` | Build do Vite | Base dos arquivos estáticos no ambiente Figma |

O backend carrega `backend/.env` quando iniciado pelos scripts do projeto. As variáveis do Vite acima são lidas do ambiente do processo. Guarde a conexão real e as chaves privadas fora do controle de versão.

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

## Atualizar e verificar uma instalação

1. Faça uma cópia do banco antes de aplicar novas migrações. Preserve a configuração local e os certificados usados pela instalação.
2. Na raiz da nova versão, execute `pnpm install --frozen-lockfile`, `npm --prefix backend ci` e `npm --prefix backend run generate`.
3. Execute `npm --prefix backend run migrate`, `pnpm exec tsc --noEmit` e `pnpm run build`. O comando de migração aplica os arquivos pendentes em ordem. O build atualiza a pasta `dist/`.
4. Reinicie o processo do backend. Abra a página inicial e consulte `/api/institutions`. Confira no painel uma edição conhecida, os detalhes e o QR Code. Para testar um envio completo, use uma edição de teste em um banco de homologação.

### Cópia e restauração do PostgreSQL

O sistema grava edições, modelos e respostas no banco indicado por `DATABASE_URL`. Para uma cópia lógica, use os utilitários do PostgreSQL com host, porta, usuário e nome de banco correspondentes à instalação. O exemplo solicita a senha pelo terminal. Use um nome de arquivo novo e um diretório protegido.

```powershell
pg_dump -h localhost -p 5432 -U usuario -W -Fc -f avalia-copia.dump avalia
pg_restore --list avalia-copia.dump
```

Para verificar a recuperação, crie um banco vazio com outro nome e restaure a cópia nele. Confira as tabelas e as contagens antes de usar a restauração. O exemplo pressupõe que o usuário tenha permissão para criar o banco; também é possível pedir sua criação ao administrador.

```powershell
createdb -h localhost -p 5432 -U usuario -W avalia_restauracao
pg_restore -h localhost -p 5432 -U usuario -W --exit-on-error --no-owner --no-acl -d avalia_restauracao avalia-copia.dump
```

## Diagnóstico

| Sintoma | O que conferir |
| --- | --- |
| A API funciona e a página inicial retorna 404 | Execute o build na raiz e confira se existe `dist/index.html`. O Express serve essa pasta |
| A interface abre, mas a lista de instituições falha | Consulte `/api/institutions` diretamente na API. Confira PostgreSQL, `DATABASE_URL`, migrações e, em desenvolvimento, o destino do proxy |
| A porta 3001 está ocupada | Confira o processo que está escutando. O backend reconhece outra instância do Avalia Cidadania pela resposta do dashboard. Para outra porta, ajuste também `API_TARGET` no Vite |
| O celular não abre o QR Code | Verifique o IP, a porta e a rede do celular. Se houver várias interfaces no painel local, selecione a que alcança a rede dos participantes. Confira o acesso de entrada no firewall |
| O link abre, mas a câmera ao vivo não inicia | Confira a permissão do navegador, o endereço HTTPS e a confiança no certificado. A câmera nativa também pode abrir o link diretamente |
| Ao editar, aparece “O modelo mudou ou foi excluído” | Atualize a página, abra a versão vigente do modelo e reaplique a alteração desejada |
| Uma edição aparece na lista, mas não altera os indicadores gerais | Confira o tipo de formulário e consulte os detalhes da edição. O dashboard agrega os envios tradicionais |
| Acentos aparecem quebrados | Confira o arquivo de origem, a resposta JSON em UTF-8 e a migração `0007_catalog_utf8` para os valores antigos do catálogo |
