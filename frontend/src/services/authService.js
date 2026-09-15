import api from './api';

const authService = {
    googleLogin: (data) => api.post('/auth/google', data),
    githubLogin: (data) => api.post('/auth/github', data),
    login: (data) => api.post('/auth/login', data), // For Admin
    logout: () => api.post('/auth/logout'),
    me: () => api.get('/auth/me'),
};

export default authService;
