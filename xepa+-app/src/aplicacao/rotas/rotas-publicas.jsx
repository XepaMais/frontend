import { lazy } from 'react';
import { Route } from 'react-router-dom';
import HomePrincipal from '@/modulos/publico/paginas/inicio/HomePrincipal';
import PaginaNaoEncontrada from '@/modulos/publico/paginas/nao-encontrada/PaginaNaoEncontrada';

const SobreNos = lazy(() => import('@/modulos/publico/paginas/sobre-nos/SobreNos'));
const XepAI = lazy(() => import('@/components/footer/paginas/XepAI'));
const Suporte = lazy(() => import('@/components/footer/paginas/Suporte'));
const SejaParceiro = lazy(() => import('@/components/footer/paginas/SejaParceiro'));
const TermosDeUso = lazy(() => import('@/components/footer/paginas/TermosDeUso'));
const DiretrizesPrivacidade = lazy(() => import('@/components/footer/paginas/DiretrizesPrivacidade'));

export const rotasPublicas = [
  <Route key="inicio" path="/" element={<HomePrincipal />} />,
  <Route key="sobre-nos" path="/sobre-nos" element={<SobreNos />} />,
  <Route key="xep-ai" path="/xep-ai" element={<XepAI />} />,
  <Route key="suporte" path="/suporte" element={<Suporte />} />,
  <Route key="seja-parceiro" path="/seja-parceiro" element={<SejaParceiro />} />,
  <Route key="termos-de-uso" path="/termos-de-uso" element={<TermosDeUso />} />,
  <Route key="privacidade" path="/privacidade" element={<DiretrizesPrivacidade />} />,
  <Route key="nao-encontrada" path="*" element={<PaginaNaoEncontrada />} />,
];
