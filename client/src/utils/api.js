import axios from 'axios';
import { getToken, clearAuth } from './auth';

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
});

api.interceptors.request.use(
  (config) => {
    const token = getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      clearAuth();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  getCurrentUser: () => api.get('/auth/me'),
};

export const userApi = {
  getInterns: () => api.get('/users/interns'),
  getMentors: () => api.get('/users/mentors'),
  getUser: (id) => api.get(`/users/${id}`),
};

export const taskApi = {
  create: (data) => api.post('/tasks', data),
  getAll: (params) => api.get('/tasks', { params }),
  getStats: () => api.get('/tasks/stats'),
  getById: (id) => api.get(`/tasks/${id}`),
  update: (id, data) => api.put(`/tasks/${id}`, data),
  delete: (id) => api.delete(`/tasks/${id}`),
  start: (id) => api.post(`/tasks/${id}/start`),
  submit: (id, data) => api.post(`/tasks/${id}/submit`, data),
  review: (id, data) => api.post(`/tasks/${id}/review`, data),
  restart: (id) => api.post(`/tasks/${id}/restart`),
};

export const notificationApi = {
  getAll: () => api.get('/notifications'),
  getUnreadCount: () => api.get('/notifications/unread-count'),
  markAsRead: (id) => api.post(`/notifications/${id}/read`),
  markAllAsRead: () => api.post('/notifications/read-all'),
};

export const reportApi = {
  generate: (internId) => api.get('/reports/generate', { params: { internId } }),
  getAll: (params) => api.get('/reports', { params }),
  getById: (id) => api.get(`/reports/${id}`),
  submitInternComment: (id, comment) => api.put(`/reports/${id}/intern-comment`, { comment }),
  submitMentorComment: (id, comment) => api.put(`/reports/${id}/mentor-comment`, { comment }),
};

export const ratingApi = {
  getDimensions: () => api.get('/ratings/dimensions'),
  rateTask: (taskId, data) => api.post(`/ratings/task/${taskId}`, data),
  getTaskRatings: (taskId) => api.get(`/ratings/task/${taskId}`),
  getInternStats: (internId) => api.get(`/ratings/stats/intern/${internId}`),
  createEvaluation: (data) => api.post('/ratings/evaluation', data),
  getEvaluation: (internId) => api.get(`/ratings/evaluation/intern/${internId}`),
};

export default api;
