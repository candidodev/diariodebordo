# Primeira etapa: do cadastro ao projeto ativo

As issues não dividem o trabalho em etapas. Este recorte segue o ciclo de vida descrito na [issue #1](https://github.com/candidodev/diariodebordo/issues/1) e para no primeiro ponto em que o sistema já serve para alguma coisa: uma equipe formada, com termo de abertura aprovado e projeto em andamento.

| Etapa | Requisitos | Estado |
| :--- | :--- | :--- |
| **1. Abrir o projeto** | RF01 a RF06, RN01 a RN03 | Pronta |
| **2. Registrar a pesquisa** | RF07 a RF10, RN04, RN05 | A seguir |
| **3. Mostrar a pesquisa** | RF11, RF12 | Depois |

## O que foi atendido

| Requisito | Como ficou |
| :--- | :--- |
| **RF01** Acesso | Cadastro com instituição, login e recuperação de senha por e-mail, com link de uso único que vale 1 hora |
| **RF02** Criar projeto | Nasce em rascunho, com título, código único e o papel de quem criou |
| **RF03** Equipe e convites | Convite por e-mail, aceite ou recusa, troca de papel e remoção. Quem criou gerencia no rascunho; a orientação, em qualquer fase |
| **RF04** Ciclo de vida | A orientação ativa, pausa, retoma, conclui, arquiva e reabre |
| **RF05** Termo de abertura | Todos os campos pedidos. Dá para gravar pela metade |
| **RF06** Versões do termo | Justificativa obrigatória, versões anteriores preservadas e comparação do que mudou |
| **RN01, RN02** Equipe mínima | Conferidas na API e garantidas por gatilhos no banco |
| **RN03** Aprovação | Só a orientação aprova, e só o texto que estava na tela dela |
| **RNF01** Auditoria | Histórico do projeto com autor, data e hora de cada mudança, gravado junto com o fato |
| **RNF04** Celular | Conferido de 320 a 1280 px |
| **RNF05** Segurança | Quem é de fora recebe "não encontrado" em qualquer rota do projeto. Em produção, a API só sobe com endereço https configurado |
| **RNF06** Formato aberto | Objetivos específicos guardados como lista em JSON |

RNF02 e RNF03 tratam de mídia e da linha do tempo, que chegam com a etapa 2.

## O que foi conferido

- 86 testes automáticos, incluindo tentativas de burlar as regras direto no banco.
- A jornada inteira no navegador, com uma conta de estudante e outra de orientação.
- O ambiente Docker, com PostgreSQL 18, do zero.
- Pessoas agindo no mesmo instante, em PostgreSQL 18, com 20 repetições de cada caso: dois orientadores removendo um ao outro, dois termos criados juntos e uma aprovação contra uma gravação. Em todas, a regra se manteve.
- Acessibilidade com o axe-core (WCAG 2.2 AA) em 168 telas, de computador e celular, sem problemas.

**Não foi conferido:** uso com pessoas reais, leitor de tela de verdade, envio por um servidor de e-mail real e publicação na internet.

## O que ainda falta da issue #2

| Item | Situação |
| :--- | :--- |
| Conferência automática antes do commit (Husky) | O `lint-staged` está configurado, mas falta criar o arquivo `.husky/pre-commit` com a linha `npx lint-staged`. Até lá, rode `npm run verificar` antes de enviar |
| PWA | O ícone e o manifesto estão prontos. O modo sem internet entra na etapa 2, com o registro em campo |
| Armazenamento de mídia | Etapa 2. Antes é preciso decidir o substituto do MinIO (pergunta 3, abaixo) |

## Perguntas para quem cuida dos requisitos

Os requisitos não respondem estes pontos. A coluna do meio diz como o sistema se comporta hoje.

| | Pergunta | Hoje | Por que importa |
| :--- | :--- | :--- | :--- |
| 1 | **A entrada do diário vai ter um campo de local?** | Não está nos requisitos | FEBRACE e MOSTRATEC avaliam data **e local**. Ver a [jornada](jornada-do-usuario.md#o-que-as-feiras-pedem-e-os-requisitos-ainda-não-têm) |
| 2 | **Quem garante que o orientador é professor?** | Ninguém: cada conta escolhe o papel | Um estudante com duas contas aprova o próprio termo |
| 3 | **O que usar no lugar do MinIO?** | Nada ainda | O [projeto foi arquivado](https://github.com/minio/minio) e não recebe mais correções. SeaweedFS e RustFS são alternativas ativas e compatíveis com S3 |
| 4 | **Como tratar dados de menores de idade?** | Não há termo de uso nem autorização de responsável | A LGPD tem regras próprias para crianças e adolescentes (art. 14). Precisa estar resolvido antes de uso real |
| 5 | **O projeto pode ser ativado sem termo aprovado?** | Pode, depois de um aviso | A RN01 só exige a equipe |
| 6 | **Dá para convidar quem não tem conta?** | Não: a pessoa cria a conta primeiro | O modelo de dados liga o convite a um usuário que já existe |
| 7 | **A orientação devolve o termo com observações?** | Não: a conversa é fora do sistema | Os requisitos só preveem aprovar |
| 8 | **O que é um projeto `public`?** | Todos são privados | O campo existe no modelo, mas nenhum requisito o usa |
| 9 | **Quem selou, quando, e dá para desfazer?** | Etapa 2 | O modelo só tem `is_locked`, mas o RNF01 pede autor e data |

## O que mudou em relação ao modelo de dados da issue #1

| Mudança | Motivo |
| :--- | :--- |
| `created_by`, `updated_by`, `updated_at` e `approved_at` no termo | RNF01 pede autor e data de cada alteração |
| `revision` no termo | Impede aprovar um texto que mudou e gravar por cima de outra pessoa |
| `submitted_at` no termo | Marca a passagem da vez para a orientação |
| `invited_by` e `invited_at` na equipe; `joined_at` só no aceite | Separa convidar de entrar |
| Tabela `project_events` | Histórico de auditoria (RNF01) |
| Tabelas `refresh_tokens` e `password_reset_tokens` | Sessão e recuperação de senha (RF01) |
| Datas com fuso horário (`TIMESTAMPTZ`) | Sem fuso, "data e hora reais" dependem da configuração do servidor |
| `code` obrigatório | RF02 pede o código na criação |

As transições de estado também precisaram de uma regra: um projeto nunca volta para rascunho, porque nesse estado a RN02 não vale e a equipe perderia a proteção.

## Decisões técnicas

| Decisão | Motivo |
| :--- | :--- |
| **Drizzle**, e não Prisma | A issue aceita os dois. Em 18/12/2026, instalar `prisma` trazia a versão 8 em teste junto com um cliente 7. O Drizzle também descreve as restrições (`CHECK`) da especificação e roda nos testes sem Docker |
| **Postgres dentro do Node** (PGlite) para desenvolver e testar | Ninguém fica de fora por não ter Docker. É o mesmo Postgres, com os mesmos gatilhos. A API recusa em produção |
| **Argon2 do próprio Node** | O pacote `argon2` compila código nativo na instalação, e quase ninguém tem as ferramentas de C++ no Windows |
| **API sem compilação** | O Node 26 executa TypeScript direto |
| **TypeScript 6.0**, e não 7 | O ESLint para TypeScript ainda não aceita o 7 |
| **Documentação gerada das rotas** | Uma definição só valida a entrada, filtra a saída e gera o `/api-docs`, então os dois não divergem |
| **Limite de login por rede e e-mail** | A escola inteira sai pelo mesmo endereço. Um limite só por rede trancaria a turma toda |
