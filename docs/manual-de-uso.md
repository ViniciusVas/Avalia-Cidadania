# Manual de uso do Avalia Cidadania

[Início da documentação](../README.md) · [Instalação e rede local](../backend/README.md)

## Preparar uma atividade

1. Abra **Painel Admin → Nova Avaliação**.
2. Em **Tipo de avaliação**, escolha o formulário adequado na tabela abaixo.
3. Escolha o programa e um de seus projetos. Informe a edição, a data e a instituição. Se a instituição ainda não aparecer na lista, escolha **Outra instituição...** e digite o nome. Ela passa a aparecer em cadastros posteriores.
4. Clique em **Gerar Código e QR Code**. A tela exibe um código de seis caracteres, o QR Code e o link. Cadastre uma edição diferente quando precisar separar os resultados de duas turmas.

| Tipo | Conteúdo |
| --- | --- |
| Tradicional | Satisfação e aprendizagem de 1 a 5, atividade mais apreciada e sugestão de melhoria |
| Institucional | Infância Cidadã — Avaliação PIC 2026, Conhecendo o Parlamento — Avaliação 2026 e três formulários do Pólis para Mostra Educação Política na Prática, Semana Legislativa pela Primeira Infância (manhã) e Semana Legislativa pela Mulher |
| Personalizado | Perguntas, seções, alternativas e obrigatoriedade definidas pelo mediador e salvas para reutilização |

### Criar e manter um formulário personalizado

Em **Nova Avaliação → Novo formulário**, informe o título e, se desejar, uma descrição. Dê um título a cada seção e adicione as perguntas. Use as setas para ajustar a ordem. A obrigatoriedade é definida por pergunta.

| Tipo de resposta | O que o participante preenche |
| --- | --- |
| Texto curto | Uma resposta de até 500 caracteres |
| Texto longo | Um comentário de até 4.000 caracteres |
| Data | Uma data de calendário |
| Escolha única | Uma alternativa entre 2 e 30 opções distintas |
| Sim ou não | Uma das duas opções |
| Nota de 1 a 5 | Um valor da escala |
| Avaliação por estrelas | De 1 a 5 estrelas, com legendas opcionais nas extremidades |
| Matriz de escolha única | Uma alternativa por linha. Aceita de 1 a 40 linhas e de 2 a 30 alternativas. Em matriz obrigatória, todas as linhas exigem resposta |

Cada formulário admite até 40 perguntas no total. Use **Pré-visualizar** para experimentar o preenchimento. As respostas de demonstração ficam no editor. Clique em **Voltar à edição → Salvar formulário** para disponibilizá-lo em Nova Avaliação.

Para alterar um modelo, selecione-o em **Tipo de avaliação** e clique em **Editar**. Para retirá-lo da lista, clique em **Excluir → Confirmar exclusão**. Cada edição guarda uma cópia das perguntas vigentes no cadastro. Mesmo depois da alteração ou exclusão do modelo, as edições anteriores continuam exibindo as perguntas correspondentes às suas respostas.

## Compartilhar e responder

- **Link ou câmera nativa do celular.** Envie o link de participação ou aponte a câmera nativa para o QR Code. O endereço contém o código e abre a confirmação da atividade.
- **Código digitado.** Na página inicial, toque em **Sou Participante**, informe o código recebido e toque em **Entrar**.
- **Leitor dentro do sistema.** Toque em **Sou Participante → Ler QR Code**. Para vídeo ao vivo no Wi-Fi, abra a aplicação em HTTPS confiável e permita a câmera. O leitor também aceita foto e imagem da galeria.
- **Preenchimento.** Confira a atividade, toque em **Confirmar e Responder**, preencha os campos obrigatórios e envie. Aguarde a confirmação antes de fechar a página. Durante o preenchimento, as respostas ficam na memória do navegador.

Em rede local, o celular precisa alcançar o endereço do servidor. O QR Code usa o protocolo e a porta do painel. Quando o painel é aberto em `localhost`, o sistema procura o IP da rede e, se encontrar mais de um, permite escolher o endereço. Para recuperar o QR Code, abra a edição em **Painel Admin → Avaliações**.

## Consultar e interpretar os resultados

Em **Avaliações**, pesquise pelo código, projeto ou instituição. Aplique os filtros de projeto e instituição e selecione uma linha ou um cartão para abrir **Detalhes da Avaliação**. A tela reúne os dados da atividade, o QR Code, o resumo e as respostas individuais. Expanda uma resposta para ler o preenchimento daquele participante.

**Dashboard.** Os totais de edições, projetos e participantes, as médias de satisfação e aprendizagem e os gráficos consideram o formulário tradicional. Cada envio tem o mesmo peso nas médias. A distribuição de notas conta as respostas de satisfação e a série mensal usa a data da edição. A quantidade de participantes indica envios gravados. Para acompanhar um formulário institucional ou personalizado, consulte sua edição na lista de avaliações.

**Relatório de IA.** O navegador monta um parágrafo com as respostas da edição aberta. No tradicional, calcula médias e a frequência das atividades mais citadas. Nos demais formulários, resume perguntas respondidas, inclusive linhas de matriz, notas e estrelas. Uma pergunta opcional respondida por três pessoas tem três respostas como base de cálculo, mesmo que a edição tenha mais participantes.

Quando há comentários elegíveis, o sistema pode citar um trecho representativo. Ele usa a frequência das palavras (TF-IDF) para selecionar o comentário mais próximo do conjunto. A citação expressa a opinião de quem escreveu. O relatório é recalculado ao reabrir os detalhes, usa processamento local e dispensa chave de API. Edições sem envios exibem uma mensagem de espera.
