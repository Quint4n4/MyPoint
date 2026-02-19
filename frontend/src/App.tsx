import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from './components/ProtectedRoute'
import { RedirectIfAuth } from './components/RedirectIfAuth'
import { PrivateLayout } from './components/layout/PrivateLayout'
import { AccountBlockedPage } from './pages/AccountBlockedPage'
import { DashboardPage } from './pages/DashboardPage'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { ResetPasswordPage } from './pages/ResetPasswordPage'
import { ChangePasswordPage } from './pages/settings/ChangePasswordPage'
import { SessionsPage } from './pages/settings/SessionsPage'
import { BranchesPage } from './pages/settings/BranchesPage'
import { UsersPage } from './pages/settings/UsersPage'
import { UserDetailPage } from './pages/settings/UserDetailPage'
import { RolesPage } from './pages/settings/RolesPage'
import { TenantGeneralSettingsPage } from './pages/settings/TenantGeneralSettingsPage'
import { ProductsCatalogPage } from './pages/products/ProductsCatalogPage'
import { ProductDetailPage } from './pages/products/ProductDetailPage'
import { ProductNewPage } from './pages/products/ProductNewPage'
import { ProductEditPage } from './pages/products/ProductEditPage'
import { CategoriesPage } from './pages/products/CategoriesPage'
import { StockPage } from './pages/inventory/StockPage'
import { InitialStockPage } from './pages/inventory/InitialStockPage'
import { MovementsPage } from './pages/inventory/MovementsPage'
import { TransfersPage } from './pages/inventory/TransfersPage'
import { TransferCreatePage } from './pages/inventory/TransferCreatePage'
import { TransferDetailPage } from './pages/inventory/TransferDetailPage'

const routerFuture = {
  v7_startTransition: true,
  v7_relativeSplatPath: true,
}

export default function App() {
  return (
    <BrowserRouter future={routerFuture}>
      <Routes>
        <Route path="/" element={<HomePage />} />

        <Route
          path="/login"
          element={
            <RedirectIfAuth>
              <LoginPage />
            </RedirectIfAuth>
          }
        />
        <Route
          path="/register"
          element={
            <RedirectIfAuth>
              <RegisterPage />
            </RedirectIfAuth>
          }
        />
        <Route
          path="/forgot-password"
          element={
            <RedirectIfAuth>
              <ForgotPasswordPage />
            </RedirectIfAuth>
          }
        />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/account-blocked" element={<AccountBlockedPage />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<PrivateLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/settings/branches" element={<BranchesPage />} />
            <Route path="/settings/users" element={<UsersPage />} />
            <Route path="/settings/users/:id" element={<UserDetailPage />} />
            <Route path="/settings/roles" element={<RolesPage />} />
            <Route path="/settings/general" element={<TenantGeneralSettingsPage />} />
            <Route path="/products" element={<ProductsCatalogPage />} />
            <Route path="/products/categories" element={<CategoriesPage />} />
            <Route path="/products/new" element={<ProductNewPage />} />
            <Route path="/products/:id" element={<ProductDetailPage />} />
            <Route path="/products/:id/edit" element={<ProductEditPage />} />
            <Route path="/inventory" element={<StockPage />} />
            <Route path="/inventory/initial" element={<InitialStockPage />} />
            <Route path="/inventory/movements" element={<MovementsPage />} />
            <Route path="/inventory/transfers" element={<TransfersPage />} />
            <Route path="/inventory/transfers/new" element={<TransferCreatePage />} />
            <Route path="/inventory/transfers/:id" element={<TransferDetailPage />} />
            <Route path="/settings/change-password" element={<ChangePasswordPage />} />
            <Route path="/settings/sessions" element={<SessionsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
