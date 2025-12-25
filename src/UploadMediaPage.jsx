import React, { useState, useEffect, useRef } from 'react';
import {
  Image, Video, Upload, Trash2, X, Star, Edit2,
  Loader2, Eye, Calendar, MessageSquare, User, Clock,
  Filter, AlertCircle, Save, CheckCircle, Car, Info
} from 'lucide-react';

// Import from your centralized API
import { API_BASE_URL, getAuthHeaders } from './api/config';
import {
  serviceApi,
  mediaApi,
  reviewApi,
  serviceDetailsApi,
  MEDIA_TYPES,
  getMediaUrl,
  validateMediaFile,
  ratingToStars
} from './api/index';

/**
 * Helper function to make JSON API calls (using centralized config)
 */
const apiCall = async (endpoint, options = {}) => {
  try {
    const url = `${API_BASE_URL}/${endpoint}`;
    console.log('🔗 API Call:', url, options.method || 'GET');

    const response = await fetch(url, {
      headers: {
        ...getAuthHeaders(),
        ...options.headers,
      },
      ...options,
    });

    const data = await response.json();
    console.log('📥 API Response:', data);

    return data;
  } catch (error) {
    console.error('❌ API Error:', error);
    throw error;
  }
};

/**
 * Parse vehicle detail string into structured object
 * Example input: "Plate: ABC-123 Brand: Toyota Model: Camry SE Year: 2020 Color: Silver Mileage: 25000"
 */
const parseVehicleDetail = (detailString) => {
  if (!detailString || typeof detailString !== 'string') {
    console.log('❌ parseVehicleDetail: Invalid input', detailString);
    return {};
  }

  console.log('🔄 parseVehicleDetail input:', detailString);

  const result = {};

  // Method 1: Use regex to extract key-value pairs
  // Pattern matches "Key: Value" where Value continues until the next "Key:" or end
  const patterns = [
    { key: 'plate', regex: /Plate:\s*([^\s]+)/i },
    { key: 'brand', regex: /Brand:\s*([A-Za-z0-9]+)/i },
    { key: 'model', regex: /Model:\s*([A-Za-z0-9\s]+?)(?=\s+(?:Year|Color|Mileage|Fuel|Notes):|$)/i },
    { key: 'year', regex: /Year:\s*(\d{4})/i },
    { key: 'color', regex: /Color:\s*([A-Za-z]+)/i },
    { key: 'mileage', regex: /Mileage:\s*([\d,]+)/i },
    { key: 'fuel', regex: /Fuel(?:\s*Type)?:\s*([A-Za-z]+)/i },
    { key: 'notes', regex: /Notes:\s*(.+?)(?=\s+(?:Plate|Brand|Model|Year|Color|Mileage|Fuel):|$)/i },
  ];

  for (const { key, regex } of patterns) {
    const match = detailString.match(regex);
    if (match && match[1]) {
      result[key] = match[1].trim();
      console.log(`  ✓ Found ${key}:`, result[key]);
    }
  }

  // If we didn't find much, try an alternative parsing approach
  if (Object.keys(result).length < 2) {
    console.log('🔄 Trying alternative parsing...');

    // Split by common separators and look for patterns
    const parts = detailString.split(/\s+/);
    let currentKey = null;
    let currentValue = [];

    for (const part of parts) {
      if (part.endsWith(':')) {
        // Save previous key-value pair
        if (currentKey && currentValue.length > 0) {
          result[currentKey.toLowerCase()] = currentValue.join(' ').trim();
        }
        currentKey = part.slice(0, -1);
        currentValue = [];
      } else if (currentKey) {
        currentValue.push(part);
      }
    }

    // Don't forget the last pair
    if (currentKey && currentValue.length > 0) {
      result[currentKey.toLowerCase()] = currentValue.join(' ').trim();
    }
  }

  console.log('✅ parseVehicleDetail result:', result);
  return result;
};

const UploadMediaPage = ({ mechanicId, showNotification }) => {
  // Services state
  const [services, setServices] = useState([]);
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [loadingServices, setLoadingServices] = useState(true);

  // Media state
  const [mediaType, setMediaType] = useState('image');
  const [description, setDescription] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [mediaList, setMediaList] = useState([]);
  const [loadingMedia, setLoadingMedia] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState(null);
  const [showMediaPreview, setShowMediaPreview] = useState(false);

  // File preview state
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);

  // Edit media state
  const [editingMedia, setEditingMedia] = useState(null);
  const [editDescription, setEditDescription] = useState('');

  // Reviews state
  const [reviews, setReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [averageRating, setAverageRating] = useState(0);

  // File input refs
  const fileInputRef = useRef(null);
  const videoInputRef = useRef(null);

  // State for vehicle info
  const [serviceVehicle, setServiceVehicle] = useState(null);
  const [loadingVehicle, setLoadingVehicle] = useState(false);
  const [vehicleError, setVehicleError] = useState(null);

  // Debug state
  const [showDebug, setShowDebug] = useState(false);

  // Load services on mount
  useEffect(() => {
    if (mechanicId) {
      loadServices();
    }
  }, [mechanicId]);

  // Load media and reviews when service is selected
  useEffect(() => {
    console.log('🔄 Service selected:', selectedServiceId);
    if (selectedServiceId) {
      loadMedia();
      loadReviews();
      loadServiceVehicle();
    } else {
      setMediaList([]);
      setReviews([]);
      setAverageRating(0);
      setServiceVehicle(null);
    }
  }, [selectedServiceId]);

  // Get selected service details
  const selectedService = services.find(s =>
    s.service_ID === parseInt(selectedServiceId) ||
    s.serviceID === parseInt(selectedServiceId)
  );

  /**
   * Load services for this mechanic
   */
  const loadServices = async () => {
    setLoadingServices(true);
    try {
      const data = await serviceApi.getServices({ service_MechanicID: mechanicId });
      console.log('📋 Services loaded:', data);

      let servicesList = [];

      if (data.success && data.data?.services) {
        servicesList = data.data.services;
      } else if (data.success && Array.isArray(data.data)) {
        servicesList = data.data;
      } else if (data.services) {
        servicesList = data.services;
      } else if (Array.isArray(data)) {
        servicesList = data;
      }

      console.log('✅ Parsed services:', servicesList);
      setServices(servicesList);
    } catch (error) {
      console.error('❌ Error loading services:', error);
      showNotification('Error loading services', 'error');
      setServices([]);
    }
    setLoadingServices(false);
  };

  /**
   * Load media for selected service
   */
  const loadMedia = async () => {
    if (!selectedServiceId) return;

    setLoadingMedia(true);
    try {
      const data = await mediaApi.getMediaByService(selectedServiceId);
      console.log('📷 Media loaded:', data);

      let mediaItems = [];
      if (data.success && data.data) {
        if (Array.isArray(data.data)) {
          mediaItems = data.data;
        } else if (data.data.media) {
          mediaItems = data.data.media;
        }
      } else if (data.media) {
        mediaItems = data.media;
      } else if (Array.isArray(data)) {
        mediaItems = data;
      }

      setMediaList(mediaItems);
    } catch (error) {
      console.error('Error loading media:', error);
      setMediaList([]);
    }
    setLoadingMedia(false);
  };

  /**
   * Load reviews for selected service
   */
  const loadReviews = async () => {
    if (!selectedServiceId) return;

    setLoadingReviews(true);
    try {
      const data = await reviewApi.getReviewsByService(selectedServiceId);
      console.log('⭐ Reviews loaded:', data);

      let reviewsList = [];
      if (data.success && data.data) {
        if (Array.isArray(data.data)) {
          reviewsList = data.data;
        } else if (data.data.reviews) {
          reviewsList = data.data.reviews;
        }
      } else if (data.reviews) {
        reviewsList = data.reviews;
      } else if (Array.isArray(data)) {
        reviewsList = data;
      }

      setReviews(reviewsList);

      // Calculate average rating
      if (reviewsList.length > 0) {
        const sum = reviewsList.reduce((acc, r) => acc + (parseFloat(r.serviceReview_Rating) || 0), 0);
        setAverageRating((sum / reviewsList.length).toFixed(1));
      } else {
        setAverageRating(0);
      }
    } catch (error) {
      console.error('Error loading reviews:', error);
      setReviews([]);
      setAverageRating(0);
    }
    setLoadingReviews(false);
  };

  /**
   * Load vehicle details for the selected service
   * Tries multiple approaches:
   * 1. Check service object for vehicle ID
   * 2. Use service_details API to get more info
   * 3. Fetch vehicle directly if ID found
   */
  const loadServiceVehicle = async () => {
    console.log('🚗 loadServiceVehicle called for service ID:', selectedServiceId);

    if (!selectedServiceId) {
      console.log('❌ No service selected');
      setServiceVehicle(null);
      return;
    }

    // Find the selected service
    const service = services.find(s =>
      s.service_ID === parseInt(selectedServiceId) ||
      s.serviceID === parseInt(selectedServiceId)
    );

    if (!service) {
      console.log('❌ Service not found:', selectedServiceId);
      setServiceVehicle(null);
      return;
    }

    console.log('🔍 Selected service object:', service);
    console.log('🔍 Service keys:', Object.keys(service));

    setLoadingVehicle(true);
    setVehicleError(null);

    try {
      // First, try to get vehicle ID from service data
      let vehicleId = service.service_VehiculeID ||
        service.vehicule_ID ||
        service.vehiculeID ||
        service.vehicle_ID ||
        service.VehiculeID ||
        service.vehicle?.vehicule_ID;

      console.log('🚗 Vehicle ID from service object:', vehicleId);

      // If no vehicle ID in service, try service_details API
      if (!vehicleId) {
        console.log('📡 Trying service_details API...');
        try {
          const detailsData = await serviceDetailsApi.getServiceDetailsById(selectedServiceId);
          console.log('📡 Service details response:', detailsData);

          // Extract vehicle ID from details
          if (detailsData.success && detailsData.data) {
            const details = Array.isArray(detailsData.data) ? detailsData.data[0] : detailsData.data;
            vehicleId = details?.service_VehiculeID ||
              details?.vehicule_ID ||
              details?.vehiculeID;
            console.log('🚗 Vehicle ID from service_details:', vehicleId);

            // Check if vehicle data is embedded in details
            if (!vehicleId && (details?.vehicule_Model || details?.vehicule_PlateNb)) {
              console.log('📦 Found embedded vehicle data in service_details');
              const embeddedVehicle = {
                plate: details.vehicule_PlateNb,
                brand: details.brand_Name || details.vehicule_Brand,
                model: details.vehicule_Model,
                year: details.vehicule_FactoryYear,
                color: details.color_Name || details.vehicule_Color,
                mileage: details.vehicule_Milleage,
                source: 'service_details_embedded'
              };
              setServiceVehicle(embeddedVehicle);
              setLoadingVehicle(false);
              return;
            }
          }
        } catch (detailsError) {
          console.warn('⚠️ Could not fetch service details:', detailsError);
        }
      }

      // If still no vehicle ID, check embedded data in service
      if (!vehicleId) {
        if (service.vehicule_Model || service.vehicule_PlateNb || service.vehicle) {
          console.log('📦 Found embedded vehicle data in service');
          const embeddedVehicle = {
            plate: service.vehicule_PlateNb || service.vehicle?.vehicule_PlateNb,
            brand: service.brand_Name || service.vehicule_Brand || service.vehicle?.brand_Name,
            model: service.vehicule_Model || service.vehicle?.vehicule_Model,
            year: service.vehicule_FactoryYear || service.vehicle?.vehicule_FactoryYear,
            color: service.color_Name || service.vehicule_Color || service.vehicle?.color_Name,
            mileage: service.vehicule_Milleage || service.vehicle?.vehicule_Milleage,
            source: 'service_embedded'
          };
          setServiceVehicle(embeddedVehicle);
          setLoadingVehicle(false);
          return;
        }

        console.log('❌ No vehicle ID found');
        setServiceVehicle(null);
        setVehicleError('No vehicle assigned to this service');
        setLoadingVehicle(false);
        return;
      }

      // Fetch vehicle details using the vehicle ID
      console.log(`🚗 Fetching vehicle details for ID: ${vehicleId}`);

      const data = await apiCall(`vehicule/vehicule_details.php?vehicule_ID=${vehicleId}`);
      console.log('🚗 Vehicle API response:', data);
      console.log('🚗 Vehicle API data.data:', data.data);

      // Parse the response
      let vehicleData = null;

      if (data.success && data.data) {
        const rawData = data.data;
        console.log('📦 Raw vehicle data:', rawData);
        console.log('📦 Raw vehicle data type:', typeof rawData);
        console.log('📦 Has detail field:', !!rawData.detail);

        // Check if it has a detail string field (your API format)
        // Format: { id: 1, detail: 'Plate: ABC-123 Brand: Toyota Model: Camry SE Year:...' }
        if (rawData.detail && typeof rawData.detail === 'string') {
          console.log('📝 Found detail string, parsing:', rawData.detail);
          const parsedDetails = parseVehicleDetail(rawData.detail);
          console.log('📝 Parsed details result:', parsedDetails);

          vehicleData = {
            ...parsedDetails,
            vehicule_ID: rawData.id || vehicleId,
            detail: rawData.detail,
            source: 'api_detail_string'
          };
          console.log('✅ Created vehicleData from detail string:', vehicleData);
        }
        // Check if it's an array
        else if (Array.isArray(rawData) && rawData.length > 0) {
          const v = rawData[0];
          console.log('📦 Processing array item:', v);

          // Check if array item has detail string
          if (v.detail && typeof v.detail === 'string') {
            const parsedDetails = parseVehicleDetail(v.detail);
            vehicleData = {
              ...parsedDetails,
              vehicule_ID: v.id || vehicleId,
              detail: v.detail,
              source: 'api_array_detail'
            };
          } else {
            vehicleData = {
              plate: v.vehicule_PlateNb,
              brand: v.brand_Name || v.vehicule_Brand,
              model: v.vehicule_Model,
              year: v.vehicule_FactoryYear,
              color: v.color_Name || v.vehicule_Color,
              mileage: v.vehicule_Milleage,
              vehicule_ID: v.vehicule_ID || vehicleId,
              source: 'api_array'
            };
          }
        }
        // Check if it's an object with vehicle properties
        else if (rawData.vehicule_PlateNb || rawData.vehicule_Model) {
          vehicleData = {
            plate: rawData.vehicule_PlateNb,
            brand: rawData.brand_Name || rawData.vehicule_Brand,
            model: rawData.vehicule_Model,
            year: rawData.vehicule_FactoryYear,
            color: rawData.color_Name || rawData.vehicule_Color,
            mileage: rawData.vehicule_Milleage,
            vehicule_ID: rawData.vehicule_ID || vehicleId,
            source: 'api_object'
          };
        }
      }
      // Direct response with detail string
      else if (data.detail && typeof data.detail === 'string') {
        const parsedDetails = parseVehicleDetail(data.detail);
        vehicleData = {
          ...parsedDetails,
          vehicule_ID: data.id || vehicleId,
          detail: data.detail,
          source: 'direct_detail_string'
        };
      }
      // Direct array
      else if (Array.isArray(data) && data.length > 0) {
        const v = data[0];
        if (v.detail && typeof v.detail === 'string') {
          const parsedDetails = parseVehicleDetail(v.detail);
          vehicleData = {
            ...parsedDetails,
            vehicule_ID: v.id || vehicleId,
            detail: v.detail,
            source: 'direct_array_detail'
          };
        } else {
          vehicleData = {
            plate: v.vehicule_PlateNb,
            brand: v.brand_Name || v.vehicule_Brand,
            model: v.vehicule_Model,
            year: v.vehicule_FactoryYear,
            color: v.color_Name || v.vehicule_Color,
            mileage: v.vehicule_Milleage,
            vehicule_ID: v.vehicule_ID || vehicleId,
            source: 'direct_array'
          };
        }
      }

      console.log('✅ Final vehicle data to set:', vehicleData);

      if (vehicleData && (vehicleData.plate || vehicleData.brand || vehicleData.model)) {
        console.log('✅ Setting serviceVehicle state');
        setServiceVehicle(vehicleData);
        setVehicleError(null);
      } else {
        console.log('⚠️ No valid vehicle data could be parsed');
        setServiceVehicle(null);
        setVehicleError('Could not parse vehicle information');
      }

    } catch (error) {
      console.error('❌ Error loading vehicle:', error);
      setServiceVehicle(null);
      setVehicleError(`Error: ${error.message}`);
    } finally {
      setLoadingVehicle(false);
    }
  };

  /**
   * Handle file selection (preview before upload)
   */
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file
    const validation = validateMediaFile(file);
    if (!validation.valid) {
      showNotification(validation.error, 'error');
      return;
    }

    setSelectedFile(file);

    // Create preview
    const isImage = file.type.startsWith('image/');
    if (isImage) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFilePreview(reader.result);
      };
      reader.readAsDataURL(file);
    } else {
      setFilePreview(URL.createObjectURL(file));
    }

    // Auto-set media type based on file
    setMediaType(isImage ? 'image' : 'video');
  };

  /**
   * Clear selected file
   */
  const clearSelectedFile = () => {
    setSelectedFile(null);
    setFilePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (videoInputRef.current) videoInputRef.current.value = '';
  };

  /**
   * Upload file to server and create media record
   */
  const handleUpload = async () => {
    if (!selectedFile) {
      showNotification('Please select a file first', 'error');
      return;
    }

    if (!selectedServiceId) {
      showNotification('Please select a service first', 'error');
      return;
    }

    // Check file size before uploading
    const isVideo = selectedFile.type.startsWith('video/');
    const maxSize = isVideo ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
    if (selectedFile.size > maxSize) {
      showNotification(`File too large. Maximum size: ${isVideo ? '50MB' : '10MB'}`, 'error');
      return;
    }

    setUploading(true);
    setUploadProgress(10);

    try {
      const isImage = selectedFile.type.startsWith('image/');
      const today = new Date().toISOString().split('T')[0];

      console.log('📤 Step 1: Uploading file to server...');

      const formData = new FormData();
      formData.append('file', selectedFile);

      setUploadProgress(30);

      let filePath = null;

      try {
        const uploadResult = await mediaApi.uploadFile(formData);
        console.log('📤 Server upload response:', uploadResult);
        setUploadProgress(60);

        if (!uploadResult.success) {
          throw new Error(uploadResult.message || 'Failed to upload file to server');
        }

        // Get the file path from the upload response
        const uploadedFile = uploadResult.data?.uploaded_file;
        filePath = uploadedFile?.path ||
          uploadedFile?.file_path ||
          uploadedFile?.url ||
          uploadedFile?.full_path ||
          uploadedFile?.filename ||
          uploadResult.path ||
          uploadResult.data?.path ||
          uploadResult.file_path ||
          uploadResult.filePath ||
          uploadResult.url;

        if (!filePath && typeof uploadedFile === 'string') {
          filePath = uploadedFile;
        }

        if (!filePath && uploadedFile && uploadedFile.name) {
          const folder = isImage ? 'images' : 'videos';
          filePath = `/uploads/media/${folder}/${uploadedFile.name}`;
        }

        if (!filePath) {
          console.warn('⚠️ No file path in server response, generating fallback path');
          const timestamp = Date.now();
          const cleanFileName = selectedFile.name.replace(/[^a-zA-Z0-9.-]/g, '_');
          const folder = isImage ? 'images' : 'videos';
          filePath = `/uploads/media/${folder}/${timestamp}_${cleanFileName}`;
        }
      } catch (uploadError) {
        console.error('❌ File upload failed:', uploadError);
        throw uploadError;
      }

      console.log('✅ File path for database:', filePath);
      setUploadProgress(80);

      console.log('📤 Step 2: Creating media record in database...');

      const mediaData = {
        media_Path: filePath,
        media_TypeID: isImage ? MEDIA_TYPES.IMAGE : MEDIA_TYPES.VIDEO,
        media_ServiceID: parseInt(selectedServiceId),
        media_Description: description || `${isImage ? 'Image' : 'Video'} uploaded for service`,
        media_UploadDate: today
      };

      let mediaResult;
      try {
        mediaResult = await mediaApi.createMedia(mediaData);
        console.log('📥 Media record response:', mediaResult);
      } catch (createError) {
        console.error('❌ Media record creation failed:', createError);
        throw createError;
      }

      setUploadProgress(100);

      if (mediaResult.success || mediaResult.media_ID || mediaResult.status === 'success') {
        showNotification('Media uploaded successfully!');
        setDescription('');
        clearSelectedFile();
        loadMedia();
      } else {
        throw new Error(mediaResult.message || 'Failed to create media record in database');
      }

    } catch (error) {
      console.error('❌ Upload error:', error);
      showNotification(error.message || 'Error uploading media', 'error');
    }

    setUploading(false);
    setUploadProgress(0);
  };

  /**
   * Delete media
   */
  const handleDeleteMedia = async (mediaId) => {
    if (!window.confirm('Are you sure you want to delete this media?')) return;

    try {
      const response = await mediaApi.deleteMedia(mediaId);

      if (response.success || response.status === 'success') {
        showNotification('Media deleted successfully');
        loadMedia();
        if (showMediaPreview && selectedMedia?.media_ID === mediaId) {
          setShowMediaPreview(false);
          setSelectedMedia(null);
        }
      } else {
        throw new Error(response.message || 'Failed to delete media');
      }
    } catch (error) {
      showNotification(error.message || 'Error deleting media', 'error');
    }
  };

  /**
   * Update media description
   */
  const handleUpdateMedia = async () => {
    if (!editingMedia) return;

    try {
      const today = new Date().toISOString().split('T')[0];
      const mediaId = editingMedia.media_ID || editingMedia.mediaID;

      const response = await mediaApi.updateMedia({
        media_ID: mediaId,
        media_Description: editDescription,
        media_UploadDate: today
      });

      if (response.success || response.status === 'success') {
        showNotification('Media updated successfully');
        setEditingMedia(null);
        setEditDescription('');
        loadMedia();
      } else {
        throw new Error(response.message || 'Failed to update media');
      }
    } catch (error) {
      showNotification(error.message || 'Error updating media', 'error');
    }
  };

  /**
   * Render star rating
   */
  const renderStars = (rating, size = 16) => {
    const stars = [];
    const numStars = ratingToStars(rating);

    for (let i = 1; i <= 5; i++) {
      stars.push(
        <Star
          key={i}
          size={size}
          className={i <= numStars ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}
        />
      );
    }
    return stars;
  };

  /**
   * Get vehicle display string
   */
  const getVehicleDisplayString = () => {
    if (loadingVehicle) return 'Loading...';
    if (!serviceVehicle) return 'Not available';

    const parts = [];
    if (serviceVehicle.brand) parts.push(serviceVehicle.brand);
    if (serviceVehicle.model) parts.push(serviceVehicle.model);
    if (serviceVehicle.plate) parts.push(`(${serviceVehicle.plate})`);

    return parts.length > 0 ? parts.join(' ') : 'Not available';
  };

  /**
   * Render vehicle information section
   */
  const renderVehicleInfo = () => {
    if (loadingVehicle) {
      return (
        <div className="bg-white rounded-2xl border border-yellow-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <Car size={20} className="text-yellow-500" />
            Vehicle Information
          </h3>
          <div className="flex items-center justify-center py-8">
            <Loader2 className="animate-spin text-yellow-500 mr-2" size={24} />
            <span className="text-gray-600">Loading vehicle details...</span>
          </div>
        </div>
      );
    }

    if (vehicleError && !serviceVehicle) {
      return (
        <div className="bg-white rounded-2xl border border-yellow-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <Car size={20} className="text-yellow-500" />
            Vehicle Information
          </h3>
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
            <div className="flex items-center gap-2 text-amber-700">
              <AlertCircle size={20} />
              <p className="font-medium">{vehicleError}</p>
            </div>
            <button
              onClick={loadServiceVehicle}
              className="mt-3 px-4 py-2 bg-amber-100 text-amber-700 rounded-lg hover:bg-amber-200 text-sm"
            >
              Retry Loading
            </button>
          </div>
        </div>
      );
    }

    if (!serviceVehicle) {
      return (
        <div className="bg-white rounded-2xl border border-yellow-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <Car size={20} className="text-yellow-500" />
            Vehicle Information
          </h3>
          <div className="text-center py-8 text-gray-500">
            <Car className="mx-auto mb-3 text-gray-300" size={48} />
            <p>No vehicle information available</p>
          </div>
        </div>
      );
    }

    const { plate, brand, model, year, color, mileage, detail, source } = serviceVehicle;

    return (
      <div className="bg-white rounded-2xl border border-yellow-200 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
            <Car size={20} className="text-yellow-500" />
            Vehicle Information
          </h3>
          <button
            onClick={() => setShowDebug(!showDebug)}
            className="text-xs text-gray-400 hover:text-gray-600"
          >
            <Info size={16} />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {plate && (
            <div className="bg-yellow-50 p-3 rounded-xl">
              <p className="text-xs text-gray-500">Plate</p>
              <p className="font-semibold text-gray-800">{plate}</p>
            </div>
          )}
          {brand && (
            <div className="bg-yellow-50 p-3 rounded-xl">
              <p className="text-xs text-gray-500">Brand</p>
              <p className="font-semibold text-gray-800">{brand}</p>
            </div>
          )}
          {model && (
            <div className="bg-yellow-50 p-3 rounded-xl">
              <p className="text-xs text-gray-500">Model</p>
              <p className="font-semibold text-gray-800">{model}</p>
            </div>
          )}
          {year && (
            <div className="bg-blue-50 p-3 rounded-xl">
              <p className="text-xs text-gray-500">Year</p>
              <p className="font-semibold text-gray-800">{year}</p>
            </div>
          )}
          {color && (
            <div className="bg-blue-50 p-3 rounded-xl">
              <p className="text-xs text-gray-500">Color</p>
              <p className="font-semibold text-gray-800">{color}</p>
            </div>
          )}
          {mileage && (
            <div className="bg-green-50 p-3 rounded-xl">
              <p className="text-xs text-gray-500">Mileage</p>
              <p className="font-semibold text-gray-800">{mileage} km</p>
            </div>
          )}
        </div>

        {detail && (
          <div className="mt-4 p-3 bg-gray-50 rounded-xl text-sm text-gray-600">
            {detail}
          </div>
        )}

        {showDebug && (
          <div className="mt-4 p-3 bg-gray-100 rounded-xl text-xs">
            <p className="font-medium mb-2">Debug Info:</p>
            <p>Source: {source}</p>
            <pre className="mt-2 whitespace-pre-wrap text-gray-600">
              {JSON.stringify(serviceVehicle, null, 2)}
            </pre>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-yellow-600">Upload Media</h1>
        <p className="text-sm text-gray-500 mt-1">
          Upload images and videos for your services, and view customer reviews
        </p>
      </div>

      {/* Service Selection Card */}
      <div className="bg-white rounded-2xl border border-yellow-200 p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <Filter size={20} className="text-yellow-500" />
          Select Service
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Service <span className="text-xs text-gray-400">({services.length} available)</span>
            </label>
            <select
              value={selectedServiceId}
              onChange={(e) => setSelectedServiceId(e.target.value)}
              className="w-full px-4 py-3 border border-yellow-200 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400"
              disabled={loadingServices}
            >
              <option value="">
                {loadingServices ? 'Loading services...' : 'Select a service...'}
              </option>
              {services.map((s, idx) => {
                const serviceId = s.service_ID || s.serviceID;
                const serviceTitle = s.service_Title || s.serviceTitle || 'Service';
                const serviceDate = s.service_StartDate || s.serviceDate || '';

                return (
                  <option key={serviceId || `service-${idx}`} value={serviceId}>
                    {serviceTitle} ({serviceDate})
                  </option>
                );
              })}
            </select>

            {!loadingServices && services.length === 0 && (
              <div className="mt-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-sm text-yellow-800 flex items-center gap-2">
                  <AlertCircle size={16} />
                  No services found.
                </p>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Media Type</label>
            <div className="flex gap-4">
              <button
                onClick={() => setMediaType('image')}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 transition-all ${mediaType === 'image'
                    ? 'border-yellow-400 bg-yellow-50 text-yellow-700'
                    : 'border-gray-200 text-gray-600 hover:border-yellow-200'
                  }`}
              >
                <Image size={20} />
                <span>Image</span>
              </button>
              <button
                onClick={() => setMediaType('video')}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 transition-all ${mediaType === 'video'
                    ? 'border-yellow-400 bg-yellow-50 text-yellow-700'
                    : 'border-gray-200 text-gray-600 hover:border-yellow-200'
                  }`}
              >
                <Video size={20} />
                <span>Video</span>
              </button>
            </div>
          </div>
        </div>

        {/* Selected Service Info */}
        {selectedService && (
          <div className="mt-4 p-4 bg-yellow-50 rounded-xl border border-yellow-200">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-gray-500">Service</p>
                <p className="font-semibold text-gray-800">
                  {selectedService.service_Title || 'N/A'}
                </p>
              </div>
              <div>
                <p className="text-gray-500">Date</p>
                <p className="font-semibold text-gray-800">
                  {selectedService.service_StartDate ?
                    selectedService.service_StartDate.split(' ')[0] : 'N/A'}
                </p>
              </div>
              <div>
                <p className="text-gray-500">Status</p>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${selectedService.service_Status === 3
                    ? 'bg-green-100 text-green-700'
                    : selectedService.service_Status === 2
                      ? 'bg-blue-100 text-blue-700'
                      : 'bg-yellow-100 text-yellow-700'
                  }`}>
                  {selectedService.service_Status === 3 ? 'Completed' :
                    selectedService.service_Status === 2 ? 'In Progress' : 'Pending'}
                </span>
              </div>
              <div>
                <p className="text-gray-500">Vehicle</p>
                <p className="font-semibold text-gray-800">
                  {getVehicleDisplayString()}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Vehicle Information Section */}
      {selectedServiceId && renderVehicleInfo()}

      {/* Upload Section */}
      <div className="bg-white rounded-2xl border border-yellow-200 p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <Upload size={20} className="text-yellow-500" />
          Upload {mediaType === 'image' ? 'Image' : 'Video'}
        </h3>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description (optional)
            </label>
            <input
              type="text"
              placeholder={`Enter description for the ${mediaType}...`}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-3 border border-yellow-200 rounded-xl focus:ring-2 focus:ring-yellow-400"
            />
          </div>

          <div className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${selectedFile ? 'border-green-400 bg-green-50' : 'border-yellow-300 hover:border-yellow-400'
            }`}>
            {uploading ? (
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="animate-spin text-yellow-500" size={48} />
                <p className="text-gray-600">Uploading {mediaType}...</p>
                {uploadProgress > 0 && (
                  <div className="w-full max-w-xs bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-yellow-500 h-2 rounded-full transition-all"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                )}
              </div>
            ) : selectedFile ? (
              <div className="space-y-4">
                <div className="relative inline-block">
                  {selectedFile.type.startsWith('image/') ? (
                    <img src={filePreview} alt="Preview" className="max-h-48 mx-auto rounded-lg shadow-md" />
                  ) : (
                    <video src={filePreview} className="max-h-48 mx-auto rounded-lg shadow-md" controls />
                  )}
                  <button
                    onClick={clearSelectedFile}
                    className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 shadow-md"
                  >
                    <X size={16} />
                  </button>
                </div>

                <div className="flex items-center justify-center gap-3 text-sm text-gray-600">
                  <CheckCircle size={16} className="text-green-500" />
                  <span className="font-medium">{selectedFile.name}</span>
                  <span>({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)</span>
                </div>

                <button
                  onClick={handleUpload}
                  disabled={!selectedServiceId}
                  className={`px-6 py-3 bg-yellow-400 text-gray-900 rounded-xl font-medium hover:bg-yellow-500 transition-colors shadow-md flex items-center gap-2 mx-auto ${!selectedServiceId ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                >
                  <Upload size={20} />
                  Upload to Server
                </button>
              </div>
            ) : (
              <>
                {mediaType === 'image' ? (
                  <Image className="mx-auto text-yellow-400 mb-4" size={48} />
                ) : (
                  <Video className="mx-auto text-yellow-400 mb-4" size={48} />
                )}
                <p className="text-gray-600 mb-4">Click to select a {mediaType}</p>
                <p className="text-sm text-gray-400 mb-4">
                  {mediaType === 'image' ? 'Max 10MB' : 'Max 50MB'}
                </p>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                  id="image-upload"
                />
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/*"
                  onChange={handleFileChange}
                  className="hidden"
                  id="video-upload"
                />

                <label
                  htmlFor={mediaType === 'image' ? 'image-upload' : 'video-upload'}
                  className={`inline-flex items-center gap-2 px-6 py-3 bg-yellow-400 text-gray-900 rounded-xl font-medium cursor-pointer hover:bg-yellow-500 shadow-md ${!selectedServiceId ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                  onClick={(e) => {
                    if (!selectedServiceId) {
                      e.preventDefault();
                      showNotification('Please select a service first', 'error');
                    }
                  }}
                >
                  <Upload size={20} />
                  Choose {mediaType === 'image' ? 'Image' : 'Video'}
                </label>
              </>
            )}
          </div>

          {!selectedServiceId && (
            <div className="flex items-center gap-2 text-amber-600 bg-amber-50 px-4 py-3 rounded-xl">
              <AlertCircle size={20} />
              <span className="text-sm">Please select a service before uploading media</span>
            </div>
          )}
        </div>
      </div>

      {/* Reviews Section */}
      <div className="bg-white rounded-2xl border border-yellow-200 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
            <Star size={20} className="text-yellow-500" />
            Customer Reviews
          </h3>
          {reviews.length > 0 && (
            <div className="flex items-center gap-2 bg-yellow-50 px-4 py-2 rounded-xl">
              <span className="text-2xl font-bold text-yellow-600">{averageRating}</span>
              <div className="flex">{renderStars(parseFloat(averageRating) * 2)}</div>
              <span className="text-sm text-gray-500">({reviews.length})</span>
            </div>
          )}
        </div>

        {!selectedServiceId ? (
          <div className="text-center py-8 text-gray-500">
            <MessageSquare className="mx-auto mb-3 text-gray-300" size={48} />
            <p>Select a service to view reviews</p>
          </div>
        ) : loadingReviews ? (
          <div className="text-center py-8">
            <Loader2 className="animate-spin mx-auto text-yellow-500" size={32} />
          </div>
        ) : reviews.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Star className="mx-auto mb-3 text-gray-300" size={48} />
            <p>No reviews yet</p>
          </div>
        ) : (
          <div className="space-y-4 max-h-64 overflow-y-auto">
            {reviews.map((review, idx) => (
              <div key={review.serviceReview_ID || idx} className="p-4 bg-gray-50 rounded-xl">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center">
                      <User size={20} className="text-yellow-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-800">
                        {review.reviewerName || 'Customer'}
                      </p>
                      <div className="flex items-center gap-2">
                        <div className="flex">{renderStars(review.serviceReview_Rating, 14)}</div>
                        <span className="text-sm text-gray-500">({review.serviceReview_Rating}/10)</span>
                      </div>
                    </div>
                  </div>
                  <span className="text-xs text-gray-400">{review.serviceReview_Date}</span>
                </div>
                {review.serviceReview_Comment && (
                  <p className="mt-3 text-gray-600 text-sm">{review.serviceReview_Comment}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Media Gallery */}
      {selectedServiceId && (
        <div className="bg-white rounded-2xl border border-yellow-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
              <Image size={20} className="text-yellow-500" />
              Uploaded Media
            </h3>
            <span className="text-sm text-gray-500">{mediaList.length} items</span>
          </div>

          {loadingMedia ? (
            <div className="text-center py-8">
              <Loader2 className="animate-spin mx-auto text-yellow-500" size={32} />
            </div>
          ) : mediaList.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Image className="mx-auto mb-4 text-gray-300" size={56} />
              <p>No media uploaded yet</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {mediaList.map((media, idx) => {
                const mediaId = media.media_ID || idx;
                const mediaPath = media.media_Path || '';
                const isVideo = media.media_TypeID === MEDIA_TYPES.VIDEO;

                return (
                  <div key={mediaId} className="relative group aspect-square bg-gray-100 rounded-xl overflow-hidden border hover:border-yellow-400">
                    {isVideo ? (
                      <div className="w-full h-full flex items-center justify-center bg-gray-800">
                        <Video size={40} className="text-gray-400" />
                      </div>
                    ) : (
                      <img
                        src={getMediaUrl(mediaPath)}
                        alt={media.media_Description || 'Media'}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.target.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect fill="%23f3f4f6" width="100" height="100"/><text x="50" y="50" text-anchor="middle" dy=".35em" fill="%239ca3af" font-size="10">No Image</text></svg>';
                        }}
                      />
                    )}

                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <button
                        onClick={() => { setSelectedMedia(media); setShowMediaPreview(true); }}
                        className="p-2 bg-white rounded-lg"
                      >
                        <Eye size={18} />
                      </button>
                      <button
                        onClick={() => { setEditingMedia(media); setEditDescription(media.media_Description || ''); }}
                        className="p-2 bg-white rounded-lg"
                      >
                        <Edit2 size={18} className="text-blue-600" />
                      </button>
                      <button
                        onClick={() => handleDeleteMedia(mediaId)}
                        className="p-2 bg-white rounded-lg"
                      >
                        <Trash2 size={18} className="text-red-600" />
                      </button>
                    </div>

                    <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/70">
                      <p className="text-white text-xs truncate">{media.media_Description || 'No description'}</p>
                    </div>

                    <div className="absolute top-2 right-2">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${isVideo ? 'bg-purple-500 text-white' : 'bg-blue-500 text-white'}`}>
                        {isVideo ? 'Video' : 'Image'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Edit Media Modal */}
      {editingMedia && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setEditingMedia(null)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Edit Media</h3>
              <button onClick={() => setEditingMedia(null)} className="p-2 hover:bg-gray-100 rounded-lg">
                <X size={20} />
              </button>
            </div>
            <input
              type="text"
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              className="w-full px-4 py-3 border rounded-xl mb-4"
              placeholder="Description..."
            />
            <div className="flex gap-3">
              <button onClick={() => setEditingMedia(null)} className="flex-1 px-4 py-3 border rounded-xl">Cancel</button>
              <button onClick={handleUpdateMedia} className="flex-1 px-4 py-3 bg-yellow-400 rounded-xl font-medium">Save</button>
            </div>
          </div>
        </div>
      )}

      {/* Media Preview Modal */}
      {showMediaPreview && selectedMedia && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4" onClick={() => setShowMediaPreview(false)}>
          <div className="bg-white rounded-2xl max-w-4xl max-h-[90vh] overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="p-4 border-b flex items-center justify-between">
              <h3 className="font-semibold">{selectedMedia.media_Description || 'Media Preview'}</h3>
              <button onClick={() => setShowMediaPreview(false)} className="p-2 hover:bg-gray-100 rounded-lg">
                <X size={24} />
              </button>
            </div>
            <div className="p-4 bg-gray-100 flex items-center justify-center">
              {selectedMedia.media_TypeID === MEDIA_TYPES.VIDEO ? (
                <video src={getMediaUrl(selectedMedia.media_Path)} controls className="max-w-full max-h-[60vh] rounded-lg" />
              ) : (
                <img src={getMediaUrl(selectedMedia.media_Path)} alt="Preview" className="max-w-full max-h-[60vh] rounded-lg" />
              )}
            </div>
            <div className="p-4 border-t flex justify-end gap-2">
              <button
                onClick={() => { setEditingMedia(selectedMedia); setEditDescription(selectedMedia.media_Description || ''); setShowMediaPreview(false); }}
                className="px-4 py-2 bg-blue-100 text-blue-700 rounded-lg"
              >
                Edit
              </button>
              <button
                onClick={() => { handleDeleteMedia(selectedMedia.media_ID); setShowMediaPreview(false); }}
                className="px-4 py-2 bg-red-100 text-red-700 rounded-lg"
              >
                Delete
              </button>
              <button onClick={() => setShowMediaPreview(false)} className="px-4 py-2 bg-gray-200 rounded-lg">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UploadMediaPage;