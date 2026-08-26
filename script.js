let input = document.querySelector('#input');
let btnPesquisar = document.querySelector('#btnPesquisar');

let btnFechar = document.querySelector('#btnFechar');
let campoErro = document.querySelector('.campoErro');
let erroMsg = document.querySelector('#erroMsg');

let campo = document.querySelectorAll('.campo');

let numPokemon = document.querySelector('#numPokemon');
let nome = document.querySelector('#nome');
let peso = document.querySelector('#peso');
let altura = document.querySelector('#altura');
let tipos = document.querySelector('#tipos');
let hp = document.querySelector('#hp');
let ataque = document.querySelector('#ataque');
let defesa = document.querySelector('#defesa');
let velocidade = document.querySelector('#velocidade');
let img = document.querySelector('#img');

// Loading Bar elements
let barContainer = document.querySelector('#barContainer');
let barStatus = document.querySelector('#barStatus');
let barPercentage = document.querySelector('#barPercentage');
let barFill = document.querySelector('#barFill');

let progressInterval = null;

// ==========================================
// CACHE MANAGEMENT (MEMÓRIA & LOCALSTORAGE)
// ==========================================
const CACHE_KEY = 'pokedex_cache_v1';

function getCache() {
    try {
        const stored = localStorage.getItem(CACHE_KEY);
        return stored ? JSON.parse(stored) : {};
    } catch (e) {
        console.warn('Erro ao ler cache:', e);
        return {};
    }
}

function salvarNoCache(data) {
    try {
        const cache = getCache();
        // Armazena tanto pelo nome (minúsculo) quanto pelo ID do Pokémon
        if (data && data.name && data.id) {
            cache[data.name.toLowerCase()] = data;
            cache[data.id.toString()] = data;
            localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
        }
    } catch (e) {
        console.warn('Erro ao salvar no cache:', e);
    }
}

function buscarNoCache(pesquisa) {
    const cache = getCache();
    const termo = pesquisa.trim().toLowerCase();
    return cache[termo] || null;
}

// ==========================================
// FUNÇÕES DE INTERFACE & EXIBIÇÃO
// ==========================================
function esconderCampos() {
    campo.forEach(item => {
        item.style.display = 'none';
    });
}

function exibirCampos() {
    campo.forEach(item => {
        item.style.display = 'flex';
    });
}

function exibirErro(mensagem) {
    esconderCampos();
    campoErro.style.display = 'flex';
    erroMsg.textContent = mensagem;
}

function esconderErro() {
    campoErro.style.display = 'none';
}

function esconderBarraProgresso() {
    if (barContainer) {
        barContainer.style.display = 'none';
    }
}

btnFechar.onclick = () => {
    esconderErro();
};

function iniciarBarraProgresso(mensagemInicial = 'BUSCANDO POKÉMON...') {
    if (!barContainer) return;
    
    esconderCampos();
    esconderErro();
    
    barContainer.style.display = 'flex';
    barFill.className = 'bar-fill';
    barFill.style.width = '0%';
    barStatus.textContent = mensagemInicial;
    barPercentage.textContent = '0%';
    
    let currentPercent = 0;
    if (progressInterval) clearInterval(progressInterval);
    
    progressInterval = setInterval(() => {
        if (currentPercent < 85) {
            currentPercent += Math.floor(Math.random() * 12) + 5;
            if (currentPercent > 85) currentPercent = 85;
            barFill.style.width = `${currentPercent}%`;
            barPercentage.textContent = `${currentPercent}%`;
        }
    }, 60);
}

function finalizarBarraSucesso(mensagemSucesso = 'DADOS CARREGADOS!', callback) {
    if (progressInterval) clearInterval(progressInterval);
    
    barFill.style.width = '100%';
    barFill.classList.add('success');
    barStatus.textContent = mensagemSucesso;
    barPercentage.textContent = '100%';
    
    setTimeout(() => {
        esconderBarraProgresso();
        if (callback) callback();
    }, 300);
}

function finalizarBarraErro(mensagemErro) {
    if (progressInterval) clearInterval(progressInterval);
    
    barFill.style.width = '100%';
    barFill.classList.add('error');
    barStatus.textContent = 'FALHA NA BUSCA!';
    barPercentage.textContent = '100%';
    
    setTimeout(() => {
        esconderBarraProgresso();
        exhibirErroComLimpeza(mensagemErro);
    }, 450);
}

function exhibirErroComLimpeza(mensagem) {
    exibirErro(mensagem);
    numPokemon.textContent = "";
    nome.textContent = "";
    peso.textContent = "";
    altura.textContent = "";
    tipos.textContent = "";
    hp.textContent = "";
    ataque.textContent = "";
    defesa.textContent = "";
    velocidade.textContent = "";
    img.innerHTML = "";
}

function renderizarPokemon(data) {
    exibirCampos();
    numPokemon.textContent = `#${data.id.toString().padStart(3, '0')}`;
    nome.textContent = data.name.toUpperCase();
    peso.textContent = `${data.weight / 10} kg`;
    altura.textContent = `${data.height / 10} m`;

    const listaTipos = data.types.map(item => {
        return item.type.name.toUpperCase();
    });

    tipos.textContent = listaTipos.join(", ");

    const auxHp = data.stats.find(item => item.stat.name === "hp");
    hp.textContent = auxHp ? auxHp.base_stat : "-";

    const auxAtaque = data.stats.find(item => item.stat.name === "attack");
    ataque.textContent = auxAtaque ? auxAtaque.base_stat : "-";

    const auxDefesa = data.stats.find(item => item.stat.name === "defense");
    defesa.textContent = auxDefesa ? auxDefesa.base_stat : "-";

    const auxVelocidade = data.stats.find(item => item.stat.name === "speed");
    velocidade.textContent = auxVelocidade ? auxVelocidade.base_stat : "-";

    let spriteUrl = data.sprites.front_default || data.sprites.other?.['official-artwork']?.front_default || '';
    
    if (spriteUrl) {
        img.innerHTML = `<img src="${spriteUrl}" alt="Imagem do Pokémon ${data.name}" class="pokemon-sprite">`;
    } else {
        img.innerHTML = `<span class="no-sprite">Sem Imagem</span>`;
    }
}

// ==========================================
// FUNÇÃO DE PESQUISA COM SUPORTE A CACHE
// ==========================================
function realizarPesquisa() {
    let pesquisa = input.value.trim().toLowerCase();

    if (pesquisa === "") {
        esconderBarraProgresso();
        exhibirErroComLimpeza('Você precisa inserir algo no campo de pesquisa!');
        return;
    }

    // 1. Verifica se os dados do Pokémon já estão salvos em cache
    const pokemonCached = buscarNoCache(pesquisa);

    if (pokemonCached) {
        // Se estiver em cache, exibe instantaneamente usando a barra de progresso rápida
        iniciarBarraProgresso('CARREGANDO DO CACHE...');
        finalizarBarraSucesso('CARREGADO DO CACHE! (INSTANTÂNEO)', () => {
            renderizarPokemon(pokemonCached);
        });
        return;
    }

    // 2. Se não estiver em cache, realiza a requisição na PokeAPI
    iniciarBarraProgresso('BUSCANDO NA POKÉAPI...');

    let endereco = `https://pokeapi.co/api/v2/pokemon/${pesquisa}`;

    fetch(endereco)
        .then(response => {
            if (!response.ok) {
                throw new Error('Pokémon não encontrado');
            }
            return response.json();
        })
        .then(data => {
            // Salva a pesquisa bem sucedida no cache
            salvarNoCache(data);

            finalizarBarraSucesso('DADOS CARREGADOS!', () => {
                renderizarPokemon(data);
            });
        })
        .catch(error => {
            console.error(error);
            finalizarBarraErro('Pokémon não encontrado...');
        });
}

btnPesquisar.onclick = realizarPesquisa;

input.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        realizarPesquisa();
    }
});

// Inicialmente esconde os campos, erro e barra de progresso
esconderCampos();
esconderErro();
esconderBarraProgresso();