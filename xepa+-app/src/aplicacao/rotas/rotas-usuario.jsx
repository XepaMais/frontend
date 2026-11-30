import { lazy } from 'react';
import { Navigate, Route } from 'react-router-dom';

const HomeUsuario = lazy(() => import('@/modulos/usuario/paginas/inicio/Home'));
const Mapa = lazy(() => import('@/modulos/usuario/paginas/mapa/componentes/MapaU'));
const DetalheProduto = lazy(() => import('@/modulos/usuario/paginas/detalhe-produto/DetalheProduto'));

const Impacto = lazy(() => import('@/modulos/usuario/paginas/impacto/ImpactoU').then((modulo) => ({ default: modulo.Impacto })));
const Cozinha = lazy(() => import('@/modulos/usuario/paginas/cozinha/componentes/Cozy'));
const DetalheReceita = lazy(() => import('@/modulos/usuario/paginas/cozinha/componentes/DetalheReceita'));
const Pagamento = lazy(() => import('@/modulos/usuario/paginas/pagamento/pagamento/pagamento'));
const Carrinho = lazy(() => import('@/modulos/usuario/paginas/carrinho/componentes/carrinho').then((modulo) => ({ default: modulo.Carrinho })));
const Perfil = lazy(() => import('@/modulos/usuario/paginas/perfil/Perfil'));
const HistoricoPedidos = lazy(() => import('@/modulos/usuario/paginas/historico-pedidos/HistoricoPedidos'));
const Dispositivos = lazy(() => import('@/modulos/usuario/paginas/dispositivos/Dispositivos'));

export const rotasUsuario = [
  <Route key="demo-usuario" path="/demo/consumidor" element={<HomeUsuario />} />,
  <Route key="inicio-usuario" path="/consumidor" element={<HomeUsuario />} />,

  <Route key="mapa-usuario" path="/mapa" element={<Mapa />} />,
  <Route key="mapa-home" path="/mapa-home" element={<Mapa />} />,

  <Route key="receitas-usuario" path="/cozinha" element={<Cozinha />} />,
  <Route key="receitas-home" path="/cozinha-home" element={<Cozinha />} />,
  <Route key="receita-usuario" path="/cozinha/:codigo" element={<DetalheReceita />} />,
  <Route key="receita-home" path="/cozinha-home/:codigo" element={<DetalheReceita />} />,

  <Route key="detalhe-produto" path="/xepa" element={<DetalheProduto />} />,

  // Endereços da tela antiga de chat: levam para as conversas de verdade.
  <Route
    key="chat-consumidor"
    path="/chat-consumidor"
    element={<Navigate to="/consumidor/conversas" replace />}
  />,
  <Route key="chat-feirante" path="/chat-feirante" element={<Navigate to="/feirante/conversas" replace />} />,

  <Route key="impacto" path="/impacto" element={<Impacto />} />,
  <Route key="pagamento" path="/pagamento" element={<Pagamento />} />,
  <Route key="carrinho" path="/carrinho" element={<Carrinho />} />,

  <Route key="perfil" path="/perfil" element={<Perfil />} />,
  <Route key="historico-pedidos" path="/historico-pedidos" element={<HistoricoPedidos />} />,
  <Route key="dispositivos" path="/dispositivos" element={<Dispositivos />} />,
];
