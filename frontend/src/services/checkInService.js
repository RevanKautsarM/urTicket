import api from './api';

const checkInService = {
    scanTicket: (payload) => {
        const body = typeof payload === 'string' ? { ticket_number: payload } : payload;
        return api.post('/organizer/checkin', body);
    },
};

export default checkInService;
