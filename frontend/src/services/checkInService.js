import api from './api';

const checkInService = {
    scanTicket: (ticketNumber) => api.post('/admin/checkin', { ticket_number: ticketNumber }),
};

export default checkInService;
