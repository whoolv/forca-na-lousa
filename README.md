# Forca na Lousa

Jogo da forca para o navegador, com cara de lousa escolar: 10 categorias, 3 níveis de dificuldade, pontuação por velocidade e ranking.

**[▶ Jogar agora](https://whoolv.github.io/forca-na-lousa/)**

![Tela do jogo](docs/jogo.png)

## Como surgiu

Começou como um exercício de aula na faculdade: um jogo da forca em **PHP + MySQL** rodando no XAMPP, com cadastro, login e um ranking dos 3 melhores tempos. Depois eu reescrevi o projeto do zero para virar um jogo de verdade, que qualquer pessoa pode abrir no navegador ou no celular, sem instalar nada.

| | Versão da aula | Versão atual |
|---|---|---|
| Onde roda | XAMPP (Apache + PHP + MySQL) | Qualquer navegador, hospedado no GitHub Pages |
| Palavras | 15 palavras de programação | 150 palavras em 10 categorias, cada uma com dica |
| Jogabilidade | Perdeu uma palavra, acabou a partida | 10 rodadas sempre; errar só zera os pontos da rodada |
| Dificuldade | Única | Fácil, Normal e Difícil (8, 6 e 4 chances) |
| Acentos | Não aceitava | `c` revela `ç`, `a` revela `ã`; espaços e hífens já aparecem |
| Cronômetro | Só atualizava ao chutar uma letra | Corre em tempo real |
| Avisos | `alert()` travando a tela | Mensagens na própria interface |
| Controles | Campo de texto + botão | Teclado na tela e teclado físico (Enter avança) |
| Ranking | Top 3 por tempo médio, em MySQL | Top 10 por dificuldade, salvo no navegador |
| Celular | Não adaptado | Layout responsivo |

## Funcionalidades

- **10 categorias:** Programação, Tecnologia, Animais, Frutas, Comidas, Países, Profissões, Objetos, Esportes, Filmes e séries, ou tudo misturado.
- **Pontuação:** acertar rende 100 pontos + 15 por chance que sobrou + bônus de rapidez (até 120), multiplicado pela dificuldade (×1, ×1,5 ou ×2).
- **Dica:** aberta no Fácil, custa uma chance no Normal, não existe no Difícil.
- **Ranking:** os 10 melhores de cada dificuldade ficam salvos no navegador de quem joga.
- **Acessível:** navegação por teclado, foco visível, `aria-live` na palavra e respeito a `prefers-reduced-motion`.

<p align="center">
  <img src="docs/inicio.png" width="49%" alt="Tela inicial com categorias e dificuldades" />
  <img src="docs/ranking.png" width="49%" alt="Ranking" />
</p>
<p align="center">
  <img src="docs/celular.png" width="260" alt="Jogo no celular" />
</p>

## Tecnologias

- **HTML, CSS e JavaScript puro**, sem framework, sem dependências e sem etapa de build.
- **SVG** para o boneco, desenhado traço a traço com `stroke-dashoffset`.
- **localStorage** para lembrar nome e preferências e guardar o ranking.
- **GitHub Pages** para a hospedagem.

## Estrutura

```
index.html        telas do jogo (início, jogo, fim, ranking)
css/estilo.css    visual da lousa e layout responsivo
js/palavras.js    banco de palavras e dicas
js/jogo.js        regras, pontuação, desenho e ranking
docs/             imagens deste README
```

## Rodando localmente

Não precisa instalar nada: baixe o projeto e abra o `index.html` no navegador.

## Adicionando palavras

Em `js/palavras.js`, cada categoria tem uma lista de pares `[palavra, dica]`:

```js
['capivara', 'O maior roedor do mundo'],
```

Acentos, espaços e hífens podem ser usados à vontade.
