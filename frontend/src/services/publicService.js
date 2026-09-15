import api from './api';

const publicService = {
    getEvents: (params) => api.get('/events', { params }),
    getEventDetail: (slug) => api.get(`/events/${slug}`),
    getLatestEvents: () => api.get('/events/latest'),
    getPopularEvents: () => api.get('/events/popular'),
    getNearbyEvents: (location) => api.get('/events/nearby', { params: { location } }),
};

export default publicService;
