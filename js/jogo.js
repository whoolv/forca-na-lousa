(() => {
  'use strict';

  // ---------- Configuração ----------
  const RODADAS = 10;
  const DIFICULDADES = {
    facil:   { nome: 'Fácil',   chances: 8, dica: 'aberta', multiplicador: 1 },
    normal:  { nome: 'Normal',  chances: 6, dica: 'custa',  multiplicador: 1.5 },
    dificil: { nome: 'Difícil', chances: 4, dica: 'nenhuma', multiplicador: 2 },
  };
  const LINHAS_TECLADO = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
  const PARTES_BONECO = 6;
  const MAX_RANKING = 10;

  // ---------- Utilidades ----------
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const armazenamento = {
    ler(chave, padrao) {
      try {
        const v = localStorage.getItem(chave);
        return v ? JSON.parse(v) : padrao;
      } catch { return padrao; }
    },
    gravar(chave, valor) {
      try { localStorage.setItem(chave, JSON.stringify(valor)); } catch { /* sem armazenamento: segue o jogo */ }
    },
  };

  // Remove acentos e cedilha: "função" -> "funcao"
  const semAcento = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const ehLetra = (c) => /^[a-z]$/.test(semAcento(c));

  const embaralhar = (lista) => {
    const a = lista.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  const formatarTempo = (s) => s.toFixed(1).replace('.', ',') + 's';

  // ---------- Estado ----------
  let config = armazenamento.ler('forca.config', { nome: '', categoria: 'misturado', dificuldade: 'normal' });
  let partida = null;
  let rodada = null;
  let relogio = null;
  let ultimoIdRanking = null;
  let abaRanking = config.dificuldade;

  // ---------- Telas ----------
  function mostrarTela(nome) {
    $$('.tela').forEach((t) => t.classList.toggle('ativa', t.id === 'tela-' + nome));
    window.scrollTo(0, 0);
  }

  // ---------- Início ----------
  function montarInicio() {
    const opcoes = [['misturado', 'Misturado'], ...Object.entries(CATEGORIAS).map(([id, c]) => [id, c.nome])];
    $('#opcoes-categoria').innerHTML = opcoes
      .map(([id, nome]) => `<label class="chip"><input type="radio" name="categoria" value="${id}" /><span>${nome}</span></label>`)
      .join('');

    $('#nome').value = config.nome;
    const cat = document.querySelector(`input[name="categoria"][value="${config.categoria}"]`)
      || document.querySelector('input[name="categoria"]');
    cat.checked = true;
    const dif = document.querySelector(`input[name="dificuldade"][value="${config.dificuldade}"]`)
      || document.querySelector('input[name="dificuldade"][value="normal"]');
    dif.checked = true;
  }

  $('#form-inicio').addEventListener('submit', (e) => {
    e.preventDefault();
    const nome = $('#nome').value.trim();
    if (!nome) { $('#nome').focus(); return; }
    config = {
      nome,
      categoria: document.querySelector('input[name="categoria"]:checked').value,
      dificuldade: document.querySelector('input[name="dificuldade"]:checked').value,
    };
    armazenamento.gravar('forca.config', config);
    iniciarPartida();
  });

  // ---------- Partida ----------
  function sortearPalavras() {
    let lista;
    if (config.categoria === 'misturado') {
      lista = Object.values(CATEGORIAS).flatMap((c) => c.palavras.map(([p, d]) => ({ palavra: p, dica: d, categoria: c.nome })));
    } else {
      const c = CATEGORIAS[config.categoria];
      lista = c.palavras.map(([p, d]) => ({ palavra: p, dica: d, categoria: c.nome }));
    }
    return embaralhar(lista).slice(0, RODADAS);
  }

  function iniciarPartida() {
    partida = {
      dificuldade: DIFICULDADES[config.dificuldade],
      fila: sortearPalavras(),
      indice: -1,
      pontos: 0,
      acertos: 0,
      tempoTotal: 0,
      historico: [],
    };
    montarTeclado();
    mostrarTela('jogo');
    proximaRodada();
  }

  function proximaRodada() {
    $('#resultado-rodada').hidden = true;
    partida.indice++;
    if (partida.indice >= partida.fila.length) { finalizarPartida(); return; }

    const item = partida.fila[partida.indice];
    rodada = {
      ...item,
      chutes: new Set(),
      erros: 0,
      inicio: performance.now(),
      segundos: 0,
      dicaUsada: partida.dificuldade.dica === 'aberta',
      encerrada: false,
    };

    $('#forca').classList.remove('perdeu', 'venceu');
    $$('#teclado button').forEach((b) => { b.disabled = false; b.className = ''; });
    $('#aviso').textContent = '';
    $('#categoria-atual').textContent = item.categoria;

    desenharPalavra();
    desenharDica();
    atualizarPlacar();
    desenharBoneco();
    iniciarRelogio();
  }

  function chancesRestantes() {
    return partida.dificuldade.chances - rodada.erros;
  }

  function letrasFaltando() {
    return [...rodada.palavra].filter((c) => ehLetra(c) && !rodada.chutes.has(semAcento(c)));
  }

  function chutar(letra) {
    if (!rodada || rodada.encerrada) return;
    letra = semAcento(letra);
    if (!/^[a-z]$/.test(letra)) return;

    const tecla = document.querySelector(`#teclado button[data-letra="${letra}"]`);
    if (rodada.chutes.has(letra)) {
      avisar(`Você já tentou a letra ${letra.toUpperCase()}.`);
      tecla?.classList.remove('tremer'); void tecla?.offsetWidth; tecla?.classList.add('tremer');
      return;
    }

    rodada.chutes.add(letra);
    const acertou = semAcento(rodada.palavra).includes(letra);
    if (tecla) { tecla.disabled = true; tecla.classList.add(acertou ? 'certa' : 'errada'); }

    if (acertou) {
      avisar('');
    } else {
      rodada.erros++;
      avisar(chancesRestantes() === 1 ? 'Cuidado: última chance!' : '');
    }

    desenharPalavra(letra);
    desenharBoneco();
    atualizarPlacar();
    desenharDica();

    if (letrasFaltando().length === 0) encerrarRodada(true);
    else if (chancesRestantes() <= 0) encerrarRodada(false);
  }

  function usarDica() {
    if (rodada.encerrada || rodada.dicaUsada) return;
    if (partida.dificuldade.dica === 'custa') {
      if (chancesRestantes() <= 1) { avisar('Você precisa de pelo menos 2 chances para ver a dica.'); return; }
      rodada.erros++;
      desenharBoneco();
      atualizarPlacar();
    }
    rodada.dicaUsada = true;
    desenharDica();
  }

  function calcularPontos(venceu) {
    if (!venceu) return 0;
    const bonusTempo = Math.max(0, 60 - rodada.segundos) * 2;
    const base = 100 + chancesRestantes() * 15 + bonusTempo;
    return Math.round(base * partida.dificuldade.multiplicador);
  }

  function encerrarRodada(venceu) {
    rodada.encerrada = true;
    pararRelogio();
    rodada.segundos = (performance.now() - rodada.inicio) / 1000;
    atualizarPlacar();

    const pontos = calcularPontos(venceu);
    partida.pontos += pontos;
    partida.tempoTotal += rodada.segundos;
    if (venceu) partida.acertos++;
    partida.historico.push({ palavra: rodada.palavra, venceu, pontos, segundos: rodada.segundos });

    $$('#teclado button').forEach((b) => { b.disabled = true; });
    $('#forca').classList.add(venceu ? 'venceu' : 'perdeu');
    desenharPalavra(null, !venceu);
    atualizarPlacar();

    const ultima = partida.indice >= partida.fila.length - 1;
    setTimeout(() => {
      $('#rr-titulo').textContent = venceu ? 'Acertou!' : 'Não foi dessa vez';
      $('#rr-palavra').textContent = rodada.palavra;
      $('#rr-detalhe').textContent = venceu
        ? `+${pontos} pontos em ${formatarTempo(rodada.segundos)}, sobrando ${chancesRestantes()} ${chancesRestantes() === 1 ? 'chance' : 'chances'}.`
        : 'Essa palavra não vale pontos, mas a partida continua.';
      $('#rr-botao').textContent = ultima ? 'Ver resultado' : 'Próxima palavra';
      $('#resultado-rodada').hidden = false;
      $('#rr-botao').focus();
    }, 700);
  }

  function finalizarPartida() {
    pararRelogio();
    const registro = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      nome: config.nome,
      pontos: partida.pontos,
      acertos: partida.acertos,
      tempo: Math.round(partida.tempoTotal * 10) / 10,
      categoria: config.categoria === 'misturado' ? 'Misturado' : CATEGORIAS[config.categoria].nome,
      data: new Date().toISOString(),
    };
    const ranking = armazenamento.ler('forca.ranking', {});
    const lista = ranking[config.dificuldade] || [];
    lista.push(registro);
    lista.sort(ordenarRanking);
    ranking[config.dificuldade] = lista.slice(0, MAX_RANKING);
    armazenamento.gravar('forca.ranking', ranking);
    ultimoIdRanking = registro.id;
    abaRanking = config.dificuldade;

    const posicao = ranking[config.dificuldade].findIndex((r) => r.id === registro.id);
    $('#fim-pontos').textContent = partida.pontos;
    $('#fim-acertos').textContent = `${partida.acertos}/${partida.fila.length}`;
    $('#fim-tempo').textContent = formatarTempo(partida.tempoTotal);
    $('#fim-posicao').textContent = posicao >= 0 ? `${posicao + 1}º` : 'fora do top 10';
    $('#fim-lista').innerHTML = partida.historico
      .map((h) => `<li class="${h.venceu ? 'ok' : 'nao'}"><span>${escapar(h.palavra)}</span><span>${h.venceu ? '+' + h.pontos : '—'}</span></li>`)
      .join('');
    rodada = null;
    mostrarTela('fim');
  }

  function ordenarRanking(a, b) {
    return b.pontos - a.pontos || a.tempo - b.tempo;
  }

  // ---------- Desenho ----------
  function desenharPalavra(letraNova = null, revelarTudo = false) {
    const casas = [...rodada.palavra].map((c) => {
      if (c === ' ') return '<span class="espaco"></span>';
      if (!ehLetra(c)) return `<span class="casa simbolo">${escapar(c)}</span>`;
      const base = semAcento(c);
      const aberta = rodada.chutes.has(base);
      if (aberta) {
        const nova = base === letraNova ? ' nova' : '';
        return `<span class="casa aberta${nova}">${escapar(c)}</span>`;
      }
      if (revelarTudo) return `<span class="casa faltou">${escapar(c)}</span>`;
      return '<span class="casa"></span>';
    });
    // Agrupa por palavra para não quebrar uma palavra no meio da linha
    const html = casas.join('').split('<span class="espaco"></span>')
      .map((grupo) => `<span class="grupo">${grupo}</span>`)
      .join('<span class="espaco"></span>');
    $('#palavra').innerHTML = html;
    $('#palavra').setAttribute('aria-label', [...rodada.palavra].map((c) => (ehLetra(c) && !rodada.chutes.has(semAcento(c)) && !revelarTudo ? 'vazio' : c)).join(' '));
  }

  function desenharDica() {
    const area = $('#area-dica');
    const tipo = partida.dificuldade.dica;
    if (tipo === 'nenhuma') { area.innerHTML = ''; return; }
    if (rodada.dicaUsada) {
      area.innerHTML = `<p><span class="rotulo">Dica</span>${escapar(rodada.dica)}</p>`;
      return;
    }
    const desabilitada = rodada.encerrada || chancesRestantes() <= 1 ? 'disabled' : '';
    area.innerHTML = `<button type="button" class="botao dica-botao" id="btn-dica" ${desabilitada}>Ver dica <small>(custa 1 chance)</small></button>`;
    $('#btn-dica').addEventListener('click', usarDica);
  }

  function desenharBoneco() {
    const total = partida.dificuldade.chances;
    const visiveis = Math.min(PARTES_BONECO, Math.ceil((rodada.erros * PARTES_BONECO) / total));
    $$('#forca .parte').forEach((p, i) => p.classList.toggle('visivel', i < visiveis));
  }

  function atualizarPlacar() {
    $('#hud-rodada').textContent = `${partida.indice + 1}/${partida.fila.length}`;
    $('#hud-pontos').textContent = partida.pontos;
    const total = partida.dificuldade.chances;
    const restantes = Math.max(0, chancesRestantes());
    $('#hud-chances').innerHTML = Array.from({ length: total }, (_, i) =>
      `<i class="${i < restantes ? 'cheia' : 'vazia'}"></i>`).join('');
    $('#hud-chances').setAttribute('aria-label', `${restantes} de ${total}`);
    $('#hud-tempo').textContent = formatarTempo(rodada.encerrada ? rodada.segundos : (performance.now() - rodada.inicio) / 1000);
  }

  function montarTeclado() {
    $('#teclado').innerHTML = LINHAS_TECLADO
      .map((linha) => `<div class="linha">${[...linha].map((l) => `<button type="button" data-letra="${l}">${l}</button>`).join('')}</div>`)
      .join('');
  }

  $('#teclado').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-letra]');
    if (b) chutar(b.dataset.letra);
  });

  // ---------- Relógio ----------
  function iniciarRelogio() {
    pararRelogio();
    relogio = setInterval(() => {
      if (rodada && !rodada.encerrada) {
        $('#hud-tempo').textContent = formatarTempo((performance.now() - rodada.inicio) / 1000);
      }
    }, 100);
  }
  function pararRelogio() {
    clearInterval(relogio);
    relogio = null;
  }

  // ---------- Avisos ----------
  let avisoTimer = null;
  function avisar(texto) {
    const el = $('#aviso');
    el.textContent = texto;
    clearTimeout(avisoTimer);
    if (texto) avisoTimer = setTimeout(() => { el.textContent = ''; }, 2500);
  }

  // ---------- Ranking (salvo neste navegador) ----------
  function mostrarRanking() {
    const ranking = armazenamento.ler('forca.ranking', {});
    $$('#abas-ranking button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.dif === abaRanking)));
    const lista = (ranking[abaRanking] || []).slice().sort(ordenarRanking);
    $('#lista-ranking').innerHTML = lista.length
      ? lista.map((r) => `
          <li class="${r.id === ultimoIdRanking ? 'destaque' : ''}">
            <span class="r-nome">${escapar(r.nome)}<small>${escapar(r.categoria)} · ${r.acertos}/10 · ${formatarTempo(r.tempo)}</small></span>
            <strong>${r.pontos}</strong>
          </li>`).join('')
      : '<li class="vazio">Ninguém jogou nessa dificuldade ainda.</li>';
    mostrarTela('ranking');
  }

  $('#abas-ranking').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-dif]');
    if (!b) return;
    abaRanking = b.dataset.dif;
    mostrarRanking();
  });

  let confirmarLimpeza = null;
  $('#btn-limpar-ranking').addEventListener('click', (e) => {
    const b = e.currentTarget;
    if (!confirmarLimpeza) {
      b.textContent = 'Clique de novo para confirmar';
      confirmarLimpeza = setTimeout(() => { b.textContent = 'Limpar ranking'; confirmarLimpeza = null; }, 3000);
      return;
    }
    clearTimeout(confirmarLimpeza);
    confirmarLimpeza = null;
    b.textContent = 'Limpar ranking';
    const ranking = armazenamento.ler('forca.ranking', {});
    delete ranking[abaRanking];
    armazenamento.gravar('forca.ranking', ranking);
    mostrarRanking();
  });

  // ---------- Navegação ----------
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ir]');
    if (!b) return;
    const destino = b.dataset.ir;
    if (destino === 'ranking') mostrarRanking();
    else if (destino === 'jogar-de-novo') iniciarPartida();
    else if (destino === 'inicio') { montarInicio(); mostrarTela('inicio'); }
  });

  $('#rr-botao').addEventListener('click', proximaRodada);

  let confirmarDesistencia = null;
  $('#btn-desistir').addEventListener('click', (e) => {
    const b = e.currentTarget;
    if (!confirmarDesistencia) {
      b.textContent = 'Clique de novo para desistir';
      confirmarDesistencia = setTimeout(() => { b.textContent = 'Desistir da partida'; confirmarDesistencia = null; }, 3000);
      return;
    }
    clearTimeout(confirmarDesistencia);
    confirmarDesistencia = null;
    b.textContent = 'Desistir da partida';
    pararRelogio();
    rodada = null;
    partida = null;
    $('#resultado-rodada').hidden = true;
    montarInicio();
    mostrarTela('inicio');
  });

  // Teclado físico
  document.addEventListener('keydown', (e) => {
    if (!$('#tela-jogo').classList.contains('ativa') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!$('#resultado-rodada').hidden) {
      if (e.key === 'Enter') { e.preventDefault(); proximaRodada(); }
      return;
    }
    if (e.key.length === 1 && ehLetra(e.key)) {
      e.preventDefault();
      chutar(e.key);
    }
  });

  function escapar(t) {
    return String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  montarInicio();
})();
