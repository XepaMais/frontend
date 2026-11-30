import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { cadastrarConsumidor } from '@/compartilhado/servicos/autenticacao';
import BotaoVoltar from '@/modulos/autenticacao/paginas/BotaoVoltar';
import AceiteTermos, { consentimentoDoFormulario } from '@/modulos/autenticacao/paginas/AceiteTermos';
import Styles from '@/modulos/autenticacao/paginas/estilos/Autenticacao.module.css';
import CampoSenha from '@/modulos/autenticacao/paginas/CampoSenha';

function CriarConta() {
  const navigate = useNavigate();
  const [parametros] = useSearchParams();
  // Veio do pagamento ("Ainda não tenho conta"): depois do cadastro volta para o carrinho.
  const voltar = parametros.get('voltar') === '/carrinho' ? '/carrinho' : '/consumidor';
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);

  async function cadastrar(evento) {
    evento.preventDefault();
    setErro('');
    setCarregando(true);
    const formulario = new FormData(evento.currentTarget);
    const dados = Object.fromEntries(['nome', 'cpf', 'telefone', 'email', 'senha']
      .map((campo) => [campo, formulario.get(campo)]));
    Object.assign(dados, consentimentoDoFormulario(formulario));

    try {
      // O cadastro já entra na conta nova (antes voltava para o login sem nenhum aviso).
      await cadastrarConsumidor(dados);
      navigate(voltar);
    } catch (erroApi) {
      setErro(erroApi.message);
    } finally {
      setCarregando(false);
    }
  }

  return (
    <main className={Styles.container}>
      <section className={Styles.ladoImagem}></section>

      <section className={Styles.ladoForm}>
        <form className={Styles.form} onSubmit={cadastrar}>
          <BotaoVoltar destino="/cadastro" />

          <h1>Crie sua conta</h1>

          <div className={Styles.campo}>
            <label htmlFor="nome">Nome completo</label>
            <input type="text" id="nome" name="nome" required />
          </div>

          <div className={Styles.linha}>
            <div className={Styles.campo}>
              <label htmlFor="cpf">CPF</label>
              <input type="text" id="cpf" name="cpf" inputMode="numeric" required />
            </div>
            <div className={Styles.campo}>
              <label htmlFor="telefone">Telefone</label>
              <input type="tel" id="telefone" name="telefone" required />
            </div>
          </div>

          <div className={Styles.campo}>
            <label htmlFor="email">Email</label>
            <input type="email" id="email" name="email" required />
          </div>

          <div className={Styles.campo}>
            <label htmlFor="senha">Senha</label>
            <CampoSenha id="senha" name="senha" required />
          </div>

          <AceiteTermos />

          <button type="submit" className={Styles.btnEntrar} disabled={carregando}>
            {carregando ? 'Salvando...' : 'Criar conta'}
          </button>
          {erro && <p role="alert">{erro}</p>}

          <p className={Styles.cadastro}>
            Já tem conta? <Link to="/entrar">Entrar</Link>
          </p>
        </form>
      </section>


    </main>
  );
}

export default CriarConta;
