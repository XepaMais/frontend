import { Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, useLocation, useNavigate } from 'react-router-dom';
import { EVENTO_SESSAO_EXPIRADA } from './compartilhado/servicos/api';

import { rotasPublicas } from './aplicacao/rotas/rotas-publicas';
import { rotasAutenticacao } from './aplicacao/rotas/rotas-autenticacao';
import { rotasFeirante } from './aplicacao/rotas/rotas-feirante';
import { rotasUsuario } from './aplicacao/rotas/rotas-usuario';
import { rotasAdmin } from './aplicacao/rotas/rotas-admin';
import { rotasAntigas } from './aplicacao/rotas/rotas-antigas';

import Footer from './components/footer/footer';
import UserWay from './components/UserWay';
import RolarParaTopo from './compartilhado/componentes/RolarParaTopo';
import TituloDaPagina from './compartilhado/componentes/TituloDaPagina';
import PularParaConteudo from './compartilhado/componentes/PularParaConteudo';

import HeaderHomeGlobal from './modulos/publico/componentes/navegacao/HeaderHomeGlobal';
import NavbarFeiranteGlobal from './modulos/feirante/componentes/navegacao/NavbarFeiranteGlobal';
import NavbarUsuarioGlobal from './modulos/usuario/componentes/navegacao/NavbarUsuarioGlobal';

// As páginas são baixadas só quando abertas (rotas com lazy): enquanto chegam, mostra este aviso.
function CarregandoPagina() {
  return (
    <main className="carregando-pagina" role="status" aria-live="polite">
      Carregando...
    </main>
  );
}

function Layout() {
  const { pathname } = useLocation();
  const navegar = useNavigate();

  // Login vencido (ou de antes do token): leva para a tela de entrar.
  useEffect(() => {
    const irParaLogin = () => navegar('/entrar', { replace: true });
    window.addEventListener(EVENTO_SESSAO_EXPIRADA, irParaLogin);
    return () => window.removeEventListener(EVENTO_SESSAO_EXPIRADA, irParaLogin);
  }, [navegar]);

  // O painel admin ocupa a tela toda, sem cabeçalhos e rodapé do site.
  if (pathname.toLowerCase().startsWith('/admin')) {
    return (
      <Suspense fallback={<CarregandoPagina />}>
        <Routes>{rotasAdmin}</Routes>
      </Suspense>
    );
  }

  return (
    <div className="app">
      <PularParaConteudo />
      <UserWay />

      <HeaderHomeGlobal />
      <NavbarFeiranteGlobal />
      <NavbarUsuarioGlobal />
      <Suspense fallback={<CarregandoPagina />}>
        <Routes>
          {rotasAntigas}
          {rotasAutenticacao}
          {rotasFeirante}
          {rotasUsuario}
          {rotasPublicas}
        </Routes>
      </Suspense>

      <Footer />
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <RolarParaTopo />
      <TituloDaPagina />
      <Layout />
    </BrowserRouter>
  );
}

export default App;
