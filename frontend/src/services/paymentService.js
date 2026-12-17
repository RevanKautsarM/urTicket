import api from './api';

const paymentService = {
    getMethods: () => api.get('/payment-methods'),
    createInvoice: (data) => api.post('/payments', data),
    confirm: (data) => api.post('/payments/confirm', data),
    getStatus: (paymentId) => api.get(`/payments/${paymentId}/status`),
    createSnapToken: (orderNumber) => api.post('/payments/midtrans/snap', { order_number: orderNumber }),
    checkMidtransStatus: (orderNumber) => api.get(`/payments/midtrans/status/${orderNumber}`),
};

export default paymentService;
