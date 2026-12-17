import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';

// Layouts
import GuestLayout from './layouts/GuestLayout';
import AppLayout from './layouts/AppLayout';
import AdminLayout from './layouts/AdminLayout';

// Components
import ProtectedRoute from './components/ProtectedRoute';
import ErrorBoundary from './components/ErrorBoundary';

// Auth Pages (Lazy)
const Login = lazy(() => import('./pages/Auth/Login'));
const Register = lazy(() => import('./pages/Auth/Register'));

// Public & Home Pages (Lazy)
const Home = lazy(() => import('./pages/Home/Home'));
const EventsList = lazy(() => import('./pages/Events/EventsList'));
const EventDetail = lazy(() => import('./pages/Public/EventDetail'));

// User Pages (Lazy)
const MyTickets = lazy(() => import('./pages/User/MyTickets'));
const Checkout = lazy(() => import('./pages/User/Checkout'));
const Payment = lazy(() => import('./pages/User/Payment'));
const Profile = lazy(() => import('./pages/User/Profile'));

// Admin & Organizer Pages (Lazy)
const AdminDashboard = lazy(() => import('./pages/Admin/Dashboard'));
const EventList = lazy(() => import('./pages/Admin/Event/EventList'));
const EventForm = lazy(() => import('./pages/Admin/Event/EventForm'));
const CheckIn = lazy(() => import('./pages/Organizer/CheckIn'));
const OrganizerDashboard = lazy(() => import('./pages/Organizer/Dashboard'));
const GateScanners = lazy(() => import('./pages/Organizer/GateScanners'));
const ScannerDashboard = lazy(() => import('./pages/Scanner/ScannerDashboard'));
const UserList = lazy(() => import('./pages/Admin/UserList'));

function PageLoader() {
    return (
        <div className="min-h-[60vh] flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-gray-600 border-t-[var(--color-primary)] rounded-full animate-spin" />
        </div>
    );
}

export default function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <ErrorBoundary>
                    <Suspense fallback={<PageLoader />}>
                    <Routes>
                        {/* Public / Guest Routes */}
                        {/* Beranda resmi = pages/Home/Home.jsx. Jangan membuat halaman beranda kedua. */}
                        <Route path="/" element={<AppLayout />}>
                            <Route index element={<Home />} />
                            <Route path="events" element={<EventsList />} />
                            <Route path="events/:slug" element={<EventDetail />} />
                        </Route>
                        
                        <Route path="/login" element={
                            <GuestLayout><Login /></GuestLayout>
                        } />
                        <Route path="/register" element={
                            <GuestLayout><Register /></GuestLayout>
                        } />

                        {/* Authenticated User Routes */}
                        <Route element={
                            <ProtectedRoute><AppLayout /></ProtectedRoute>
                        }>
                            <Route path="/dashboard" element={<Navigate to="/" replace />} />
                            <Route path="/my-tickets" element={<MyTickets />} />
                            <Route path="/profile" element={<Profile />} />
                            <Route path="/checkout/:id" element={<Checkout />} />
                            <Route path="/payment/:orderNumber" element={<Payment />} />
                        </Route>

                        {/* Admin Routes */}
                        <Route element={
                            <ProtectedRoute role="admin"><AdminLayout /></ProtectedRoute>
                        }>
                            <Route path="/admin/dashboard" element={<AdminDashboard />} />
                            <Route path="/admin/events" element={<EventList />} />
                            <Route path="/admin/events/create" element={<EventForm />} />
                            <Route path="/admin/events/:id/edit" element={<EventForm />} />
                            <Route path="/admin/users" element={<UserList />} />
                        </Route>

                        {/* organizer Routes */}
                        <Route element={
                            <ProtectedRoute role="organizer"><AppLayout /></ProtectedRoute>
                        }>
                            <Route path="/organizer/dashboard" element={<OrganizerDashboard />} />
                            <Route path="/organizer/events" element={<EventList scope="organizer" />} />
                            <Route path="/organizer/events/create" element={<EventForm scope="organizer" />} />
                            <Route path="/organizer/events/:id/edit" element={<EventForm scope="organizer" />} />
                            <Route path="/organizer/scanners" element={<GateScanners />} />
                            <Route path="/organizer/checkin" element={<CheckIn />} />
                        </Route>

                        {/* Gate Scanner Routes */}
                        <Route element={
                            <ProtectedRoute><AppLayout /></ProtectedRoute>
                        }>
                            <Route path="/scanner" element={<ScannerDashboard />} />
                        </Route>

                        <Route element={
                            <ProtectedRoute allow={(u, auth) => ['organizer', 'admin', 'super_admin'].includes(u.role) || auth.hasActiveScanner}>
                                <AppLayout />
                            </ProtectedRoute>
                        }>
                            <Route path="/scan" element={<CheckIn />} />
                        </Route>

                        {/* Default redirect */}
                        <Route path="*" element={<Navigate to="/login" replace />} />
                    </Routes>
                    </Suspense>
                </ErrorBoundary>
            </AuthProvider>
        </BrowserRouter>
    );
}
