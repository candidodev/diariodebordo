<img src="docs/marca/logo.svg" width="320" alt="Diário de Bordo">

Registro e gestão de pesquisas científicas, do termo de abertura à última anotação.

**Novo por aqui?** Comece pelo [contexto do projeto](contexto.md).

![Lista de projetos](docs/imagens/tela-projetos.png)

## Rodar no seu computador

Você só precisa do [Node.js 26](https://nodejs.org). Não precisa de Docker nem de banco instalado.

```powershell
npm install
```

```powershell
npm run dev
```

Depois abra:

- **Site:** http://localhost:5173
- **Documentação da API:** http://localhost:3333/api-docs

Os dados ficam em `apps/api/.dados`. Para começar do zero, pare o sistema e apague essa pasta.

### Contas para testar

O sistema começa vazio. Com ele rodando, abra outro terminal e crie contas e projetos de exemplo:

```powershell
npm run demo
```

O comando mostra os e-mails e a senha no final. Há uma conta de estudante, uma de orientação e uma de coorientação.

### Para ver a jornada inteira

1. Crie uma conta de estudante e um projeto.
2. Em uma janela anônima, crie outra conta para a orientação.
3. Como estudante, convide esse e-mail, escreva o termo e envie para aprovação.
4. Na outra janela, aceite o convite, aprove o termo e ative o projeto.

Os e-mails não são enviados de verdade: cada um vira um arquivo em `apps/api/.dados/emails`. É lá que está o link para criar uma nova senha.

## Com Docker

Sobe a API com PostgreSQL 18 e uma caixa de e-mail de teste em http://localhost:8025.

```powershell
docker compose up --build
```

O site continua fora do Docker. Em outro terminal:

```powershell
npm run dev -w @diario/web
```

## Comandos

| Comando | O que faz |
| :--- | :--- |
| `npm run dev` | API e site, com recarga automática |
| `npm run demo` | Contas e projetos de exemplo, com o sistema rodando |
| `npm test` | Todos os testes |
| `npm run verificar` | Formatação, lint, tipos, testes e build. Rode antes de enviar |
| `npm run format` | Formata o código |
| `npm run db:generate -w @diario/api` | Cria a migração depois de mudar o `schema.ts` |

As configurações da API estão em [`apps/api/.env.example`](apps/api/.env.example).

## Documentos

- [Contexto do projeto](contexto.md)
- [Jornada do usuário](docs/jornada-do-usuario.md)
- [Identidade visual](docs/identidade-visual.md)
- [Primeira etapa](docs/primeira-etapa.md)
