import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';

// Layouts
import GuestLayout from './layouts/GuestLayout';
import AppLayout from './layouts/AppLayout';

// Components
import ProtectedRoute from './components/ProtectedRoute';

// Auth Pages
import Login from './pages/Auth/Login';

// Public Pages
import PublicEventList from './pages/Public/EventList';
import EventDetail from './pages/Public/EventDetail';

// User Pages
import UserDashboard from './pages/User/Dashboard';
import Checkout from './pages/User/Checkout';
import Payment from './pages/User/Payment';

// Admin Pages
import AdminDashboard from './pages/Admin/Dashboard';
import EventList from './pages/Admin/Event/EventList';
import EventForm from './pages/Admin/Event/EventForm';
import CheckIn from './pages/Organizer/CheckIn';
import OrganizerDashboard from './pages/Organizer/Dashboard';
import UserList from './pages/Admin/UserList';

import Profile from './pages/User/Profile';

export default function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <Routes>
                    {/* Public / Guest Routes */}
                    <Route path="/" element={<AppLayout />}>
                        <Route index element={<PublicEventList />} />
                        <Route path="events/:slug" element={<EventDetail />} />
                    </Route>
                    
                    <Route path="/login" element={
                        <GuestLayout><Login /></GuestLayout>
                    } />

                    {/* Authenticated User Routes */}
                    <Route element={
                        <ProtectedRoute><AppLayout /></ProtectedRoute>
                    }>
                        <Route path="/dashboard" element={<UserDashboard />} />
                        <Route path="/profile" element={<Profile />} />
                        <Route path="/checkout/:id" element={<Checkout />} />
                        <Route path="/payment/:orderNumber" element={<Payment />} />
                    </Route>

                    {/* Admin Routes */}
                    <Route element={
                        <ProtectedRoute role="admin"><AppLayout /></ProtectedRoute>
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
            </AuthProvider>
        </BrowserRouter>
    );
}
