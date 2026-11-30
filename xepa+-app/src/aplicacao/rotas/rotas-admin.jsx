import { lazy } from 'react';
import { Route } from 'react-router-dom';
const Admin = lazy(() => import('@/modulos/admin/paginas/Admin'));

// Acessado só por /admin (sem link no site).
export const rotasAdmin = [<Route key="admin" path="/admin" element={<Admin />} />];
