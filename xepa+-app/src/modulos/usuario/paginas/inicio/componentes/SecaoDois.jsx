import { useNavigate } from 'react-router-dom';
import usePerfil from '@/compartilhado/hooks/usePerfil';
import styles from '@/modulos/usuario/paginas/inicio/estilos/Home.module.css';
import abacaxi from '@/assets/imagens/pagina-inicial/abacaxi-home.png';
import goiaba from '@/assets/imagens/pagina-inicial/goiaba-home.png';
import kiwi from '@/assets/imagens/pagina-inicial/kiwi-home.png';
import laranja from '@/assets/imagens/pagina-inicial/laranja-funciona.png';
import mamao from '@/assets/imagens/pagina-inicial/mamao-home.png';
import mamaoAberto from '@/assets/imagens/pagina-inicial/mamao-funciona.png';
import melancia from '@/assets/imagens/pagina-inicial/melancia-home.png';
import roma from '@/assets/imagens/pagina-inicial/roma-home.png';
import pessego from '@/assets/imagens/pagina-inicial/pessego-funciona.png';
import uva from '@/assets/imagens/pagina-inicial/uva-home.png';

/*
 * Composição das frutas do banner (medidas em % da altura do banner).
 * x: distância do centro da fruta até a borda DIREITA do banner.
 * y: altura do centro. d: diâmetro. r: leve rotação para parecer natural.
 * As frutas começam grandes e juntas na borda direita e vão ficando
 * menores e mais espaçadas conforme avançam para a esquerda, em direção ao texto.
 */
const FRUTAS = [
  { img: melancia, x: 27, y: 27, d: 54, r: -8 },
  { img: laranja, x: 25, y: 77, d: 50, r: 12 },
  { img: kiwi, x: 68, y: 18, d: 34, r: -14 },
  { img: abacaxi, x: 72, y: 52, d: 34, r: 20 },
  { img: roma, x: 64, y: 84, d: 30, r: 10 },
  { img: goiaba, x: 102, y: 30, d: 26, r: 0 },
  { img: pessego, x: 104, y: 66, d: 26, r: -10 },
  { img: mamaoAberto, x: 132, y: 14, d: 18, r: 30 },
  { img: melancia, x: 135, y: 48, d: 18, r: -20 },
  { img: kiwi, x: 129, y: 84, d: 17, r: 25 },
  { img: laranja, x: 158, y: 30, d: 12, r: 0 },
  { img: pessego, x: 161, y: 64, d: 12, r: -5 },
  { img: uva, x: 155, y: 90, d: 9, r: 15 },
  { img: abacaxi, x: 182, y: 16, d: 7, r: -25 },
  { img: goiaba, x: 180, y: 46, d: 8, r: 10 },
  { img: mamao, x: 186, y: 76, d: 6, r: 15 },
  // Frutas menores que preenchem os espaços entre as "ondas" acima
  { img: mamao, x: 48, y: 54, d: 17, r: -20 },
  { img: pessego, x: 50, y: 5, d: 11, r: 18 },
  { img: laranja, x: 94, y: 7, d: 10, r: 8 },
  { img: goiaba, x: 92, y: 93, d: 12, r: -15 },
  { img: kiwi, x: 118, y: 48, d: 11, r: 22 },
  { img: abacaxi, x: 146, y: 31, d: 9, r: -10 },
  { img: mamaoAberto, x: 146, y: 72, d: 9, r: 40 },
  { img: laranja, x: 172, y: 92, d: 6, r: 0 },
  { img: kiwi, x: 197, y: 34, d: 5, r: -18 },
  { img: melancia, x: 200, y: 60, d: 5, r: 12 },
  { img: roma, x: 117, y: 19, d: 11, r: 14 },
  { img: pessego, x: 105, y: 87, d: 11, r: -8 },
  { img: uva, x: 124, y: 34, d: 10, r: 0 },
  { img: goiaba, x: 155, y: 83, d: 7, r: 20 },
  { img: kiwi, x: 147, y: 13, d: 6, r: -10 },
  { img: mamao, x: 162, y: 50, d: 6, r: 5 },
  { img: laranja, x: 150, y: 39, d: 6, r: 0 },
  // Preenchimento dos espaços em branco (sem cruzar as bordas do banner)
  { img: goiaba, x: 86, y: 79, d: 18, r: 0 },
  { img: kiwi, x: 109, y: 9, d: 15, r: 12 },
  { img: laranja, x: 125, y: 59, d: 12, r: -8 },
  { img: melancia, x: 115, y: 82, d: 14, r: 40 },
  { img: roma, x: 95, y: 48, d: 15, r: -30 },
  { img: goiaba, x: 140, y: 65, d: 10, r: 5 },
  { img: pessego, x: 132, y: 27, d: 12, r: 14 },
  { img: abacaxi, x: 138, y: 93, d: 10, r: -18 },
  { img: mamaoAberto, x: 84, y: 33, d: 13, r: -35 },
  { img: roma, x: 6.5, y: 52.5, d: 15, r: 0 },
  { img: melancia, x: 57, y: 38, d: 11, r: 25 },
  { img: laranja, x: 121, y: 7, d: 10, r: 0 },
  { img: kiwi, x: 81, y: 92, d: 10, r: -10 },
  { img: roma, x: 140, y: 79, d: 10, r: 60 },
  { img: roma, x: 164, y: 41, d: 7, r: 0 },
  { img: roma, x: 171, y: 60, d: 6, r: 30 },
];

export function SecaoDois() {
  const navigate = useNavigate();
  const { perfil } = usePerfil('usuario');

  return (
    <section className={styles.secaoHero}>
      <div className={styles.hero}>
        <div className={styles.textoHero}>
          <h1 className={styles.tituloHero}>
            {perfil.nome ? 'Seja bem-vindo,' : 'Seja bem-vindo!'}
            {perfil.nome && <span className={styles.nomeHero}>{perfil.nome}</span>}
          </h1>
          <p className={styles.chamadaHero}>A feira mais fresca perto da sua casa</p>
          <button type="button" className={styles.botaoVer} onClick={() => navigate('/mapa')}>
            Ver feiras no mapa
          </button>
        </div>

        <div className={styles.campoFrutas} aria-hidden="true">
          {FRUTAS.map(({ img, x, y, d, r }, indice) => (
            <img
              key={indice}
              src={img}
              alt=""
              className={styles.fruta}
              style={{ '--x': x, '--y': y, '--d': d, '--r': `${r}deg` }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
