import api from './api';

const seatService = {
    /**
     * Get seat map for an event.
     * @param {number} eventId
     */
    getSeats: (eventId) => api.get(`/events/${eventId}/seats`),

    /**
     * Temporarily reserve seats (pre-checkout lock, 5 minutes).
     * @param {number} eventId
     * @param {number[]} seatIds
     */
    reserve: (eventId, seatIds) => api.post('/seats/reserve', { event_id: eventId, seat_ids: seatIds }),

    /**
     * Release a temporary reservation.
     * @param {number[]} seatIds
     */
    release: (seatIds) => api.delete('/seats/reserve', { data: { seat_ids: seatIds } }),
};

export default seatService;
