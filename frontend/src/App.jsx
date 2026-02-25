import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import PrivateRoute from './components/PrivateRoute'
import AdminRoute from './components/AdminRoute'
import Layout from './components/Layout'

import LoginPage        from './pages/LoginPage'
import DashboardPage    from './pages/DashboardPage'
import OrdersPage       from './pages/OrdersPage'
import ReservationsPage from './pages/ReservationsPage'
import MenuPage         from './pages/MenuPage'
import InventoryPage    from './pages/InventoryPage'
import PaymentsPage     from './pages/PaymentsPage'
import ReportsPage      from './pages/ReportsPage'
import TablesPage       from './pages/TablesPage'
import UsersPage        from './pages/UsersPage'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route path="/" element={
            <PrivateRoute>
              <Layout>
                <Navigate to="/dashboard" replace />
              </Layout>
            </PrivateRoute>
          } />

          {/* Trasy dostępne dla wszystkich zalogowanych */}
          {[
            { path: '/dashboard',    element: <DashboardPage /> },
            { path: '/tables',       element: <TablesPage /> },
            { path: '/orders',       element: <OrdersPage /> },
            { path: '/reservations', element: <ReservationsPage /> },
            { path: '/menu',         element: <MenuPage /> },
            { path: '/payments',     element: <PaymentsPage /> },
          ].map(({ path, element }) => (
            <Route key={path} path={path} element={
              <PrivateRoute>
                <Layout>{element}</Layout>
              </PrivateRoute>
            } />
          ))}

          {/* Trasy tylko dla ADMIN */}
          {[
            { path: '/inventory', element: <InventoryPage /> },
            { path: '/reports',   element: <ReportsPage /> },
            { path: '/users',     element: <UsersPage /> },
          ].map(({ path, element }) => (
            <Route key={path} path={path} element={
              <AdminRoute>
                <Layout>{element}</Layout>
              </AdminRoute>
            } />
          ))}

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
