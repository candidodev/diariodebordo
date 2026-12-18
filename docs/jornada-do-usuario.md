# Jornada do usuário

![Mapa da jornada, do primeiro acesso à feira](imagens/mapa-da-jornada.png)

## De onde isto vem

- **Passos e papéis:** dos requisitos da [issue #1](https://github.com/candidodev/diariodebordo/issues/1). Cada passo cita o código (RF, RN ou RNF).
- **O que um diário precisa ter:** das regras da [FEBRACE](https://febrace.org.br/participe/planeje-seu-projeto/requisitos/) e da [MOSTRATEC](https://mostratec.liberato.com.br/wp-content/uploads/2026/05/REGRAS-DE-PESQUISA-MOSTRATEC_2026.pdf) (item 10.3), lidas em 18/12/2026.
- **O que pode dar errado em cada passo:** hipótese de projeto. Ninguém foi entrevistado ainda. No fim deste documento há um roteiro para conferir com pessoas reais.

## Quem participa

| Papel | O que quer | Onde usa |
| :--- | :--- | :--- |
| **Estudante pesquisador(a)** | Registrar sem perder nada e chegar na feira ou na banca com o diário pronto | Celular no laboratório e em campo; computador, às vezes compartilhado, para textos longos |
| **Professor(a) orientador(a)** | Saber em que pé está cada projeto e aprovar só o que leu | Computador, em intervalos curtos, com vários projetos ao mesmo tempo |
| **Coorientador(a)** | Ajudar em um ponto técnico e deixar isso registrado | Como a orientação, com menos frequência |

A mesma pessoa pode ter papéis diferentes em projetos diferentes.

## A ideia que organiza tudo: de quem é a vez

Um projeto de pesquisa para quando uma pessoa espera a outra e ninguém percebe. São quatro passagens ao longo da jornada: convite, aprovação do termo, comentário e selamento.

Por isso, em toda tela de projeto, o sistema responde a uma pergunta: **qual é o próximo passo, e de quem é a vez?** Quem pode agir vê a frase com marca-texto e um botão. Quem espera vê por quem está esperando. A regra fica em [`next-step.ts`](../packages/shared/src/next-step.ts).

## Etapa 1: abrir o projeto

Do cadastro ao projeto em andamento. É o que está construído.

| Passo | Quem | O que pode dar errado | O que o sistema faz |
| :--- | :--- | :--- | :--- |
| **Criar a conta** (RF01) | Todos | Usar o computador da escola e deixar a conta aberta para o próximo | A sessão termina ao fechar o navegador, ou em 12 horas. "Continuar conectado" é escolha, com aviso para computador compartilhado |
| **Criar o projeto** (RF02) | Estudante ou orientação | Travar porque ainda não tem título definitivo ou não sabe que código usar | Aceita título provisório, sugere o código e deixa mudar depois |
| **Convidar a orientação** (RF03) | Quem criou | O e-mail não ter conta, ou estar errado | Diz exatamente isso e o que fazer: pedir para a pessoa criar a conta e convidar de novo |
| **Escrever o termo** (RF05) | Qualquer pessoa da equipe | Ficar parado esperando a orientação aceitar; perder texto; duas pessoas escreverem por cima uma da outra | Libera a escrita desde o início, grava pela metade, pergunta antes de sair sem gravar e recusa a gravação que apagaria a de outra pessoa |
| **Enviar para aprovação** (RN03) | Qualquer pessoa da equipe | A orientação não saber que o texto está pronto | Avisa por e-mail e passa a vez na lista de projetos |
| **Ler e aprovar** (RN03) | Orientação | Aprovar sem ler; aprovar um texto que mudou enquanto lia | O botão fica no fim do documento, onde o carimbo cai. Se o texto mudou depois de aberto, a aprovação é recusada |
| **Ativar o projeto** (RF04, RN01) | Orientação | Ativar sem a equipe mínima | Bloqueia sem 1 estudante e 1 orientador(a) de convite aceito. Sem termo aprovado, pergunta antes |
| **Revisar o termo** (RF06) | Qualquer pessoa da equipe | Mudar o rumo da pesquisa e ninguém saber o que era antes | Pede a justificativa, cria a versão seguinte, mostra o que mudou e mantém a anterior valendo até a aprovação |

## Etapa 2: registrar a pesquisa

| Passo | Quem | O que pode dar errado | O que o sistema precisa fazer |
| :--- | :--- | :--- | :--- |
| **Registrar no momento** (RF07, RNF04) | Estudante | Deixar para depois e esquecer; estar sem sinal no campo; mãos ocupadas | Abrir direto na câmera e em uma nota curta. A hora real do fato é separada da hora em que se escreveu |
| **Completar a entrada** (RF08) | Estudante | Desistir de montar uma tabela no celular | Começar no celular e terminar no computador, na mesma entrada |
| **Ler e comentar** (RF09, RN05) | Orientação e coorientação | O comentário virar alteração no texto do estudante | O comentário fica ao lado e nunca muda o registro |
| **Selar** (RF10, RN04) | Orientação e coorientação | Selar cedo demais: os requisitos não preveem desfazer | Deixar claro antes do clique que a entrada vira somente leitura |

## Etapa 3: mostrar a pesquisa

| Passo | Quem | O que pode dar errado | O que o sistema precisa fazer |
| :--- | :--- | :--- | :--- |
| **Buscar** (RF11) | Todos | Não achar a medição de três meses atrás | Filtrar por data, autor, tag e tipo de conteúdo |
| **Exportar** (RF12) | Estudante | Descobrir na véspera que o PDF saiu errado | Mostrar como vai ficar antes de gerar, com termo, datas e selos |
| **Concluir** (RF04) | Orientação | Perder o acesso depois de formado | Manter a consulta e a exportação abertas para a equipe |

## O que as feiras pedem e os requisitos ainda não têm

As duas feiras aceitam diário digital. A MOSTRATEC trata o diário como documento obrigatório, que também serve para comprovar a autoria.

| O que avaliam | Nos requisitos hoje | Falta |
| :--- | :--- | :--- |
| Data de cada registro | RF07, campo `occurred_at` | Nada |
| **Local de cada registro** | Não existe | **Um campo de local na entrada do diário** |
| Testes, coletas e resultados | RF08, blocos de texto, tabela, imagem e vídeo | Nada |
| Referências consultadas | RF08, bloco de link externo | Aceitar livro e artigo impresso, que não têm URL |
| Orientações recebidas | RF09, comentários | Nada |

O campo de local é o mais importante: as duas feiras citam, e acrescentar antes de existirem registros é muito mais simples do que depois.

## Como conferir com pessoas reais

Dois estudantes e uma pessoa que orienta já mostram os maiores problemas. Meia hora com cada um, com o sistema aberto:

1. **Antes de mostrar:** "Como você registra sua pesquisa hoje? Posso ver?" Repare no que existe no caderno e não existe aqui.
2. **Estudante:** "Crie um projeto e deixe tudo pronto para sua orientação aprovar." Não ajude. Anote onde a pessoa para.
3. **Orientação:** "Um estudante enviou um termo. Decida se aprova." Veja se a pessoa lê até o fim.
4. **Para todos:** "O que acontece agora? De quem é a vez?" Se a resposta estiver errada, a ideia central deste documento falhou e precisa mudar.

Depois, troque as hipóteses das tabelas pelo que você viu.

---

O mapa é gerado de [`fontes/mapa-da-jornada.html`](fontes/mapa-da-jornada.html). Se a jornada mudar, atualize primeiro as tabelas e depois o mapa.
