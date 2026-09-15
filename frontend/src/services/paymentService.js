import api from './api';

const paymentService = {
    getMethods: () => api.get('/payment-methods'),
    createInvoice: (data) => api.post('/payments', data),
    confirm: (data) => api.post('/payments/confirm', data),
    getStatus: (paymentId) => api.get(`/payments/${paymentId}/status`),
};

export default paymentService;
