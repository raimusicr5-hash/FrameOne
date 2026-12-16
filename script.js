// ===== frameone — protótipo =====

const STATUS = ['Pré-produção', 'Gravando', 'Edição', 'Entregue'];

const store = {
  get(chave, padrao) {
    try {
      const v = JSON.parse(localStorage.getItem(chave));
      return v ?? padrao;
    } catch { return padrao; }
  },
  set(chave, valor) {
    try { localStorage.setItem(chave, JSON.stringify(valor)); } catch {}
  }
};

const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

let projetos = store.get('f1_projetos', null);

// Dados de exemplo na primeira vez
if (!projetos) {
  const hoje = new Date();
  const em = (d) => new Date(hoje.getTime() + d * 86400000).toISOString().slice(0, 10);
  projetos = [
    { id: novoId(), nome: 'Ensaio de rua', cliente: 'Pessoal', tipo: 'Foto', data: em(5), status: 'Edição' },
    { id: novoId(), nome: 'Clipe acústico', cliente: 'Banda local', tipo: 'Vídeo', data: em(12), status: 'Pré-produção' }
  ];
  store.set('f1_projetos', projetos);
}

const $ = (sel) => document.querySelector(sel);

function criar(tag, classe, texto) {
  const el = document.createElement(tag);
  if (classe) el.className = classe;
  if (texto !== undefined) el.textContent = texto;
  return el;
}

function formatarData(iso) {
  if (!iso) return 'Sem data';
  const [a, m, d] = iso.split('-');
  return `${d}/${m}/${a}`;
}

const salvar = () => store.set('f1_projetos', projetos);

// ===== Navegação com animação =====
// A tela atual encolhe até o botão do menu clicado; a nova tela sai desse botão, encolhida, e cresce até o lugar dela.
const reduzMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let animando = false;
let semAnimacao = false; // usado na abertura da página

function itensDaTela(view) {
  const lista = [];
  [...view.children].forEach((el) => {
    if (el.classList.contains('cards')) lista.push(...el.children);
    else lista.push(el);
  });
  return lista;
}

function trocarTela(btn) {
  const destino = $('#view-' + btn.dataset.view);
  const atual = document.querySelector('.view.active');
  if (animando || destino === atual) return;

  const marcarMenu = () => {
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
  };

  // Sem animação: abertura da página ou quem prefere menos movimento
  if (semAnimacao || reduzMovimento || !atual) {
    atual && atual.classList.remove('active');
    destino.classList.add('active');
    marcarMenu();
    return;
  }

  animando = true;
  marcarMenu();

  // 1) Itens da tela atual vão até o botão clicado
  const alvo = btn.getBoundingClientRect();
  const alvoX = alvo.left + alvo.width / 2;
  const alvoY = alvo.top + alvo.height / 2;
  const saindo = itensDaTela(atual);
  const saidas = saindo.map((el, i) => {
    const r = el.getBoundingClientRect();
    const dx = alvoX - (r.left + r.width / 2);
    const dy = alvoY - (r.top + r.height / 2);
    return el.animate(
      [
        { transform: 'translate(0, 0) scale(1)', opacity: 1 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.15)`, opacity: 0 }
      ],
      { duration: 380, delay: Math.min(i * 40, 200), easing: 'cubic-bezier(.5, 0, .75, 0)', fill: 'forwards' }
    );
  });

  Promise.all(saidas.map((a) => a.finished)).then(() => {
    // 2) Troca a tela e os novos itens entram da esquerda para a direita
    saidas.forEach((a) => a.cancel());
    atual.classList.remove('active');
    destino.classList.add('active');
    window.scrollTo(0, 0);

    // Os novos itens saem encolhidos do botão clicado e crescem até o lugar deles
    const botao = btn.getBoundingClientRect();
    const origemX = botao.left + botao.width / 2;
    const origemY = botao.top + botao.height / 2;
    itensDaTela(destino).forEach((el, i) => {
      const r = el.getBoundingClientRect();
      const dx = origemX - (r.left + r.width / 2);
      const dy = origemY - (r.top + r.height / 2);
      el.animate(
        [
          { transform: `translate(${dx}px, ${dy}px) scale(0.15)`, opacity: 0 },
          { transform: 'translate(0, 0) scale(1)', opacity: 1 }
        ],
        { duration: 480, delay: Math.min(i * 60, 300), easing: 'cubic-bezier(.2, .8, .2, 1)', fill: 'backwards' }
      );
    });
    animando = false; // pode clicar de novo enquanto os itens ainda entram
  }).catch(() => {
    atual.classList.remove('active');
    destino.classList.add('active');
    animando = false;
  });
}

document.querySelectorAll('.nav-btn').forEach((btn) => {
  btn.addEventListener('click', () => trocarTela(btn));
});

// ===== Cards de projeto =====
function cardProjeto(p) {
  const card = criar('div', 'card');
  card.append(criar('h3', '', p.nome));
  card.append(criar('div', 'meta', `${p.cliente || 'Sem cliente'} · entrega ${formatarData(p.data)}`));
  card.append(criar('span', 'tag', `${p.tipo} · ${p.status}`));

  const row = criar('div', 'row');
  const sel = document.createElement('select');
  STATUS.forEach((s) => {
    const o = criar('option', '', s);
    if (s === p.status) o.selected = true;
    sel.append(o);
  });
  sel.addEventListener('change', () => { p.status = sel.value; salvar(); renderProjetos(); });

  const del = criar('button', 'icon-btn', 'Excluir');
  del.addEventListener('click', () => {
    projetos = projetos.filter((x) => x.id !== p.id);
    salvar(); renderProjetos();
  });
  row.append(sel, del);
  card.append(row);
  return card;
}

// ===== Render =====
function renderProjetos() {
  const lista = $('#projetos-lista');
  lista.replaceChildren();
  if (!projetos.length) lista.append(criar('p', 'empty', 'Adicione seu primeiro projeto acima.'));
  projetos.forEach((p) => lista.append(cardProjeto(p)));
}

// ===== Tipo do projeto: escolher um ou mais serviços =====
const botoesTipo = [...document.querySelectorAll('#p-tipos .seg-btn')];

function tiposEscolhidos() {
  return botoesTipo.filter((b) => b.classList.contains('active')).map((b) => b.dataset.servico);
}

function marcarTipos(lista) {
  botoesTipo.forEach((b) => {
    const ativo = lista.includes(b.dataset.servico);
    b.classList.toggle('active', ativo);
    b.setAttribute('aria-pressed', ativo);
  });
}

botoesTipo.forEach((btn) => {
  btn.addEventListener('click', () => {
    const ativo = btn.classList.contains('active');
    if (ativo && tiposEscolhidos().length === 1) return; // mantém pelo menos um
    btn.classList.toggle('active', !ativo);
    btn.setAttribute('aria-pressed', !ativo);
  });
});

// ===== Formulário de projeto =====
$('#form-projeto').addEventListener('submit', (e) => {
  e.preventDefault();
  projetos.unshift({
    id: novoId(),
    nome: $('#p-nome').value.trim(),
    cliente: $('#p-cliente').value.trim(),
    tipo: tiposEscolhidos().join(' + '),
    data: $('#p-data').value,
    status: STATUS[0]
  });
  e.target.reset();
  marcarTipos(['Fotografia']);
  salvar(); renderProjetos();
});

renderProjetos();


// ===== Abrir uma aba direto pelo endereço (ex.: index.html#servicos) =====
const abaInicial = location.hash.slice(1);
if (abaInicial) {
  const botao = document.querySelector(`.nav-btn[data-view="${abaInicial}"]`);
  if (botao) { semAnimacao = true; botao.click(); semAnimacao = false; }
}

// ===== Botão da Home: "Conheça meu trabalho" leva para Serviços (por enquanto) =====
$('#btn-trabalho').addEventListener('click', () => {
  document.querySelector('.nav-btn[data-view="servicos"]').click();
});

// ===== Pacotes: escolher um ou mais serviços =====
const SERVICOS = {
  foto: {
    nome: 'Fotografia',
    planos: {
      Essencial: { itens: ['1 hora de sessão', '15 fotos editadas', '1 locação'], dias: 7 },
      Completo: { itens: ['2 horas de sessão', '40 fotos editadas', 'Até 2 locações', 'Galeria online'], dias: 5 },
      Premium: { itens: ['4 horas de sessão', '80 fotos editadas', 'Várias locações', 'Fotos impressas', 'Reels curto de brinde'], dias: 3 }
    }
  },
  video: {
    nome: 'Vídeo',
    planos: {
      Essencial: { itens: ['1 vídeo curto (até 60s)', 'Edição básica com trilha'], dias: 5 },
      Completo: { itens: ['3 reels para redes sociais', '2 horas de captação', 'Trilha e legendas'], dias: 7 },
      Premium: { itens: ['Vídeo institucional (até 3 min)', 'Roteiro e captação de 4 horas', 'Correção de cor'], dias: 15 }
    }
  },
  stories: {
    nome: 'Stories',
    planos: {
      Essencial: { itens: ['5 stories criativos', 'Edição com trilha e texto'], dias: 5 },
      Completo: { itens: ['10 stories por mês', 'Roteiro e gravação de 2 horas', 'Legendas e identidade visual'], dias: 7 },
      Premium: { itens: ['20 stories por mês', 'Planejamento de conteúdo', 'Gravação de 4 horas', 'Edição completa'], dias: 10 }
    }
  }
};
const ORDEM_SERVICOS = ['foto', 'video', 'stories'];
const NOMES_PLANOS = ['Essencial', 'Completo', 'Premium'];
const selecionados = new Set(['foto']);

function renderPacotes() {
  const lista = $('#pacotes-lista');
  lista.replaceChildren();
  const escolhidos = ORDEM_SERVICOS.filter((s) => selecionados.has(s));
  const varios = escolhidos.length > 1;

  NOMES_PLANOS.forEach((plano) => {
    const destaque = plano === 'Completo';
    const card = criar('div', destaque ? 'card pacote destaque' : 'card pacote');
    if (destaque) card.append(criar('span', 'selo', 'Recomendado'));
    card.append(criar('h3', '', plano));
    card.append(criar('div', 'preco', 'Valor sob consulta'));

    const ul = criar('ul', 'lista');
    let dias = 0;
    escolhidos.forEach((s) => {
      const dados = SERVICOS[s].planos[plano];
      dias = Math.max(dias, dados.dias);
      if (varios) ul.append(criar('li', 'sub', SERVICOS[s].nome));
      dados.itens.forEach((i) => ul.append(criar('li', '', i)));
    });
    ul.append(criar('li', 'entrega', `Entrega em ${dias} dias`));
    card.append(ul);

    const btn = criar('button', 'btn', 'Quero este');
    btn.type = 'button';
    card.append(btn);
    lista.append(card);
  });
}

document.querySelectorAll('#pacotes-seg .seg-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const s = btn.dataset.servico;
    if (selecionados.has(s)) {
      if (selecionados.size === 1) return; // mantém pelo menos um selecionado
      selecionados.delete(s);
    } else {
      selecionados.add(s);
    }
    btn.classList.toggle('active', selecionados.has(s));
    btn.setAttribute('aria-pressed', selecionados.has(s));
    renderPacotes();
  });
});

renderPacotes();