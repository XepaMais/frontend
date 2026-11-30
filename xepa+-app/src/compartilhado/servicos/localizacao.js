export async function buscarCep(cep) {
  const numeros = cep.replace(/\D/g, '');

  if (numeros.length !== 8) return null;

  const resposta = await fetch(`https://viacep.com.br/ws/${numeros}/json/`);
  const dados = await resposta.json();

  if (dados.erro) return null;

  return {
    logradouro: dados.logradouro,
    bairro: dados.bairro,
    cidade: dados.localidade,
    uf: dados.uf,
  };
}

// Posição exata do CEP (AwesomeAPI). Sem coordenada para esse CEP, devolve null.
export async function coordenadasDoCep(cep) {
  const numeros = cep.replace(/\D/g, '');

  if (numeros.length !== 8) return null;

  const resposta = await fetch(`https://cep.awesomeapi.com.br/json/${numeros}`);
  if (!resposta.ok) return null;

  const dados = await resposta.json();
  const latitude = Number(dados.lat);
  const longitude = Number(dados.lng);

  if (!dados.lat || !dados.lng || !Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;

  return { latitude, longitude };
}

// perto (opcional): { lat, lng } para preferir resultados dessa região (ex.: bairro com nome repetido).
export async function geocodificarEndereco(endereco, perto) {
  const parametros = new URLSearchParams({
    q: endereco,
    format: 'json',
    limit: '1',
    countrycodes: 'br',
  });

  if (perto) {
    const margem = 0.5;
    parametros.set(
      'viewbox',
      [perto.lng - margem, perto.lat + margem, perto.lng + margem, perto.lat - margem].join(','),
    );
  }

  const resposta = await fetch(`https://nominatim.openstreetmap.org/search?${parametros}`);
  const dados = await resposta.json();

  if (!dados[0]) return null;

  return {
    latitude: Number(dados[0].lat),
    longitude: Number(dados[0].lon),
  };
}

// Tipos do Google que apontam para o número exato (ou um trecho bem curto da rua).
const TIPOS_COM_NUMERO = ['street_address', 'premise', 'subpremise'];

// Google (só quando o mapa do Google já está carregado na tela e a chave permite geocodificar).
async function numeroNoGoogle(endereco) {
  if (!window.google?.maps?.Geocoder) return null;
  try {
    const { results } = await new window.google.maps.Geocoder().geocode({ address: endereco, region: 'br' });
    const exato = results.find(
      (resultado) =>
        resultado.types.some((tipo) => TIPOS_COM_NUMERO.includes(tipo)) ||
        ['ROOFTOP', 'RANGE_INTERPOLATED'].includes(resultado.geometry.location_type),
    );
    if (!exato) return null;
    return { latitude: exato.geometry.location.lat(), longitude: exato.geometry.location.lng() };
  } catch {
    return null;
  }
}

// OpenStreetMap: só aceita se o resultado tiver o mesmo número (não a rua inteira).
async function numeroNoOpenStreetMap({ rua, numero, cidade, uf, cep }) {
  try {
    const parametros = new URLSearchParams({
      street: `${numero} ${rua}`,
      city: cidade,
      state: uf || '',
      postalcode: cep || '',
      country: 'Brasil',
      format: 'json',
      addressdetails: '1',
      limit: '1',
    });
    const resposta = await fetch(`https://nominatim.openstreetmap.org/search?${parametros}`);
    const [resultado] = await resposta.json();
    if (!resultado?.address?.house_number) return null;
    if (resultado.address.house_number.replace(/\D/g, '') !== numero.replace(/\D/g, '')) return null;
    return { latitude: Number(resultado.lat), longitude: Number(resultado.lon) };
  } catch {
    return null;
  }
}

async function semErro(promessa) {
  try {
    return await promessa;
  } catch {
    return null;
  }
}

// Posição da feira indo direto no número: número exato (Google/OpenStreetMap) →
// trecho da rua do CEP → rua com número em texto livre → rua sem número.
export async function geocodificarEnderecoComNumero({ rua, numero, cidade, uf, cep }) {
  const temNumero = /\d/.test(numero || '');
  const cidadeUf = [cidade, uf].filter(Boolean).join(' - ');

  if (temNumero) {
    const textoCompleto = [`${rua}, ${numero}`, cidadeUf, cep, 'Brasil'].filter(Boolean).join(', ');
    const exato =
      (await numeroNoGoogle(textoCompleto)) ||
      (await numeroNoOpenStreetMap({ rua, numero, cidade, uf, cep }));
    if (exato) return exato;
  }

  // O CEP aponta para o trecho da rua (ex.: "de 1631 ao fim"): mais perto do número que o meio da rua.
  const doCep = cep ? await semErro(coordenadasDoCep(cep)) : null;
  if (doCep) return doCep;

  return (
    (await semErro(geocodificarEndereco([[rua, numero].filter(Boolean).join(', '), cidadeUf, 'Brasil'].filter(Boolean).join(', ')))) ||
    (await semErro(geocodificarEndereco([rua, cidadeUf, 'Brasil'].filter(Boolean).join(', '))))
  );
}
