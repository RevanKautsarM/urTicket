import api from './api';

const ticketService = {
    getTickets: () => api.get('/tickets'),
    // Note: QR code image URL is accessed directly via standard <img> tag rather than an API call
};

export default ticketService;
