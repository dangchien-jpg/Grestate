import { Navigate } from "react-router";
import { useEffect } from "react";
import { useAuthStore } from "@/stores/authStore";
import { authService } from "@/services/authService";
import UserDashboard from "@/components/dashboard-user/dashboard-user";
import {
  BrowserRouter,
  Routes,
  Route,
  useLocation,
  useMatch,
  type Location,
} from "react-router";
import AuthDialog from "@/components/auth/auth-dialog";

import VerifyEmailPage from "./pages/VerifyEmailPage";
import PropertyListPage from "./pages/PropertyListPage";
import HomePage from "./pages/HomePage";
import { Toaster } from "sonner";
import ProtectedRoute from "@/components/auth/protected-route";
import { ProfilePage } from "@/pages/ProfilePage";
import ListPostByUserPage from "@/pages/ListPostByUserPage";
import DetailPage from "@/pages/DetailPage";
import CreatePostPage from "@/pages/CreatePostPage";
import PredictPage from "@/pages/PredictPage";
import FavoritePostPage from "@/pages/FavoritePostPage";
import CustomerPage from "@/pages/CustomerPage";
import ManagerPostPage from "@/pages/ManagerPostPage";
import AdminLayout from "@/components/admin/admin-layout";
import ProfileForm from "@/components/user/profile-form";
import AdminDashboardPage from "@/pages/AdminDashboardPage";
import AdminProtectedRoute from "@/components/auth/admin-protected-route";
import AdminVerifyPostPage from "@/pages/AdminVerifyPostPage";
import AdminBrokerPage from "@/pages/AdminBrokerPage";
import AdminCensorPage from "@/pages/AdminCensorPage";
import AdminReportPage from "@/pages/AdminReportPage";
import AdminManagerUser from "@/pages/AdminManagerUser";
import DisabledAccount from "@/pages/DisabledAccount";
import AdminManagerCategoryPage from "@/pages/AdminManagerCategoryPage";
import AdminPackagesPage from "@/pages/AdminPackagesPage";
import AdminPromotionsPage from "@/pages/AdminPromotionsPage";
import AdminManagerLegalDocumentPage from "@/pages/AdminManagerLegalDocumentPage";
import ChatWidget from "@/components/chat/chat-widget";
import NewsPage from "@/pages/NewsPage";

import ProjectPage from "@/pages/ProjectPage";
import ContactPage from "@/pages/ContactPage";

function AppRoutes() {
  const location = useLocation();
  const isAdminPage = useMatch("/admin/*");
  const backgroundLocation = (
    location.state as { backgroundLocation?: Location } | null
  )?.backgroundLocation;
  const authOpen = ["/signin", "/signup", "/forgot-password"].includes(
    location.pathname,
  );
  return (
    <>
      <Toaster richColors />

      <Routes location={authOpen ? (backgroundLocation ?? "/") : location}>
        {/* Public routes */}
        <Route path="/" element={<HomePage />} />
        <Route
          path="/nha-dat-ban"
          element={<PropertyListPage key={location.key} />}
        />
        <Route
          path="/nguoi-dang/:profilePath"
          element={<ListPostByUserPage />}
        />
        <Route path="/detail/:maTinDang" element={<DetailPage />} />
        <Route path="/projects" element={<ProjectPage />} />
        <Route path="/news" element={<NewsPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/disabled-account" element={<DisabledAccount />} />

        <Route path="/verify-email" element={<VerifyEmailPage />} />

        {/* Private routes */}
        <Route element={<ProtectedRoute />}>
          <Route path="/predict" element={<PredictPage />} />
          <Route path="/me" element={<Navigate to="/me/dashboard" replace />} />
          <Route path="/me/dashboard" element={<UserDashboard />} />
          <Route path="/me/profile" element={<ProfilePage />} />
          <Route path="/me/create-post" element={<CreatePostPage />} />
          <Route path="/me/favorite-post" element={<FavoritePostPage />} />
          <Route path="/me/customers" element={<CustomerPage />} />
          <Route path="/me/manager-post" element={<ManagerPostPage />} />

          <Route element={<AdminProtectedRoute />}>
            <Route
              path="/admin/profile"
              element={
                <AdminLayout title="Cài đặt tài khoản">
                  <ProfileForm />
                </AdminLayout>
              }
            />
            <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
            <Route path="/admin/brokers/:id?" element={<AdminBrokerPage />} />
            <Route
              path="/admin/verify-post/:maYeuCau?"
              element={<AdminVerifyPostPage />}
            />
            <Route path="/admin/censor" element={<AdminCensorPage />} />
            <Route path="/admin/reports" element={<AdminReportPage />} />
            <Route path="/admin/users" element={<AdminManagerUser />} />
            <Route path="/admin/packages" element={<AdminPackagesPage />} />
            <Route path="/admin/promotions" element={<AdminPromotionsPage />} />
            <Route
              path="/admin/categories"
              element={<AdminManagerCategoryPage />}
            />
            <Route
              path="/admin/legal-documents"
              element={<AdminManagerLegalDocumentPage />}
            />
          </Route>
        </Route>
      </Routes>
      {!isAdminPage && <ChatWidget />}
      {authOpen && <AuthDialog />}
    </>
  );
}

export default function App() {
  useEffect(() => {
    let active = true;
    const refreshBadge = async () => {
      const { user, loading } = useAuthStore.getState();
      if (!user || loading) return;
      try {
        const profile = await authService.fetchMe();
        const current = useAuthStore.getState().user;
        if (active && current && current.maNguoiDung === profile.maNguoiDung &&
            current.isProfessionalBroker !== profile.isProfessionalBroker) {
          useAuthStore.setState({
            user: { ...current, isProfessionalBroker: profile.isProfessionalBroker },
          });
        }
      } catch {
        // Keep the cached badge until the next successful refresh.
      }
    };
    void refreshBadge();
    window.addEventListener("focus", refreshBadge);
    return () => {
      active = false;
      window.removeEventListener("focus", refreshBadge);
    };
  }, []);

  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
