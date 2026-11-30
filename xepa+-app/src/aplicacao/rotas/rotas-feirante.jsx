import { lazy } from 'react';
import { Route } from 'react-router-dom';

import RecursoPlano from '@/modulos/feirante/componentes/RecursoPlano';

const HomeFeirante = lazy(() => import('@/modulos/feirante/paginas/inicio/Home'));
const Financeiro = lazy(() => import('@/modulos/feirante/paginas/financeiro/Financeiro'));
const AddGasto = lazy(() => import('@/modulos/feirante/paginas/adicionar-gasto/AddGasto'));
const AdicionarProduto = lazy(() => import('@/modulos/feirante/paginas/adicionar-produto/AddProduto'));
const AdicionarFeira = lazy(() => import('@/modulos/feirante/paginas/adicionar-feira/AddFeira'));
const HistoricoChat = lazy(() => import('@/modulos/feirante/paginas/historico-chat/HistoricoChat'));
const ChatIA = lazy(() => import('@/modulos/feirante/paginas/chat-ia/ChatIA'));
const PerfilFeirante = lazy(() => import('@/modulos/feirante/paginas/perfil/PerfilFeirante'));
const HistoricoVendas = lazy(() => import('@/modulos/feirante/paginas/historico-vendas/HistoricoVendas'));
const HistoricoProdutos = lazy(() => import('@/modulos/feirante/paginas/historico-produtos/HistoricoProdutos'));
const DispositivosFeirante = lazy(() => import('@/modulos/feirante/paginas/dispositivos/DispositivosFeirante'));
const Planos = lazy(() => import('@/modulos/feirante/paginas/planos/Planos'));
const Planilhas = lazy(() => import('@/modulos/feirante/paginas/planilhas/Planilhas'));
const Sacar = lazy(() => import('@/modulos/feirante/paginas/sacar/Sacar'));
const Mapa = lazy(() => import('@/modulos/usuario/paginas/mapa/componentes/MapaU'));

export const rotasFeirante = [
  <Route key="demo-feirante" path="/demo/feirante" element={<HomeFeirante />} />,
  <Route key="inicio-feirante" path="/feirante" element={<HomeFeirante />} />,
  <Route
    key="financeiro"
    path="/financeiro"
    element={
      <RecursoPlano recurso="financeiro">
        <Financeiro />
      </RecursoPlano>
    }
  />,

  <Route
    key="gastos"
    path="/adicionar-gasto"
    element={
      <RecursoPlano recurso="financeiro">
        <AddGasto />
      </RecursoPlano>
    }
  />,

  <Route key="adicionar-produto" path="/adicionar-produto" element={<AdicionarProduto />} />,
  <Route key="adicionar-feira" path="/adicionar-feira" element={<AdicionarFeira />} />,
  <Route
    key="chat-ia"
    path="/chat-ia"
    element={
      <RecursoPlano recurso="ia">
        <ChatIA />
      </RecursoPlano>
    }
  />,

  <Route key="historico-chat" path="/feirante/conversas" element={<HistoricoChat />} />,
  <Route key="historico-chat-usuario" path="/consumidor/conversas" element={<HistoricoChat perfil="consumidor" />} />,

  <Route key="perfil-feirante" path="/perfil-feirante" element={<PerfilFeirante />} />,
  <Route key="historico-vendas" path="/historico-vendas" element={<HistoricoVendas />} />,
  <Route key="historico-produtos" path="/historico-produtos" element={<HistoricoProdutos />} />,
  <Route
    key="dispositivos-feirante"
    path="/dispositivos-feirante"
    element={<DispositivosFeirante />}
  />,
  
  <Route key="planos" path="/planos" element={<Planos />} />,
  <Route
    key="planilhas"
    path="/planilhas"
    element={
      <RecursoPlano recurso="planilhas">
        <Planilhas />
      </RecursoPlano>
    }
  />,
  // Sacar fica liberado em todos os planos: o Semente também vende pela plataforma.
  <Route key="sacar" path="/sacar" element={<Sacar />} />,
  // Mapa dentro da área do feirante.
  <Route key="mapa-feirante" path="/mapa-feirante" element={<Mapa />} />,
];
