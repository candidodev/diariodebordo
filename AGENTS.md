# Instruções para assistentes de IA

Antes de começar, leia o [contexto do projeto](contexto.md): o que é, as regras de negócio, onde estamos e os combinados do código.

## Escopo

- Faça o que foi pedido. Se achar que falta algo a mais, sugira e espere a resposta.
- Não envie nada para o GitHub sem a pessoa pedir.

## Branches

- Todo trabalho sai da `develop` e volta para ela. Não faça commit direto na `develop` nem na `main`.
- Uma branch por assunto, com o tipo do commit na frente e o nome em português: `feat/convite-por-email`, `fix/login-sem-conta`, `docs/jornada-do-usuario`.
- O merge na `develop` mantém o histórico da branch:

```powershell
git merge --no-ff feat/convite-por-email
```

## Commits

Padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/v1.0.0/), em português e no presente: `tipo(escopo): o que muda`.

| Tipo | Quando usar |
| :--- | :--- |
| `feat` | Algo novo para quem usa o sistema |
| `fix` | Correção de erro |
| `docs` | Documentação |
| `test` | Só testes |
| `refactor` | Muda o código sem mudar o comportamento |
| `chore` | Configuração, dependências e ferramentas |

- Escopos: `shared`, `api` e `web`. Sem escopo quando a mudança é do repositório inteiro.
- Um assunto por commit. O teste vai junto com o código que ele testa.
- **Sem coautoria de IA** em commits e pull requests. Para o Claude Code, isso já está em [`.claude/settings.json`](.claude/settings.json).

## Antes do merge

```powershell
npm run verificar
```
