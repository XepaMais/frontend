import { useState, useEffect, useRef } from 'react'
import { ExternalLink, MapPin, X } from 'lucide-react'
import { GoogleMap, useJsApiLoader, MarkerF, InfoWindowF } from '@react-google-maps/api'
import Styles from '../estilos/MapU.module.css'
import Modal from '@/compartilhado/componentes/modal/Modal'
import logoXepa from '@/assets/imagens/gerais/logo-colorida.png'
import { GOOGLE_MAPS_LOADER } from '@/compartilhado/servicos/googleMaps'
import BarraPesquisa from '@/compartilhado/componentes/barra-pesquisa/BarraPesquisa'
import { buscarFeirasPorNome, listarFeiras } from '@/modulos/usuario/servicos/feiras'
import { buscarCep, coordenadasDoCep, geocodificarEndereco } from '@/compartilhado/servicos/localizacao'
import { carregarTodasFeiras } from '@/modulos/feirante/servicos/feirasFeirante'

const NOMES_DIAS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

// Quantas feiras aparecem na lista "Feiras perto de".
const FEIRAS_PERTO_DO_CEP = 5;

// Link do Google Maps com o endereço da feira (abre o app no celular).
function linkGoogleMaps(feira) {
  const parametros = new URLSearchParams({ api: '1', query: feira.enderecoCompleto || feira.nome });
  return `https://www.google.com/maps/search/?${parametros}`;
}

// Distância em linha reta (Haversine), em km.
function distanciaKm(a, b) {
  const rad = (grau) => (grau * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

function formatarDistancia(km) {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km`;
}

// Resultados do Google que são só a cidade/estado: longe demais para medir distância.
const TIPOS_AMPLOS = ['locality', 'administrative_area_level_1', 'administrative_area_level_2', 'country'];

// Geocodificador do Google (quando o mapa já carregou). Se a chave não permitir, devolve null.
async function geocodificarNoGoogle(endereco) {
  if (!window.google?.maps?.Geocoder) return null;
  try {
    const { results } = await new window.google.maps.Geocoder().geocode({ address: endereco, region: 'br' });
    const preciso = results.find((resultado) => !resultado.types.some((tipo) => TIPOS_AMPLOS.includes(tipo)));
    if (!preciso) return null;
    const local = preciso.geometry.location;
    return { latitude: local.lat(), longitude: local.lng() };
  } catch {
    return null;
  }
}

async function geocodificarSemErro(endereco, perto) {
  try {
    return await geocodificarEndereco(endereco, perto);
  } catch {
    return null;
  }
}

async function coordenadasDoCepSemErro(cep) {
  try {
    return await coordenadasDoCep(cep);
  } catch {
    return null;
  }
}

// Posição do CEP, da fonte mais precisa para a menos precisa. Nunca usa só a cidade:
// o centro da cidade (ex.: a Sé em São Paulo) deixaria as distâncias erradas.
async function localizarCep(cep, dados) {
  const tentativas = [
    () => coordenadasDoCepSemErro(cep),
    () => geocodificarNoGoogle(`${cep.slice(0, 5)}-${cep.slice(5)}, Brasil`),
    () => geocodificarSemErro([dados.logradouro, dados.bairro, dados.cidade, dados.uf].filter(Boolean).join(', ')),
    // O OpenStreetMap muitas vezes não conhece o bairro, mas acha a rua na cidade.
    () => dados.logradouro && geocodificarSemErro([dados.logradouro, dados.cidade, dados.uf].join(', ')),
    () => dados.bairro && geocodificarSemErro([dados.bairro, dados.cidade, dados.uf].join(', ')),
  ];

  for (const tentar of tentativas) {
    const local = await tentar();
    if (local) return local;
  }
  return null;
}

// De quanto em quanto tempo o mapa busca feiras novas enquanto está aberto.
const ATUALIZAR_A_CADA_MS = 60000;

function temPosicao(feira) {
  return Number.isFinite(feira.position.lat) && Number.isFinite(feira.position.lng);
}

// Feiras do modo demonstração (só neste navegador): já vêm com dias em texto e horário pronto.
function feiraLocalParaMapa(feira) {
  return {
    id: `local-${feira.id}`,
    nome: feira.nome,
    descricao: [feira.endereco || feira.rua, feira.cidade].filter(Boolean).join(' - '),
    enderecoCompleto: [feira.endereco || feira.rua, feira.cidade, feira.cep, 'Brasil'].filter(Boolean).join(', '),
    dias: (feira.dias || []).length === 7 ? 'Todos os dias' : (feira.dias || []).join(', '),
    horario: feira.horario || '',
    position: { lat: Number(feira.latitude), lng: Number(feira.longitude) },
  };
}

// Mapa geral: todas as feiras da API + as do modo demonstração que ainda não estão na API.
async function carregarFeirasDoMapa() {
  const daApi = (await listarFeiras()).map(feiraParaMapa).filter(temPosicao);
  const idsApi = new Set(daApi.map((feira) => feira.id));
  const nomesApi = new Set(daApi.map((feira) => normalizar(feira.nome)));
  const locais = carregarTodasFeiras()
    // A mesma feira já veio da API: não repete no mapa nem na lista.
    .filter((feira) => !idsApi.has(feira.id) && !nomesApi.has(normalizar(feira.nome || '')) && feira.latitude != null)
    .map(feiraLocalParaMapa)
    .filter(temPosicao);

  return [...daApi, ...locais];
}

// A API manda latitude/longitude, horários "07:00:00" e dias 1=segunda ... 7=domingo;
// o mapa usa position, "07:00" e o texto dos dias.
function feiraParaMapa(feira) {
  const inicio = feira.horarioInicio?.slice(0, 5);
  const fim = feira.horarioFim?.slice(0, 5);
  const dias = (feira.dias ?? []).map((dia) => NOMES_DIAS[dia - 1]).filter(Boolean);

  return {
    id: feira.id,
    nome: feira.nome,
    descricao: [feira.endereco, feira.cidade].filter(Boolean).join(' - '),
    enderecoCompleto: [
      [feira.endereco, feira.numero].filter(Boolean).join(', '),
      [feira.cidade, feira.uf].filter(Boolean).join(' - '),
      feira.cep,
      'Brasil',
    ].filter(Boolean).join(', '),
    dias: dias.length === 7 ? 'Todos os dias' : dias.join(', '),
    horario: inicio && fim ? `${inicio} às ${fim}` : '',
    position: { lat: Number(feira.latitude), lng: Number(feira.longitude) },
  };
}

// Compara nomes sem acento e sem diferença de maiúsculas.
function normalizar(texto) {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('pt-BR').trim();
}

function MapPage() {
  const { isLoaded } = useJsApiLoader(GOOGLE_MAPS_LOADER);

  const [busca, setBusca] = useState('');
  const [aviso, setAviso] = useState('');
  const [feiraSelecionada, setFeiraSelecionada] = useState(null);
  // Resultado da busca por CEP: onde fica o CEP e as feiras mais perto dele.
  const [resultadoCep, setResultadoCep] = useState(null);

  // O centro do mapa começa na posição padrão, mas mudará para a do usuário
  const [mapCenter, setMapCenter] = useState({
    lat: -23.5280859,
    lng: -46.6917602,
  });

  // Posição GPS do usuário.
  const [userPosition, setUserPosition] = useState(null);

  // Todas as feiras cadastradas: quando um feirante adiciona uma feira, ela aparece aqui
  // (ao abrir o mapa, ao voltar para a aba e a cada minuto com a tela aberta).
  const [feiras, setFeiras] = useState([]);

  // Mapa do Google (para enquadrar as feiras) e se a pessoa já mexeu nele (busca ou arrastar).
  const [mapa, setMapa] = useState(null);
  const pessoaMexeu = useRef(false);

  // Ao abrir, enquadra todas as feiras (e a posição do usuário) para os marcadores ficarem à vista.
  // Depois que a pessoa busca ou arrasta o mapa, não mexe mais.
  useEffect(() => {
    if (!mapa || pessoaMexeu.current || feiras.length === 0) return;

    const limites = new window.google.maps.LatLngBounds();
    feiras.forEach((feira) => limites.extend(feira.position));
    if (userPosition) limites.extend(userPosition);
    mapa.fitBounds(limites, 60);
    // Só uma feira: não deixa o zoom chegar perto demais.
    if (feiras.length === 1 && !userPosition) mapa.setZoom(15);
  }, [mapa, feiras.length, userPosition]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let ativo = true;
    let jaAvisou = false;

    const atualizar = () => {
      carregarFeirasDoMapa()
        .then((lista) => {
          if (ativo) setFeiras(lista);
        })
        .catch((erro) => {
          // Avisa só uma vez; nas próximas tentativas mantém as feiras que já estão no mapa.
          if (ativo && !jaAvisou) {
            jaAvisou = true;
            setAviso(erro.message);
          }
        });
    };
    const aoVoltarParaAba = () => {
      if (document.visibilityState === 'visible') atualizar();
    };

    atualizar();
    const relogio = setInterval(aoVoltarParaAba, ATUALIZAR_A_CADA_MS);
    document.addEventListener('visibilitychange', aoVoltarParaAba);

    return () => {
      ativo = false;
      clearInterval(relogio);
      document.removeEventListener('visibilitychange', aoVoltarParaAba);
    };
  }, []);

  // Pega a posição ao abrir a tela.
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const dadosPosicao = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };
          // Centraliza o mapa no usuário e salva a posição dele para o marcador azul
          setMapCenter(dadosPosicao);
          setUserPosition(dadosPosicao);
        },
        () => {
          console.log("O usuário negou a permissão de localização ou o GPS está desligado.");
        }
      );
    }
  }, []);

  // A barra aceita CEP (8 números), o nome de uma feira ou um bairro/rua/cidade.
  const buscar = () => {
    const texto = busca.trim();
    if (!texto) return;

    const semSeparadores = texto.replace(/[\s.-]/g, '');
    if (/^\d{8}$/.test(semSeparadores)) {
      buscarRegiaoPorCep(semSeparadores);
    } else {
      buscarFeiraPorNome(texto);
    }
  };

  // Busca por CEP caso o usuário queira pesquisar outra região
  // ViaCEP dá o endereço e o OpenStreetMap dá a posição (não depende da chave do Google).
  const buscarRegiaoPorCep = async (valor) => {
    try {
      const dados = await buscarCep(valor);
      if (!dados) {
        setAviso('Não encontramos este CEP. Confira os números.');
        return;
      }

      const regiao = [dados.bairro, dados.cidade].filter(Boolean).join(', ') || valor;
      const local = await localizarCep(valor, dados);

      if (!local) {
        // Sem posição: mostra as feiras da mesma cidade, se houver.
        const cidade = normalizar(dados.cidade || '');
        const daCidade = cidade ? feiras.filter((feira) => normalizar(feira.descricao).includes(cidade)) : [];
        if (daCidade.length === 0) {
          setAviso('Não conseguimos achar este CEP no mapa. Tente outro.');
          return;
        }
        setResultadoCep({
          titulo: `CEP ${valor.slice(0, 5)}-${valor.slice(5)}`,
          regiao,
          posicao: null,
          feiras: daCidade.slice(0, FEIRAS_PERTO_DO_CEP),
        });
        pessoaMexeu.current = true;
        setMapCenter(daCidade[0].position);
        setFeiraSelecionada(daCidade[0]);
        return;
      }

      mostrarFeirasPerto(
        { lat: local.latitude, lng: local.longitude },
        `CEP ${valor.slice(0, 5)}-${valor.slice(5)}`,
        regiao,
      );
    } catch {
      setAviso('Não foi possível buscar o CEP agora. Tente novamente.');
    }
  };

  // Distâncias sempre a partir do lugar que a pessoa digitou (CEP ou bairro), não da posição dela.
  const mostrarFeirasPerto = (posicao, titulo, regiao) => {
    const maisPerto = feiras
      .map((feira) => ({ ...feira, distancia: distanciaKm(posicao, feira.position) }))
      .sort((a, b) => a.distancia - b.distancia)
      .slice(0, FEIRAS_PERTO_DO_CEP);

    pessoaMexeu.current = true;
    setResultadoCep({ titulo, regiao, posicao, feiras: maisPerto });
    setMapCenter(posicao);
    // Já abre a feira mais perto do lugar digitado.
    setFeiraSelecionada(maisPerto[0] || null);
  };

  // Bairro, rua ou cidade digitados: acha o lugar e lista as feiras mais perto dele.
  const buscarLugar = async (texto) => {
    const local =
      (await geocodificarNoGoogle(`${texto}, Brasil`)) ||
      (await geocodificarSemErro(texto, { lat: mapCenter.lat, lng: mapCenter.lng }));

    if (!local) return false;

    mostrarFeirasPerto({ lat: local.latitude, lng: local.longitude }, texto, '');
    return true;
  };

  // Procura a feira pelo nome na API (acha também as que acabaram de ser cadastradas),
  // centraliza o mapa nela e abre o balão com os dados. Sem conexão, procura nas que já estão no mapa.
  const buscarFeiraPorNome = async (texto) => {
    const termo = normalizar(texto);
    const combina = (feira) => normalizar(feira.nome).includes(termo);

    let encontrada;
    try {
      encontrada = (await buscarFeirasPorNome(texto)).map(feiraParaMapa).find(temPosicao);
    } catch {
      encontrada = undefined;
    }
    // Feiras do modo demonstração (ou API fora do ar): procura na lista do mapa.
    encontrada = encontrada || feiras.find(combina);

    if (!encontrada) {
      // Não é nome de feira: trata como bairro/rua/cidade.
      try {
        if (await buscarLugar(texto)) return;
      } catch {
        // segue para o aviso
      }
      setAviso('Não encontramos nenhuma feira ou lugar com esse nome.');
      return;
    }

    // Feira nova que ainda não estava no mapa: entra agora.
    pessoaMexeu.current = true;
    setFeiras((atuais) => (atuais.some((feira) => feira.id === encontrada.id) ? atuais : [...atuais, encontrada]));
    // Lista as outras feiras com a distância a partir da feira digitada.
    mostrarFeirasPerto(encontrada.position, encontrada.nome, '');
    setFeiraSelecionada(encontrada);
  };

  const escolherFeira = (feira) => {
    pessoaMexeu.current = true;
    setMapCenter(feira.position);
    setFeiraSelecionada(feira);
  };

  return (
    <div className={Styles.pageContainer}>

      <BarraPesquisa
        className={Styles.searchForm}
        valor={busca}
        aoMudar={setBusca}
        aoBuscar={buscar}
        tipo="text"
        placeholder="Digite um CEP ou o nome de uma feira..."
        rotulo="Buscar por CEP ou nome da feira"
      />

      {aviso && <Modal titulo="Aviso" descricao={aviso} aoFechar={() => setAviso('')} />}

      <div className={Styles.map}>
        {isLoaded ? (
          <GoogleMap
            mapContainerStyle={{ width: '100%', height: '100%' }}
            center={mapCenter}
            zoom={14}
            onLoad={setMapa}
            onUnmount={() => setMapa(null)}
            onDragStart={() => { pessoaMexeu.current = true; }}
          >
            {/* Marcador do usuário (só se aceitar a localização) */}
            {userPosition && (
              <MarkerF
                position={userPosition}
                title="Você está aqui"
                icon={{
                  // Bolinha azul estilo GPS do Google Maps
                  path: window.google.maps.SymbolPath.CIRCLE,
                  scale: 9,
                  fillColor: '#4285F4',
                  fillOpacity: 1,
                  strokeColor: '#ffffff',
                  strokeWeight: 3,
                }}
              />
            )}

            {/* Local do CEP pesquisado */}
            {resultadoCep?.posicao && (
              <MarkerF position={resultadoCep.posicao} title={`Você pesquisou: ${resultadoCep.titulo}`} />
            )}

            {/* Marcadores das feiras */}
            {feiras.map((feira) => (
              <MarkerF
                key={feira.id}
                position={feira.position}
                title={feira.nome}
                onClick={() => setFeiraSelecionada(feira)}
                icon={{
                  url: logoXepa,
                  scaledSize: new window.google.maps.Size(46, 46),
                  anchor: new window.google.maps.Point(23, 23),
                }}
              />
            ))}

            {feiraSelecionada && (
              <InfoWindowF
                position={feiraSelecionada.position}
                onCloseClick={() => setFeiraSelecionada(null)}
              >
                <div style={{ padding: '5px', maxWidth: '200px', fontFamily: 'Poppins, sans-serif' }}>
                  <h4 style={{ margin: '0 0 5px 0', color: '#333' }}>{feiraSelecionada.nome}</h4>
                  <p style={{ margin: '0 0 5px 0', fontSize: '13px', color: '#666' }}>{feiraSelecionada.descricao}</p>
                  {feiraSelecionada.dias && (
                    <p style={{ margin: '0 0 5px 0', fontSize: '12px', color: '#666' }}>{feiraSelecionada.dias}</p>
                  )}
                  <span style={{ fontSize: '11px', fontWeight: 'bold', color: '#4caf50' }}>{feiraSelecionada.horario}</span>
                  <a
                    className={Styles.botaoGoogleMaps}
                    href={linkGoogleMaps(feiraSelecionada)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink size={14} aria-hidden="true" />
                    Abrir no Google Maps
                  </a>
                </div>
              </InfoWindowF>
            )}
          </GoogleMap>
        ) : (
          <div className={Styles.loading}>Carregando Mapa de Feiras...</div>
        )}

        {resultadoCep && (
          <aside className={Styles.painelCep} aria-label="Feiras perto do CEP">
            <div className={Styles.topoPainelCep}>
              <div>
                <h2>Feiras perto de {resultadoCep.titulo}</h2>
                {resultadoCep.regiao && <p>{resultadoCep.regiao}</p>}
                <p>Distâncias a partir do que você digitou.</p>
              </div>
              <button type="button" aria-label="Fechar lista de feiras" onClick={() => setResultadoCep(null)}>
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            {resultadoCep.feiras.length === 0 ? (
              <p className={Styles.semFeiras}>Ainda não há feiras cadastradas perto deste CEP.</p>
            ) : (
              <ul>
                {resultadoCep.feiras.map((feira) => (
                  <li key={feira.id}>
                    <button
                      type="button"
                      className={feiraSelecionada?.id === feira.id ? Styles.feiraAtiva : undefined}
                      onClick={() => escolherFeira(feira)}
                    >
                      <MapPin size={16} aria-hidden="true" />
                      <span>
                        <strong>{feira.nome}</strong>
                        <small>
                          {feira.distancia != null && `${formatarDistancia(feira.distancia)} · `}
                          {feira.descricao}
                        </small>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}

export default MapPage;
