// --- ELEMENTOS DE ÁUDIO ---
const musicaMenu = new Audio('assets/audio/musica_menu.mpeg');
const audioIngame1 = new Audio('assets/audio/ingame-audio1.mp3');
const audioIngame2 = new Audio('assets/audio/ingame-audio2.mp3');
const somBatimento = new Audio('assets/audio/batimento.mp3');

const musicaGameplay = null;
const somErro = null;

// Configurações de Loop e Volume
musicaMenu.loop = true;
audioIngame1.loop = false;
audioIngame2.loop = false;

audioIngame1.volume = 0.4;
audioIngame2.volume = 0.4;
somBatimento.volume = 1.0;

if (musicaGameplay) musicaGameplay.loop = true;

function tocarAudio(audio) {
  if (audio) {
    audio.currentTime = 0;
    audio.play().catch(() => {});
  }
}

function pausarAudio(audio) {
  if (audio) {
    audio.pause();
    audio.currentTime = 0;
  }
}

function tentarTocarMenu() {
  if (musicaMenu.paused) {
    musicaMenu.play().catch(() => {});
  }
}
window.addEventListener('load', tentarTocarMenu);
document.addEventListener('click', tentarTocarMenu, { once: true });
document.addEventListener('touchstart', tentarTocarMenu, { once: true });

// --- ELEMENTOS DE TELA ---
const gameContainer = document.getElementById('game-container');
const screenMenu = document.getElementById('screen-menu');
const screenTutorial = document.getElementById('screen-tutorial');
const screenGameplay = document.getElementById('screen-gameplay');
const btnJogar = document.getElementById('btn-jogar');
const btnIniciar = document.getElementById('btn-iniciar');

// Elementos do Seletor de Gore
const checkboxSemGore = document.getElementById('checkbox-sem-gore');
const goreStatusText = document.getElementById('gore-status-text');

const coracaoImg = document.getElementById('coracao');
const comboTxt = document.getElementById('combo-count');
const videoCutscene = document.getElementById('video-cutscene');
const frasesContainer = document.getElementById('frases-container');

// --- LÓGICA DE FILTRO GORE ---
let modoSemGore = false;

function atualizarCaminhosVideos() {
  const pastaBase = modoSemGore ? 'assets/video/no-gore/' : 'assets/video/';
  const sufixo = modoSemGore ? '-ng' : '';

  for (let i = 1; i <= 4; i++) {
    const videoEl = document.getElementById(`gameover-${i}`);
    if (videoEl) {
      videoEl.src = `${pastaBase}gameover${i}${sufixo}.mp4`;
      videoEl.load();
    }
  }

  if (videoCutscene) {
    videoCutscene.src = 'assets/video/cutscene.mp4';
    videoCutscene.load();
  }
}

if (checkboxSemGore) {
  checkboxSemGore.addEventListener('change', (e) => {
    modoSemGore = e.target.checked;
    goreStatusText.innerText = modoSemGore ? 'MODO: SEM GORE' : 'MODO: COM GORE';
    goreStatusText.style.color = modoSemGore ? '#00ff66' : '#ff4d4d';
    atualizarCaminhosVideos();
  });
}

// --- CANVAS DO ECG ---
const canvas = document.getElementById('ecg-canvas');
const ctx = canvas.getContext('2d');

function redimensionarCanvas() {
  canvas.width = gameContainer.clientWidth;
  canvas.height = gameContainer.clientHeight;
}
window.addEventListener('resize', redimensionarCanvas);
window.addEventListener('orientationchange', () => {
  setTimeout(redimensionarCanvas, 100);
});
redimensionarCanvas();

// --- VARIÁVEIS DE JOGO ---
let tentativas = 0;
let jogoAtivo = false;
let animacaoId;
let frasesInterval = null;

let x = 0;
let velocidadeBase = 1.3;
let velocidadeLinha = 1.3;

let tempoProximoPico = 0;
let picoAtivo = false;
let picoAlvoX = 0;
let janelaTolerancia = 350;

let combo = 0;
let tempoEsperaMin = 2400;

function ativarTelaCheia() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(() => {});
  }
  if (screen.orientation && screen.orientation.lock) {
    screen.orientation.lock('landscape').catch(() => {});
  }
}

// --- FLUXO DE TELAS ---
btnJogar.addEventListener('click', (e) => {
  e.target.blur();
  ativarTelaCheia();
  atualizarCaminhosVideos();
  musicaMenu.play().catch(() => {});
  screenMenu.classList.remove('active');
  screenTutorial.classList.add('active');
});

btnIniciar.addEventListener('click', (e) => {
  e.target.blur();
  pausarAudio(musicaMenu);
  tocarAudio(musicaGameplay);

  screenTutorial.classList.remove('active');
  screenGameplay.classList.add('active');
  redimensionarCanvas();
  iniciarPartida();
});

function iniciarPartida() {
  jogoAtivo = true;
  x = 0;
  combo = 0;
  velocidadeLinha = velocidadeBase;
  tempoEsperaMin = 2400;
  comboTxt.innerText = combo;

  pausarAudio(audioIngame1);
  pausarAudio(audioIngame2);
  pausarAudio(somBatimento);

  if (tentativas < 2) {
    tocarAudio(audioIngame1);
  } else {
    tocarAudio(audioIngame2);
  }

  iniciarFrasesFlutuantes();

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  agendarProximoPico();
  loopDesenho();
}

function iniciarFrasesFlutuantes() {
  if (frasesInterval) clearInterval(frasesInterval);
  frasesContainer.innerHTML = '';

  let frasesPool = [];
  let tempoSpawn = 4000;

  if (tentativas === 0) {
    frasesPool = ["acalme-se", "se mantenha FIRME"];
    tempoSpawn = 4000;
  } else if (tentativas === 1) {
    frasesPool = ["controle-se", "não pense no pior..."];
    tempoSpawn = 4000;
  } else {
    frasesPool = [
      "Olá!", 
      "Olá...", 
      "Olá?...", 
      "OLÁ!", 
      "olá?", 
      "Olá...?", 
      "Olá?!",
      "Olá..."
    ];
    tempoSpawn = 1100;
  }

  function criarFrase() {
    if (!jogoAtivo) return;
    const texto = frasesPool[Math.floor(Math.random() * frasesPool.length)];
    const el = document.createElement('div');
    el.className = 'frase-flutuante';
    el.innerText = texto;

    const posX = Math.random() * 65 + 15;
    const posY = Math.random() * 65 + 15;
    el.style.left = `${posX}%`;
    el.style.top = `${posY}%`;

    frasesContainer.appendChild(el);
    setTimeout(() => el.remove(), 3500);
  }

  setTimeout(criarFrase, 500);
  frasesInterval = setInterval(criarFrase, tempoSpawn);
}

function agendarProximoPico() {
  tempoProximoPico = Date.now() + tempoEsperaMin + Math.random() * 500;
  picoAtivo = false;
}

function loopDesenho() {
  if (!jogoAtivo) return;

  let alturaCentro = canvas.height / 2 + (canvas.height * 0.08);
  let xAnterior = x;
  let yAnterior = alturaCentro;

  x += velocidadeLinha;

  if (Date.now() >= tempoProximoPico && !picoAtivo) {
    picoAtivo = true;
    picoAlvoX = x;

    tocarAudio(somBatimento);

    coracaoImg.classList.add('beat');
    setTimeout(() => coracaoImg.classList.remove('beat'), 150);
  }

  let y = alturaCentro;

  if (picoAtivo && Math.abs(x - picoAlvoX) < 40) {
    let progresso = x - picoAlvoX;
    if (progresso < 0) y -= 50;
    else if (progresso < 20) y += 70;
    else y -= 20;
  } else {
    y += (Math.random() - 0.5) * 4;
  }

  ctx.beginPath();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#b30a0a';
  ctx.moveTo(xAnterior, yAnterior);
  ctx.lineTo(x, y);
  ctx.stroke();

  if (picoAtivo && x > picoAlvoX + janelaTolerancia) {
    processarFalha();
    return;
  }

  if (x > canvas.width) {
    x = 0;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    agendarProximoPico();
  }

  animacaoId = requestAnimationFrame(loopDesenho);
}

// --- LÓGICA UNIFICADA DE BATIDA (PC + MOBILE) ---
function registrarBatidaJogador() {
  if (!jogoAtivo) return;

  const distanciaDoPico = Math.abs(x - picoAlvoX);

  if (picoAtivo && distanciaDoPico <= janelaTolerancia) {
    picoAtivo = false;
    combo++;
    comboTxt.innerText = combo;

    coracaoImg.classList.add('hit');
    setTimeout(() => coracaoImg.classList.remove('hit'), 150);

    velocidadeLinha += 0.02;
    if (tempoEsperaMin > 600) {
      tempoEsperaMin -= 10;
    }
  } else {
    processarFalha();
  }
}

// --- CONTROLES PC (ESPAÇO) ---
document.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    if (jogoAtivo) {
      registrarBatidaJogador();
    }
  }
});

// --- CONTROLES MOBILE (TOQUE NA TELA) ---
screenGameplay.addEventListener('touchstart', (e) => {
  e.preventDefault();
  registrarBatidaJogador();
}, { passive: false });

// --- GAME OVER, CUTSCENE & FALHA ---
function processarFalha() {
  jogoAtivo = false;
  cancelAnimationFrame(animacaoId);
  if (frasesInterval) clearInterval(frasesInterval);
  
  pausarAudio(musicaGameplay);
  pausarAudio(audioIngame1);
  pausarAudio(audioIngame2);
  pausarAudio(somBatimento);
  tocarAudio(somErro);

  gameContainer.classList.add('shake', 'flash-dano');

  setTimeout(() => {
    gameContainer.classList.remove('shake', 'flash-dano');
    dispararGameOver();
  }, 400);
}

// --- GERENCIADOR DE VÍDEO SEM PISCADA DE FRAME ---
function tocarVideoCutscene(videoEl, aoTerminar) {
  if (!videoEl) {
    aoTerminar();
    return;
  }

  videoEl.style.display = 'block';
  videoEl.currentTime = 0;

  let finalizado = false;

  function finalizar() {
    if (finalizado) return;
    finalizado = true;

    videoEl.removeEventListener('timeupdate', checarFim);
    videoEl.removeEventListener('ended', finalizar);

    videoEl.pause();
    videoEl.style.display = 'none';
    aoTerminar();
  }

  function checarFim() {
    if (videoEl.duration && videoEl.currentTime >= videoEl.duration - 0.15) {
      finalizar();
    }
  }

  videoEl.addEventListener('timeupdate', checarFim);
  videoEl.addEventListener('ended', finalizar);

  videoEl.play().catch(() => {});
}

function dispararGameOver() {
  tentativas++;
  screenGameplay.classList.remove('active');

  const videoAtual = document.getElementById(`gameover-${tentativas}`);

  tocarVideoCutscene(videoAtual, () => {
    if (tentativas >= 4) {
      rodarCutsceneFinal();
    } else {
      screenGameplay.classList.add('active');
      redimensionarCanvas();
      iniciarPartida();
    }
  });
}

function rodarCutsceneFinal() {
  tocarVideoCutscene(videoCutscene, () => {
    tentativas = 0;
    screenMenu.classList.add('active');
    tocarAudio(musicaMenu);
  });
}
