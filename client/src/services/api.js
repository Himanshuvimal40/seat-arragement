import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Service endpoints mapping exactly to the backend routes
export const getDashboard = () => api.get('/dashboard');
export const getEmployees = () => api.get('/employees');
export const createEmployee = (data) => api.post('/employees', data);
export const updateEmployee = (id, data) => api.put(`/employees/${id}`, data);
export const deleteEmployee = (id) => api.delete(`/employees/${id}`);
export const getSeats = () => api.get('/seats');
export const assignSeat = (data) => api.post('/assign-seat', data);
export const sendAiCommand = (prompt) => api.post('/ai-command', { prompt });

export default api;
