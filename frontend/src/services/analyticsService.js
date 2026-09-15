import api from './api';

const analyticsService = {
    getAnalytics: () => api.get('/admin/analytics'),
    resetDemo: () => api.post('/reset-demo'),
};

export default analyticsService;
