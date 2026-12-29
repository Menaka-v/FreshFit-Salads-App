import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ToastProvider } from '@/src/context/ToastContext';
import { AuthProvider } from '@/src/context/AuthContext';
import { CartProvider } from '@/src/context/CartContext';
import Navbar from '@/src/components/Navbar';
import Footer from '@/src/components/Footer';
import ProtectedRoute from '@/src/components/ProtectedRoute';

import HomePage from '@/src/pages/HomePage';
import MenuPage from '@/src/pages/MenuPage';
import SaladDetailPage from '@/src/pages/SaladDetailPage';
import BuilderPage from '@/src/pages/BuilderPage';
import PricingPage from '@/src/pages/PricingPage';
import CartPage from '@/src/pages/CartPage';
import CheckoutPage from '@/src/pages/CheckoutPage';
import LoginRegisterPage from '@/src/pages/LoginRegisterPage';
import ProfilePage from '@/src/pages/ProfilePage';
import OrdersPage from '@/src/pages/OrdersPage';
import MemberDashboardPage from '@/src/pages/MemberDashboardPage';
import AdminDashboardPage from '@/src/pages/AdminDashboardPage';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <div className="min-h-screen flex flex-col bg-[#FBF9F4] text-[#1D3124]">
              <Navbar />
              <main className="flex-1">
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/menu" element={<MenuPage />} />
                  <Route path="/salads/:id" element={<SaladDetailPage />} />
                  <Route path="/builder" element={<BuilderPage />} />
                  <Route path="/pricing" element={<PricingPage />} />
                  <Route path="/cart" element={<CartPage />} />
                  <Route path="/login" element={<LoginRegisterPage />} />

                  <Route
                    path="/checkout"
                    element={
                      <ProtectedRoute>
                        <CheckoutPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/profile"
                    element={
                      <ProtectedRoute>
                        <ProfilePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/orders"
                    element={
                      <ProtectedRoute>
                        <OrdersPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/member-dashboard"
                    element={
                      <ProtectedRoute>
                        <MemberDashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin"
                    element={
                      <ProtectedRoute requireAdmin>
                        <AdminDashboardPage />
                      </ProtectedRoute>
                    }
                  />
                </Routes>
              </main>
              <Footer />
            </div>
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
