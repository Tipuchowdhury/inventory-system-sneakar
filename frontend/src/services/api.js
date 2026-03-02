import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const api = axios.create({
  baseURL: API_URL,
});

// Create or get user
export const createUser = async (username, email) => {
  const response = await api.post('/api/users', { username, email });
  return response.data;
};

// Get user details
export const getUser = async (userId) => {
  const response = await api.get(`/api/users/${userId}`);
  return response.data;
};

// Fetch all drops
export const getDrops = async () => {
  const response = await api.get('/api/drops');
  return response.data;
};

// Get single drop
export const getDrop = async (dropId) => {
  const response = await api.get(`/api/drops/${dropId}`);
  return response.data;
};

// Create a new drop (admin only)
export const createDrop = async (name, price, totalStock) => {
  const response = await api.post('/api/drops', {
    name,
    price: parseFloat(price),
    totalStock: parseInt(totalStock),
  });
  return response.data;
};

export default api;
