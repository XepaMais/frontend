// Feiras dos feirantes.
// Feirante logado: as feiras ficam na API (/api/feiras/feirante/{idConta}) e aparecem no mapa do consumidor.
// Modo demonstração: ficam só neste navegador.
// Nos dois casos uma cópia fica no localStorage, para as telas que leem a lista na hora (produto, frete...).
import { requisicaoApi, enviarJson, enviarImagem, excluirNaApi, urlDaApi } from '@/compartilhado/servicos/api';
import { ehDoFeiranteAtual, idFeiranteAtual } from '@/compartilhado/servicos/autenticacao';

const CHAVE_FEIRAS = 'feirasFeirante';

// Remove as feiras de exemplo antigas.
const NOMES_EXEMPLO = { 1: 'Rocinha do tio', 2: 'BemBom', 3: 'Fazendinha' };

// O formulário usa nomes de dias; a API usa 1=segunda ... 7=domingo.
const DIAS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

function ehExemplo(feira) {
  return NOMES_EXEMPLO[feira.id] === feira.nome;
}

function estaLogado() {
  return idFeiranteAtual() !== 'demo';
}

function caminho(resto = '') {
  return `/feiras/feirante/${idFeiranteAtual()}${resto}`;
}

// Todas as feiras guardadas neste navegador (frete, perfil do feirante...).
export function carregarTodasFeiras() {
  const feiras = JSON.parse(localStorage.getItem(CHAVE_FEIRAS)) || [];

  return feiras.filter((feira) => !ehExemplo(feira));
}

// Só as feiras do feirante logado (cópia local). Conta nova: lista vazia.
export function carregarFeiras() {
  return carregarTodasFeiras().filter(ehDoFeiranteAtual);
}

// Recebe a lista do feirante logado e mantém as feiras dos outros feirantes.
export function salvarFeiras(feiras) {
  const dono = idFeiranteAtual();
  const outras = carregarTodasFeiras().filter((feira) => !ehDoFeiranteAtual(feira));
  const minhas = feiras.map((feira) => ({ ...feira, idFeirante: dono }));

  localStorage.setItem(CHAVE_FEIRAS, JSON.stringify([...minhas, ...outras]));
}

// Formulário → API.
function paraApi(dados) {
  const [cidade, uf] = (dados.cidade || '').split(' - ').map((parte) => parte.trim());

  return {
    nome: dados.nome,
    endereco: dados.rua || dados.endereco,
    numero: dados.numero,
    cep: dados.cep,
    cidade,
    uf,
    dias: (dados.dias || []).map((dia) => DIAS.indexOf(dia) + 1).filter((dia) => dia > 0),
    horarioInicio: dados.horarioInicio || null,
    horarioFim: dados.horarioFim || null,
    latitude: dados.latitude,
    longitude: dados.longitude,
    // Endereço da foto da feira ("/api/imagens/12"); "" tira a foto; null mantém a atual.
    imagem: typeof dados.imagem === 'string' ? dados.imagem : null,
    // Quem atende na barraca nessa feira (fica na API e aparece no perfil do feirante).
    funcionarios: (dados.funcionarios || []).filter((nome) => nome && nome.trim()),
  };
}

// API → formato usado nas telas. Funcionários e foto vêm da API (feiras antigas: da cópia local).
function daApi(feira, funcionariosAntigos = [], imagemAntiga = '') {
  const funcionarios = feira.funcionarios?.length ? feira.funcionarios : funcionariosAntigos;
  const imagem = feira.imagem ? urlDaApi(feira.imagem) : imagemAntiga;
  const inicio = feira.horarioInicio?.slice(0, 5) || '';
  const fim = feira.horarioFim?.slice(0, 5) || '';
  const cep = feira.cep ? `${feira.cep.slice(0, 5)}-${feira.cep.slice(5)}` : '';

  return {
    id: feira.id,
    nome: feira.nome,
    rua: feira.endereco,
    numero: feira.numero || '',
    endereco: feira.numero ? `${feira.endereco}, ${feira.numero}` : feira.endereco,
    cep,
    cidade: feira.uf ? `${feira.cidade} - ${feira.uf}` : feira.cidade,
    latitude: Number(feira.latitude),
    longitude: Number(feira.longitude),
    dias: (feira.dias || []).map((dia) => DIAS[dia - 1]).filter(Boolean),
    horarioInicio: inicio,
    horarioFim: fim,
    horario: inicio && fim ? `${inicio} às ${fim}` : '',
    imagem: imagem || '',
    funcionarios,
  };
}

function funcionariosLocais(id) {
  return carregarFeiras().find((feira) => feira.id === id)?.funcionarios || [];
}

function imagemLocal(id) {
  return carregarFeiras().find((feira) => feira.id === id)?.imagem || '';
}

// Foto nova (data URL) de feirante logado: sobe para a API e fica só o endereço.
async function comFotoEnviada(dados) {
  if (!dados.imagem || !dados.imagem.startsWith('data:')) return dados;
  return { ...dados, imagem: await enviarImagem(dados.imagem) };
}

// Lista as feiras do feirante (da API quando logado) e atualiza a cópia local.
export async function buscarMinhasFeiras() {
  if (!estaLogado()) return carregarFeiras();

  const lista = await requisicaoApi(caminho());
  const feiras = lista.map((feira) => daApi(feira, funcionariosLocais(feira.id), imagemLocal(feira.id)));

  // Funcionários cadastrados antes (só neste navegador): envia para a API uma vez.
  lista.forEach((feiraApi, indice) => {
    if (!feiraApi.funcionarios?.length && feiras[indice].funcionarios.length) {
      enviarJson(caminho(`/${feiraApi.id}`), paraApi(feiras[indice]), 'PUT').catch(() => {});
    }
  });

  salvarFeiras(feiras);
  return feiras;
}

export async function criarFeira(dados) {
  if (!estaLogado()) {
    const feira = { id: Date.now(), ...dados };
    salvarFeiras([...carregarFeiras(), feira]);
    return feira;
  }

  const dadosComFoto = await comFotoEnviada(dados);
  const salva = await enviarJson(caminho(), paraApi(dadosComFoto));
  const feira = daApi(salva, dados.funcionarios, urlDaApi(dadosComFoto.imagem));
  salvarFeiras([...carregarFeiras(), feira]);
  return feira;
}

export async function atualizarFeira(id, dados) {
  let feira;
  if (estaLogado()) {
    const dadosComFoto = await comFotoEnviada(dados);
    const salva = await enviarJson(caminho(`/${id}`), paraApi(dadosComFoto), 'PUT');
    // Foto removida: não volta para a da cópia local.
    feira = daApi({ ...salva, imagem: dadosComFoto.imagem ? salva.imagem : null }, dados.funcionarios, urlDaApi(dadosComFoto.imagem));
  } else {
    feira = { ...carregarFeiras().find((item) => item.id === id), ...dados, id };
  }

  salvarFeiras(carregarFeiras().map((item) => (item.id === id ? feira : item)));
  return feira;
}

export async function excluirFeira(id) {
  if (estaLogado()) await excluirNaApi(caminho(`/${id}`));
  salvarFeiras(carregarFeiras().filter((feira) => feira.id !== id));
}
