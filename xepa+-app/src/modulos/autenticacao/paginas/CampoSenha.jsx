import { useState } from 'react';
import { Eye, EyeOff, Check, X } from 'lucide-react';
import Styles from '@/modulos/autenticacao/paginas/estilos/Autenticacao.module.css';

// Regras que a senha precisa cumprir
const REGRAS = [
  { id: 'tamanho', texto: 'Pelo menos 8 caracteres', testar: (s) => s.length >= 8 },
  { id: 'maiuscula', texto: 'Uma letra maiúscula', testar: (s) => /[A-Z]/.test(s) },
  { id: 'minuscula', texto: 'Uma letra minúscula', testar: (s) => /[a-z]/.test(s) },
  { id: 'numero', texto: 'Um número', testar: (s) => /\d/.test(s) },
  { id: 'especial', texto: 'Um caractere especial (!@#$%...)', testar: (s) => /[^A-Za-z0-9\s]/.test(s) },
];

// Nível da senha conforme a quantidade de regras cumpridas
function calcularNivel(pontos) {
  if (pontos <= 2) return { classe: Styles.nivelFraca, texto: 'Senha fraca' };
  if (pontos === 3) return { classe: Styles.nivelMedia, texto: 'Senha média' };
  if (pontos === 4) return { classe: Styles.nivelBoa, texto: 'Senha boa' };
  return { classe: Styles.nivelForte, texto: 'Senha forte' };
}

function CampoSenha({ id = 'senha', name = 'senha', mostrarForca = true, ...props }) {
  const [senha, setSenha] = useState('');
  const [visivel, setVisivel] = useState(false);

  const resultados = REGRAS.map((regra) => ({ ...regra, ok: regra.testar(senha) }));
  const pontos = resultados.filter((r) => r.ok).length;
  const nivel = calcularNivel(pontos);

  return (
    <div className={Styles.campoSenha}>
      <div className={Styles.senhaInput}>
        <input
          type={visivel ? 'text' : 'password'}
          id={id}
          name={name}
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          aria-describedby={mostrarForca ? `${id}-forca` : undefined}
          {...props}
        />
        <button
          type="button"
          className={Styles.olhinho}
          onClick={() => setVisivel((v) => !v)}
          aria-label={visivel ? 'Ocultar senha' : 'Mostrar senha'}
          aria-pressed={visivel}
        >
          {visivel ? <EyeOff size={20} /> : <Eye size={20} />}
        </button>
      </div>

      {mostrarForca && senha && (
        <div id={`${id}-forca`} className={`${Styles.forca} ${nivel.classe}`} aria-live="polite">
          <div className={Styles.barras}>
            {[1, 2, 3, 4, 5].map((n) => (
              <span key={n} className={n <= pontos ? Styles.barraAtiva : ''} />
            ))}
          </div>
          <p className={Styles.nivelTexto}>{nivel.texto}</p>

          <ul className={Styles.regras}>
            {resultados.map((r) => (
              <li key={r.id} className={r.ok ? Styles.regraOk : Styles.regraFalta}>
                {r.ok ? <Check size={14} /> : <X size={14} />}
                {r.ok ? r.texto : `Falta: ${r.texto.toLowerCase()}`}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default CampoSenha;
