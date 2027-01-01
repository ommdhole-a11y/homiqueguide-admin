import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { RegionProvider } from './context/RegionContext';
import ProtectedRoute from './components/ProtectedRoute';
import AdminLayout from './layouts/AdminLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Properties from './pages/Properties';
import PropertyEditor from './pages/PropertyEditor';
import Leads from './pages/Leads';
import Faqs from './pages/Faqs';
import SeoPages from './pages/SeoPages';
import SettingsPage from './pages/Settings';
import Banners from './pages/Banners';
import BlogPosts from './pages/BlogPosts';
import BlogEditor from './pages/BlogEditor';
import NewsPosts from './pages/NewsPosts';
import NewsEditor from './pages/NewsEditor';
import Moderation from './pages/platform/Moderation';
import Members from './pages/platform/Members';
import Trust from './pages/platform/Trust';
import Smart from './pages/platform/Smart';
import Builders from './pages/platform/Builders';
import Sales, { PackagePrices } from './pages/platform/Sales';
import Mails from './pages/platform/Mails';
import MailSchedule from './pages/platform/MailSchedule';
import Employees from './pages/platform/Employees';
import Trash from './pages/platform/Trash';
import Storage from './pages/platform/Storage';
import Topbar from './components/Topbar';
import ChangePassword from './components/ChangePassword';
import SetPassword from './pages/SetPassword';
import WhatsApp from './pages/platform/WhatsApp';

export default function App() {
  return (
    <AuthProvider>
      <RegionProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/set-password" element={<SetPassword />} />
            <Route
              element={
                <ProtectedRoute>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Dashboard />} />
              <Route path="properties" element={<Properties />} />
              <Route path="properties/new" element={<PropertyEditor />} />
              <Route path="properties/:id" element={<PropertyEditor />} />
              <Route path="leads" element={<Leads />} />
              <Route path="banners" element={<Banners />} />
              <Route path="faqs" element={<Faqs />} />
              <Route path="blog" element={<BlogPosts />} />
              <Route path="blog/new" element={<BlogEditor />} />
              <Route path="blog/:id" element={<BlogEditor />} />
              <Route path="news" element={<NewsPosts />} />
              <Route path="news/new" element={<NewsEditor />} />
              <Route path="news/:id" element={<NewsEditor />} />
              <Route path="seo-pages" element={<SeoPages />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="moderation" element={<Moderation />} />
              <Route path="members" element={<Members />} />
              <Route path="verifications" element={<Trust page="verifications" />} />
              <Route path="reports" element={<Trust page="reports" />} />
              {['usage', 'rera', 'flagged', 'rates'].map((p) => <Route key={p} path={p} element={<Smart page={p} />} />)}
              <Route path="builder-pages" element={<Builders />} />
              <Route path="packages" element={<Sales />} />
              <Route path="package-prices" element={<PackagePrices />} />
              <Route path="mails" element={<Mails />} />
              <Route path="mail-schedule" element={<MailSchedule />} />
              <Route path="storage" element={<Storage />} />
              <Route path="deleted" element={<Trash />} />
              <Route path="employees" element={<Employees />} />
              <Route path="my-password" element={<><Topbar title="My password" subtitle="Change the password of your login." /><div className="max-w-3xl p-4 sm:p-8"><ChangePassword /></div></>} />
              <Route path="audit" element={<Trust page="audit" />} />
              <Route path="whatsapp" element={<WhatsApp />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </RegionProvider>
    </AuthProvider>
  );
}
