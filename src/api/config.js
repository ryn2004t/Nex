// API Configuration
export const API_BASE_URL = '/api/nexfix_api';

// JWT token management
export const getAuthToken = () => {
  return localStorage.getItem('nexfixToken') || localStorage.getItem('authToken');
};

export const setAuthToken = (token) => {
  localStorage.setItem('nexfixToken', token);
};

export const removeAuthToken = () => {
  localStorage.removeItem('nexfixToken');
  localStorage.removeItem('authToken');
};

// User data management
export const getUserData = () => {
  const user = localStorage.getItem('nexfixUser');
  return user ? JSON.parse(user) : null;
};

export const setUserData = (user) => {
  localStorage.setItem('nexfixUser', JSON.stringify(user));
};

export const removeUserData = () => {
  localStorage.removeItem('nexfixUser');
};

// Headers for API calls
export const getAuthHeaders = () => {
  const token = getAuthToken();
  return {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` })
  };
};

// Error handling utility
export const handleApiError = (error) => {
  console.error('API Error:', error);

  if (error.response) {
    // Server responded with error
    switch (error.response.status) {
      case 401:
        // Token expired or invalid
        removeAuthToken();
        removeUserData();
        window.location.href = '/login';
        return 'Session expired. Please login again.';
      case 403:
        return 'You do not have permission to perform this action.';
      case 404:
        return 'Resource not found.';
      case 409:
        const conflictMsg = error.response.data?.message || error.response.data?.error || 'Resource already exists.';
        return `Conflict: ${conflictMsg}`;
      case 422:
        // Try to get specific validation message
        const valMsg = error.response.data?.message || error.response.data?.error || JSON.stringify(error.response.data);
        console.error('Validation Error Details:', error.response.data);
        return `Validation error: ${valMsg}`;
      case 429:
        return 'Too many requests. Please try again later.';
      default:
        return error.response.data?.message || `Server error: ${error.response.status}`;
    }
  } else if (error.request) {
    // Request made but no response
    return 'Network error. Please check your connection.';
  } else {
    // Something else happened
    return error.message || 'An unexpected error occurred.';
  }
};