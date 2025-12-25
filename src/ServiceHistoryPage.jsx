import React, { useState, useEffect } from 'react';
import { 
  Search, History, Clock, User, Car, Package, Phone, Mail, 
  Loader2, RefreshCw, Edit2, Trash2, Save, X, CheckCircle, AlertCircle 
} from 'lucide-react';
import { API_BASE_URL } from './api/config';

/**
 * Helper function to make API calls
 */
const apiCall = async (endpoint, options = {}) => {
  try {
    const url = `${API_BASE_URL}/${endpoint}`;
    console.log('🔗 API Call:', url, options.method || 'GET');

    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });

    // Handle empty responses
    if (response.status === 204) {
      return { success: true, data: null };
    }

    const text = await response.text();
    if (!text) {
      return { success: false, message: 'Empty response' };
    }

    try {
      const data = JSON.parse(text);
      console.log('📥 API Response:', data);
      return data;
    } catch (e) {
      console.error('❌ JSON Parse Error:', e, 'Response text:', text);
      throw new Error('Invalid JSON response');
    }
  } catch (error) {
    console.error('❌ API Error:', error);
    throw error;
  }
};

/**
 * Parse vehicle detail string into structured object
 */
const parseVehicleDetail = (detailString) => {
  if (!detailString || typeof detailString !== 'string') return {};
  
  const result = {};
  const patterns = [
    { key: 'plate', regex: /Plate:\s*([^\s]+)/i },
    { key: 'brand', regex: /Brand:\s*([A-Za-z0-9]+)/i },
    { key: 'model', regex: /Model:\s*([A-Za-z0-9\s]+?)(?=\s+(?:Year|Color|Mileage|Fuel|Notes):|$)/i },
    { key: 'year', regex: /Year:\s*(\d{4})/i },
    { key: 'color', regex: /Color:\s*([A-Za-z]+)/i },
    { key: 'mileage', regex: /Mileage:\s*([\d,]+)/i },
  ];
  
  for (const { key, regex } of patterns) {
    const match = detailString.match(regex);
    if (match && match[1]) {
      result[key] = match[1].trim();
    }
  }
  
  return result;
};

/**
 * ServiceHistoryPage Component - Enhanced with Edit/Delete functionality
 */
const ServiceHistoryPage = ({ services, mechanicId, onRefresh, showNotification }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedService, setSelectedService] = useState(null);
  const [activeTab, setActiveTab] = useState('details');
  
  // Additional data states
  const [serviceDetails, setServiceDetails] = useState(null);
  const [serviceParts, setServiceParts] = useState([]);
  const [customerInfo, setCustomerInfo] = useState(null);
  const [vehicleInfo, setVehicleInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingCustomer, setLoadingCustomer] = useState(false);
  
  // Edit states
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({});
  const [saving, setSaving] = useState(false);
  
  // Delete confirmation
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Filter services based on search
  const filteredServices = Array.isArray(services) ?
    services.filter(s =>
      s.service_Title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      String(s.service_ID).includes(searchTerm)
    ) : [];

  // Load complete service details when a service is selected
  useEffect(() => {
    if (selectedService) {
      loadServiceDetails(selectedService.service_ID);
    } else {
      resetDetails();
    }
  }, [selectedService?.service_ID]);

  /**
   * Reset all detail states
   */
  const resetDetails = () => {
    setServiceDetails(null);
    setServiceParts([]);
    setCustomerInfo(null);
    setVehicleInfo(null);
    setIsEditing(false);
    setEditData({});
  };

  /**
   * Load all details for a selected service
   */
  const loadServiceDetails = async (serviceId) => {
    setLoading(true);
    setCustomerInfo(null);
    console.log('📋 Loading details for service:', serviceId);

    try {
      // 1. Load service details - Use service_select.php with service_ID parameter
      const detailsRes = await apiCall(`service/service_select.php?service_ID=${serviceId}`);
      console.log('📋 Service details response:', detailsRes);
      
      let details = null;
      if (detailsRes.success && detailsRes.data) {
        // Handle different response formats
        if (Array.isArray(detailsRes.data)) {
          details = detailsRes.data[0];
        } else if (detailsRes.data.services && Array.isArray(detailsRes.data.services)) {
          details = detailsRes.data.services[0];
        } else {
          details = detailsRes.data;
        }
      } else if (detailsRes.success && Array.isArray(detailsRes)) {
        // Handle case where response is directly an array
        details = detailsRes[0];
      }
      
      console.log('📋 Parsed service details:', details);
      setServiceDetails(details);

      // 2. Load parts for this service
      await loadServiceParts(serviceId);

      // 3. Load customer info - try multiple methods
      if (details) {
        await loadCustomerInfo(details);
      }

      // 4. Load vehicle info
      await loadVehicleInfo(details);

    } catch (error) {
      console.error('❌ Error loading service details:', error);
      showNotification?.('Error loading service details: ' + error.message, 'error');
    }

    setLoading(false);
  };

  /**
   * Load parts used in a service
   */
  const loadServiceParts = async (serviceId) => {
    try {
      const partsRes = await apiCall(`service/servicePart_select.php?servicePart_ServiceID=${serviceId}`);
      console.log('🔧 Service parts response:', partsRes);

      let parts = [];
      if (partsRes.success && partsRes.data) {
        if (Array.isArray(partsRes.data)) {
          parts = partsRes.data;
        } else if (partsRes.data.serviceParts && Array.isArray(partsRes.data.serviceParts)) {
          parts = partsRes.data.serviceParts;
        } else if (partsRes.data.parts && Array.isArray(partsRes.data.parts)) {
          parts = partsRes.data.parts;
        }
      } else if (Array.isArray(partsRes)) {
        // Direct array response
        parts = partsRes;
      }

      console.log('🔧 Parsed parts:', parts);
      setServiceParts(parts);
    } catch (error) {
      console.error('❌ Error loading parts:', error);
      setServiceParts([]);
    }
  };

  /**
   * Load customer information - SIMPLIFIED VERSION
   */
/**
 * Load customer information - IMPROVED VERSION
 */
const loadCustomerInfo = async (serviceDetails) => {
  setLoadingCustomer(true);
  console.log('👤 Loading customer info for service:', serviceDetails);
  
  try {
    // STRATEGY 1: First try to get customer ID directly from vehicle
    const vehicleId = serviceDetails?.service_VehiculeID;
    
    if (vehicleId) {
      try {
        // Load vehicle details first
        const vehicleRes = await apiCall(`vehicule/vehicule_details.php?vehicule_ID=${vehicleId}`);
        console.log('🚗 Vehicle details for customer lookup:', vehicleRes);
        
        if (vehicleRes.success && vehicleRes.data) {
          const vehicleData = vehicleRes.data;
          
          // Parse the vehicle detail string to extract customer info
          if (vehicleData.detail && typeof vehicleData.detail === 'string') {
            console.log('📝 Parsing vehicle detail string:', vehicleData.detail);
            
            // Try to extract customer info from the detail string
            // Based on the example in your console: "Plate: 222 Brand: Jeep Model: G wagon Year: 2020..."
            // The customer info might be in a different format, let's check for common patterns
            
            // Pattern 1: Look for "Customer:" in the string
            const customerMatch = vehicleData.detail.match(/Customer:\s*([^,\n]+)/i);
            
            // Pattern 2: Look for phone number patterns
            const phoneMatch = vehicleData.detail.match(/Phone:\s*([+\d\s\-()]+)/i);
            
            // Pattern 3: Look for email patterns
            const emailMatch = vehicleData.detail.match(/Email:\s*([^\s@]+@[^\s@]+\.[^\s@]+)/i);
            
            // Pattern 4: Look for customer ID in the string
            const customerIdMatch = vehicleData.detail.match(/Customer\s*ID:\s*(\d+)/i);
            
            if (customerMatch || phoneMatch || emailMatch) {
              // We found some customer info in the vehicle details
              const customerData = {
                name: customerMatch ? customerMatch[1].trim() : 'Customer (from vehicle)',
                email: emailMatch ? emailMatch[1].trim() : '',
                phone: phoneMatch ? phoneMatch[1].trim() : '',
                note: 'Customer info retrieved from vehicle details'
              };
              
              console.log('✅ Customer from vehicle detail string:', customerData);
              setCustomerInfo(customerData);
              setLoadingCustomer(false);
              
              // If we have a customer ID match, try to get more details from customer API
              if (customerIdMatch) {
                try {
                  const customerId = customerIdMatch[1];
                  const customerRes = await apiCall(`customer/customer_select.php?customerID=${customerId}`);
                  
                  if (customerRes && customerRes.success) {
                    let customer = null;
                    
                    if (customerRes.data && Array.isArray(customerRes.data)) {
                      customer = customerRes.data[0];
                    } else if (customerRes.data && customerRes.data.customers && Array.isArray(customerRes.data.customers)) {
                      customer = customerRes.data.customers[0];
                    } else if (Array.isArray(customerRes)) {
                      customer = customerRes[0];
                    } else {
                      customer = customerRes.data || customerRes;
                    }
                    
                    if (customer && (customer.accUserName || customer.customerName)) {
                      // Update with more detailed customer info
                      setCustomerInfo({
                        id: customer.accID || customer.customerID || customerId,
                        name: customer.accUserName || customer.customerName || customer.customer_Name || customer.name || customerData.name,
                        email: customer.accountEmail || customer.email || customer.customer_Email || customerData.email,
                        phone: customer.accountPhoneNumber || customer.accPhoneNumber || customer.phone || customer.customer_Phone || customerData.phone,
                        note: 'Customer details retrieved from customer database'
                      });
                    }
                  }
                } catch (error) {
                  console.log('⚠️ Could not get additional customer details:', error);
                  // Keep the vehicle-based customer info
                }
              }
              
              return;
            }
          }
          
          // Check if vehicle data has a direct customer ID field
          const directCustomerId = vehicleData.account_CustomerID || vehicleData.customer_ID || vehicleData.customerID;
          
          if (directCustomerId) {
            console.log('👤 Found direct customer ID in vehicle data:', directCustomerId);
            
            // Try to get customer details from customer API
            try {
              const customerRes = await apiCall(`customer/customer_select.php?customerID=${directCustomerId}`);
              console.log('👤 Customer API response for ID:', directCustomerId, customerRes);
              
              if (customerRes && customerRes.success) {
                let customer = null;
                
                if (customerRes.data && Array.isArray(customerRes.data)) {
                  customer = customerRes.data[0];
                } else if (customerRes.data && customerRes.data.customers && Array.isArray(customerRes.data.customers)) {
                  customer = customerRes.data.customers[0];
                } else if (Array.isArray(customerRes)) {
                  customer = customerRes[0];
                } else {
                  customer = customerRes.data || customerRes;
                }
                
                if (customer) {
                  const customerData = {
                    id: customer.accID || customer.customerID || directCustomerId,
                    name: customer.accUserName || customer.customerName || customer.customer_Name || customer.name || 'Customer',
                    email: customer.accountEmail || customer.email || customer.customer_Email || '',
                    phone: customer.accountPhoneNumber || customer.accPhoneNumber || customer.phone || customer.customer_Phone || '',
                    note: 'Customer retrieved from vehicle owner'
                  };
                  
                  console.log('✅ Customer from vehicle owner ID:', customerData);
                  setCustomerInfo(customerData);
                  setLoadingCustomer(false);
                  return;
                }
              }
            } catch (error) {
              console.error('❌ Error loading customer by ID:', error);
            }
          }
        }
      } catch (error) {
        console.error('❌ Error loading vehicle for customer lookup:', error);
      }
    }
    
    // STRATEGY 2: Try to find appointment linked to this service
    // Check multiple possible appointment ID fields
    const appointmentId = serviceDetails?.service_AppointmentID || 
                         serviceDetails?.appointment_ID || 
                         serviceDetails?.appointmentID;
    
    console.log('📅 Looking for appointment ID from service:', appointmentId);
    
    if (appointmentId) {
      try {
        const aptRes = await apiCall(`appointment/appointment_select.php?appointment_ID=${appointmentId}`);
        console.log('📅 Appointment response:', aptRes);
        
        if (aptRes && aptRes.success) {
          let appointment = null;
          
          if (aptRes.data && Array.isArray(aptRes.data)) {
            appointment = aptRes.data[0];
          } else if (aptRes.data && aptRes.data.appointments && Array.isArray(aptRes.data.appointments)) {
            appointment = aptRes.data.appointments[0];
          } else if (Array.isArray(aptRes)) {
            appointment = aptRes[0];
          } else {
            appointment = aptRes.data || aptRes;
          }
          
          if (appointment) {
            console.log('📅 Parsed appointment:', appointment);
            
            // Get customer ID from appointment
            const appointmentCustomerId = appointment.account_CustomerID || appointment.customer_ID || appointment.customerID;
            
            if (appointmentCustomerId) {
              // Load customer details
              const customerRes = await apiCall(`customer/customer_select.php?customerID=${appointmentCustomerId}`);
              
              if (customerRes && customerRes.success) {
                let customer = null;
                
                if (customerRes.data && Array.isArray(customerRes.data)) {
                  customer = customerRes.data[0];
                } else if (customerRes.data && customerRes.data.customers && Array.isArray(customerRes.data.customers)) {
                  customer = customerRes.data.customers[0];
                } else if (Array.isArray(customerRes)) {
                  customer = customerRes[0];
                } else {
                  customer = customerRes.data || customerRes;
                }
                
                if (customer) {
                  const customerData = {
                    id: customer.accID || customer.customerID || appointmentCustomerId,
                    name: customer.accUserName || customer.customerName || customer.customer_Name || customer.name || 'N/A',
                    email: customer.accountEmail || customer.email || customer.customer_Email || '',
                    phone: customer.accountPhoneNumber || customer.accPhoneNumber || customer.phone || customer.customer_Phone || '',
                    note: 'Customer from appointment'
                  };
                  
                  console.log('✅ Customer from appointment:', customerData);
                  setCustomerInfo(customerData);
                  setLoadingCustomer(false);
                  return;
                }
              }
            }
          }
        }
      } catch (error) {
        console.error('❌ Error loading appointment:', error);
      }
    }
    
    // STRATEGY 3: Try alternative customer lookup methods
    
    // Check if customer info is embedded in service details
    if (serviceDetails?.customerName || serviceDetails?.accUserName) {
      const customerData = {
        name: serviceDetails.customerName || serviceDetails.accUserName || 'Customer',
        email: serviceDetails.customerEmail || serviceDetails.accountEmail || '',
        phone: serviceDetails.customerPhone || serviceDetails.accountPhoneNumber || '',
        note: 'Customer info from service record'
      };
      
      console.log('✅ Customer from service details:', customerData);
      setCustomerInfo(customerData);
      setLoadingCustomer(false);
      return;
    }
    
    // STRATEGY 4: Last resort - check if there's any customer ID in service
    const serviceCustomerId = serviceDetails?.account_CustomerID || 
                             serviceDetails?.customer_ID || 
                             serviceDetails?.customerID;
    
    if (serviceCustomerId) {
      try {
        const customerRes = await apiCall(`customer/customer_select.php?customerID=${serviceCustomerId}`);
        
        if (customerRes && customerRes.success) {
          let customer = null;
          
          if (customerRes.data && Array.isArray(customerRes.data)) {
            customer = customerRes.data[0];
          } else if (customerRes.data && customerRes.data.customers && Array.isArray(customerRes.data.customers)) {
            customer = customerRes.data.customers[0];
          } else if (Array.isArray(customerRes)) {
            customer = customerRes[0];
          } else {
            customer = customerRes.data || customerRes;
          }
          
          if (customer) {
            const customerData = {
              id: customer.accID || customer.customerID || serviceCustomerId,
              name: customer.accUserName || customer.customerName || customer.customer_Name || customer.name || 'Customer',
              email: customer.accountEmail || customer.email || customer.customer_Email || '',
              phone: customer.accountPhoneNumber || customer.accPhoneNumber || customer.phone || customer.customer_Phone || '',
              note: 'Customer from service record'
            };
            
            console.log('✅ Customer from service customer ID:', customerData);
            setCustomerInfo(customerData);
            setLoadingCustomer(false);
            return;
          }
        }
      } catch (error) {
        console.error('❌ Error loading customer by service customer ID:', error);
      }
    }
    
    // If we reach here, we couldn't find any customer info
    console.log('ℹ️ No customer information found for this service');
    setCustomerInfo({
      name: 'Customer information not found',
      email: '',
      phone: '',
      note: 'Service may have been created without customer details or customer record is missing'
    });
    
  } catch (error) {
    console.error('❌ Error in loadCustomerInfo:', error);
    setCustomerInfo({
      name: 'Error loading customer',
      email: '',
      phone: '',
      note: 'Could not retrieve customer information: ' + error.message
    });
  }
  
  setLoadingCustomer(false);
};

  /**
   * Load vehicle information
   */
  const loadVehicleInfo = async (serviceDetails) => {
    console.log('🚗 Loading vehicle info:', serviceDetails);
    
    // Try to get vehicle ID from multiple possible sources
    const vehicleId = serviceDetails?.service_VehiculeID || 
                     serviceDetails?.appointment_VehiculeID || 
                     serviceDetails?.vehicule_ID;
    
    if (vehicleId) {
      try {
        const vehicleRes = await apiCall(`vehicule/vehicule_details.php?vehicule_ID=${vehicleId}`);
        console.log('🚗 Vehicle response:', vehicleRes);
        
        let vehicle = null;
        if (vehicleRes.success && vehicleRes.data) {
          const rawData = vehicleRes.data;
          
          if (rawData.detail && typeof rawData.detail === 'string') {
            vehicle = parseVehicleDetail(rawData.detail);
          } else if (rawData.vehicule && Array.isArray(rawData.vehicule)) {
            const v = rawData.vehicule[0];
            vehicle = {
              plate: v.vehicule_PlateNb,
              brand: v.brand_Name,
              model: v.vehicule_Model,
              year: v.vehicule_FactoryYear,
              color: v.color_Name,
              mileage: v.vehicule_Milleage
            };
          } else if (rawData.vehicule_PlateNb) {
            vehicle = {
              plate: rawData.vehicule_PlateNb,
              brand: rawData.brand_Name,
              model: rawData.vehicule_Model,
              year: rawData.vehicule_FactoryYear,
              color: rawData.color_Name,
              mileage: rawData.vehicule_Milleage
            };
          }
        }
        
        if (vehicle) {
          setVehicleInfo(vehicle);
          return;
        }
      } catch (error) {
        console.error('❌ Error loading vehicle:', error);
      }
    }
    
    // Check if vehicle info is embedded in service details
    if (serviceDetails?.VehiculeDetails) {
      const parsed = parseVehicleDetail(serviceDetails.VehiculeDetails);
      if (Object.keys(parsed).length > 0) {
        setVehicleInfo(parsed);
        return;
      }
    }
    
    console.log('⚠️ No vehicle info found');
    setVehicleInfo(null);
  };

  /**
   * Start editing a service
   */
  const handleStartEdit = () => {
    setEditData({
      service_Title: selectedService.service_Title || '',
      service_Description: selectedService.service_Description || '',
      service_Status: selectedService.service_Status || 1,
      service_TotalFees: selectedService.service_TotalFees || '',
      service_NbHours: selectedService.service_NbHours || '',
      service_Mileage: selectedService.service_Mileage || '',
      service_FinishDate: selectedService.service_FinishDate || null
    });
    setIsEditing(true);
  };

  /**
   * Cancel editing
   */
  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditData({});
  };

  /**
   * Save edited service - FIXED: Remove finish date when status is not completed
   */
  const handleSaveEdit = async () => {
    setSaving(true);
    
    try {
      const updateData = {
        service_ID: selectedService.service_ID,
        service_Title: editData.service_Title,
        service_Description: editData.service_Description,
        service_Status: parseInt(editData.service_Status),
        service_TotalFees: parseFloat(editData.service_TotalFees) || 0,
        service_NbHours: parseFloat(editData.service_NbHours) || 0,
        service_Mileage: editData.service_Mileage
      };
      
      // Handle finish date based on status
      if (parseInt(editData.service_Status) === 3) {
        // If changing to completed, set finish date
        if (selectedService.service_Status !== 3) {
          updateData.service_FinishDate = new Date().toISOString().slice(0, 19).replace('T', ' ');
          console.log('📅 Setting finish date to current:', updateData.service_FinishDate);
        } else {
          // If already completed, keep existing finish date
          updateData.service_FinishDate = editData.service_FinishDate || selectedService.service_FinishDate;
        }
      } else {
        // If changing from completed to another status, remove finish date
        // IMPORTANT: Send empty string to clear the date in database
        updateData.service_FinishDate = '';
        console.log('📅 Removing finish date (status changed from completed)');
      }
      
      console.log('💾 Saving service update:', updateData);
      
      const res = await apiCall('service/service_update.php', {
        method: 'PUT',
        body: JSON.stringify(updateData)
      });
      
      console.log('✅ Service update response:', res);
      
      showNotification?.('Service updated successfully', 'success');
      setIsEditing(false);
      setSelectedService(null);
      onRefresh?.();
      
    } catch (error) {
      console.error('❌ Error saving service:', error);
      showNotification?.(error.message || 'Error updating service', 'error');
    }
    
    setSaving(false);
  };

  /**
   * Delete service
   */
  const handleDeleteService = async () => {
    setDeleting(true);
    
    try {
      console.log('🗑️ Deleting service:', selectedService.service_ID);
      
      const res = await apiCall('service/service_delete.php', {
        method: 'DELETE',
        body: JSON.stringify({
          service_ID: selectedService.service_ID
        })
      });
      
      console.log('✅ Delete response:', res);
      
      showNotification?.('Service deleted successfully', 'success');
      setShowDeleteConfirm(false);
      setSelectedService(null);
      onRefresh?.();
      
    } catch (error) {
      console.error('❌ Error deleting service:', error);
      showNotification?.(error.message || 'Error deleting service', 'error');
    }
    
    setDeleting(false);
  };

  /**
   * Get status badge component
   */
  const getStatusBadge = (status) => {
    const config = {
      1: { label: 'Pending', bg: 'bg-yellow-100', text: 'text-yellow-700', icon: AlertCircle },
      2: { label: 'In Progress', bg: 'bg-blue-100', text: 'text-blue-700', icon: Clock },
      3: { label: 'Completed', bg: 'bg-green-100', text: 'text-green-700', icon: CheckCircle }
    };
    const s = config[status] || config[1];
    const Icon = s.icon;
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-medium ${s.bg} ${s.text} inline-flex items-center gap-1`}>
        <Icon size={12} />
        {s.label}
      </span>
    );
  };

  /**
   * Format date for display
   */
  const formatDate = (dateString) => {
    if (!dateString || dateString === '0000-00-00 00:00:00' || dateString === '0000-00-00' || dateString === '') return 'N/A';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateString;
    }
  };

  /**
   * Get finished date
   */
  const getFinishedDate = (service) => {
    const finishDate = service?.service_FinishDate || 
                      service?.service_FinishedDate || 
                      serviceDetails?.service_FinishDate ||
                      serviceDetails?.service_FinishedDate;
    
    if (finishDate && finishDate !== '0000-00-00 00:00:00' && finishDate !== '0000-00-00' && finishDate !== '') {
      return formatDate(finishDate);
    }
    
    if (service?.service_Status === 3) {
      return 'Completed (date not recorded)';
    }
    
    return 'Not finished';
  };

  /**
   * Calculate parts total
   */
  const getPartsTotal = () => {
    return serviceParts.reduce((total, part) => {
      const qty = parseInt(part.servicePart_Qty || part.part_Qty || part.qty || 1);
      const price = parseFloat(part.servicePartUnitPrice || part.part_UnitPrice || part.unitPrice || part.price || 0);
      return total + (qty * price);
    }, 0);
  };

  // [Keep all your existing JSX from here onward, just update the customer section to show helpful messages]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-yellow-600">Service History</h1>
          <p className="text-sm text-gray-500 mt-1">
            View and manage service records ({filteredServices.length} services)
          </p>
        </div>
        <button 
          onClick={onRefresh}
          className="flex items-center gap-2 px-4 py-2 bg-yellow-100 text-yellow-700 rounded-xl hover:bg-yellow-200 transition-colors"
        >
          <RefreshCw size={18} />
          Refresh
        </button>
      </div>

      {/* Search */}
      <div className="bg-white rounded-2xl p-4 border border-yellow-100 shadow-sm">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input 
            type="text" 
            placeholder="Search services by title or ID..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3 border border-yellow-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400" 
          />
        </div>
      </div>

      {/* Service List */}
      <div className="space-y-4">
        {filteredServices.map((service, i) => (
          <div key={service.service_ID || i} className="bg-white rounded-2xl border border-yellow-100 overflow-hidden shadow-sm">
            {/* Service Header */}
            <div className="p-4 flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <p className="font-semibold text-gray-800">{service.service_Title || 'Service'}</p>
                  {getStatusBadge(service.service_Status)}
                </div>
                <p className="text-sm text-gray-500">
                  Service #{service.service_ID} • {formatDate(service.service_StartDate)}
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  Fees: SAR {service.service_TotalFees || '0.00'} • Hours: {service.service_NbHours || 'N/A'}
                </p>
              </div>
              <button 
                onClick={() => setSelectedService(
                  selectedService?.service_ID === service.service_ID ? null : service
                )}
                className="px-4 py-2 border border-yellow-400 text-yellow-600 rounded-xl hover:bg-yellow-50 font-medium transition-colors"
              >
                {selectedService?.service_ID === service.service_ID ? 'Close' : 'View Details'}
              </button>
            </div>

            {/* Expanded Details */}
            {selectedService?.service_ID === service.service_ID && (
              <div className="border-t border-yellow-100">
                {/* Tabs & Actions */}
                <div className="flex items-center justify-between border-b border-yellow-100 px-4">
                  <div className="flex">
                    <button 
                      onClick={() => setActiveTab('details')}
                      className={`px-6 py-3 font-medium transition-colors ${
                        activeTab === 'details' 
                          ? 'bg-yellow-50 text-yellow-600 border-b-2 border-yellow-400' 
                          : 'text-gray-500 hover:bg-gray-50'
                      }`}
                    >
                      Details
                    </button>
                    <button 
                      onClick={() => setActiveTab('parts')}
                      className={`px-6 py-3 font-medium transition-colors ${
                        activeTab === 'parts' 
                          ? 'bg-yellow-50 text-yellow-600 border-b-2 border-yellow-400' 
                          : 'text-gray-500 hover:bg-gray-50'
                      }`}
                    >
                      Parts ({serviceParts.length})
                    </button>
                  </div>
                  
                  {/* Action Buttons */}
                  {!isEditing && (
                    <div className="flex gap-2 py-2">
                      <button
                        onClick={handleStartEdit}
                        className="flex items-center gap-1 px-3 py-2 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200 transition-colors text-sm font-medium"
                      >
                        <Edit2 size={16} />
                        Edit
                      </button>
                      <button
                        onClick={() => setShowDeleteConfirm(true)}
                        className="flex items-center gap-1 px-3 py-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-colors text-sm font-medium"
                      >
                        <Trash2 size={16} />
                        Delete
                      </button>
                    </div>
                  )}
                </div>

                {/* Tab Content */}
                <div className="p-6">
                  {loading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="w-8 h-8 animate-spin text-yellow-500" />
                      <span className="ml-2 text-gray-500">Loading details...</span>
                    </div>
                  ) : (
                    <>
                      {/* Details Tab */}
                      {activeTab === 'details' && (
                        <div className="space-y-6">
                          {/* Edit Form or Display */}
                          {isEditing ? (
                            /* Edit Form */
                            <div className="space-y-4">
                              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                                <h4 className="font-semibold text-blue-700 mb-4 flex items-center gap-2">
                                  <Edit2 size={18} />
                                  Edit Service
                                </h4>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  {/* Title */}
                                  <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                      Service Title
                                    </label>
                                    <input
                                      type="text"
                                      value={editData.service_Title}
                                      onChange={(e) => setEditData({...editData, service_Title: e.target.value})}
                                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-400 focus:outline-none"
                                    />
                                  </div>
                                  
                                  {/* Status */}
                                  <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                      Status
                                    </label>
                                    <select
                                      value={editData.service_Status}
                                      onChange={(e) => {
                                        const newStatus = parseInt(e.target.value);
                                        setEditData({...editData, service_Status: newStatus});
                                      }}
                                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-400 focus:outline-none"
                                    >
                                      <option value={1}>Pending</option>
                                      <option value={2}>In Progress</option>
                                      <option value={3}>Completed</option>
                                    </select>
                                    {parseInt(editData.service_Status) === 3 && selectedService.service_Status !== 3 && (
                                      <p className="text-xs text-green-600 mt-1">
                                        ✓ Finish date will be set to current date/time
                                      </p>
                                    )}
                                    {parseInt(editData.service_Status) !== 3 && selectedService.service_Status === 3 && (
                                      <p className="text-xs text-yellow-600 mt-1">
                                        ⚠ Finish date will be removed
                                      </p>
                                    )}
                                  </div>
                                  
                                  {/* Total Fees */}
                                  <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                      Total Fees (SAR)
                                    </label>
                                    <input
                                      type="number"
                                      step="0.01"
                                      value={editData.service_TotalFees}
                                      onChange={(e) => setEditData({...editData, service_TotalFees: e.target.value})}
                                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-400 focus:outline-none"
                                    />
                                  </div>
                                  
                                  {/* Hours */}
                                  <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                      Hours
                                    </label>
                                    <input
                                      type="number"
                                      step="0.5"
                                      value={editData.service_NbHours}
                                      onChange={(e) => setEditData({...editData, service_NbHours: e.target.value})}
                                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-400 focus:outline-none"
                                    />
                                  </div>
                                  
                                  {/* Mileage */}
                                  <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                      Mileage (km)
                                    </label>
                                    <input
                                      type="text"
                                      value={editData.service_Mileage}
                                      onChange={(e) => setEditData({...editData, service_Mileage: e.target.value})}
                                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-400 focus:outline-none"
                                    />
                                  </div>
                                  
                                  {/* Description */}
                                  <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                      Description
                                    </label>
                                    <textarea
                                      rows={3}
                                      value={editData.service_Description}
                                      onChange={(e) => setEditData({...editData, service_Description: e.target.value})}
                                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-400 focus:outline-none resize-none"
                                    />
                                  </div>
                                </div>
                                
                                {/* Edit Actions */}
                                <div className="flex gap-3 mt-4 pt-4 border-t border-blue-200">
                                  <button
                                    onClick={handleSaveEdit}
                                    disabled={saving}
                                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 font-medium"
                                  >
                                    {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                                    {saving ? 'Saving...' : 'Save Changes'}
                                  </button>
                                  <button
                                    onClick={handleCancelEdit}
                                    disabled={saving}
                                    className="flex items-center gap-2 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 font-medium"
                                  >
                                    <X size={16} />
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            </div>
                          ) : (
                            /* Display Mode */
                            <>
                              {/* Service Information */}
                              <div>
                                <h4 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
                                  <Clock size={18} className="text-yellow-500" />
                                  Service Information
                                </h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-xl">
                                  <div>
                                    <p className="text-sm text-gray-500">Title</p>
                                    <p className="font-medium">{service.service_Title || 'N/A'}</p>
                                  </div>
                                  <div>
                                    <p className="text-sm text-gray-500">Status</p>
                                    <div className="mt-1">{getStatusBadge(service.service_Status)}</div>
                                  </div>
                                  <div>
                                    <p className="text-sm text-gray-500">Start Date</p>
                                    <p className="font-medium">{formatDate(service.service_StartDate)}</p>
                                  </div>
                                  <div>
                                    <p className="text-sm text-gray-500">Finished Date</p>
                                    <p className="font-medium">{getFinishedDate(service)}</p>
                                  </div>
                                  <div>
                                    <p className="text-sm text-gray-500">Hours</p>
                                    <p className="font-medium">{service.service_NbHours || 'N/A'}</p>
                                  </div>
                                  <div>
                                    <p className="text-sm text-gray-500">Total Fees</p>
                                    <p className="font-medium text-green-600">SAR {service.service_TotalFees || '0.00'}</p>
                                  </div>
                                  <div>
                                    <p className="text-sm text-gray-500">Mileage</p>
                                    <p className="font-medium">{service.service_Mileage || 'N/A'} km</p>
                                  </div>
                                </div>
                              </div>

                              {/* Description */}
                              {service.service_Description && (
                                <div>
                                  <p className="text-sm text-gray-500 mb-2">Description</p>
                                  <p className="text-gray-700 bg-gray-50 p-3 rounded-xl">{service.service_Description}</p>
                                </div>
                              )}

                              {/* Customer & Vehicle Grid */}
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* Customer Information - UPDATED */}
                                

                                {/* Vehicle Information */}
                                <div className="bg-green-50 p-4 rounded-xl">
                                  <h4 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
                                    <Car size={18} className="text-green-500" />
                                    Vehicle Information
                                  </h4>
                                  {vehicleInfo ? (
                                    <div className="space-y-2">
                                      <p className="font-medium text-gray-800">
                                        {vehicleInfo.brand || ''} {vehicleInfo.model || ''}
                                      </p>
                                      <div className="grid grid-cols-2 gap-2 text-sm">
                                        <div>
                                          <span className="text-gray-500">Plate:</span>
                                          <span className="ml-1 font-medium">{vehicleInfo.plate || 'N/A'}</span>
                                        </div>
                                        <div>
                                          <span className="text-gray-500">Year:</span>
                                          <span className="ml-1 font-medium">{vehicleInfo.year || 'N/A'}</span>
                                        </div>
                                        <div>
                                          <span className="text-gray-500">Color:</span>
                                          <span className="ml-1 font-medium">{vehicleInfo.color || 'N/A'}</span>
                                        </div>
                                        <div>
                                          <span className="text-gray-500">Mileage:</span>
                                          <span className="ml-1 font-medium">
                                            {service.service_Mileage || vehicleInfo.mileage || 'N/A'} km
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  ) : (
                                    <p className="text-gray-500">No vehicle data available</p>
                                  )}
                                </div>
                              </div>
                            </>
                          )}
                        </div>
                      )}

                      {/* Parts Tab */}
                      {activeTab === 'parts' && (
                        <div>
                          <h4 className="font-semibold text-gray-700 mb-4 flex items-center gap-2">
                            <Package size={18} className="text-yellow-500" />
                            Parts Used
                          </h4>
                          
                          {serviceParts.length > 0 ? (
                            <div className="border border-gray-200 rounded-xl overflow-hidden">
                              <table className="w-full">
                                <thead className="bg-gray-50">
                                  <tr>
                                    <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Part Name</th>
                                    <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Serial #</th>
                                    <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">Qty</th>
                                    <th className="px-4 py-3 text-right text-sm font-medium text-gray-600">Unit Price</th>
                                    <th className="px-4 py-3 text-right text-sm font-medium text-gray-600">Total</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {serviceParts.map((part, idx) => {
                                    const qty = parseInt(part.servicePart_Qty || part.part_Qty || part.qty || 1);
                                    const price = parseFloat(part.servicePartUnitPrice || part.part_UnitPrice || part.unitPrice || part.price || 0);
                                    const total = qty * price;
                                    
                                    return (
                                      <tr key={idx} className="border-t border-gray-100 hover:bg-gray-50">
                                        <td className="px-4 py-3 font-medium">
                                          {part.part_Name || part.partName || part.name || 'Unknown Part'}
                                        </td>
                                        <td className="px-4 py-3 text-gray-600">
                                          {part.servicePart_SerialNb || part.part_SerialNb || part.serialNb || part.serial || 'N/A'}
                                        </td>
                                        <td className="px-4 py-3 text-center">{qty}</td>
                                        <td className="px-4 py-3 text-right">SAR {price.toFixed(2)}</td>
                                        <td className="px-4 py-3 text-right font-medium">SAR {total.toFixed(2)}</td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                                <tfoot className="bg-yellow-50">
                                  <tr>
                                    <td colSpan="4" className="px-4 py-3 text-right font-semibold">
                                      Parts Total:
                                    </td>
                                    <td className="px-4 py-3 text-right font-bold text-yellow-700">
                                      SAR {getPartsTotal().toFixed(2)}
                                    </td>
                                  </tr>
                                </tfoot>
                              </table>
                            </div>
                          ) : (
                            <div className="text-center py-8 bg-gray-50 rounded-xl">
                              <Package className="mx-auto mb-3 text-gray-300" size={40} />
                              <p className="text-gray-500">No parts recorded for this service</p>
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}

        {/* Empty State */}
        {filteredServices.length === 0 && (
          <div className="text-center py-12 text-gray-500 bg-white rounded-2xl border border-gray-100">
            <History className="mx-auto mb-4 text-gray-300" size={48} />
            <p className="font-medium">No service records found</p>
            <p className="text-sm mt-1">Services will appear here once created</p>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full mx-4 shadow-xl">
            <div className="text-center">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Trash2 className="w-8 h-8 text-red-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Delete Service?</h3>
              <p className="text-gray-600 mb-6">
                Are you sure you want to delete service #{selectedService?.service_ID}? 
                <br />
                <span className="font-medium">"{selectedService?.service_Title}"</span>
                <br />
                <span className="text-red-600 text-sm">This action cannot be undone.</span>
              </p>
              
              <div className="flex gap-3 justify-center">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={deleting}
                  className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteService}
                  disabled={deleting}
                  className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium flex items-center gap-2"
                >
                  {deleting ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                  {deleting ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ServiceHistoryPage;