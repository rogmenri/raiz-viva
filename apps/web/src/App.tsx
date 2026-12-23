import type { ComponentType } from 'react';
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router';
import { RequireAuth } from './auth/session';
import { AppLayout } from './components/AppLayout';
import { Loading } from './components/ui';
import { CollectionPage } from './pages/CollectionPage';

/**
 * Rutas según el mapa de pantallas de la propuesta de frontend.
 * Cada pantalla se descarga solo cuando se abre, salvo la inicial (Mi colección).
 */
function page<T extends Record<string, unknown>>(load: () => Promise<T>, name: keyof T, { auth = false } = {}) {
  return {
    hydrateFallbackElement: <Loading />,
    lazy: async () => {
      const Page = (await load())[name] as ComponentType;
      return {
        Component: auth
          ? () => (
              <RequireAuth>
                <Page />
              </RequireAuth>
            )
          : Page,
      };
    },
  };
}

const router = createBrowserRouter([
  { path: '/login', ...page(() => import('./pages/AuthPage'), 'LoginPage') },
  { path: '/registro', ...page(() => import('./pages/AuthPage'), 'RegisterPage') },
  // Solo con la pasarela de prueba de la API (PAYMENT_PROVIDER=fake)
  { path: '/pago-prueba/:orderId', ...page(() => import('./pages/FakeCheckoutPage'), 'FakeCheckoutPage', { auth: true }) },
  {
    element: (
      <RequireAuth>
        <AppLayout />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <Navigate to="/coleccion" replace /> },
      // Pestañas
      { path: '/coleccion', element: <CollectionPage /> },
      { path: '/calendario', ...page(() => import('./pages/CalendarPage'), 'CalendarPage') },
      { path: '/diagnostico', ...page(() => import('./pages/DiagnosisPage'), 'DiagnosisPage') },
      { path: '/bitacora', ...page(() => import('./pages/LogbookPage'), 'LogbookTabPage') },
      // Árboles
      { path: '/arboles/nuevo', ...page(() => import('./pages/NewTreePage'), 'NewTreePage') },
      { path: '/arboles/:id', ...page(() => import('./pages/TreeDetailPage'), 'TreeDetailPage') },
      { path: '/arboles/:id/bitacora', ...page(() => import('./pages/LogbookPage'), 'LogbookPage') },
      { path: '/arboles/:treeId/diagnosticos/:id', ...page(() => import('./pages/DiagnosisResultPage'), 'DiagnosisResultPage') },
      { path: '/arboles/:id/vender', ...page(() => import('./pages/PublishPage'), 'PublishPage') },
      // Venta
      { path: '/tienda', ...page(() => import('./pages/ShopPage'), 'ShopPage') },
      { path: '/tienda/:id', ...page(() => import('./pages/ListingPage'), 'ListingPage') },
      { path: '/pedidos', ...page(() => import('./pages/OrdersPage'), 'OrdersPage') },
      { path: '*', element: <Navigate to="/coleccion" replace /> },
    ],
  },
]);

export function App() {
  return <RouterProvider router={router} />;
}
