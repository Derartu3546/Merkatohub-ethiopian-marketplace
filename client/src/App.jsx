import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import MainLayout from "./components/layout/MainLayout.jsx";
import DashboardLayout from "./components/layout/DashboardLayout.jsx";
import ProtectedRoute from "./components/routing/ProtectedRoute.jsx";
import { useI18n } from "./context/I18nContext.jsx";
import HomePage from "./pages/HomePage.jsx";
import ShopPage from "./pages/ShopPage.jsx";
import ProductPage from "./pages/ProductPage.jsx";
import CartPage from "./pages/CartPage.jsx";
import CheckoutPage from "./pages/CheckoutPage.jsx";
import OrdersPage from "./pages/OrdersPage.jsx";
import PaymentReturnPage from "./pages/PaymentReturnPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import ForgotPasswordPage from "./pages/ForgotPasswordPage.jsx";
import SellerApplyPage from "./pages/SellerApplyPage.jsx";
import SellerProductsPage from "./pages/SellerProductsPage.jsx";
import SellerOrdersPage from "./pages/SellerOrdersPage.jsx";
import AdminSellersPage from "./pages/AdminSellersPage.jsx";
import AdminCategoriesPage from "./pages/AdminCategoriesPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function SellerLayout() {
  const { t } = useI18n();
  return (
    <DashboardLayout
      title={t("dash.seller")}
      links={[
        { to: "/seller/products", label: t("dash.products"), icon: "bag" },
        { to: "/seller/orders", label: t("dash.orders"), icon: "package" }
      ]}
    />
  );
}

function AdminLayout() {
  const { t } = useI18n();
  return (
    <DashboardLayout
      title={t("dash.admin")}
      links={[
        { to: "/admin/sellers", label: t("dash.sellers"), icon: "users" },
        { to: "/admin/categories", label: t("dash.categories"), icon: "tag" }
      ]}
    />
  );
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/shop" element={<ShopPage />} />
          <Route path="/products/:id" element={<ProductPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="/payment/return" element={<PaymentReturnPage />} />
            <Route path="/sell" element={<SellerApplyPage />} />
          </Route>

          <Route element={<ProtectedRoute roles={["SELLER"]} />}>
            <Route path="/seller" element={<SellerLayout />}>
              <Route index element={<Navigate to="products" replace />} />
              <Route path="products" element={<SellerProductsPage />} />
              <Route path="orders" element={<SellerOrdersPage />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute roles={["ADMIN"]} />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Navigate to="sellers" replace />} />
              <Route path="sellers" element={<AdminSellersPage />} />
              <Route path="categories" element={<AdminCategoriesPage />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </>
  );
}