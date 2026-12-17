import { createContext, useContext, useState, useEffect } from 'react';
import authService from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    // On mount, check if a token exists and fetch user profile
    useEffect(() => {
        const token = localStorage.getItem('token');
        if (token) {
            authService.me()
                .then(res => setUser(res.data.user))
                .catch(() => {
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                })
                .finally(() => setLoading(false));
        } else {
            setLoading(false);
        }
    }, []);

    const login = async (credentials) => {
        const res = await authService.login(credentials);
        localStorage.setItem('token', res.data.token);
        setUser(res.data.user);
        return res.data;
    };

    const googleLogin = async (data) => {
        const res = await authService.googleLogin(data);
        localStorage.setItem('token', res.data.token);
        setUser(res.data.user);
        return res.data;
    };

    const githubLogin = async (data) => {
        const res = await authService.githubLogin(data);
        localStorage.setItem('token', res.data.token);
        setUser(res.data.user);
        return res.data;
    };

    
    const register = async (data) => {
        const res = await authService.register(data);
        localStorage.setItem('token', res.data.token);
        setUser(res.data.user);
        return res.data;
    };

    const registerAdmin = async (data) => {
        const res = await authService.registerAdmin(data);
        // Note: registerAdmin does not auto-login to prevent token leak if already logged in? 
        // Wait, normally admin register might return a token but let's just assume they don't auto-login or they do.
        // Actually, backend registerAdmin does NOT return token. We just return res.data.
        return res.data;
    };

    const logout = async () => {
        try {
            await authService.logout();
        } catch {
            // Even if API call fails, clean up locally
        }
        localStorage.removeItem('token');
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, setUser, login, register, registerAdmin, googleLogin, githubLogin, logout, loading }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
