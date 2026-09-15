import api from './api';

const eventService = {
    // Admin CRUD
    getAllAdmin: () => api.get('/admin/events'),
    getAdmin: (id) => api.get(`/admin/events/${id}`),
    createAdmin: (data) => api.post('/admin/events', data, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    }),
    updateAdmin: (id, data) => {
        // Karena HTML form multipart kadang bermasalah dengan metode PUT, Laravel menyarankan method POST dengan tambahan _method=PUT
        data.append('_method', 'PUT');
        return api.post(`/admin/events/${id}`, data, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
    },
    deleteAdmin: (id) => api.delete(`/admin/events/${id}`),

    // Public / User
    getCategories: () => api.get('/admin/categories'),
};

export default eventService;
