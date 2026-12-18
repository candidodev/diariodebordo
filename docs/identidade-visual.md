# Identidade visual

![Prancha com logo, cores, letras e peças](imagens/identidade.png)

## A ideia

O sistema é um caderno de pesquisa, com as regras que um caderno de pesquisa tem.

O próprio vocabulário dos requisitos vem daí. "Termo de abertura" é a primeira folha de um livro de atas, a que diz para que o livro serve e quantas folhas numeradas ele tem. "Selar" é o que garante que ninguém troca uma folha depois. A identidade leva isso a sério, sem imitar papel: nada de textura, espiral ou letra de mão.

## Logo

| Arquivo | Quando usar |
| :--- | :--- |
| [`logo.svg`](marca/logo.svg) | Fundo claro |
| [`logo-negativo.svg`](marca/logo-negativo.svg) | Fundo escuro |
| [`simbolo.svg`](marca/simbolo.svg) e [`simbolo-negativo.svg`](marca/simbolo-negativo.svg) | Espaços pequenos: aba do navegador, ícone, avatar |

O símbolo é um "D" e também um caderno: lombada reta à esquerda, cantos redondos à direita, etiqueta no meio. Ele é o molde do sistema: a tela de entrada e a capa de cada projeto são este símbolo em tamanho grande, com o formulário ou o título dentro da etiqueta.

- **Tamanho mínimo:** 16 px de altura para o símbolo, 24 px para o logo com nome.
- **Respiro:** em volta, deixe pelo menos a largura da lombada do símbolo.
- **Não faça:** trocar as cores, inclinar, contornar, separar a lombada do corpo ou reescrever o nome em outra letra.

## Cores

Cada cor tem um trabalho, como no estojo. Antes de usar uma, pergunte qual é o trabalho.

| Cor | Código | Trabalho |
| :--- | :--- | :--- |
| **Caneta** | `#2138C0` | Escrever e agir: botões, links, texto novo, número do que está em escrita |
| **Marca** | `#FFE14D` | Pedir atenção, só quando é a vez de quem está olhando. Se a vez é de outra pessoa, não há amarelo |
| **Selo** | `#0C5440` | Aprovar e proteger: aprovado, ativado, concluído, selado. É o verde da capa |
| **Correção** | `#B4231A` | Corrigir: erro de preenchimento, trecho riscado, ação que apaga |

E o material do caderno:

| Cor | Código | Uso |
| :--- | :--- | :--- |
| **Papel** | `#E9F1E4` | Fundo das páginas. Esverdeado como papel de laboratório |
| **Folha** | `#FDFEFB` | Onde o conteúdo fica |
| **Pauta** | `#C5D6C0` | Linhas e divisões |
| **Margem** | `#A9C2A6` | A linha entre a margem e o texto de cada folha |
| **Traço** | `#6F8570` | Contorno de campos e botões |
| **Tinta** | `#16213A` | Texto |
| **Tinta suave** | `#48566B` | Texto de apoio |
| **Lombada** | `#083D2F` | Barra lateral do sistema e lombada dos cadernos |

Todas as combinações de texto usadas passam de 4,5:1 de contraste, e os contornos de campo passam de 3:1 (WCAG AA). A cor nunca vai sozinha: sempre há uma palavra ou um ícone dizendo a mesma coisa.

Não há tema escuro. O uso em campo é ao sol, onde o fundo claro se lê melhor.

## Letras

| Letra | Uso | Por quê |
| :--- | :--- | :--- |
| **Besley** | Títulos e números grandes | É da família das Clarendon, usadas em rótulos e livros de registro. Firme, sem ser formal demais |
| **Atkinson Hyperlegible Next** | Todo o resto | Feita para quem enxerga pouco. Corta o zero e diferencia `I`, `l` e `1`, o que evita ler um dado errado |

As duas são livres (licença OFL) e vão junto com o site, sem buscar nada em servidores de terceiros.

Dentro do sistema, só duas coisas usam letra grande: o título da página (`letra-titulo`) e a pergunta da pesquisa (`letra-pergunta`).

Textos têm no máximo 68 caracteres por linha e 16 px de tamanho mínimo, com 15 px só para apoio. A exceção é a etiqueta do caderno, em que a letra acompanha o tamanho dele.

## Peças

- **A forma do logo.** Tudo é reto à esquerda, na lombada, e redondo à direita, por onde o caderno abre: folha (`canto-folha`), botão (`canto-peca`), campo (`canto-campo`), etiqueta e carimbo.
- **Entrada.** É o logo em tamanho de tela, com o formulário na etiqueta e o nome ao lado.
- **Lombada.** No computador, a barra fica à esquerda, no mesmo lugar da lombada da entrada, e mostra o código do projeto aberto. No celular ela vai para o topo, como em um bloco de notas.
- **Caderno.** Cada projeto é um, com o título na etiqueta. A capa conta o estado: tracejada no rascunho, verde em andamento, desbotada na pausa, fechada com elástico no fim, acinzentada no arquivo. Quando é a vez de quem está olhando, um marcador amarelo sai das folhas, como os de "assine aqui".
- **Folha com margem.** À esquerda da linha ficam quem, quando e qual: o papel, a data, o nome do campo. À direita fica o quê. O diário da etapa 2 deve seguir o mesmo desenho. No celular, a margem vai para cima do texto.
- **Sua vez.** Uma passada de marca-texto de ponta a ponta da folha, com a ação ao lado. No máximo uma por página.
- **A pergunta da pesquisa.** É o que aparece maior na página de um projeto em andamento, porque dá sentido ao resto.
- **Número da folha.** Grande, na margem. Azul enquanto se escreve, verde depois de aprovado.
- **Pauta.** Onde se escreve muito, o campo tem linhas.
- **Carimbo.** Um datador: o quê, quando e quem. Aparece uma vez, no fim do documento. Antes dele, um contorno tracejado mostra onde vai cair.
- **Risca e escreve ao lado.** Em laboratório não se apaga um registro. Na comparação entre versões, o que saiu fica riscado em vermelho e o que entrou aparece em azul.

## Movimento

São três movimentos, e todos respondem a alguém: a capa abre depois do login, o caderno entreabre com o mouse ou o teclado em cima dele, e o carimbo cai na aprovação. Quem pede menos movimento no aparelho não vê nenhum.

## Como o sistema fala

- **Diz o próximo passo.** "Leia e aprove o termo de abertura", e não "Termo pendente".
- **O nome da ação não muda no caminho.** O botão diz "Aprovar termo", e o aviso diz "Termo aprovado".
- **Erro explica o que houve e o que fazer.** "Ninguém usa este e-mail no Diário de Bordo. Peça para a pessoa criar a conta e convide de novo."
- **Palavras da escola.** Equipe, orientação, termo, caderno. Nada de "workspace" ou "membership".
- **Não supõe o gênero de ninguém.** "Quem orienta", "a orientação", "professor(a) orientador(a)".

## Telas

| | |
| :---: | :---: |
| ![Entrar, com o formulário na etiqueta da capa](imagens/tela-capa.png) | ![Lista de projetos como cadernos](imagens/tela-projetos.png) |
| ![Visão geral com a pergunta da pesquisa e de quem é a vez](imagens/tela-visao-geral.png) | ![Revisão do termo com o que mudou](imagens/tela-termo-revisao.png) |

![Três telas no celular](imagens/tela-celular.png)

## No código

As cores e as formas moram em um lugar só: [`tokens.css`](../apps/web/src/styles/tokens.css). O Tailwind lê de lá, então as classes têm o nome da identidade. Uma página de projeto é feita de trechos de folha:

```tsx
<div className="folha linha-margem">
  <SheetRow turn margin={<h2>Sua vez</h2>}>Leia e aprove o termo de abertura.</SheetRow>
  <SheetRow margin={<h2>Situação</h2>}>A pesquisa está em andamento.</SheetRow>
</div>
```

Os componentes do shadcn/ui já estão ligados a essas cores. Um componente novo nasce com elas (rode dentro de `apps/web`):

```powershell
npx shadcn@latest add tabs
```

Falta só a forma: troque o `rounded-md` dele por `canto-campo` ou `canto-peca`.

A prancha é gerada de [`fontes/prancha.html`](fontes/prancha.html), que usa o mesmo `tokens.css`.
