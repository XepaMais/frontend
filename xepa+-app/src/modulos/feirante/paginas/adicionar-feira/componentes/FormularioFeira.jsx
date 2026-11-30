import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import pinIcon from '@/assets/imagens/gerais/PinIcon.png';
import Modal from '@/compartilhado/componentes/modal/Modal';
import base from '@/compartilhado/componentes/modal/Modal.module.css';
import styles from '../estilos/PopUpAdicionarFeira.module.css';
import { buscarCep, geocodificarEnderecoComNumero } from '@/compartilhado/servicos/localizacao';
import { reduzirImagem } from '@/modulos/feirante/servicos/produtosFeirante';

const TAMANHO_MAXIMO_IMAGEM = 30 * 1024 * 1024;

const diasDaSemana = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

// Deixa o CEP no formato 00000-000 enquanto a pessoa digita.
function formatarCep(valor) {
  const numeros = valor.replace(/\D/g, '').slice(0, 8);

  if (numeros.length > 5) {
    return `${numeros.slice(0, 5)}-${numeros.slice(5)}`;
  }

  return numeros;
}

// Começa com um campo de funcionário vazio quando a feira ainda não tem nenhum.
function funcionariosIniciais(feira) {
  if (feira && feira.funcionarios && feira.funcionarios.length > 0) {
    return feira.funcionarios;
  }

  return [''];
}

// O formulário só existe com o popup aberto; ao adicionar, começa vazio.
function FormularioFeira({ modo, feira, onFechar, onSalvar }) {
  const dadosIniciais = feira || {};
  const [nome, setNome] = useState(dadosIniciais.nome || '');
  // Feiras antigas só têm o campo endereco.
  const [rua, setRua] = useState(dadosIniciais.rua || dadosIniciais.endereco || '');
  const [numero, setNumero] = useState(dadosIniciais.numero || '');
  const [cep, setCep] = useState(dadosIniciais.cep || '');
  const [cidade, setCidade] = useState(dadosIniciais.cidade || '');
  const [buscandoCep, setBuscandoCep] = useState(false);
  const [dias, setDias] = useState(dadosIniciais.dias || []);
  const [horarioInicio, setHorarioInicio] = useState(dadosIniciais.horarioInicio || '');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [horarioFim, setHorarioFim] = useState(dadosIniciais.horarioFim || '');
  const [funcionarios, setFuncionarios] = useState(funcionariosIniciais(feira));
  // Foto da feira (opcional): aparece para o consumidor em "Feiras perto de você".
  const [arquivoFoto, setArquivoFoto] = useState(null);
  const [previaFoto, setPreviaFoto] = useState(dadosIniciais.imagem || '');
  const [removerFoto, setRemoverFoto] = useState(false);

  useEffect(() => () => {
    if (previaFoto.startsWith('blob:')) URL.revokeObjectURL(previaFoto);
  }, [previaFoto]);
  const estaEditando = modo === 'editar';

  // O horário só é salvo quando início e fim foram preenchidos.
  let horario = '';
  if (horarioInicio && horarioFim) {
    horario = `${horarioInicio} às ${horarioFim}`;
  }
  // Formata o CEP e preenche o endereço pelo ViaCEP.
  async function alterarCep(valor) {
    const cepFormatado = formatarCep(valor);
    setCep(cepFormatado);
    setErro('');

    // Endereço de outro CEP não vale mais.
    setRua('');
    setCidade('');

    if (cepFormatado.length !== 9) return;

    setBuscandoCep(true);
    try {
      const dados = await buscarCep(cepFormatado);

      if (!dados) {
        setErro('CEP não encontrado. Confira os números.');
        return;
      }

      // CEP sem rua: usa o bairro ou a cidade.
      setRua(dados.logradouro || dados.bairro || dados.cidade);
      setCidade(`${dados.cidade} - ${dados.uf}`);
    } catch {
      setErro('Não foi possível consultar o CEP agora. Tente novamente.');
    } finally {
      setBuscandoCep(false);
    }
  }

  function selecionarFoto(evento) {
    const arquivo = evento.target.files[0];
    evento.target.value = '';

    if (!arquivo) return;

    if (arquivo.size > TAMANHO_MAXIMO_IMAGEM) {
      setErro('A foto deve ter no máximo 30 MB.');
      return;
    }

    setErro('');
    setArquivoFoto(arquivo);
    setRemoverFoto(false);
    setPreviaFoto(URL.createObjectURL(arquivo));
  }

  function tirarFoto() {
    setArquivoFoto(null);
    setRemoverFoto(true);
    setPreviaFoto('');
  }

  async function salvar(evento) {
    evento.preventDefault();

    if (!rua) {
      setErro('Digite um CEP válido para preencher o endereço.');
      return;
    }

    // Sem foto nova: mantém a atual (ou nenhuma, se a pessoa tirou).
    let imagem = removerFoto ? '' : dadosIniciais.imagem || '';
    if (arquivoFoto) {
      try {
        imagem = await reduzirImagem(arquivoFoto);
      } catch {
        setErro('Não foi possível ler essa foto. Escolha outro arquivo.');
        return;
      }
    }

    setErro('');
    setSalvando(true);

    const endereco = `${rua}, ${numero.trim()}`;
    const [nomeCidade, uf] = cidade.split(' - ').map((parte) => parte.trim());

    try {
      // Vai direto no número informado; sem achar o número, usa o trecho da rua do CEP.
      const localizacao = await geocodificarEnderecoComNumero({
        rua,
        numero: numero.trim(),
        cidade: nomeCidade,
        uf,
        cep,
      });

      if (!localizacao) {
        setErro('Não encontramos esse endereço no mapa. Confira a rua e o CEP.');
        return;
      }

      // Espera a API salvar, para o botão continuar bloqueado enquanto isso.
      await onSalvar({
        nome: nome.trim(),
        endereco,
        rua,
        numero: numero.trim(),
        cep,
        cidade,
        latitude: localizacao.latitude,
        longitude: localizacao.longitude,
        dias,
        horarioInicio,
        horarioFim,
        horario,
        imagem,
        funcionarios: funcionarios
          .map((funcionario) => funcionario.trim())
          .filter((funcionario) => funcionario !== ''),
      });
    } catch {
      setErro('Não foi possível localizar o endereço agora. Tente novamente.');
    } finally {
      setSalvando(false);
    }
  }

  function alternarDia(dia) {
    if (dias.includes(dia)) {
      setDias(dias.filter((item) => item !== dia));
    } else {
      setDias([...dias, dia]);
    }
  }

  function alterarFuncionario(indice, valor) {
    const novaLista = [...funcionarios];
    novaLista[indice] = valor;
    setFuncionarios(novaLista);
  }

  function excluirFuncionario(indice) {
    const novaLista = [...funcionarios];
    novaLista.splice(indice, 1);
    setFuncionarios(novaLista);
  }

  return (
    <Modal titulo={estaEditando ? 'Editar Feira' : 'Adicionar Feira'} aoFechar={onFechar}>
      <form className={base.form} onSubmit={salvar}>
        <div className={base.campo}>
          <label htmlFor="nomeFeira">Nome da Feira</label>
          <input
            id="nomeFeira"
            name="nome"
            value={nome}
            onChange={(evento) => setNome(evento.target.value)}
            required
          />
        </div>

        <div className={base.campo}>
          <span className={base.subtitulo}>Foto da Feira (opcional)</span>
          <div className={styles.uploadFoto}>
            {previaFoto && <img src={previaFoto} alt="Prévia da foto da feira" className={styles.previaFoto} />}
            <p>Mostre como é a feira ou a sua barraca. Os consumidores veem essa foto.</p>
            <div className={styles.botoesFoto}>
              <label className={styles.botaoFoto}>
                {previaFoto ? 'Trocar Foto' : 'Adicionar Foto'}
                <input type="file" name="foto" accept="image/*" onChange={selecionarFoto} hidden />
              </label>
              {previaFoto && (
                <button type="button" className={styles.botaoTirarFoto} onClick={tirarFoto}>
                  Remover
                </button>
              )}
            </div>
          </div>
        </div>

        <div className={base.grade}>
          <div className={base.campo}>
            <label htmlFor="cepFeira">CEP</label>
            <input
              id="cepFeira"
              name="cep"
              inputMode="numeric"
              pattern="[0-9]{5}-[0-9]{3}"
              title="Digite os 8 números do CEP"
              value={cep}
              onChange={(evento) => alterarCep(evento.target.value)}
              required
            />
          </div>

          <div className={base.campo}>
            <label htmlFor="numeroFeira">Número</label>
            <input
              id="numeroFeira"
              name="numero"
              value={numero}
              onChange={(evento) => setNumero(evento.target.value)}
              required
            />
          </div>
        </div>

        {/* Preenchido sozinho pelo CEP: a pessoa não edita. */}
        <div className={base.campo}>
          <label htmlFor="enderecoFeira">Endereço</label>
          <input
            id="enderecoFeira"
            name="endereco"
            value={rua ? [rua, cidade].filter(Boolean).join(', ') : ''}
            placeholder={buscandoCep ? 'Buscando endereço...' : 'Preenchido pelo CEP'}
            readOnly
            tabIndex={-1}
            className={styles.campoAutomatico}
          />
        </div>

        <fieldset className={styles.selecaoDias}>
          <legend>Dias que você trabalha</legend>
          <div className={styles.dias}>
            {diasDaSemana.map((dia) => (
              <button
                key={dia}
                type="button"
                aria-pressed={dias.includes(dia)}
                className={dias.includes(dia) ? styles.diaSelecionado : styles.dia}
                onClick={() => alternarDia(dia)}
              >
                {dia}
              </button>
            ))}
          </div>
        </fieldset>

        <div className={base.grade}>
          <div className={base.campo}>
            <label htmlFor="horarioInicio">Horário de início</label>
            <input
              id="horarioInicio"
              name="horarioInicio"
              type="time"
              value={horarioInicio}
              onChange={(evento) => setHorarioInicio(evento.target.value)}
              required={Boolean(horarioFim)}
            />
          </div>

          <div className={base.campo}>
            <label htmlFor="horarioFim">Horário de fim</label>
            <input
              id="horarioFim"
              name="horarioFim"
              type="time"
              min={horarioInicio || undefined}
              value={horarioFim}
              onChange={(evento) => setHorarioFim(evento.target.value)}
              required={Boolean(horarioInicio)}
            />
          </div>
        </div>

        {funcionarios.map((funcionario, indice) => (
          <div className={base.campo} key={indice}>
            {/* Opcional: quem trabalha sozinho não precisa inventar um nome (e o nome aparece no perfil público). */}
            <label htmlFor={`func${indice}`}>
              Funcionário{indice > 0 ? ` ${indice + 1}` : ''}{indice === 0 ? ' (opcional)' : ''}
            </label>
            <div className={styles.linhaFuncionario}>
              <div className={styles.campoComIcone}>
                <input
                  id={`func${indice}`}
                  name="funcionario"
                  value={funcionario}
                  onChange={(evento) => alterarFuncionario(indice, evento.target.value)}
                  placeholder={indice === 0 ? 'Quem atende com você na barraca' : ''}
                />
                {estaEditando && <img src={pinIcon} alt="" aria-hidden="true" />}
              </div>

              {funcionarios.length > 1 && (
                <button
                  type="button"
                  className={styles.botaoRemover}
                  aria-label={`Excluir ${funcionario.trim() || `funcionário ${indice + 1}`}`}
                  onClick={() => excluirFuncionario(indice)}
                >
                  <X size={18} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        ))}

        <button
          type="button"
          className={base.secundario}
          onClick={() => setFuncionarios([...funcionarios, ''])}
        >
          Cadastrar outro funcionário
        </button>
        {erro && (
          <p role="alert" style={{ color: '#c0392b', margin: 0 }}>
            {erro}
          </p>
        )}

        <div className={base.acoes}>
          <button type="button" className={base.secundario} onClick={onFechar}>
            Cancelar
          </button>
          <button type="submit" className={base.principal} disabled={salvando}>
            {salvando ? 'Localizando...' : estaEditando ? 'Salvar' : 'Registrar Feira'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default FormularioFeira;
