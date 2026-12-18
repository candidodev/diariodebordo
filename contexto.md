# Contexto do projeto

Leia isto primeiro. Vale para quem acabou de entrar no grupo e para assistentes de IA.

## O que é

O Diário de Bordo é um site para registrar pesquisas científicas do começo ao fim. Ele substitui o caderno em que estudantes anotam cada passo e acrescenta o que o papel não tem: a orientação acompanha de longe, aprova e protege os registros.

O problema que resolve: em caderno, a orientação só descobre na véspera o que falta, as fotos e planilhas ficam espalhadas, e é difícil provar quem fez o quê e quando. Feiras como a FEBRACE e a MOSTRATEC avaliam o diário e aceitam o formato digital.

## Quem usa

| Papel | No código | O que faz |
| :--- | :--- | :--- |
| Estudante pesquisador(a) | `student_researcher` | Cria o projeto, escreve o termo, registra a pesquisa, exporta |
| Professor(a) orientador(a) | `advisor` | Aprova o termo, cuida da equipe, muda o estado do projeto, comenta, sela |
| Coorientador(a) | `co_advisor` | Comenta e sela. Não aprova o termo e não conta como orientação na equipe mínima |

O papel é de cada projeto, não da conta.

## Palavras que têm significado exato

- **Termo de abertura** (`charter`): o documento que funda a pesquisa, com problema, objetivos, hipóteses e método. Tem versões.
- **Versão** e **revisão**: a versão é o número do termo (1, 2, 3). A `revision` é interna: sobe a cada gravação e evita que um texto passe por cima de outro.
- **Enviar**: avisar a orientação de que o termo está pronto. Não trava o texto.
- **Aprovar**: ato da orientação. Depois disso a versão não muda mais.
- **Entrada** (`log entry`, etapa 2): um registro datado no diário, feito de blocos de texto, tabela, imagem, vídeo ou link.
- **Selar** (`is_locked`, etapa 2): tornar uma entrada somente leitura.
- **Passar a vez**: quando o próximo passo é de outra pessoa. O sistema sempre mostra de quem é.

## Como funciona

1. Alguém cria o projeto, que nasce em **rascunho**, e convida quem falta.
2. A equipe escreve o termo de abertura e a orientação aprova.
3. Com 1 estudante e 1 orientador(a) de convite aceito, a orientação **ativa** o projeto.
4. *(etapa 2)* A equipe registra o dia a dia. A orientação comenta e sela.
5. *(etapa 3)* A equipe busca, exporta em PDF ou Markdown, e a orientação **conclui**.

Estados do projeto: `draft` → `active` ⇄ `paused` → `completed` → `archived`. Concluído e arquivado podem ser reabertos. Nada volta para rascunho.

## Regras que não podem quebrar

- **RN01:** só ativa com 1 estudante e 1 orientador(a) de convite aceito.
- **RN02:** projeto ativo, pausado ou concluído nunca fica sem essa equipe mínima.
- **RN03:** só a orientação aprova o termo e suas revisões.
- **RN04** *(etapa 2)*: entrada selada é somente leitura.
- **RN05** *(etapa 2)*: comentário nunca altera o registro do estudante.

RN01, RN02 e a proteção do termo aprovado também estão no banco, em [`0001_regras_de_negocio.sql`](apps/api/drizzle/0001_regras_de_negocio.sql).

## Onde estamos

**Etapa 1 pronta:** do cadastro ao projeto ativo (RF01 a RF06). Ainda **não existe** o diário em si, com entradas, fotos, comentários e selos: é a etapa 2.

Antes de começar a etapa 2, o grupo precisa decidir três coisas, explicadas em [primeira-etapa.md](docs/primeira-etapa.md#perguntas-para-quem-cuida-dos-requisitos):

1. Acrescentar o **local** em cada entrada, que as feiras avaliam e os requisitos não têm.
2. Escolher o substituto do **MinIO**, que foi arquivado.
3. Definir como confirmar que **quem orienta é mesmo professor(a)**.

## Como o código está organizado

| Pasta | O que tem |
| :--- | :--- |
| [`packages/shared`](packages/shared/src) | Regras de negócio e formatos de dados, usados pela API **e** pelo site. Comece por aqui |
| [`apps/api`](apps/api/src) | API em Express. Cada módulo segue `routes → controller → service → repository` |
| [`apps/api/drizzle`](apps/api/drizzle) | Migrações do banco |
| [`apps/web`](apps/web/src) | Site em React. As páginas ficam em `pages`, com os nomes das telas |
| [`docs`](docs) | Jornada, identidade visual, etapa 1 e imagens |

**Stack:** Node 26, TypeScript, Express, PostgreSQL com Drizzle, Zod, React, Vite, Tailwind, shadcn/ui, TanStack Query, Vitest. Veio da [issue #2](https://github.com/candidodev/diariodebordo/issues/2). Os desvios e seus motivos estão em [primeira-etapa.md](docs/primeira-etapa.md#decisões-técnicas).

Para rodar, veja o [README](README.md).

## Combinados

- **Regra nova entra primeiro em `packages/shared`**, com teste. A API usa para bloquear, e o site usa a mesma função para explicar antes do clique.
- **Toda mudança em projeto grava um evento** na mesma transação, com `recordEvent`. É a auditoria do RNF01.
- **Rota nova** usa o `route()` de [`http/route.ts`](apps/api/src/http/route.ts) e declara quem pode chamar: `public`, `user` ou `project`. A documentação em `/api-docs` sai sozinha.
- **Mudou uma tabela?** Altere o `schema.ts` e rode `npm run db:generate -w @diario/api`. Não edite uma migração que já foi para a `main`.
- **No site, use `announce()`** para avisar o resultado de uma ação. O motivo está no [próprio arquivo](apps/web/src/lib/announce.ts).
- **Cores só pelos nomes da identidade** (`bg-folha`, `text-caneta`), nunca em código hexadecimal solto. Amarelo, só quando é a vez de quem está olhando.
- **Página de projeto** é feita de trechos de folha com margem, com o `SheetRow` de [`sheet.tsx`](apps/web/src/components/sheet.tsx).
- **Idioma:** nomes no código em inglês, como na especificação. Telas, comentários e documentos em português.
- **Branches e commits** seguem o [AGENTS.md](AGENTS.md): cada assunto sai da `develop` em uma branch própria, com Conventional Commits.
- **Antes de enviar,** rode `npm run verificar`.

## Documentos

- [Jornada do usuário](docs/jornada-do-usuario.md): os passos de cada papel e o que pode dar errado.
- [Identidade visual](docs/identidade-visual.md): logo, cores, letras e como o sistema fala.
- [Primeira etapa](docs/primeira-etapa.md): o que foi feito, as decisões e as perguntas em aberto.
- Issues: [requisitos](https://github.com/candidodev/diariodebordo/issues/1) e [arquitetura](https://github.com/candidodev/diariodebordo/issues/2).
