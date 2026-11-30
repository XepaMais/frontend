import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, MapPin } from 'lucide-react';
import { urlDaApi } from '@/compartilhado/servicos/api';
import { fotoPadraoFeira } from '@/compartilhado/servicos/imagensFeira';
import { carregarTodasFeiras } from '@/modulos/feirante/servicos/feirasFeirante';
import { listarFeiras } from '@/modulos/usuario/servicos/feiras';
import { CarrosselXepas } from '@/modulos/usuario/paginas/inicio/componentes/CarrosselXepas.jsx';
import styles from '@/modulos/usuario/paginas/inicio/estilos/Home.module.css';

function chaveNome(nome) {
  return (nome || '').trim().toLocaleLowerCase('pt-BR');
}

// Nome da feira -> foto enviada pelo feirante (API ou cópia local do modo demonstração).
function fotosPorNome(feirasApi) {
  const fotos = new Map();

  for (const feira of carregarTodasFeiras()) {
    if (feira.imagem) fotos.set(chaveNome(feira.nome), feira.imagem);
  }
  for (const feira of feirasApi) {
    if (feira.imagem) fotos.set(chaveNome(feira.nome), urlDaApi(feira.imagem));
  }

  return fotos;
}

// Mostra apenas as feiras que têm xepas disponíveis agora.
function agruparPorFeira(xepas) {
  const feiras = [];

  for (const xepa of xepas) {
    if (!xepa.feira) continue;

    let feira = feiras.find((item) => item.nome === xepa.feira);

    if (!feira) {
      feira = { nome: xepa.feira, local: xepa.local, dias: xepa.dias, total: 0 };
      feiras.push(feira);
    }

    feira.total += 1;
  }

  return feiras;
}

export function SecaoTres({ xepas }) {
  const navigate = useNavigate();
  const feiras = agruparPorFeira(xepas);
  const [feirasApi, setFeirasApi] = useState([]);

  useEffect(() => {
    let ativo = true;

    listarFeiras()
      .then((lista) => {
        if (ativo && Array.isArray(lista)) setFeirasApi(lista);
      })
      .catch(() => {});

    return () => {
      ativo = false;
    };
  }, []);

  const fotos = fotosPorNome(feirasApi);

  if (feiras.length === 0) return null;

  return (
    <section className={styles.secaoXepasPerto}>
      <h2 className={styles.tituloSecao}>Feiras perto de você</h2>

      <CarrosselXepas xepas={feiras} classeRolagem={styles.rolagemFeiras}>
        {feiras.map((feira, posicao) => (
          <article className={styles.cardFeira} key={feira.nome}>
            <img
              src={fotos.get(chaveNome(feira.nome)) || fotoPadraoFeira(posicao)}
              alt={`Foto da ${feira.nome}`}
              className={styles.imagemCardFeira}
              loading="lazy"
            />

            <div className={styles.infoFeira}>
              <h3>{feira.nome}</h3>
              <p>
                <MapPin size={18} aria-hidden="true" /> {feira.local}
              </p>
              {feira.dias && feira.dias.length > 0 && (
                <p>
                  <CalendarDays size={18} aria-hidden="true" /> {feira.dias.join(' e ')}
                </p>
              )}
              <span className={styles.selo}>
                {feira.total === 1 ? '1 xepa disponível' : `${feira.total} xepas disponíveis`}
              </span>
              <button type="button" className={styles.botaoFeira} onClick={() => navigate('/mapa')}>
                Ver no Mapa
              </button>
            </div>
          </article>
        ))}
      </CarrosselXepas>
    </section>
  );
}
