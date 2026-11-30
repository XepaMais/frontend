import { lazy } from 'react';
import { Route } from 'react-router-dom';
const Crumb = lazy(() => import('@/modulos/autenticacao/paginas/Crumb'));
const Demo = lazy(() => import('@/modulos/autenticacao/paginas/demo/Demo'));
const OpcaoLogin = lazy(() => import('@/modulos/autenticacao/paginas/OpcaoLogin'));
const CriarUsuarioF = lazy(() => import('@/modulos/autenticacao/paginas/CriarUsuarioF'));
const CriarContaF = lazy(() => import('@/modulos/autenticacao/paginas/CriarContaF'));
const CriarConta = lazy(() => import('@/modulos/autenticacao/paginas/CriarConta'));

export const rotasAutenticacao = [
  <Route key="crumb" path="/entrar" element={<Crumb />} />,
  <Route key="demo" path="/demo" element={<Demo />} />,
  <Route key="opcao-login" path="/cadastro" element={<OpcaoLogin />} />,
  <Route key="criar-conta-feirante" path="/cadastro/feirante/negocio" element={<CriarContaF />} />,
  <Route key="criar-usuario-feirante" path="/cadastro/feirante" element={<CriarUsuarioF />} />,
  <Route key="criar-conta" path="/cadastro/consumidor" element={<CriarConta />} />,
];
