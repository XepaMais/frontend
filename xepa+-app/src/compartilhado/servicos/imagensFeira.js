// Fotos de feiras usadas quando o feirante ainda não enviou a foto da feira dele.
const modulos = import.meta.glob('@/assets/imagens/feiras/*.{webp,png,jpg}', {
  eager: true,
  import: 'default',
});

const FOTOS_PADRAO = Object.keys(modulos)
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  .map((caminho) => modulos[caminho]);

// Cada posição da lista recebe uma foto diferente (repete só depois de usar todas).
export function fotoPadraoFeira(posicao) {
  if (FOTOS_PADRAO.length === 0) return '';
  return FOTOS_PADRAO[posicao % FOTOS_PADRAO.length];
}
