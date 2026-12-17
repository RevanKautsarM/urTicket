import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';

// Layouts
import GuestLayout from './layouts/GuestLayout';
import AppLayout from './layouts/AppLayout';
import AdminLayout from './layouts/AdminLayout';

// Components
import ProtectedRoute from './components/ProtectedRoute';

// Auth Pages (Lazy)
const Login = lazy(() => import('./pages/Auth/Login'));
const Register = lazy(() => import('./pages/Auth/Register'));

// Public Pages (Lazy)
const PublicEventList = lazy(() => import('./pages/Public/EventList'));
const EventDetail = lazy(() => import('./pages/Public/EventDetail'));

// User Pages (Lazy)
const UserDashboard = lazy(() => import('./pages/User/Dashboard'));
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
                <Suspense fallback={<PageLoader />}>
                    <Routes>
                        {/* Public / Guest Routes */}
                        <Route path="/" element={<AppLayout />}>
                            <Route index element={<PublicEventList />} />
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
                            <Route path="/dashboard" element={<UserDashboard />} />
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
                            <Route path="/organizer/checkin" element={<CheckIn />} />
                        </Route>

                        {/* Default redirect */}
                        <Route path="*" element={<Navigate to="/login" replace />} />
                    </Routes>
                </Suspense>
            </AuthProvider>
        </BrowserRouter>
    );
}
