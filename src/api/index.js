import { API_BASE_URL, getAuthHeaders, handleApiError } from './config';

// Generic fetch wrapper
// Generic fetch wrapper - FIXED VERSION
export const apiRequest = async (endpoint, options = {}) => {
  const url = `${API_BASE_URL}${endpoint}`;
  console.log('🔗 API Request:', url, options.method || 'GET');

  const defaultOptions = {
    headers: getAuthHeaders(),
    ...options
  };

  try {
    const response = await fetch(url, defaultOptions);
    console.log('📥 API Response Status:', response.status, response.statusText);

    // Handle empty responses
    if (response.status === 204) {
      console.log('📥 Empty response (204)');
      return { success: true, data: null };
    }

    const text = await response.text();
    console.log('📥 API Response text (first 500 chars):', text.substring(0, 500));

    if (!text) {
      console.log('📥 Empty response body');
      return { success: true, data: null };
    }

    let data;
    try {
      data = JSON.parse(text);
      console.log('📥 API Response parsed:', data);
    } catch (e) {
      console.error('❌ JSON Parse Error:', e);
      console.error('❌ Response text:', text);
      
      // If it's HTML (like a 404 page), return a structured error
      if (text.includes('<!DOCTYPE') || text.includes('<html')) {
        const error = {
          response: {
            status: response.status,
            data: { message: 'API endpoint returned HTML (likely 404)' }
          }
        };
        const errorMessage = handleApiError(error);
        throw new Error(errorMessage);
      }
      
      // If response is ok but not JSON, return it as a message
      if (response.ok) {
        return { success: true, message: text };
      }
      
      // Otherwise throw structured error
      const error = {
        response: {
          status: response.status,
          data: { message: 'Invalid JSON response from server' }
        }
      };
      const errorMessage = handleApiError(error);
      throw new Error(errorMessage);
    }

    // Check if response indicates an error
    if (!response.ok) {
      console.error('❌ API Error Response:', {
        url,
        status: response.status,
        data
      });
      
      // Create error object in the format handleApiError expects
      const error = {
        response: {
          status: response.status,
          data: data || { message: `HTTP error ${response.status}` }
        }
      };
      
      const errorMessage = handleApiError(error);
      throw new Error(errorMessage);
    }

    return data;
  } catch (error) {
    console.error('❌ API Request Error:', error);
    
    // If error is already a string (from handleApiError), re-throw it
    if (typeof error === 'string') {
      throw new Error(error);
    }
    
    // If error is already an Error object with message, re-throw it
    if (error instanceof Error) {
      throw error;
    }
    
    // Otherwise, create a generic error
    throw new Error('Network request failed');
  }
};

// Auth API
export const authApi = {
  login: async (email, password) => {
    const response = await apiRequest('/login.php', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });

    // Store token and user data
    if (response.token) {
      localStorage.setItem('nexfixToken', response.token);
      localStorage.setItem('nexfixUser', JSON.stringify(response.user || response));
    }

    return response;
  },

  register: async (userData) => {
    return await apiRequest('/account_new.php', {
      method: 'POST',
      body: JSON.stringify(userData)
    });
  },

  logout: () => {
    localStorage.removeItem('nexfixToken');
    localStorage.removeItem('nexfixUser');
  }
};

// Account API (matches your backend endpoints)// Account API (matches your backend endpoints)
// Account API (matches your backend endpoints)
export const accountApi = {
  // Get single account
  getAccount: async (accountId) => {
    return await apiRequest(`/account_select.php?accID=${accountId}`);
  },

  // Update account - FIXED: Use PUT method as shown in Postman
  updateAccount: async (accountData) => {
    console.log('💾 Updating account with data:', accountData);
    
    try {
      const response = await apiRequest('/account_update.php', {
        method: 'PUT',
        body: JSON.stringify(accountData)
      });
      
      console.log('✅ Account update response:', response);
      
      // Handle different response formats
      if (response.success !== false) {
        return {
          success: true,
          data: response,
          message: response.message || 'Account updated successfully'
        };
      } else {
        return response; // Return as-is if it has success: false
      }
    } catch (error) {
      console.error('❌ Account update failed:', error);
      throw error;
    }
  },

  // Delete account
  deleteAccount: async (accountId) => {
    return await apiRequest('/account_delete.php', {
      method: 'POST', // Note: Postman shows DELETE but your API might use POST
      body: JSON.stringify({ accID: accountId })
    });
  },

  // Get all accounts with filtering
  getAccounts: async (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return await apiRequest(`/account_select.php${queryString ? '?' + queryString : ''}`);
  },

  // Get admin contact info
  getAdminContact: async () => {
    try {
      // First, try to get admin users (Role = 1)
      const response = await apiRequest('/account_select.php?Role=1&limit=1');

      if (response.data && response.data.length > 0) {
        const admin = response.data[0];
        return {
          adminName: admin.accUserName,
          adminEmail: admin.accountEmail,
          adminPhone: admin.accPhoneNumber
        };
      }

      // Fallback to first user with role 1 if structure is different
      if (response.accounts && response.accounts.length > 0) {
        const admin = response.accounts[0];
        return {
          adminName: admin.accUserName,
          adminEmail: admin.accountEmail,
          adminPhone: admin.accPhoneNumber
        };
      }

      // Default fallback
      return {
        adminName: 'Admin',
        adminEmail: 'admin@nexfix.com',
        adminPhone: '+961 70 123456'
      };
    } catch (error) {
      console.error('Error fetching admin contact:', error);
      return {
        adminName: 'Admin',
        adminEmail: 'admin@nexfix.com',
        adminPhone: '+961 70 123456'
      };
    }
  }
};

// Dashboard API
export const dashboardApi = { 
  getAdminStats: async () => {
    // Use appointments and services count for admin dashboard
    try {
      // Get all appointments count
      const appointmentsRes = await apiRequest('/appointment_select.php?limit=1');
      const totalAppointments = appointmentsRes.pagination?.total_items || 0;

      // Get all services count
      const servicesRes = await apiRequest('/service_select.php?limit=1');
      const totalServices = servicesRes.pagination?.total_items || 0;

      // Get all customers count (Role = 3)
      const customersRes = await apiRequest('/account_select.php?Role=3&limit=1');
      const totalCustomers = customersRes.pagination?.total_items || 0;

      // Get all mechanics count (Role = 2)
      const mechanicsRes = await apiRequest('/account_select.php?Role=2&limit=1');
      const totalMechanics = mechanicsRes.pagination?.total_items || 0;

      return {
        totalAppointments,
        totalServices,
        totalCustomers,
        totalMechanics
      };
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      return {
        totalAppointments: 0,
        totalServices: 0,
        totalCustomers: 0,
        totalMechanics: 0
      };
    }
  },

  getMechanicStats: async (mechanicId) => {
    return await apiRequest(`/dashboard/dashboard_select.php?mechanicID=${mechanicId}`);
  }
};

// Appointment API - Updated to match Postman
export const appointmentApi = {
  getAppointments: async (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return await apiRequest(`/appointment/appointment_select.php${queryString ? '?' + queryString : ''}`);
  },

  getAppointmentsByDate: async (date, params = {}) => {
    const queryParams = { appointment_Date: date, ...params };
    const queryString = new URLSearchParams(queryParams).toString();
    return await apiRequest(`/appointment/appointment_select.php${queryString ? '?' + queryString : ''}`);
  },

  createAppointment: async (appointmentData) => {
    return await apiRequest('/appointment/appointment_new.php', {
      method: 'POST',
      body: JSON.stringify(appointmentData)
    });
  },

  updateAppointment: async (appointmentData) => {
    return await apiRequest('/appointment/appointment_update.php', {
      method: 'PUT',
      body: JSON.stringify(appointmentData)
    });
  },

  deleteAppointment: async (appointmentId) => {
    return await apiRequest('/appointment/appointment_delete.php', {
      method: 'DELETE',
      body: JSON.stringify({ appointment_ID: appointmentId })
    });
  }
};

// Vehicle API - NEW (Matches Postman)
export const vehiculeApi = {
  getVehicles: async (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return await apiRequest(`/vehicule/vehicule_details.php${queryString ? '?' + queryString : ''}`);
  },

  getVehicleBrands: async (search = '') => {
    const query = search ? `?search=${encodeURIComponent(search)}` : '';
    return await apiRequest(`/vehicule/vehicule_brand_select.php${query}`);
  },

  getVehicleColors: async (search = '') => {
    const query = search ? `?search=${encodeURIComponent(search)}` : '';
    return await apiRequest(`/vehicule/vehicule_color_select.php${query}`);
  },

  getVehicleFuelTypes: async (search = '') => {
    const query = search ? `?search=${encodeURIComponent(search)}` : '';
    return await apiRequest(`/vehicule/vehicule_fueltype_select.php${query}`);
  },

  createVehicle: async (vehicleData) => {
    return await apiRequest('/vehicule/vehicule_new.php', {
      method: 'POST',
      body: JSON.stringify(vehicleData)
    });
  },

  updateVehicle: async (vehicleData) => {
    return await apiRequest('/vehicule/vehicule_update.php', {
      method: 'PUT',
      body: JSON.stringify(vehicleData)
    });
  },

  deleteVehicle: async (vehicleId) => {
    return await apiRequest('/vehicule/vehicule_delete.php', {
      method: 'DELETE',
      body: JSON.stringify({ vehicule_ID: vehicleId })
    });
  }
};

// Service API
// Add this to your Service API section (around line where serviceApi is defined)
export const serviceApi = {
  getServices: async (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return await apiRequest(`/service/service_select.php${queryString ? '?' + queryString : ''}`);
  },

  getServiceCategories: async (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return await apiRequest(`/service/service_category_select.php${queryString ? '?' + queryString : ''}`);
  },

  createService: async (serviceData) => {
    return await apiRequest('/service/service_new.php', {
      method: 'POST',
      body: JSON.stringify(serviceData)
    });
  },

  updateService: async (serviceData) => {
    return await apiRequest('/service/service_update.php', {
      method: 'POST', // Check if PUT is needed based on response, keeping POST for now if unsure
      body: JSON.stringify(serviceData)
    });
  }
};

// Add new Part API section
export const partApi = {
  /**
   * Get all parts or filter by ID/name
   * GET /service/part_select.php
   * 
   * @param {Object} params - Query parameters
   * @param {number} [params.part_ID] - Filter by part ID
   * @param {string} [params.search] - Search by part name
   * @param {string} [params.part_Name] - Filter by exact part name
   */
  getParts: async (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return await apiRequest(`/service/part_select.php${queryString ? '?' + queryString : ''}`);
  },

  /**
   * Get part by ID
   * GET /service/part_select.php?part_ID=X
   * 
   * @param {number} partId - Part ID
   */
  getPartById: async (partId) => {
    return await apiRequest(`/service/part_select.php?part_ID=${partId}`);
  },

  /**
   * Search parts by name
   * GET /service/part_select.php?search=keyword
   * 
   * @param {string} searchTerm - Search keyword
   */
  searchParts: async (searchTerm) => {
    return await apiRequest(`/service/part_select.php?search=${encodeURIComponent(searchTerm)}`);
  }
};

// Add new ServicePart API section (for linking parts to services)
export const servicePartApi = {
  /**
   * Get service parts with optional filtering
   * GET /service/servicePart_select.php
   * 
   * @param {Object} params - Query parameters
   * @param {number} [params.servicePart_PartID] - Filter by part ID
   * @param {number} [params.servicePart_ServiceID] - Filter by service ID
   * @param {string} [params.part_Name] - Filter by part name
   */
  getServiceParts: async (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return await apiRequest(`/service/servicePart_select.php${queryString ? '?' + queryString : ''}`);
  },

  /**
   * Get service parts by service ID
   * GET /service/servicePart_select.php?servicePart_ServiceID=X
   * 
   * @param {number} serviceId - Service ID
   */
  getServicePartsByService: async (serviceId) => {
    return await apiRequest(`/service/servicePart_select.php?servicePart_ServiceID=${serviceId}`);
  },

  /**
   * Create new service-part link
   * POST /service/servicePart_new.php
   * 
   * Payload structure (from Postman):
   * {
   *   "servicePart_ServiceID": 1,
   *   "servicePart_PartID": 5,
   *   "servicePart_Qty": 2,
   *   "servicePartUnitPrice": 25.50,
   *   "servicePart_SerialNb": "SN123456"
   * }
   * 
   * @param {Object} servicePartData - Service part details
   */
  createServicePart: async (servicePartData) => {
    return await apiRequest('/service/servicePart_new.php', {
      method: 'POST',
      body: JSON.stringify(servicePartData)
    });
  },

  /**
   * Update service-part link
   * PUT /service/servicePart_update.php
   * 
   * Payload structure (from Postman):
   * {
   *   "servicePart_ID": 1,
   *   "servicePart_Qty": 3,
   *   "servicePartUnitPrice": 30.00,
   *   "servicePart_SerialNb": "SN789012"
   * }
   * 
   * @param {Object} servicePartData - Service part details to update
   */
  updateServicePart: async (servicePartData) => {
    return await apiRequest('/service/servicePart_update.php', {
      method: 'PUT',
      body: JSON.stringify(servicePartData)
    });
  },

  /**
   * Delete service-part link
   * DELETE /service/servicePart_delete.php
   * 
   * Payload structure (from Postman):
   * {
   *   "servicePart_ID": 2
   * }
   * 
   * @param {number} servicePartId - Service part ID to delete
   */
  deleteServicePart: async (servicePartId) => {
    return await apiRequest('/service/servicePart_delete.php', {
      method: 'DELETE',
      body: JSON.stringify({ servicePart_ID: servicePartId })
    });
  }
};

// Also add service details API
export const serviceDetailsApi = {
  /**
   * Get detailed service information
   * GET /service/service_details_select.php
   * 
   * @param {Object} params - Query parameters
   * @param {number} [params.service_ID] - Filter by service ID
   */
  getServiceDetails: async (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return await apiRequest(`/service/service_details_select.php${queryString ? '?' + queryString : ''}`);
  },

  /**
   * Get service details by ID
   * GET /service/service_details_select.php?service_ID=X
   * 
   * @param {number} serviceId - Service ID
   */
  getServiceDetailsById: async (serviceId) => {
    return await apiRequest(`/service/service_details_select.php?service_ID=${serviceId}`);
  }
};

// Customer API
export const customerApi = {
  getCustomers: async (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return await apiRequest(`/customer/customer_select.php${queryString ? '?' + queryString : ''}`);
  },

  createCustomer: async (customerData) => {
    return await apiRequest('/account_new.php', { // Note: Postman says account_new for customer creation too often
      method: 'POST',
      body: JSON.stringify(customerData)
    });
  }
};

// Offer API
export const offerApi = {
  getOffers: async (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return await apiRequest(`/service_offer/service_offer_select.php${queryString ? '?' + queryString : ''}`);
  },

  createOffer: async (offerData) => {
    return await apiRequest('/service_offer/service_offer_new.php', {
      method: 'POST',
      body: JSON.stringify(offerData)
    });
  }
};

// ============================================================
// MEDIA API - UPDATED TO MATCH POSTMAN COLLECTION
// ============================================================
/**
 * Media API - CRUD operations for service media (images/videos)
 * 
 * Media Types:
 * - 1: Image (stored in /assets/media/images/)
 * - 2: Video (stored in /assets/media/videos/)
 * 
 * Endpoints from Postman:
 * - POST /media/media_new.php - Create new media record
 * - PUT /media/media_update.php - Update media record
 * - GET /media/media_select.php?media_ServiceID=X - Get media by service
 * - DELETE /media/media_delete.php - Delete media record
 */
export const mediaApi = {
  /**
   * Get media records with optional filtering
   * GET /media/media_select.php
   * 
   * @param {Object} params - Query parameters
   * @param {number} [params.media_ServiceID] - Filter by service ID
   * @param {number} [params.media_TypeID] - Filter by type (1=image, 2=video)
   */
  getMedia: async (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return await apiRequest(`/media/media_select.php${queryString ? '?' + queryString : ''}`);
  },

  /**
   * Get media by service ID
   * GET /media/media_select.php?media_ServiceID=X
   * 
   * @param {number} serviceId - Service ID to filter by
   */
  getMediaByService: async (serviceId) => {
    return await apiRequest(`/media/media_select.php?media_ServiceID=${serviceId}`);
  },

  /**
   * Create new media record
   * POST /media/media_new.php
   * 
   * Payload structure (from Postman):
   * {
   *   "media_Path": "/assets/media/images/service_before_repair.jpg",
   *   "media_TypeID": 2,
   *   "media_ServiceID": 10,
   *   "media_Description": "Photo showing the vehicle condition before repair work",
   *   "media_UploadDate": "2025-01-15"
   * }
   * 
   * @param {Object} mediaData - Media details
   * @param {string} mediaData.media_Path - File path (e.g., "/assets/media/images/photo.jpg")
   * @param {number} mediaData.media_TypeID - 1 for image, 2 for video
   * @param {number} mediaData.media_ServiceID - Associated service ID
   * @param {string} mediaData.media_Description - Description text
   * @param {string} mediaData.media_UploadDate - Date in YYYY-MM-DD format
   */
  createMedia: async (mediaData) => {
    return await apiRequest('/media/media_new.php', {
      method: 'POST',
      body: JSON.stringify(mediaData)
    });
  },

  /**
   * Update existing media record
   * PUT /media/media_update.php
   * 
   * Payload structure (from Postman):
   * {
   *   "media_ID": 4,
   *   "media_Path": "/assets/media/images/updated_photo.jpg",
   *   "media_Description": "Updated description",
   *   "media_UploadDate": "2025-01-20"
   * }
   * 
   * @param {Object} mediaData - Media details to update
   * @param {number} mediaData.media_ID - ID of media to update (required)
   * @param {string} [mediaData.media_Path] - New file path
   * @param {string} [mediaData.media_Description] - New description
   * @param {string} [mediaData.media_UploadDate] - New date
   */
  updateMedia: async (mediaData) => {
    return await apiRequest('/media/media_update.php', {
      method: 'PUT',
      body: JSON.stringify(mediaData)
    });
  },

  /**
   * Delete media record
   * DELETE /media/media_delete.php
   * 
   * Payload structure (from Postman):
   * {
   *   "media_ID": 3
   * }
   * 
   * @param {number} mediaId - ID of media to delete
   */
  deleteMedia: async (mediaId) => {
    return await apiRequest('/media/media_delete.php', {
      method: 'DELETE',
      body: JSON.stringify({ media_ID: mediaId })
    });
  },

  /**
   * Upload file to server (multipart/form-data)
   * This uploads the actual file to the server
   * 
   * @param {FormData} formData - Form data containing the file
   */
  uploadFile: async (formData) => {
    const token = localStorage.getItem('nexfixToken');
    const response = await fetch(`${API_BASE_URL}/media/media_upload.php`, {
      method: 'POST',
      body: formData,
      headers: {
        ...(token && { 'Authorization': `Bearer ${token}` })
        // Don't set Content-Type - browser will set it with boundary for multipart
      }
    });

    if (!response.ok) {
      throw new Error('Upload failed');
    }

    return await response.json();
  },

  /**
   * Combined upload: Upload file and create database record
   * 
   * @param {File} file - File object to upload
   * @param {number} serviceId - Associated service ID
   * @param {string} description - Media description
   */
  uploadMedia: async (file, serviceId, description = '') => {
    // Determine file type
    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');

    if (!isImage && !isVideo) {
      throw new Error('Invalid file type. Please upload an image or video.');
    }

    // Validate file size (50MB for video, 10MB for image)
    const maxSize = isVideo ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
    if (file.size > maxSize) {
      throw new Error(`File too large. Maximum size: ${isVideo ? '50MB' : '10MB'}`);
    }

    // Generate unique filename
    const timestamp = Date.now();
    const cleanFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    const folder = isImage ? 'images' : 'videos';
    const filePath = `/assets/media/${folder}/${timestamp}_${cleanFileName}`;

    // Get today's date
    const today = new Date().toISOString().split('T')[0];

    // Try to upload the actual file first
    let finalPath = filePath;
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', folder);
      formData.append('filename', `${timestamp}_${cleanFileName}`);

      const uploadResult = await mediaApi.uploadFile(formData);
      if (uploadResult.success && uploadResult.path) {
        finalPath = uploadResult.path;
      }
    } catch (uploadError) {
      console.warn('File upload endpoint not available, saving record with generated path:', uploadError);
      // Continue with database record creation
    }

    // Create media record in database
    const mediaData = {
      media_Path: finalPath,
      media_TypeID: isImage ? 1 : 2,
      media_ServiceID: parseInt(serviceId),
      media_Description: description || `${isImage ? 'Image' : 'Video'} for service`,
      media_UploadDate: today
    };

    return await mediaApi.createMedia(mediaData);
  }
};

// Media type constants
export const MEDIA_TYPES = {
  IMAGE: 1,
  VIDEO: 2
};

// ============================================================
// REVIEW API - MATCHING POSTMAN COLLECTION
// ============================================================
/**
 * Review API - CRUD operations for service reviews
 * 
 * Rating scale: 1-10
 * 
 * Endpoints from Postman:
 * - POST /review/review_new.php - Add new review
 * - PUT /review/review_update.php - Update review
 * - GET /review/review_select.php - Get all reviews
 * - GET /review/review_select.php?serviceReviewServiceID=X - Get reviews by service
 * - DELETE /review/review_delete.php - Delete review
 */
export const reviewApi = {
  /**
   * Get reviews with optional filtering
   * GET /review/review_select.php
   * 
   * @param {Object} params - Query parameters
   * @param {number} [params.serviceReviewServiceID] - Filter by service ID
   * @param {number} [params.reviewAccount] - Filter by customer account ID
   */
  getReviews: async (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return await apiRequest(`/review/review_select.php${queryString ? '?' + queryString : ''}`);
  },

  /**
   * Get reviews by service ID
   * GET /review/review_select.php?serviceReviewServiceID=X
   * 
   * @param {number} serviceId - Service ID to filter by
   */
  getReviewsByService: async (serviceId) => {
    return await apiRequest(`/review/review_select.php?serviceReviewServiceID=${serviceId}`);
  },

  /**
   * Add new review
   * POST /review/review_new.php
   * 
   * Payload structure (from Postman):
   * {
   *   "serviceReview_Rating": 10,
   *   "serviceReviewServiceID": 1,
   *   "reviewAccount": 3,
   *   "serviceReview_Comment": "Outstanding work! Highly recommended."
   * }
   * 
   * @param {Object} reviewData - Review details
   * @param {number} reviewData.serviceReview_Rating - Rating 1-10
   * @param {number} reviewData.serviceReviewServiceID - Service ID being reviewed
   * @param {number} reviewData.reviewAccount - Customer account ID
   * @param {string} reviewData.serviceReview_Comment - Review comment
   */
  createReview: async (reviewData) => {
    return await apiRequest('/review/review_new.php', {
      method: 'POST',
      body: JSON.stringify(reviewData)
    });
  },

  /**
   * Update existing review
   * PUT /review/review_update.php
   * 
   * Payload structure (from Postman):
   * {
   *   "serviceReview_ID": 4,
   *   "serviceReview_Rating": 9,
   *   "serviceReview_Comment": "Excellent service! Very satisfied with the work done.",
   *   "serviceReview_Date": "2025-01-15 16:45:00"
   * }
   * 
   * @param {Object} reviewData - Review details to update
   * @param {number} reviewData.serviceReview_ID - ID of review to update (required)
   * @param {number} [reviewData.serviceReview_Rating] - New rating
   * @param {string} [reviewData.serviceReview_Comment] - New comment
   * @param {string} [reviewData.serviceReview_Date] - New date (YYYY-MM-DD HH:MM:SS)
   */
  updateReview: async (reviewData) => {
    return await apiRequest('/review/review_update.php', {
      method: 'PUT',
      body: JSON.stringify(reviewData)
    });
  },

  /**
   * Delete review
   * DELETE /review/review_delete.php
   * 
   * Payload structure (from Postman):
   * {
   *   "serviceReview_ID": 2
   * }
   * 
   * @param {number} reviewId - ID of review to delete
   */
  deleteReview: async (reviewId) => {
    return await apiRequest('/review/review_delete.php', {
      method: 'DELETE',
      body: JSON.stringify({ serviceReview_ID: reviewId })
    });
  },

  /**
   * Calculate average rating for a service
   * 
   * @param {number} serviceId - Service ID
   * @returns {Promise<{average: number, count: number}>}
   */
  getAverageRating: async (serviceId) => {
    const response = await reviewApi.getReviewsByService(serviceId);

    let reviews = [];
    if (response.success && response.data) {
      reviews = Array.isArray(response.data) ? response.data :
        response.data.reviews || [];
    } else if (Array.isArray(response)) {
      reviews = response;
    } else if (response.reviews) {
      reviews = response.reviews;
    }

    if (reviews.length === 0) {
      return { average: 0, count: 0 };
    }

    const sum = reviews.reduce((acc, r) =>
      acc + (parseFloat(r.serviceReview_Rating) || 0), 0
    );

    return {
      average: parseFloat((sum / reviews.length).toFixed(1)),
      count: reviews.length
    };
  }
};

// Lookup API (Generic fallback)
export const lookupApi = {
  getLookupData: async (type = 'all') => {
    return await apiRequest(`/lookup/lookup.php?type=${type}`);
  }
};

// Mechanic API
export const mechanicApi = {
  getMechanics: async (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return await apiRequest(`/mechanic/mechanic_select.php${queryString ? '?' + queryString : ''}`);
  },

  getMechanic: async (mechanicId) => {
    return await apiRequest(`/mechanic/mechanic_select.php?mechanicID=${mechanicId}`);
  },

  createMechanic: async (data) => {
    const accountData = {
      accUserName: data.accUserName,
      accountEmail: data.accountEmail,
      accPhoneNumber: data.accPhoneNumber,
      accPassword: data.accPassword,
      accIsActive: data.accIsActive !== undefined ? (data.accIsActive ? 1 : 0) : 1,
      Role: 2
    };

    const accResponse = await apiRequest('/account_new.php', {
      method: 'POST',
      body: JSON.stringify(accountData)
    });

    const newAccountId = accResponse.accID || accResponse.data?.accID || (accResponse.success && accResponse.id);

    if (!newAccountId) {
      throw new Error('Created account but failed to retrieve new ID');
    }

    try {
      const workshopData = {
        workshop_Name: data.workshop_Name || '',
        workshop_Address: data.workshop_Address || '',
        workshop_ContactPhone: data.workshop_ContactPhone || '',
        workshop_Description: data.workshop_Description || '',
        workshop_FaceBook: data.workshop_FaceBook || '',
        workshop_Instagram: data.workshop_Instagram || '',
        workshop_Twiter: data.workshop_Twiter || '',
        workshop_MechanicID: newAccountId
      };

      await apiRequest('/workshop/workshop_new.php', {
        method: 'POST',
        body: JSON.stringify(workshopData)
      });

      return {
        success: true,
        message: 'Mechanic and workshop created successfully',
        data: { accID: newAccountId }
      };

    } catch (workshopError) {
      console.error('Workshop creation failed, rolling back account:', newAccountId, workshopError);

      try {
        await apiRequest('/account_delete.php', {
          method: 'POST',
          body: JSON.stringify({ accID: newAccountId })
        });
      } catch (deleteError) {
        console.error('CRITICAL: Failed to rollback account creation:', deleteError);
        throw new Error(`Workshop creation failed: ${workshopError.message}. Warning: Account ${newAccountId} was created but not cleaned up.`);
      }

      throw new Error(`Workshop creation failed: ${workshopError.message}. The account was rolled back.`);
    }
  },

  updateMechanic: async (data) => {
    const mechanicId = data.mechanicID || data.accID;

    if (!mechanicId) {
      throw new Error('Mechanic ID is required for update');
    }

    const accountData = {
      accID: mechanicId,
      accUserName: data.accUserName,
      accountEmail: data.accountEmail,
      accPhoneNumber: data.accPhoneNumber,
      accIsActive: data.accIsActive !== undefined ? (data.accIsActive ? 1 : 0) : 1
    };

    if (data.accPassword && data.accPassword.trim()) {
      accountData.accPassword = data.accPassword;
    }

    await apiRequest('/account_update.php', {
      method: 'POST',
      body: JSON.stringify(accountData)
    });

    if (data.workshop_ID || data.workshop_Name) {
      const workshopData = {
        workshop_ID: data.workshop_ID,
        workshop_MechanicID: mechanicId,
        workshop_Name: data.workshop_Name || '',
        workshop_Address: data.workshop_Address || '',
        workshop_ContactPhone: data.workshop_ContactPhone || '',
        workshop_Description: data.workshop_Description || '',
        workshop_FaceBook: data.workshop_FaceBook || '',
        workshop_Instagram: data.workshop_Instagram || '',
        workshop_Twiter: data.workshop_Twiter || ''
      };

      if (workshopData.workshop_ID) {
        await apiRequest('/workshop/workshop_update.php', {
          method: 'PUT',
          body: JSON.stringify(workshopData)
        });
      } else {
        await apiRequest('/workshop/workshop_new.php', {
          method: 'POST',
          body: JSON.stringify(workshopData)
        });
      }
    }

    return { success: true, message: 'Mechanic updated successfully' };
  },

  deleteMechanic: async (mechanicId) => {
    return await accountApi.deleteAccount(mechanicId);
  }
};

// Admin API
export const adminApi = {
  getMechanicCount: async () => {
    return await apiRequest('/AdminDashBoard/mechanic_count.php');
  },

  getCustomerCount: async () => {
    return await apiRequest('/AdminDashBoard/customer_count.php');
  },

  getVehicleCount: async () => {
    return await apiRequest('/AdminDashBoard/vehicule_count.php');
  },

  resetPassword: async (userId, newPassword) => {
    return await apiRequest('/AdminDashBoard/reset_password.php', {
      method: 'POST',
      body: JSON.stringify({ user_id: userId, new_password: newPassword })
    });
  }
};

// Workshop API
export const workshopApi = {
  getWorkshop: async (workshopId = null, mechanicId = null) => {
    let endpoint = '/workshop/workshop_select.php';
    if (workshopId) {
      endpoint += `?workshop_ID=${workshopId}`;
    } else if (mechanicId) {
      endpoint += `?workshop_MechanicID=${mechanicId}`;
    }
    const response = await apiRequest(endpoint);
    if (response.workshops && response.workshops.length > 0) return response.workshops[0];
    if (response.data) return response.data;
    return response;
  },

  createWorkshop: async (workshopData) => {
    return await apiRequest('/workshop/workshop_new.php', {
      method: 'POST',
      body: JSON.stringify(workshopData)
    });
  },

  updateWorkshop: async (workshopData) => {
    return await apiRequest('/workshop/workshop_update.php', {
      method: 'PUT',
      body: JSON.stringify(workshopData)
    });
  },

  deleteWorkshop: async (workshopId) => {
    return await apiRequest('/workshop/workshop_delete.php', {
      method: 'DELETE',
      body: JSON.stringify({ workshop_ID: workshopId })
    });
  }
};

// ==============================================================
// MECHANIC DASHBOARD API - EXACTLY MATCHING POSTMAN COLLECTION
// ==============================================================
export const mechanicDashboardApi = {
  /**
   * Get total customers count
   * Endpoint: GET /mechanic/customers_count.php?mechanicID=...
   */
  getCustomersCount: async (mechanicId) => {
    return await apiRequest(`/mechanic/customers_count.php?mechanicID=${mechanicId}`);
  },

  /**
   * Get future appointments count
   * Endpoint: GET /mechanic/appointment_count_future.php?account_MechanicID=...
   */
  getFutureAppointmentsCount: async (mechanicId) => {
    return await apiRequest(`/mechanic/appointment_count_future.php?account_MechanicID=${mechanicId}`);
  },

  /**
   * Get service count by status
   * Endpoint: GET /mechanic/service_count_by_status.php?service_Status=...&account_MechanicID=...
   * Status: 1 = Pending, 2 = In Progress, 3 = Completed
   */
  getServiceCountByStatus: async (mechanicId, status) => {
    return await apiRequest(`/mechanic/service_count_by_status.php?account_MechanicID=${mechanicId}&service_Status=${status}`);
  },

  /**
   * Get today's appointments
   * Endpoint: GET /mechanic/appointment_today_by_mechanic.php?account_MechanicID=...
   */
  getTodayAppointments: async (mechanicId) => {
    return await apiRequest(`/mechanic/appointment_today_by_mechanic.php?account_MechanicID=${mechanicId}`);
  },

  /**
   * Get admin details
   * Endpoint: GET /mechanic/admin_detail.php
   */
  getAdminDetails: async () => {
    return await apiRequest('/mechanic/admin_detail.php');
  }
};

// Reminder API
export const reminderApi = {
  getReminders: async (params = {}) => {
    const queryString = typeof params === 'object'
      ? new URLSearchParams(params).toString()
      : `account_MechanicID=${params}`;
    return await apiRequest(`/reminder/reminder_select.php${queryString ? '?' + queryString : ''}`);
  },

  createReminder: async (reminderData) => {

    return await apiRequest('/reminder/reminder_new.php', {
      method: 'POST',
      body: JSON.stringify(reminderData)
    });
  },

  updateReminder: async (reminderData) => {
    return await apiRequest('/reminder/reminder_update.php', {
      method: 'PUT',
      body: JSON.stringify(reminderData)
    });
  },

  deleteReminder: async (reminderId) => {
    return await apiRequest('/reminder/reminder_delete.php', {
      method: 'DELETE',
      body: JSON.stringify({ serviceReminder_ID: reminderId })
    });
  }
};

// ============================================================
// HELPER FUNCTIONS
// ============================================================

/**
 * Get full media URL from path
 * 
 * @param {string} path - Media path from database
 * @param {string} baseUrl - Base URL of the server
 * @returns {string} Full URL
 */
export const getMediaUrl = (path, baseUrl = 'https://nexfixapp.com') => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  return `${baseUrl}${path}`;
};

/**
 * Validate file for upload
 * 
 * @param {File} file - File to validate
 * @returns {{valid: boolean, error: string|null, type: string|null}}
 */
export const validateMediaFile = (file) => {
  const isImage = file.type.startsWith('image/');
  const isVideo = file.type.startsWith('video/');

  if (!isImage && !isVideo) {
    return { valid: false, error: 'Invalid file type. Please select an image or video.', type: null };
  }

  const maxSize = isVideo ? 50 * 1024 * 1024 : 10 * 1024 * 1024; // 50MB for video, 10MB for image
  if (file.size > maxSize) {
    return {
      valid: false,
      error: `File too large. Maximum size: ${isVideo ? '50MB' : '10MB'}`,
      type: null
    };
  }

  return { valid: true, error: null, type: isImage ? 'image' : 'video' };
};

/**
 * Convert rating (1-10) to star count (1-5)
 * 
 * @param {number} rating - Rating on 1-10 scale
 * @returns {number} Stars on 1-5 scale
 */
export const ratingToStars = (rating) => {
  return Math.round(rating / 2);
};

export default {
  authApi,
  accountApi,
  dashboardApi,
  appointmentApi,
  vehiculeApi,
  serviceApi,
  partApi,          // Added
  servicePartApi,   // Added
  serviceDetailsApi, // Added
  customerApi,
  offerApi,
  mediaApi,
  reviewApi,
  lookupApi,
  workshopApi,
  adminApi,
  mechanicApi,
  mechanicDashboardApi,
  reminderApi,
  MEDIA_TYPES,
  getMediaUrl,
  validateMediaFile,
  ratingToStars
};