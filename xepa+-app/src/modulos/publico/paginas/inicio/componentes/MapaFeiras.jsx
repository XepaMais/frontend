import { useEffect, useState } from 'react';
import { listarFeiras } from '@/modulos/usuario/servicos/feiras';
import { buscarCep, coordenadasDoCep, geocodificarEndereco } from '@/compartilhado/servicos/localizacao';
import '@/modulos/publico/paginas/inicio/estilos/MapaFeiras.css';
import Rabisco from '@/modulos/publico/paginas/inicio/componentes/Rabisco.jsx';
import BarraPesquisa from '@/compartilhado/componentes/barra-pesquisa/BarraPesquisa';

const CENTRO_PADRAO = { lat: -23.4669, lng: -46.6869 }; // Brasilândia, São Paulo

// Distância em km entre dois pontos (fórmula de Haversine)
function distanciaKm(a, b) {
  const rad = (graus) => (graus * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

// Aplica a máscara 00000-000 enquanto a pessoa digita um CEP
function formatarBusca(valor) {
  const numeros = valor.replace(/\D/g, '');
  const pareceCep = /^[\d\s-]*$/.test(valor) && numeros.length > 0;
  if (!pareceCep) return valor;
  const cep = numeros.slice(0, 8);
  return cep.length > 5 ? `${cep.slice(0, 5)}-${cep.slice(5)}` : cep;
}

function MapaFeiras() {
  const [busca, setBusca] = useState('');
  const [centro, setCentro] = useState(CENTRO_PADRAO);
  const [buscando, setBuscando] = useState(false);
  const [mensagem, setMensagem] = useState(
    'Digite seu CEP para ver as feiras cadastradas perto de você.',
  );
  // Feiras cadastradas pelos feirantes (API).
  const [feiras, setFeiras] = useState([]);

  useEffect(() => {
    let ativo = true;

    listarFeiras()
      .then((lista) => {
        if (!ativo) return;
        setFeiras(
          lista
            .filter((feira) => feira.latitude != null && feira.longitude != null)
            .map((feira) => ({ ...feira, latitude: Number(feira.latitude), longitude: Number(feira.longitude) })),
        );
      })
      // Sem API, a busca ainda centraliza o mapa; só não indica a feira mais próxima.
      .catch(() => {});

    return () => {
      ativo = false;
    };
  }, []);

  async function pesquisarFeiras() {
    const termo = busca.trim();
    if (!termo) return;

    setBuscando(true);

    try {
      let endereco = termo;
      const somenteNumeros = termo.replace(/\D/g, '');
      const ehCep = /^[\d\s-]+$/.test(termo);

      if (ehCep) {
        if (somenteNumeros.length !== 8) {
          setMensagem('O CEP precisa ter 8 números. Ex.: 02860-000');
          return;
        }

        const dadosCep = await buscarCep(somenteNumeros);
        if (!dadosCep) {
          setMensagem('CEP não encontrado. Confira os números e tente de novo.');
          return;
        }

        endereco = [dadosCep.logradouro, dadosCep.bairro, dadosCep.cidade, dadosCep.uf]
          .filter(Boolean)
          .join(', ');
      }

      const local =
        // Posição exata do CEP digitado (as distâncias saem a partir dela).
        (ehCep ? await coordenadasDoCep(somenteNumeros).catch(() => null) : null) ||
        (await geocodificarEndereco(endereco)) ||
        // Se a rua não for encontrada, tenta só pelo CEP
        (ehCep ? await geocodificarEndereco(`${somenteNumeros}, Brasil`) : null);

      if (!local) {
        setMensagem('Não encontramos esse local. Tente outro CEP, bairro ou rua.');
        return;
      }

      const posicao = { lat: local.latitude, lng: local.longitude };
      setCentro(posicao);

      const maisProxima = feiras
        .map((feira) => ({
          ...feira,
          distancia: distanciaKm(posicao, { lat: feira.latitude, lng: feira.longitude }),
        }))
        .sort((a, b) => a.distancia - b.distancia)[0];

      setMensagem(
        maisProxima
          ? `Feira mais próxima: ${maisProxima.nome}, a ${maisProxima.distancia.toFixed(1).replace('.', ',')} km de você. Os logos da Xepa no mapa são as feiras cadastradas.`
          : 'Ainda não há feiras cadastradas no mapa. Quando houver, elas aparecem com o logo da Xepa.',
      );
    } catch {
      setMensagem('Não foi possível buscar agora. Tente novamente.');
    } finally {
      setBuscando(false);
    }
  }

  return (
    <section className="mapa-feiras" id="mapa">
      <div className="mapa-conteudo">
        <h2 className="mapa-titulo" data-revelar>
          Mapa de <Rabisco cor="#e4f04a">feiras</Rabisco>
        </h2>

        <div className="mapa-texto" data-revelar>
          <p>
            Descubra feiras próximas, encontre novos produtos e conheça os feirantes da sua região.
          </p>
        </div>

        <div className="mapa-busca" data-revelar style={{ '--atraso': '0.1s' }}>
          <BarraPesquisa
            valor={busca}
            aoMudar={(texto) => setBusca(formatarBusca(texto))}
            aoBuscar={pesquisarFeiras}
            placeholder="Digite seu CEP ou endereço"
            rotulo="CEP ou endereço"
            inputMode="search"
            desabilitado={buscando}
            textoBotao={buscando ? 'Buscando...' : 'Buscar'}
          />
        </div>

        <div className="mapa-visual" data-revelar="zoom" style={{ '--atraso': '0.2s' }}>
          <iframe
            title={`Mapa próximo de ${centro.lat}, ${centro.lng}`}
            src={`https://maps.google.com/maps?q=${centro.lat},${centro.lng}&output=embed`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        </div>

        <p className="mapa-observacao" aria-live="polite">
          {mensagem}
        </p>
      </div>
    </section>
  );
}

export default MapaFeiras;
