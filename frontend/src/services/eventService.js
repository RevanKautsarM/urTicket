import api from './api';

const eventService = {
    getAllAdmin: (scope = 'admin') => api.get(`/${scope}/events`),
    getAdmin: (id, scope = 'admin') => api.get(`/${scope}/events/${id}`),
    createAdmin: (data, scope = 'admin') => api.post(`/${scope}/events`, data, {
        headers: { 'Content-Type': undefined }
    }),
    updateAdmin: (id, data, scope = 'admin') => {
        data.append('_method', 'PUT');
        return api.post(`/${scope}/events/${id}`, data, {
            headers: { 'Content-Type': undefined }
        });
    },
    deleteAdmin: (id, scope = 'admin') => api.delete(`/${scope}/events/${id}`),

    getCategories: () => api.get('/categories'),
};

export default eventService;
