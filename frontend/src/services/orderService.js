import api from './api';

const orderService = {
    checkout: (data) => api.post('/orders', data),
    getOrders: () => api.get('/orders'),
};

export default orderService;
