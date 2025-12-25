import React, { useState, useEffect } from 'react';
import {
  Search, Calendar, Plus, Edit2, Trash2, X, Loader2,
  Users, Car, Clock, CheckCircle, AlertCircle, ChevronRight,
  Phone, Mail, Wrench, RefreshCw
} from 'lucide-react';
    import { serviceApi ,partApi,servicePartApi,appointmentApi} from './api'; // API Base URL
const API_BASE_URL = 'https://nexfixapp.com/api/nexfix_api';

/**
 * Helper function to make API calls
 */
/**
 * Helper function to make API calls with CORS handling
 */
const apiCall = async (endpoint, options = {}) => {
  try {
    const url = `${API_BASE_URL}/${endpoint}`;
    console.log('🔗 API Call:', url, options.method || 'GET');

    // Add CORS mode and credentials if needed
    const fetchOptions = {
      mode: 'cors', // Try 'cors' mode
      credentials: 'omit', // Try 'omit' first, then 'include' if needed
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    };

    // For GET requests without body, remove Content-Type header
    if ((!options.method || options.method === 'GET') && !options.body) {
      delete fetchOptions.headers['Content-Type'];
    }

    const response = await fetch(url, fetchOptions);
    
    // Check if response is OK
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    console.log('📥 API Response:', data);
    return data;
  } catch (error) {
    console.error('❌ API Error:', error);
    
    // If it's a CORS error, try alternative approaches
    if (error.message.includes('CORS') || error.message.includes('Failed to fetch')) {
      console.log('⚠️ CORS error detected, trying fallback...');
      
      // You could try a different approach here
      // For now, re-throw the error
    }
    
    throw error;
  }
};

// ============================================
// APPOINTMENTS PAGE COMPONENT
// ============================================
const AppointmentsPage = ({ mechanicId, showNotification }) => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [editingAppointment, setEditingAppointment] = useState(null);

  // Load appointments on mount
  useEffect(() => {
    if (mechanicId) {
      loadAppointments();
    }
  }, [mechanicId]);

  /**
   * Load appointments for this mechanic
   * API: GET /appointment/appointment_select.php
   * Response structure: { success, data: { appointments: [...], pagination: {...} } }
   */
  const loadAppointments = async () => {
    setLoading(true);
    try {
      // Load appointments, customers, and vehicles in parallel
      const [appointmentsRes, customersRes, vehiclesRes] = await Promise.all([
        apiCall('appointment/appointment_select.php'),
        apiCall('customer/customer_select.php'),
        apiCall('vehicule/vehicule_details.php')
      ]);

      console.log('📅 Appointments Response:', appointmentsRes);
      console.log('👥 Customers Response:', customersRes);
      console.log('🚗 Vehicles Response:', vehiclesRes);

      // Parse appointments - structure: { data: { appointments: [...] } }
      let appointmentsList = [];
      if (appointmentsRes.success && appointmentsRes.data?.appointments) {
        appointmentsList = appointmentsRes.data.appointments;
      }
      console.log('📅 Parsed appointments:', appointmentsList.length);

      // Parse customers - structure: { data: { customers: [...] } }
      let customersList = [];
      if (customersRes.success && customersRes.data?.customers) {
        customersList = customersRes.data.customers;
      }
      console.log('👥 Parsed customers:', customersList.length);

      // Build customers map using customerID
      const customersMap = {};
      customersList.forEach(c => {
        const id = c.customerID;
        if (id) {
          customersMap[id] = c;
        }
      });
      console.log('👥 Customers Map keys:', Object.keys(customersMap));

      // Parse vehicles - structure: { data: { vehicule: [{id, detail}...] } }
      // The detail field is a formatted string: "Plate: ABC-123 Brand: Toyota Model: Camry..."
      let vehiclesList = [];
      if (vehiclesRes.success && vehiclesRes.data) {
        if (vehiclesRes.data.vehicule) {
          vehiclesList = vehiclesRes.data.vehicule;
        } else if (vehiclesRes.data.vehicules) {
          vehiclesList = vehiclesRes.data.vehicules;
        } else if (vehiclesRes.data.vehicles) {
          vehiclesList = vehiclesRes.data.vehicles;
        }
      }
      console.log('🚗 Raw vehicles list:', vehiclesList);

      // Build vehicles map - parse the detail string to extract info
      const vehiclesMap = {};
      vehiclesList.forEach(v => {
        const id = v.id || v.vehicule_ID;
        if (id && v.detail) {
          // Parse the detail string: "Plate: ABC-123 Brand: Toyota Model: Camry SE Year: 2020 Color: Black..."
          const parseDetail = (detail) => {
            const result = {};
            // Extract Plate
            const plateMatch = detail.match(/Plate:\s*([^\s]+)/);
            if (plateMatch) result.vehicule_PlateNb = plateMatch[1];
            // Extract Brand
            const brandMatch = detail.match(/Brand:\s*([^\s]+)/);
            if (brandMatch) result.brand_Name = brandMatch[1];
            // Extract Model (can have spaces, so match until "Year:")
            const modelMatch = detail.match(/Model:\s*(.+?)\s*Year:/);
            if (modelMatch) result.vehicule_Model = modelMatch[1].trim();
            // Extract Year
            const yearMatch = detail.match(/Year:\s*(\d+)/);
            if (yearMatch) result.vehicule_FactoryYear = yearMatch[1];
            // Extract Color
            const colorMatch = detail.match(/Color:\s*([^\s]+)/);
            if (colorMatch) result.color_Name = colorMatch[1];
            return result;
          };
          
          vehiclesMap[id] = {
            vehicule_ID: id,
            ...parseDetail(v.detail),
            detail: v.detail
          };
        }
      });
      console.log('🚗 Vehicles Map:', vehiclesMap);
      console.log('🚗 Vehicles Map keys:', Object.keys(vehiclesMap));

      // Filter by mechanic ID and enrich with customer/vehicle data
      const mechanicIdNum = parseInt(mechanicId);
      console.log('🔧 Filtering for mechanic ID:', mechanicIdNum);

     // In loadAppointments function, update the filtering:
const enrichedAppointments = appointmentsList
  .filter(apt => {
    const mechanicID = apt.account_MechanicID || apt.mechanicID;
    return parseInt(mechanicID) === mechanicIdNum;
  })
  .map(apt => {
    // ... rest of the mapping
  
          const customerId = apt.account_CustomerID;
          const vehicleId = apt.appointment_VehiculeID;
          
          const customer = customersMap[customerId] || null;
          const vehicle = vehiclesMap[vehicleId] || null;

          console.log(`📅 Appointment ${apt.appointment_ID}: customerID=${customerId}, vehicleID=${vehicleId}`);
          console.log(`   Customer found:`, customer ? customer.customerName : 'NOT FOUND');
          console.log(`   Vehicle found:`, vehicle ? vehicle.vehicule_Model : 'NOT FOUND');
          
          return {
            ...apt,
            customer: customer,
            vehicle: vehicle
          };
        });

      console.log('📅 Final enriched appointments:', enrichedAppointments.length);
      setAppointments(enrichedAppointments);

    } catch (error) {
      console.error('❌ Error loading appointments:', error);
      showNotification('Error loading appointments', 'error');
      setAppointments([]);
    }
    setLoading(false);
  };

  // Filter appointments
 // Filter appointments - IMPROVED VERSION
const filteredAppointments = appointments.filter(a => {
  const customer = a.customer || {};
  const vehicle = a.vehicle || {};
  
  // Get customer name from all possible fields
  const customerName = (
    customer.customerName || 
    customer.accUserName || 
    customer.accountName || 
    a.customerName || 
    a.accUserName || 
    ''
  ).toLowerCase();
  
  // Get vehicle plate number from all possible fields
  const vehiclePlate = (
    vehicle.vehicule_PlateNb || 
    vehicle.vehicule_PlateNumber || 
    a.vehicule_PlateNb || 
    a.vehicule_PlateNumber || 
    ''
  ).toLowerCase();
  
  // Get vehicle model for additional search
  const vehicleModel = (
    vehicle.vehicule_Model || 
    vehicle.model || 
    a.vehicule_Model || 
    ''
  ).toLowerCase();
  
  // Get vehicle brand for additional search
  const vehicleBrand = (
    vehicle.brand_Name || 
    vehicle.vehicule_Brand || 
    vehicle.brand || 
    a.brand_Name || 
    a.vehicule_Brand || 
    ''
  ).toLowerCase();
  
  // Get customer phone for additional search
  const customerPhone = (
    customer.customerPhone || 
    customer.accountPhoneNumber || 
    customer.phone || 
    a.customerPhone || 
    a.accountPhoneNumber || 
    ''
  ).toLowerCase();
  
  // Get service title for additional search
  const serviceTitle = (
    a.appointment_Title || 
    a.appointment_Type || 
    ''
  ).toLowerCase();
  
  const searchLower = searchTerm.toLowerCase();
  
  // Search across multiple fields
  const matchesSearch = 
    customerName.includes(searchLower) ||
    vehiclePlate.includes(searchLower) ||
    vehicleModel.includes(searchLower) ||
    vehicleBrand.includes(searchLower) ||
    customerPhone.includes(searchLower) ||
    serviceTitle.includes(searchLower);
  
  const matchesDate = !dateFilter || a.appointment_Date === dateFilter;
  
  return matchesSearch && matchesDate;
});

  const handleEdit = (appointment) => {
    setEditingAppointment(appointment);
    setShowAddModal(true);
  };

  /**
   * Delete appointment
   * API: DELETE /appointment/appointment_delete.php
   */
  const handleDelete = async (appointmentId) => {
    if (!window.confirm('Are you sure you want to delete this appointment?')) return;
    
    try {
      const response = await apiCall('appointment/appointment_delete.php', {
        method: 'DELETE',
        body: JSON.stringify({ appointment_ID: appointmentId })
      });

      if (response.success || response.status === 'success') {
        showNotification('Appointment deleted successfully');
        loadAppointments();
      } else {
        throw new Error(response.message || 'Failed to delete appointment');
      }
    } catch (error) {
      showNotification(error.message || 'Error deleting appointment', 'error');
    }
  };

  const handleStartService = (appointment) => {
    setSelectedAppointment(appointment);
    setShowServiceModal(true);
  };

  const getStatusBadge = (status) => {
    const config = {
      0: { label: 'Pending', bg: 'bg-gray-100', text: 'text-gray-700' },
      1: { label: 'Scheduled', bg: 'bg-blue-100', text: 'text-blue-700' },
      2: { label: 'In Progress', bg: 'bg-yellow-100', text: 'text-yellow-700' },
      3: { label: 'Completed', bg: 'bg-green-100', text: 'text-green-700' }
    };
    const s = config[status] || config[0];
    return <span className={`px-3 py-1 rounded-full text-xs font-medium ${s.bg} ${s.text}`}>{s.label}</span>;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-yellow-600">My Appointments</h1>
          <p className="text-sm text-gray-500 mt-1">Manage your scheduled appointments</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={loadAppointments}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-3 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200"
          >
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={() => { setEditingAppointment(null); setShowAddModal(true); }}
            className="flex items-center gap-2 px-6 py-3 bg-yellow-400 text-gray-900 rounded-xl font-medium hover:bg-yellow-500 shadow-md"
          >
            <Plus size={20} />
            Add Appointment
          </button>
        </div>
      </div>

      {/* Filters */}
     {/* Filters */}
<div className="bg-white rounded-2xl p-4 border border-yellow-100 shadow-sm flex flex-col sm:flex-row gap-4">
  <div className="relative flex-1">
    <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
    <input
      type="text"
      placeholder="Search by customer name, phone, vehicle plate, brand, model, or service..."
      value={searchTerm}
      onChange={(e) => setSearchTerm(e.target.value)}
      className="w-full pl-12 pr-4 py-3 border border-yellow-200 rounded-xl focus:ring-2 focus:ring-yellow-400"
    />
    {/* Optional: Add clear search button */}
    {searchTerm && (
      <button
        onClick={() => setSearchTerm('')}
        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
      >
        <X size={18} />
      </button>
    )}
  </div>
  <div className="flex items-center gap-2">
    <Calendar size={18} className="text-gray-500" />
    <input
      type="date"
      value={dateFilter}
      onChange={(e) => setDateFilter(e.target.value)}
      className="px-4 py-3 border border-yellow-200 rounded-xl focus:ring-2 focus:ring-yellow-400"
    />
    {dateFilter && (
      <button
        onClick={() => setDateFilter('')}
        className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg"
      >
        <X size={18} />
      </button>
    )}
  </div>
</div>

      {/* Appointments Table */}
      <div className="bg-white rounded-2xl border border-yellow-100 overflow-hidden shadow-sm">
        {loading ? (
          <div className="text-center py-12">
            <Loader2 className="animate-spin mx-auto text-yellow-500 mb-4" size={48} />
            <p className="text-gray-500">Loading appointments...</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-yellow-50 border-b border-yellow-100">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Customer</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Vehicle</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Service</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Date</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Time</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Status</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredAppointments.map((apt, i) => {
                  const customer = apt.customer || {};
                  const vehicle = apt.vehicle || {};
                  
                  return (
                    <tr key={apt.appointment_ID || i} className="border-b border-yellow-50 hover:bg-yellow-50/30">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center">
                            <Users size={18} className="text-yellow-600" />
                          </div>
                          <div>
                            <p className="font-medium text-gray-800">
                              {customer.customerName || customer.accUserName || apt.customerName || 'N/A'}
                            </p>
                            <p className="text-sm text-gray-500">
                              {customer.customerPhone || customer.accountPhoneNumber || ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div>
                          <p className="font-medium text-gray-800">
                            {vehicle.brand_Name || vehicle.vehicule_Brand || ''} {vehicle.vehicule_Model || ''}
                          </p>
                          <p className="text-sm text-gray-500">
                            {vehicle.vehicule_PlateNb || vehicle.vehicule_PlateNumber || 'No plate'}
                          </p>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {apt.appointment_Title || apt.appointment_Type || 'General Service'}
                      </td>
                      <td className="px-6 py-4 text-gray-600">{apt.appointment_Date || 'N/A'}</td>
                      <td className="px-6 py-4 text-gray-600">
                        {apt.appointment_Time ? apt.appointment_Time.split(' ')[1]?.substring(0, 5) || apt.appointment_Time : 'N/A'}
                      </td>
                      <td className="px-6 py-4">{getStatusBadge(apt.appointment_Status)}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          {apt.appointment_Status !== 3 && (
                            <button
                              onClick={() => handleStartService(apt)}
                              className="px-3 py-1.5 bg-yellow-400 text-gray-900 rounded-lg text-sm font-medium hover:bg-yellow-500 flex items-center gap-1"
                            >
                              <Wrench size={14} />
                              Start
                            </button>
                          )}
                          <button
                            onClick={() => handleEdit(apt)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                            title="Edit"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            onClick={() => handleDelete(apt.appointment_ID)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                            title="Delete"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filteredAppointments.length === 0 && (
              <div className="text-center py-12 text-gray-500">
                <Calendar className="mx-auto mb-4 text-gray-300" size={48} />
                <p className="text-lg font-medium">No appointments found</p>
                <p className="text-sm mt-1">
                  {searchTerm || dateFilter ? 'Try adjusting your filters' : 'Create your first appointment'}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Add/Edit Appointment Modal */}
      {showAddModal && (
        <AddAppointmentModal
          mechanicId={mechanicId}
          editingAppointment={editingAppointment}
          onClose={() => { setShowAddModal(false); setEditingAppointment(null); }}
          onSuccess={() => {
            showNotification(editingAppointment ? 'Appointment updated' : 'Appointment added');
            setShowAddModal(false);
            setEditingAppointment(null);
            loadAppointments();
          }}
          showNotification={showNotification}
        />
      )}

      {/* Start Service Modal */}
      {/* Start Service Modal */}
{showServiceModal && selectedAppointment && (
  <StartServiceModal
    appointment={selectedAppointment}
    mechanicId={mechanicId}
    onClose={() => { setShowServiceModal(false); setSelectedAppointment(null); }}
    onSuccess={() => {
      showNotification('Service started successfully');
      setShowServiceModal(false);
      setSelectedAppointment(null);
      loadAppointments();
    }}
    showNotification={showNotification}
  />
)}
    </div>
  );
};
// ============================================
// ADD APPOINTMENT MODAL COMPONENT
// ============================================
const AddAppointmentModal = ({ mechanicId, editingAppointment, onClose, onSuccess, showNotification }) => {
  const [activeTab, setActiveTab] = useState('customer');
  const [loading, setLoading] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [searchCustomer, setSearchCustomer] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const [customerVehicles, setCustomerVehicles] = useState([]);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [showNewVehicle, setShowNewVehicle] = useState(false);
  const [showEditVehicle, setShowEditVehicle] = useState(false);

  // Lookups
  const [brands, setBrands] = useState([]);
  const [colors, setColors] = useState([]);
  const [fuelTypes, setFuelTypes] = useState([]);

  // Service Categories
  const [serviceCategories, setServiceCategories] = useState([]);

  // Form Data
  const [customerData, setCustomerData] = useState({
    accUserName: '',
    accountEmail: '',
    accPassword: '',
    accountPhoneNumber: '',
    Role: 3
  });

  const [appointmentData, setAppointmentData] = useState({
    appointment_Date: '',
    appointment_Time: '',
    appointment_Status: 1,
    appointment_Title: '',
    appointment_Description: '',
    serviceCategory_ID: ''
  });

  const [vehicleData, setVehicleData] = useState({
    vehicule_BrandID: '',
    vehicule_Model: '',
    vehicule_FactoryYear: '',
    vehicule_PlateNb: '',
    vehicule_Notes: '',
    vehicule_Milleage: '',
    vehicule_FuelTypeID: '',
    vehicule_ColorID: ''
  });

  useEffect(() => {
    loadLookupData();
    loadCustomers();
    loadServiceCategories();

    if (editingAppointment) {
      console.log('📝 Editing appointment:', editingAppointment);
      
      setAppointmentData({
        appointment_Date: editingAppointment.appointment_Date || '',
        appointment_Time: editingAppointment.appointment_Time?.split(' ')[1]?.substring(0, 5) || '',
        appointment_Status: editingAppointment.appointment_Status || 1,
        appointment_Title: editingAppointment.appointment_Title || editingAppointment.appointment_Type || '',
        appointment_Description: editingAppointment.appointment_Description || '',
        serviceCategory_ID: ''
      });
      
      // Set customer from editing appointment
      if (editingAppointment.customer) {
        console.log('👤 Setting customer from appointment:', editingAppointment.customer);
        setSelectedCustomer(editingAppointment.customer);
        setSearchCustomer(editingAppointment.customer.customerName || editingAppointment.customer.accUserName || '');
        
        // Load this customer's ACTUAL vehicles (not the one in the appointment which might be wrong)
        const customerId = editingAppointment.customer.customerID || editingAppointment.customer.accID;
        if (customerId) {
          loadCustomerVehiclesForEdit(customerId, editingAppointment.appointment_VehiculeID);
        }
      }
    }
  }, [editingAppointment]);

  // Load service categories from database
// At the top of your AppointmentsPage.jsx, import the serviceApi
// If your APIs are in a separate file, import them:
 // Update with correct path

// Then update loadServiceCategories to use the serviceApi
const loadServiceCategories = async () => {
  try {
    console.log('🔧 Loading service categories from serviceApi...');
    
    // Use the serviceApi from your centralized API
    const response = await serviceApi.getServiceCategories();
    console.log('🔧 Service categories API response:', response);
    
    let categoriesList = [];
    
    // Parse categories data - handle different response structures
    if (response.success) {
      if (response.data?.categories && Array.isArray(response.data.categories)) {
        categoriesList = response.data.categories;
      } else if (response.data && Array.isArray(response.data)) {
        categoriesList = response.data;
      } else if (response.categories && Array.isArray(response.categories)) {
        categoriesList = response.categories;
      } else if (Array.isArray(response)) {
        categoriesList = response;
      }
    } else if (Array.isArray(response)) {
      categoriesList = response;
    }
    
    console.log('🔧 Service categories loaded:', categoriesList);
    setServiceCategories(categoriesList);
    
    // Your existing matching logic here...
 
      
      // If editing, try to find matching category based on appointment title
      if (editingAppointment && editingAppointment.appointment_Title && categoriesList.length > 0) {
        const appointmentTitle = editingAppointment.appointment_Title.toLowerCase();
        console.log('🔍 Searching for service category matching:', appointmentTitle);
        
        // Try exact match first
        let matchedCategory = categoriesList.find(cat => 
          cat.serviceCategory_Name?.toLowerCase() === appointmentTitle
        );
        
        // If no exact match, try partial match
        if (!matchedCategory) {
          matchedCategory = categoriesList.find(cat => 
            cat.serviceCategory_Name?.toLowerCase().includes(appointmentTitle) ||
            appointmentTitle.includes(cat.serviceCategory_Name?.toLowerCase())
          );
        }
        
        if (matchedCategory) {
          console.log('✅ Found matching category:', matchedCategory);
          setAppointmentData(prev => ({
            ...prev,
            serviceCategory_ID: matchedCategory.serviceCategory_ID?.toString() || '',
            appointment_Title: matchedCategory.serviceCategory_Name
          }));
        } else {
          console.log('⚠️ No matching category found for:', appointmentTitle);
          // If no match, set as custom service
          setAppointmentData(prev => ({
            ...prev,
            serviceCategory_ID: 'other'
          }));
        }
      }
      
     
  } catch (error) {
    console.error('❌ Error loading service categories:', error);
    // Fallback categories
    setServiceCategories([
      { serviceCategory_ID: 1, serviceCategory_Name: 'Oil Change' },
      { serviceCategory_ID: 2, serviceCategory_Name: 'Brake Service' },
      { serviceCategory_ID: 3, serviceCategory_Name: 'Tire Rotation' },
      { serviceCategory_ID: 4, serviceCategory_Name: 'Engine Diagnostic' },
      { serviceCategory_ID: 5, serviceCategory_Name: 'General Maintenance' }
    ]);
  }

  };

  /**
   * Load vehicles for customer when editing - load customer's actual vehicles
   */
  const loadCustomerVehiclesForEdit = async (customerId, currentVehicleId) => {
    try {
      const response = await apiCall(`vehicule/vehicule_details.php?customer_id=${customerId}`);
      console.log('🚗 Loading ACTUAL vehicles for customer:', customerId);
      console.log('🚗 API Response:', response);
      
      let vehiclesList = [];
      
      // Helper function to parse detail string (for general API response)
      const parseDetail = (detail) => {
        if (!detail) return {};
        const result = {};
        const plateMatch = detail.match(/Plate:\s*([^\s]+)/);
        if (plateMatch) result.vehicule_PlateNb = plateMatch[1];
        const brandMatch = detail.match(/Brand:\s*([^\s]+)/);
        if (brandMatch) result.brand_Name = brandMatch[1];
        const modelMatch = detail.match(/Model:\s*(.+?)\s*Year:/);
        if (modelMatch) result.vehicule_Model = modelMatch[1].trim();
        const yearMatch = detail.match(/Year:\s*(\d+)/);
        if (yearMatch) result.vehicule_FactoryYear = yearMatch[1];
        return result;
      };
      
      if (response.success && response.data) {
        const vehiculeData = response.data.vehicule || response.data.vehicles || response.data;
        console.log('🚗 Vehicule data:', vehiculeData);
        
        if (Array.isArray(vehiculeData)) {
          vehiclesList = vehiculeData.map(v => {
            // Check if this is the direct format (with vehicule_PlateNb, etc.) 
            // or the detail string format (with id and detail)
            if (v.vehicule_PlateNb || v.vehicule_Model || v.vehicule_BrandID) {
              // Direct format - use fields directly
              console.log('🚗 Using direct vehicle format:', v);
              return {
                vehicule_ID: v.vehicule_ID || v.id,
                vehicule_PlateNb: v.vehicule_PlateNb || '',
                vehicule_Model: v.vehicule_Model || '',
                vehicule_FactoryYear: v.vehicule_FactoryYear || '',
                vehicule_BrandID: v.vehicule_BrandID,
                vehicule_ColorID: v.vehicule_ColorID,
                brand_Name: v.brand_Name || '', // May need to look up from brands
                color_Name: v.color_Name || '',
                vehicule_Milleage: v.vehicule_Milleage || v.vehicule_Mileage || 0
              };
            } else if (v.detail) {
              // Detail string format - parse it
              console.log('🚗 Using detail string format:', v);
              return {
                vehicule_ID: v.id || v.vehicule_ID,
                ...parseDetail(v.detail),
                detail: v.detail
              };
            } else {
              // Unknown format, try to use whatever we have
              return {
                vehicule_ID: v.id || v.vehicule_ID,
                ...v
              };
            }
          }).filter(v => v.vehicule_ID);
        } else if (vehiculeData && typeof vehiculeData === 'object') {
          // Single vehicle object
          const v = vehiculeData;
          if (v.vehicule_PlateNb || v.vehicule_Model) {
            vehiclesList = [{
              vehicule_ID: v.vehicule_ID || v.id,
              vehicule_PlateNb: v.vehicule_PlateNb || '',
              vehicule_Model: v.vehicule_Model || '',
              vehicule_FactoryYear: v.vehicule_FactoryYear || '',
              brand_Name: v.brand_Name || ''
            }];
          } else if (v.detail) {
            vehiclesList = [{
              vehicule_ID: v.id || v.vehicule_ID,
              ...parseDetail(v.detail),
              detail: v.detail
            }];
          }
        }
      }
      
      console.log('🚗 Customer actual vehicles (final):', vehiclesList);
      setCustomerVehicles(vehiclesList);
      
      // Pre-select the current vehicle if it exists in the list
      if (currentVehicleId && vehiclesList.length > 0) {
        const matchingVehicle = vehiclesList.find(v => v.vehicule_ID == currentVehicleId);
        if (matchingVehicle) {
          console.log('🚗 Pre-selecting matching vehicle:', matchingVehicle);
          setSelectedVehicle(matchingVehicle);
        } else {
          console.log('⚠️ Current vehicle ID', currentVehicleId, 'not found in customer vehicles');
          // Select the first vehicle as default
          if (vehiclesList.length > 0) {
            setSelectedVehicle(vehiclesList[0]);
          }
        }
      } else if (vehiclesList.length > 0) {
        setSelectedVehicle(vehiclesList[0]);
      }
      
    } catch (error) {
      console.error('Error loading vehicles:', error);
      setCustomerVehicles([]);
    }
  };

  /**
   * Load vehicles for customer and merge with pre-selected vehicle
   */
  const loadCustomerVehiclesWithPreselect = async (customerId, preselectedVehicle) => {
    try {
      const response = await apiCall(`vehicule/vehicule_details.php?customer_id=${customerId}`);
      console.log('🚗 Loading vehicles for customer:', customerId, response);
      
      let vehiclesList = [];
      
      // Helper function to parse detail string
      const parseDetail = (detail) => {
        if (!detail) return {};
        const result = {};
        const plateMatch = detail.match(/Plate:\s*([^\s]+)/);
        if (plateMatch) result.vehicule_PlateNb = plateMatch[1];
        const brandMatch = detail.match(/Brand:\s*([^\s]+)/);
        if (brandMatch) result.brand_Name = brandMatch[1];
        const modelMatch = detail.match(/Model:\s*(.+?)\s*Year:/);
        if (modelMatch) result.vehicule_Model = modelMatch[1].trim();
        const yearMatch = detail.match(/Year:\s*(\d+)/);
        if (yearMatch) result.vehicule_FactoryYear = yearMatch[1];
        return result;
      };
      
      if (response.success && response.data) {
        const vehiculeData = response.data.vehicule || response.data.vehicles || response.data;
        
        if (Array.isArray(vehiculeData)) {
          vehiclesList = vehiculeData.map(v => ({
            vehicule_ID: v.id || v.vehicule_ID,
            ...parseDetail(v.detail),
            detail: v.detail
          })).filter(v => v.vehicule_ID);
        } else if (vehiculeData && typeof vehiculeData === 'object' && (vehiculeData.id || vehiculeData.detail)) {
          vehiclesList = [{
            vehicule_ID: vehiculeData.id || vehiculeData.vehicule_ID,
            ...parseDetail(vehiculeData.detail),
            detail: vehiculeData.detail
          }];
        }
      }
      
      console.log('🚗 Parsed vehicles from API:', vehiclesList);
      
      // If we have a preselected vehicle and it's not in the list, add it
      if (preselectedVehicle && preselectedVehicle.vehicule_ID) {
        const existsInList = vehiclesList.some(v => v.vehicule_ID == preselectedVehicle.vehicule_ID);
        if (!existsInList) {
          vehiclesList.unshift(preselectedVehicle);
        }
      }
      
      // If list is still empty but we have preselected vehicle, use it
      if (vehiclesList.length === 0 && preselectedVehicle) {
        vehiclesList = [preselectedVehicle];
      }
      
      console.log('🚗 Final vehicles list:', vehiclesList);
      setCustomerVehicles(vehiclesList);
      
    } catch (error) {
      console.error('Error loading vehicles:', error);
      // If API fails, still show the preselected vehicle
      if (preselectedVehicle) {
        setCustomerVehicles([preselectedVehicle]);
      }
    }
  };

  /**
   * Load a specific customer by ID (for editing)
   */
  const loadCustomerById = async (customerId, vehicleId) => {
    try {
      const response = await apiCall(`customer/customer_select.php?customerID=${customerId}`);
      console.log('👤 Customer by ID:', response);
      
      let customer = null;
      if (response.success && response.data?.customers?.[0]) {
        customer = response.data.customers[0];
      } else if (response.success && response.data) {
        customer = response.data;
      }
      
      if (customer) {
        setSelectedCustomer(customer);
        setSearchCustomer(customer.customerName || customer.accUserName || '');
      }
    } catch (error) {
      console.error('Error loading customer:', error);
    }
  };

  // Load customer vehicles when customer is selected (for new appointments)
  useEffect(() => {
    // Only auto-load vehicles for NEW appointments, not when editing
    // (editing is handled by loadCustomerVehiclesForEdit)
    if (selectedCustomer && !editingAppointment) {
      loadCustomerVehicles(selectedCustomer.customerID || selectedCustomer.accID);
    }
  }, [selectedCustomer, editingAppointment]);

  /**
   * Load lookup data for vehicle dropdowns
   */
  const loadLookupData = async () => {
    try {
      const [brandsRes, colorsRes, fuelsRes] = await Promise.all([
        apiCall('vehicule/vehicule_brand_select.php'),
        apiCall('vehicule/vehicule_color_select.php'),
        apiCall('vehicule/vehicule_fueltype_select.php')
      ]);

      console.log('🚗 Lookups:', { brandsRes, colorsRes, fuelsRes });

      // Parse lookup data
      const parseLookup = (res, key) => {
        if (!res) return [];
        if (res.data && res.data[key]) return res.data[key];
        if (res.data && Array.isArray(res.data)) return res.data;
        if (Array.isArray(res)) return res;
        if (res[key]) return res[key];
        return [];
      };

      setBrands(parseLookup(brandsRes, 'brands'));
      setColors(parseLookup(colorsRes, 'colors'));
      setFuelTypes(parseLookup(fuelsRes, 'fuelTypes'));
    } catch (error) {
      console.error('Error loading lookups:', error);
    }
  };

  /**
   * Load all customers
   * API: GET /customer/customer_select.php
   * Response: { success: true, data: { customers: [...] } }
   */
/**
 * Load customers for this mechanic
 * This should load only customers who have appointments with this mechanic
 */
/**
 * Load customers for this mechanic
 * This should load only customers who have appointments with this mechanic
 */
const loadCustomers = async () => {
  try {
    console.log('🔧 Loading customers for mechanic ID:', mechanicId);
    
    // First, get appointments for this mechanic to find customer IDs
    const appointmentsResponse = await apiCall('appointment/appointment_select.php');
    
    console.log('📅 Mechanic appointments response:', appointmentsResponse);
    
    let customerIds = [];
    let appointmentsList = [];
    
    // Extract appointments data
    if (appointmentsResponse.success && appointmentsResponse.data?.appointments) {
      appointmentsList = appointmentsResponse.data.appointments;
    } else if (Array.isArray(appointmentsResponse)) {
      appointmentsList = appointmentsResponse;
    } else if (appointmentsResponse.data && Array.isArray(appointmentsResponse.data)) {
      appointmentsList = appointmentsResponse.data;
    }
    
    console.log('📅 Parsed appointments list:', appointmentsList);
    
    // Extract unique customer IDs from mechanic's appointments
    customerIds = [...new Set(appointmentsList
      .filter(apt => {
        const mechanicID = apt.account_MechanicID || apt.mechanicID || apt.MechanicID;
        const isMatch = parseInt(mechanicID) === parseInt(mechanicId);
        return isMatch;
      })
      .map(apt => {
        const customerId = apt.account_CustomerID || apt.customerID || apt.CustomerID;
        console.log(`📝 Appointment ${apt.appointment_ID}: mechanicID=${apt.account_MechanicID}, customerID=${customerId}`);
        return customerId;
      })
      .filter(id => id && id !== 'undefined')
    )].map(id => id.toString());
    
    console.log('👥 Unique Customer IDs for mechanic:', customerIds);
    
    if (customerIds.length === 0) {
      console.log('⚠️ No customers found for this mechanic');
      setCustomers([]);
      return;
    }
    
    // Now load all customers
    const customersResponse = await apiCall('customer/customer_select.php');
    console.log('👥 All customers response structure:', {
      success: customersResponse.success,
      hasData: !!customersResponse.data,
      dataKeys: customersResponse.data ? Object.keys(customersResponse.data) : 'no data',
      isArray: Array.isArray(customersResponse),
      response: customersResponse
    });
    
    let allCustomers = [];
    
    // Parse all customers - handle different response structures
    if (customersResponse.success && customersResponse.data) {
      // Try different possible structures
      if (customersResponse.data.customers && Array.isArray(customersResponse.data.customers)) {
        allCustomers = customersResponse.data.customers;
      } else if (Array.isArray(customersResponse.data)) {
        allCustomers = customersResponse.data;
      } else if (customersResponse.customers) {
        allCustomers = customersResponse.customers;
      }
    } else if (Array.isArray(customersResponse)) {
      allCustomers = customersResponse;
    }
    
    console.log('👥 All customers parsed:', allCustomers.length);
    console.log('👥 Sample customer structure:', allCustomers[0]);
    console.log('👥 Customer IDs in list:', allCustomers.map(c => ({
      id: c.customerID || c.accID || c.id,
      name: c.customerName || c.accUserName
    })));
    
    // Filter to only customers who have appointments with this mechanic
    const mechanicCustomers = allCustomers.filter(customer => {
      const customerId = (customer.customerID || customer.accID || customer.id)?.toString();
      const isMatch = customerIds.includes(customerId);
      
      if (isMatch) {
        console.log(`✅ Match found: ${customerId} - ${customer.customerName || customer.accUserName}`);
      }
      
      return isMatch;
    });
    
    console.log('👥 Filtered mechanic customers:', mechanicCustomers.length, mechanicCustomers);
    
    // If no matches, maybe the ID fields are different
    if (mechanicCustomers.length === 0 && allCustomers.length > 0) {
      console.log('🔍 Trying alternative ID matching...');
      
      // Try matching by email or name from appointments
      // First, get customer emails/names from appointments
      const appointmentCustomerData = appointmentsList
        .filter(apt => parseInt(apt.account_MechanicID) === parseInt(mechanicId))
        .map(apt => ({
          email: apt.customerEmail,
          name: apt.customerName,
          id: apt.account_CustomerID
        }));
      
      console.log('🔍 Appointment customer data:', appointmentCustomerData);
      
      // Try matching by email
      mechanicCustomers = allCustomers.filter(customer => {
        const customerEmail = customer.customerEmail || customer.accountEmail || customer.email;
        return appointmentCustomerData.some(app => 
          app.email && customerEmail && 
          app.email.toLowerCase() === customerEmail.toLowerCase()
        );
      });
      
      console.log('👥 Mechanic customers (by email):', mechanicCustomers.length);
    }
    
    setCustomers(mechanicCustomers);
    
  } catch (error) {
    console.error('Error loading customers:', error);
    showNotification('Error loading customers', 'error');
    setCustomers([]);
  }
};




 const handleServiceCategoryChange = (e) => {
    const selectedId = e.target.value;
    console.log('🔧 Service category selected:', selectedId);
    
    if (selectedId === 'other') {
      // Custom service selected
      setAppointmentData({ 
        ...appointmentData, 
        serviceCategory_ID: 'other',
        appointment_Title: appointmentData.appointment_Title || ''
      });
    } else {
      // Find the selected category
      const selectedCategory = serviceCategories.find(cat => 
        cat.serviceCategory_ID?.toString() === selectedId
      );
      
      if (selectedCategory) {
        console.log('✅ Setting service to:', selectedCategory.serviceCategory_Name);
        setAppointmentData({ 
          ...appointmentData, 
          serviceCategory_ID: selectedId,
          appointment_Title: selectedCategory.serviceCategory_Name
        });
      } else {
        // If category not found (shouldn't happen), keep current title
        setAppointmentData({ 
          ...appointmentData, 
          serviceCategory_ID: selectedId
        });
      }
    }
  };
  /**
   * Load vehicles for selected customer
   * API: GET /vehicule/vehicule_details.php?customer_id=X
   */
  const loadCustomerVehicles = async (customerId) => {
    try {
      const response = await apiCall(`vehicule/vehicule_details.php?customer_id=${customerId}`);
      console.log('🚗 Customer vehicles raw response:', response);
      
      let vehiclesList = [];
      
      // Helper function to parse detail string
      const parseDetail = (detail) => {
        if (!detail) return {};
        const result = {};
        const plateMatch = detail.match(/Plate:\s*([^\s]+)/);
        if (plateMatch) result.vehicule_PlateNb = plateMatch[1];
        const brandMatch = detail.match(/Brand:\s*([^\s]+)/);
        if (brandMatch) result.brand_Name = brandMatch[1];
        const modelMatch = detail.match(/Model:\s*(.+?)\s*Year:/);
        if (modelMatch) result.vehicule_Model = modelMatch[1].trim();
        const yearMatch = detail.match(/Year:\s*(\d+)/);
        if (yearMatch) result.vehicule_FactoryYear = yearMatch[1];
        return result;
      };
      
      if (response.success && response.data) {
        const vehiculeData = response.data.vehicule || response.data.vehicles || response.data;
        console.log('🚗 Vehicule data extracted:', vehiculeData);
        
        if (Array.isArray(vehiculeData)) {
          vehiclesList = vehiculeData.map(v => {
            // Check if this is the direct format or detail string format
            if (v.vehicule_PlateNb || v.vehicule_Model || v.vehicule_BrandID) {
              // Direct format
              return {
                vehicule_ID: v.vehicule_ID || v.id,
                vehicule_PlateNb: v.vehicule_PlateNb || '',
                vehicule_Model: v.vehicule_Model || '',
                vehicule_FactoryYear: v.vehicule_FactoryYear || '',
                vehicule_BrandID: v.vehicule_BrandID,
                brand_Name: v.brand_Name || '',
                vehicule_Milleage: v.vehicule_Milleage || v.vehicule_Mileage || 0
              };
            } else if (v.detail) {
              // Detail string format
              return {
                vehicule_ID: v.id || v.vehicule_ID,
                ...parseDetail(v.detail),
                detail: v.detail
              };
            } else {
              return {
                vehicule_ID: v.id || v.vehicule_ID,
                ...v
              };
            }
          }).filter(v => v.vehicule_ID);
        } else if (vehiculeData && typeof vehiculeData === 'object') {
          const v = vehiculeData;
          if (v.vehicule_PlateNb || v.vehicule_Model) {
            vehiclesList = [{
              vehicule_ID: v.vehicule_ID || v.id,
              vehicule_PlateNb: v.vehicule_PlateNb || '',
              vehicule_Model: v.vehicule_Model || '',
              vehicule_FactoryYear: v.vehicule_FactoryYear || '',
              brand_Name: v.brand_Name || ''
            }];
          } else if (v.detail) {
            vehiclesList = [{
              vehicule_ID: v.id || v.vehicule_ID,
              ...parseDetail(v.detail),
              detail: v.detail
            }];
          }
        }
      }
      
      console.log('🚗 Final parsed customer vehicles:', vehiclesList);
      setCustomerVehicles(vehiclesList);
    } catch (error) {
      console.error('Error loading vehicles:', error);
      setCustomerVehicles([]);
    }
  };

  // Filter customers based on search
  const filteredCustomers = customers.filter(c => {
    const name = c.customerName || c.accUserName || '';
    const email = c.customerEmail || c.accountEmail || c.email || '';
    const searchLower = searchCustomer.toLowerCase();
    
    return name.toLowerCase().includes(searchLower) || 
           email.toLowerCase().includes(searchLower);
  });
  
  console.log('🔍 Customer search:', searchCustomer, '| Found:', filteredCustomers.length, '| Total:', customers.length);

  /**
   * Update existing vehicle
   * API: PUT /vehicule/vehicule_update.php
   */
  const handleUpdateVehicle = async () => {
    if (!selectedVehicle?.vehicule_ID) {
      showNotification('No vehicle selected', 'error');
      return;
    }

    setLoading(true);
    try {
      const updatePayload = {
        vehicule_ID: selectedVehicle.vehicule_ID,
        vehicule_PlateNb: vehicleData.vehicule_PlateNb,
        vehicule_Model: vehicleData.vehicule_Model,
        vehicule_Milleage: parseInt(vehicleData.vehicule_Milleage) || 0,
        vehicule_Notes: vehicleData.vehicule_Notes || ''
      };

      // Only include these if they have values
      if (vehicleData.vehicule_BrandID) {
        updatePayload.vehicule_BrandID = parseInt(vehicleData.vehicule_BrandID);
      }
      if (vehicleData.vehicule_ColorID) {
        updatePayload.vehicule_ColorID = parseInt(vehicleData.vehicule_ColorID);
      }
      if (vehicleData.vehicule_FuelTypeID) {
        updatePayload.vehicule_FuelTypeID = parseInt(vehicleData.vehicule_FuelTypeID);
      }
      if (vehicleData.vehicule_FactoryYear) {
        updatePayload.vehicule_FactoryYear = parseInt(vehicleData.vehicule_FactoryYear);
      }

      console.log('🚗 Updating vehicle:', updatePayload);

      const response = await apiCall('vehicule/vehicule_update.php', {
        method: 'PUT',
        body: JSON.stringify(updatePayload)
      });

      console.log('🚗 Vehicle update response:', response);

      if (response.success || response.message?.includes('success')) {
        showNotification('Vehicle updated successfully');
        
        // Update the selected vehicle with new data
        const updatedVehicle = {
          ...selectedVehicle,
          ...vehicleData,
          vehicule_ID: selectedVehicle.vehicule_ID
        };
        setSelectedVehicle(updatedVehicle);
        
        // Update in the list
        setCustomerVehicles(prev => prev.map(v => 
          v.vehicule_ID === selectedVehicle.vehicule_ID ? updatedVehicle : v
        ));
        
        setShowEditVehicle(false);
      } else {
        throw new Error(response.message || 'Failed to update vehicle');
      }
    } catch (error) {
      console.error('Vehicle update error:', error);
      showNotification(error.message || 'Error updating vehicle', 'error');
    }
    setLoading(false);
  };

  /**
   * Save appointment
   */
  const handleSave = async () => {
    if (!selectedCustomer && !showNewCustomer) {
      showNotification('Please select or create a customer', 'error');
      return;
    }

    if (!appointmentData.appointment_Date || !appointmentData.appointment_Time) {
      showNotification('Please select date and time', 'error');
      return;
    }

    setLoading(true);

    try {
      let customerId = selectedCustomer?.accID || selectedCustomer?.customerID;

      // Create new customer if needed
      // API: POST /account_new.php
      if (showNewCustomer && !selectedCustomer) {
        if (!customerData.accUserName || !customerData.accountEmail || !customerData.accPassword) {
          showNotification('Please fill in all required customer fields', 'error');
          setLoading(false);
          return;
        }

        // Convert full name to valid username (letters, numbers, underscores only)
        // Example: "John Doe" -> "john_doe"
        const sanitizedUsername = customerData.accUserName
          .toLowerCase()
          .trim()
          .replace(/\s+/g, '_')           // Replace spaces with underscores
          .replace(/[^a-z0-9_]/g, '');    // Remove any other special characters

        if (!sanitizedUsername) {
          showNotification('Please enter a valid name (letters and numbers only)', 'error');
          setLoading(false);
          return;
        }

        const customerPayload = {
          ...customerData,
          accUserName: sanitizedUsername
        };

        console.log('👤 Creating customer with username:', sanitizedUsername);

        const customerResponse = await apiCall('account_new.php', {
          method: 'POST',
          body: JSON.stringify(customerPayload)
        });

        console.log('👤 Customer response:', customerResponse);

        // Check for validation errors
        if (customerResponse.error || customerResponse.success === false) {
          throw new Error(customerResponse.message || customerResponse.error || 'Failed to create customer');
        }

        customerId = customerResponse.accID || customerResponse.data?.accID || customerResponse.id;

        if (!customerId) {
          throw new Error('Failed to create customer - no ID returned');
        }

        showNotification(`Customer "${sanitizedUsername}" created successfully`);
      }

      // Create new vehicle if needed
      // API: POST /vehicule/vehicule_new.php
      let vehicleId = selectedVehicle?.vehicule_ID || editingAppointment?.appointment_VehiculeID;

      if (showNewVehicle && vehicleData.vehicule_PlateNb) {
        const vehiclePayload = {
          vehicule_CustomerID: customerId,
          vehicule_BrandID: parseInt(vehicleData.vehicule_BrandID) || 1,
          vehicule_ColorID: parseInt(vehicleData.vehicule_ColorID) || 1,
          vehicule_FactoryYear: parseInt(vehicleData.vehicule_FactoryYear) || new Date().getFullYear(),
          vehicule_Model: vehicleData.vehicule_Model,
          vehicule_PlateNb: vehicleData.vehicule_PlateNb,
          vehicule_Notes: vehicleData.vehicule_Notes || '',
          vehicule_Milleage: parseInt(vehicleData.vehicule_Milleage) || 0,
          vehicule_FuelTypeID: parseInt(vehicleData.vehicule_FuelTypeID) || 1
        };

        console.log('🚗 Creating vehicle:', vehiclePayload);

        const vehicleResponse = await apiCall('vehicule/vehicule_new.php', {
          method: 'POST',
          body: JSON.stringify(vehiclePayload)
        });

        console.log('🚗 Vehicle created:', vehicleResponse);
        vehicleId = vehicleResponse.vehicule_ID || vehicleResponse.data?.vehicule_ID || vehicleResponse.id;
      }

      // Build appointment datetime
      const appointmentDateTime = `${appointmentData.appointment_Date} ${appointmentData.appointment_Time}:00`;

      // Create/Update appointment
      const appointmentPayload = {
        account_CustomerID: customerId,
        account_MechanicID: mechanicId,
        appointment_Date: appointmentData.appointment_Date,
        appointment_Time: appointmentDateTime,
        appointment_Status: appointmentData.appointment_Status,
        appointment_Title: appointmentData.appointment_Title || 'General Service',
        appointment_Description: appointmentData.appointment_Description || '',
        appointment_VehiculeID: vehicleId || null
      };

      console.log('📅 Appointment payload:', appointmentPayload);

      let response;
      if (editingAppointment) {
        // API: PUT /appointment/appointment_update.php
        response = await apiCall('appointment/appointment_update.php', {
          method: 'PUT',
          body: JSON.stringify({
            appointment_ID: editingAppointment.appointment_ID,
            ...appointmentPayload
          })
        });
      } else {
        // API: POST /appointment/appointment_new.php
        response = await apiCall('appointment/appointment_new.php', {
          method: 'POST',
          body: JSON.stringify(appointmentPayload)
        });
      }

      console.log('📅 Appointment response:', response);

      if (response.success || response.data || response.appointment_ID) {
        onSuccess();
      } else {
        throw new Error(response.message || 'Error saving appointment');
      }

    } catch (error) {
      console.error('Save error:', error);
      showNotification(error.message || 'Error saving appointment', 'error');
    }

    setLoading(false);
  };

  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: currentYear - 1989 }, (_, i) => currentYear - i);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between bg-gradient-to-r from-yellow-50 to-white">
          <h2 className="text-xl font-bold text-gray-800">
            {editingAppointment ? 'Edit Appointment' : 'New Appointment'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X size={24} />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 border-b border-gray-200 bg-gray-50">
          <div className="flex">
            {['customer', 'vehicle', 'appointment'].map((tab, idx) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-6 py-3 font-medium border-b-2 capitalize flex items-center gap-2 ${
                  activeTab === tab
                    ? 'border-yellow-400 text-yellow-600 bg-white'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <span className={`w-6 h-6 rounded-full flex items-center justify-center text-sm ${
                  activeTab === tab ? 'bg-yellow-400 text-white' : 'bg-gray-200 text-gray-600'
                }`}>
                  {idx + 1}
                </span>
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Customer Tab */}
          {activeTab === 'customer' && (
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Search Existing Customer
                </label>
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                  <input
                    type="text"
                    placeholder="Search by name or email..."
                    value={searchCustomer}
                    onChange={(e) => {
                      setSearchCustomer(e.target.value);
                      setSelectedCustomer(null);
                    }}
                    className="w-full pl-12 pr-24 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-yellow-400"
                  />
                  <button
                    onClick={() => { setShowNewCustomer(true); setSelectedCustomer(null); }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 px-4 py-1.5 bg-yellow-100 text-yellow-700 rounded-lg text-sm font-medium hover:bg-yellow-200"
                  >
                    + New
                  </button>
                </div>

                {/* Customer Search Results */}
                {searchCustomer && !selectedCustomer && !showNewCustomer && (
                  <div className="mt-2 border border-gray-200 rounded-xl max-h-48 overflow-y-auto shadow-lg">
                    {filteredCustomers.length > 0 ? (
                      filteredCustomers.map((c, i) => (
                        <button
                          key={c.customerID || c.accID || i}
                          onClick={() => {
                            setSelectedCustomer(c);
                            setSearchCustomer(c.customerName || c.accUserName);
                            setShowNewCustomer(false);
                          }}
                          className="w-full px-4 py-3 text-left hover:bg-yellow-50 border-b last:border-b-0 flex items-center gap-3"
                        >
                          <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                            <Users size={18} className="text-gray-500" />
                          </div>
                          <div>
                            <p className="font-medium text-gray-800">{c.customerName || c.accUserName}</p>
                            <p className="text-sm text-gray-500">{c.customerEmail || c.accountEmail || c.email}</p>
                          </div>
                        </button>
                      ))
                    ) : (
                      <p className="px-4 py-6 text-gray-500 text-center">
                        No customers found for "{searchCustomer}"
                      </p>
                    )}
                  </div>
                )}

                {/* Selected Customer */}
                {selectedCustomer && (
                  <div className="mt-3 p-4 bg-green-50 border border-green-200 rounded-xl flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <CheckCircle className="text-green-500" size={24} />
                      <div>
                        <p className="font-medium text-green-800">
                          {selectedCustomer.customerName || selectedCustomer.accUserName}
                        </p>
                        <p className="text-sm text-green-600">
                          {selectedCustomer.customerEmail || selectedCustomer.accountEmail || selectedCustomer.email}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => { setSelectedCustomer(null); setSearchCustomer(''); }}
                      className="text-green-600 hover:text-green-800"
                    >
                      <X size={20} />
                    </button>
                  </div>
                )}
              </div>

              {/* New Customer Form */}
              {showNewCustomer && !selectedCustomer && (
                <div className="bg-yellow-50 p-5 rounded-xl border border-yellow-200 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-yellow-700 flex items-center gap-2">
                      <Users size={18} />
                      New Customer
                    </h3>
                    <button
                      onClick={() => setShowNewCustomer(false)}
                      className="text-yellow-600 hover:text-yellow-800"
                    >
                      <X size={18} />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <input
                        type="text"
                        placeholder="Full Name *"
                        value={customerData.accUserName}
                        onChange={(e) => setCustomerData({ ...customerData, accUserName: e.target.value })}
                        className="w-full px-4 py-3 border border-yellow-200 rounded-xl focus:ring-2 focus:ring-yellow-400"
                      />
                      <p className="text-xs text-yellow-600 mt-1">
                        Will be converted to username (e.g., "John Doe" → "john_doe")
                      </p>
                    </div>
                    <input
                      type="email"
                      placeholder="Email *"
                      value={customerData.accountEmail}
                      onChange={(e) => setCustomerData({ ...customerData, accountEmail: e.target.value })}
                      className="w-full px-4 py-3 border border-yellow-200 rounded-xl focus:ring-2 focus:ring-yellow-400"
                    />
                    <input
                      type="password"
                      placeholder="Password *"
                      value={customerData.accPassword}
                      onChange={(e) => setCustomerData({ ...customerData, accPassword: e.target.value })}
                      className="px-4 py-3 border border-yellow-200 rounded-xl focus:ring-2 focus:ring-yellow-400"
                    />
                    <input
                      type="tel"
                      placeholder="Phone Number"
                      value={customerData.accountPhoneNumber}
                      onChange={(e) => setCustomerData({ ...customerData, accountPhoneNumber: e.target.value })}
                      className="px-4 py-3 border border-yellow-200 rounded-xl focus:ring-2 focus:ring-yellow-400"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Vehicle Tab */}
          {activeTab === 'vehicle' && (
            <div className="space-y-6">
              {/* Existing Vehicles */}
              {customerVehicles.length > 0 && !showNewVehicle && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Select Existing Vehicle
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {customerVehicles.map((v, idx) => (
                      <button
                        key={v.vehicule_ID || idx}
                        onClick={() => { setSelectedVehicle(v); setShowNewVehicle(false); setShowEditVehicle(false); }}
                        className={`p-4 border-2 rounded-xl text-left transition-all ${
                          selectedVehicle?.vehicule_ID === v.vehicule_ID
                            ? 'border-yellow-400 bg-yellow-50'
                            : 'border-gray-200 hover:border-yellow-200'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Car size={24} className="text-gray-400" />
                          <div>
                            <p className="font-medium text-gray-800">
                              {v.brand_Name || v.vehicule_Brand || ''} {v.vehicule_Model || ''}
                            </p>
                            <p className="text-sm text-gray-500">
                              {v.vehicule_PlateNb} • {v.vehicule_FactoryYear}
                            </p>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Edit Selected Vehicle Button */}
              {selectedVehicle && !showNewVehicle && !showEditVehicle && (
                <button
                  onClick={() => {
                    // Pre-fill the vehicle form with selected vehicle data
                    setVehicleData({
                      vehicule_BrandID: selectedVehicle.vehicule_BrandID || '',
                      vehicule_Model: selectedVehicle.vehicule_Model || '',
                      vehicule_FactoryYear: selectedVehicle.vehicule_FactoryYear || '',
                      vehicule_PlateNb: selectedVehicle.vehicule_PlateNb || '',
                      vehicule_Notes: selectedVehicle.vehicule_Notes || '',
                      vehicule_Milleage: selectedVehicle.vehicule_Milleage || selectedVehicle.vehicule_Mileage || '',
                      vehicule_FuelTypeID: selectedVehicle.vehicule_FuelTypeID || '',
                      vehicule_ColorID: selectedVehicle.vehicule_ColorID || ''
                    });
                    setShowEditVehicle(true);
                  }}
                  className="w-full p-3 border-2 border-blue-300 rounded-xl text-blue-600 hover:bg-blue-50 flex items-center justify-center gap-2"
                >
                  <Edit2 size={18} />
                  Edit Selected Vehicle
                </button>
              )}

              {/* Edit Vehicle Form */}
              {showEditVehicle && selectedVehicle && (
                <div className="bg-blue-50 p-5 rounded-xl border border-blue-200 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-blue-700 flex items-center gap-2">
                      <Edit2 size={18} />
                      Edit Vehicle: {selectedVehicle.vehicule_Model}
                    </h3>
                    <button
                      onClick={() => setShowEditVehicle(false)}
                      className="text-blue-600 hover:text-blue-800"
                    >
                      <X size={18} />
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1">Brand</label>
                      <select
                        value={vehicleData.vehicule_BrandID}
                        onChange={(e) => setVehicleData({ ...vehicleData, vehicule_BrandID: e.target.value })}
                        className="w-full px-4 py-3 border border-blue-200 rounded-xl"
                      >
                        <option value="">Select Brand</option>
                        {brands.map((b, idx) => (
                          <option key={b.brand_ID || idx} value={b.brand_ID || b.brandID}>
                            {b.brand_Name || b.brandName}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1">Model</label>
                      <input
                        type="text"
                        value={vehicleData.vehicule_Model}
                        onChange={(e) => setVehicleData({ ...vehicleData, vehicule_Model: e.target.value })}
                        className="w-full px-4 py-3 border border-blue-200 rounded-xl"
                        placeholder="e.g., Camry"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1">Year</label>
                      <select
                        value={vehicleData.vehicule_FactoryYear}
                        onChange={(e) => setVehicleData({ ...vehicleData, vehicule_FactoryYear: e.target.value })}
                        className="w-full px-4 py-3 border border-blue-200 rounded-xl"
                      >
                        <option value="">Select Year</option>
                        {yearOptions.map(y => <option key={y} value={y}>{y}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1">Plate Number</label>
                      <input
                        type="text"
                        value={vehicleData.vehicule_PlateNb}
                        onChange={(e) => setVehicleData({ ...vehicleData, vehicule_PlateNb: e.target.value })}
                        className="w-full px-4 py-3 border border-blue-200 rounded-xl"
                        placeholder="e.g., ABC-123"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1">Color</label>
                      <select
                        value={vehicleData.vehicule_ColorID}
                        onChange={(e) => setVehicleData({ ...vehicleData, vehicule_ColorID: e.target.value })}
                        className="w-full px-4 py-3 border border-blue-200 rounded-xl"
                      >
                        <option value="">Select Color</option>
                        {colors.map((c, idx) => (
                          <option key={c.color_ID || idx} value={c.color_ID || c.colorID}>
                            {c.color_Name || c.colorName}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1">Fuel Type</label>
                      <select
                        value={vehicleData.vehicule_FuelTypeID}
                        onChange={(e) => setVehicleData({ ...vehicleData, vehicule_FuelTypeID: e.target.value })}
                        className="w-full px-4 py-3 border border-blue-200 rounded-xl"
                      >
                        <option value="">Select Fuel Type</option>
                        {fuelTypes.map((f, idx) => (
                          <option key={f.fuelType_ID || idx} value={f.fuelType_ID || f.fuelTypeID}>
                            {f.fuelType_Name || f.fuelTypeName}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-600 mb-1">Mileage</label>
                      <input
                        type="number"
                        value={vehicleData.vehicule_Milleage}
                        onChange={(e) => setVehicleData({ ...vehicleData, vehicule_Milleage: e.target.value })}
                        className="w-full px-4 py-3 border border-blue-200 rounded-xl"
                        placeholder="Current mileage"
                      />
                    </div>
                  </div>
                  
                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      onClick={() => setShowEditVehicle(false)}
                      className="px-4 py-2 border border-gray-300 text-gray-600 rounded-lg hover:bg-gray-100"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleUpdateVehicle}
                      disabled={loading}
                      className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 flex items-center gap-2"
                    >
                      {loading ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle size={16} />}
                      Save Changes
                    </button>
                  </div>
                </div>
              )}

              {/* Add New Vehicle Button */}
              {!showNewVehicle && !showEditVehicle && (
                <button
                  onClick={() => { setShowNewVehicle(true); setSelectedVehicle(null); }}
                  className="w-full p-4 border-2 border-dashed border-yellow-300 rounded-xl text-yellow-600 hover:bg-yellow-50 flex items-center justify-center gap-2"
                >
                  <Plus size={20} />
                  Add New Vehicle
                </button>
              )}

              {/* New Vehicle Form */}
              {showNewVehicle && (
                <div className="bg-gray-50 p-5 rounded-xl border border-gray-200 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-gray-700 flex items-center gap-2">
                      <Car size={18} />
                      New Vehicle
                    </h3>
                    <button
                      onClick={() => setShowNewVehicle(false)}
                      className="text-gray-500 hover:text-gray-700"
                    >
                      <X size={18} />
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1">Brand</label>
                      <select
                        value={vehicleData.vehicule_BrandID}
                        onChange={(e) => setVehicleData({ ...vehicleData, vehicule_BrandID: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl"
                      >
                        <option value="">Select Brand</option>
                        {brands.map((b, idx) => (
                          <option key={b.brand_ID || idx} value={b.brand_ID || b.brandID}>
                            {b.brand_Name || b.brandName}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1">Model</label>
                      <input
                        type="text"
                        value={vehicleData.vehicule_Model}
                        onChange={(e) => setVehicleData({ ...vehicleData, vehicule_Model: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl"
                        placeholder="e.g., Camry"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1">Year</label>
                      <select
                        value={vehicleData.vehicule_FactoryYear}
                        onChange={(e) => setVehicleData({ ...vehicleData, vehicule_FactoryYear: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl"
                      >
                        <option value="">Select Year</option>
                        {yearOptions.map(y => <option key={y} value={y}>{y}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1">Plate Number *</label>
                      <input
                        type="text"
                        value={vehicleData.vehicule_PlateNb}
                        onChange={(e) => setVehicleData({ ...vehicleData, vehicule_PlateNb: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl"
                        placeholder="e.g., ABC-123"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1">Color</label>
                      <select
                        value={vehicleData.vehicule_ColorID}
                        onChange={(e) => setVehicleData({ ...vehicleData, vehicule_ColorID: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl"
                      >
                        <option value="">Select Color</option>
                        {colors.map((c, idx) => (
                          <option key={c.color_ID || idx} value={c.color_ID || c.colorID}>
                            {c.color_Name || c.colorName}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1">Fuel Type</label>
                      <select
                        value={vehicleData.vehicule_FuelTypeID}
                        onChange={(e) => setVehicleData({ ...vehicleData, vehicule_FuelTypeID: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl"
                      >
                        <option value="">Select Fuel Type</option>
                        {fuelTypes.map((f, idx) => (
                          <option key={f.fuelType_ID || idx} value={f.fuelType_ID || f.fuelTypeID}>
                            {f.fuelType_Name || f.fuelTypeName}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-600 mb-1">Mileage</label>
                      <input
                        type="number"
                        value={vehicleData.vehicule_Milleage}
                        onChange={(e) => setVehicleData({ ...vehicleData, vehicule_Milleage: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl"
                        placeholder="Current mileage"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

  {/* Appointment Tab */}
{activeTab === 'appointment' && (
  <div className="space-y-6">
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Date <span className="text-red-500">*</span>
        </label>
        <input
          type="date"
          value={appointmentData.appointment_Date}
          onChange={(e) => setAppointmentData({ ...appointmentData, appointment_Date: e.target.value })}
          className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-yellow-400"
          min={new Date().toISOString().split('T')[0]}
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Time <span className="text-red-500">*</span>
        </label>
        <input
          type="time"
          value={appointmentData.appointment_Time}
          onChange={(e) => setAppointmentData({ ...appointmentData, appointment_Time: e.target.value })}
          className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-yellow-400"
        />
      </div>
      
      {/* Service Type Dropdown */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Service Type <span className="text-red-500">*</span>
        </label>
        <div className="relative">
          <select
            value={appointmentData.serviceCategory_ID || ''}
            onChange={handleServiceCategoryChange}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-yellow-400 appearance-none bg-white"
            disabled={loading}
          >
            <option value="">{loading ? 'Loading services...' : 'Select a service type...'}</option>
            
            {/* Show loading indicator */}
            {loading && serviceCategories.length === 0 && (
              <option value="" disabled>Loading services...</option>
            )}
            
            {/* Show database categories */}
            {serviceCategories.map((category, idx) => {
              // Make sure we have the right properties
              const categoryId = category.serviceCategory_ID || category.id || idx + 1;
              const categoryName = category.serviceCategory_Name || category.name || category.category_name || `Service ${idx + 1}`;
              
              return (
                <option 
                  key={categoryId} 
                  value={categoryId.toString()}
                >
                  {categoryName}
                </option>
              );
            })}
            
            <option value="other">Other (Custom Service)</option>
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700">
            <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
              <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
            </svg>
          </div>
        </div>
        
        {/* Debug info - remove in production */}
       
      </div>
      
      {/* Custom service input when "Other" is selected */}
      {appointmentData.serviceCategory_ID === 'other' && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Custom Service Title <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={appointmentData.appointment_Title}
            onChange={(e) => setAppointmentData({ ...appointmentData, appointment_Title: e.target.value })}
            className="w-full px-4 py-3 border border-yellow-300 rounded-xl focus:ring-2 focus:ring-yellow-400"
            placeholder="Enter custom service name..."
            required
          />
        </div>
      )}
      
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
        <select
          value={appointmentData.appointment_Status}
          onChange={(e) => setAppointmentData({ ...appointmentData, appointment_Status: parseInt(e.target.value) })}
          className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-yellow-400"
        >
          <option value={0}>Pending</option>
          <option value={1}>Scheduled</option>
          <option value={2}>In Progress</option>
          <option value={3}>Completed</option>
        </select>
      </div>
    </div>
    
    <div className="md:col-span-2">
      <label className="block text-sm font-medium text-gray-700 mb-2">Description / Notes</label>
      <textarea
        value={appointmentData.appointment_Description}
        onChange={(e) => setAppointmentData({ ...appointmentData, appointment_Description: e.target.value })}
        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-yellow-400"
        rows="3"
        placeholder="Additional notes or special instructions..."
      />
    </div>

    {/* Summary */}
    <div className="bg-yellow-50 p-4 rounded-xl border border-yellow-200">
      <h4 className="font-semibold text-yellow-700 mb-3">Appointment Summary</h4>
      <div className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <p className="text-gray-500">Customer</p>
          <p className="font-medium text-gray-800">
            {selectedCustomer?.accUserName || customerData.accUserName || 'Not selected'}
          </p>
        </div>
        <div>
          <p className="text-gray-500">Vehicle</p>
          <p className="font-medium text-gray-800">
            {selectedVehicle 
              ? `${selectedVehicle.brand_Name || ''} ${selectedVehicle.vehicule_Model || ''}`
              : vehicleData.vehicule_PlateNb || 'Not selected'}
          </p>
        </div>
        <div>
          <p className="text-gray-500">Date & Time</p>
          <p className="font-medium text-gray-800">
            {appointmentData.appointment_Date || 'Not set'} {appointmentData.appointment_Time || ''}
          </p>
        </div>
        <div>
          <p className="text-gray-500">Service</p>
          <p className="font-medium text-gray-800">
            {appointmentData.appointment_Title || 'Not selected'}
          </p>
        </div>
      </div>
    </div>
  </div>
)}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex justify-between">
          <div className="flex gap-3">
            {activeTab !== 'customer' && (
              <button
                onClick={() => setActiveTab(activeTab === 'appointment' ? 'vehicle' : 'customer')}
                className="px-6 py-3 border border-gray-300 text-gray-600 rounded-xl hover:bg-gray-100 flex items-center gap-2"
              >
                <ChevronRight size={18} className="rotate-180" />
                Previous
              </button>
            )}
          </div>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-6 py-3 border border-gray-300 text-gray-600 rounded-xl hover:bg-gray-100"
            >
              Cancel
            </button>
            {activeTab !== 'appointment' ? (
              <button
                onClick={() => setActiveTab(activeTab === 'customer' ? 'vehicle' : 'appointment')}
                className="px-6 py-3 bg-gray-800 text-white rounded-xl hover:bg-gray-700 flex items-center gap-2"
              >
                Next
                <ChevronRight size={18} />
              </button>
            ) : (
              <button
                onClick={handleSave}
                disabled={loading}
                className="px-6 py-3 bg-yellow-400 text-gray-900 rounded-xl font-medium hover:bg-yellow-500 disabled:opacity-50 flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <CheckCircle size={18} />
                    {editingAppointment ? 'Update' : 'Create Appointment'}
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );};// ============================================
// START SERVICE MODAL COMPONENT
// ============================================
const StartServiceModal = ({ appointment, mechanicId, onClose, onSuccess, showNotification }) => {
  const [activeTab, setActiveTab] = useState('service');
  const [loading, setLoading] = useState(false);
  const [serviceCategories, setServiceCategories] = useState([]);
  const [partsList, setPartsList] = useState([]);
  const [partsCategories, setPartsCategories] = useState([]);
  const [parts, setParts] = useState([]);

  const [serviceData, setServiceData] = useState({
    service_Title: appointment?.appointment_Title || '',
    service_Description: appointment?.appointment_Description || '',
    service_CategoryID: '',
    service_NbHours: '',
    service_TotalFees: '',
    service_Mileage: appointment?.vehicle?.vehicule_Milleage || '',
    service_StartDate: new Date().toISOString().split('T')[0],
    service_FinishDate: '',
    service_Status: 2
  });

  const [newPart, setNewPart] = useState({
    servicePart_PartID: '',
    part_Name: '',
    servicePart_Qty: 1,
    servicePartUnitPrice: 0,
    servicePart_SerialNb: '',
    part_UnitPrice: 0
  });

  // Load service categories and parts on component mount
  useEffect(() => {
    loadServiceCategories();
    loadParts();
  }, []);

  // Load service categories using serviceApi
  const loadServiceCategories = async () => {
    try {
      console.log('🔧 Loading service categories using serviceApi...');
      
      const response = await serviceApi.getServiceCategories();
      console.log('🔧 Service categories API response:', response);
      
      let categoriesList = [];
      
      // Parse categories data
      if (response.success) {
        if (response.data?.categories && Array.isArray(response.data.categories)) {
          categoriesList = response.data.categories;
        } else if (response.data && Array.isArray(response.data)) {
          categoriesList = response.data;
        } else if (response.categories && Array.isArray(response.categories)) {
          categoriesList = response.categories;
        } else if (Array.isArray(response)) {
          categoriesList = response;
        }
      } else if (Array.isArray(response)) {
        categoriesList = response;
      }
      
      console.log('🔧 Service categories loaded:', categoriesList);
      setServiceCategories(categoriesList);
      
      // Auto-select category if appointment title matches
      if (appointment?.appointment_Title && categoriesList.length > 0) {
        const appointmentTitle = appointment.appointment_Title.toLowerCase();
        console.log('🔍 Searching for service category matching:', appointmentTitle);
        
        let matchedCategory = categoriesList.find(cat => 
          cat.serviceCategory_Name?.toLowerCase() === appointmentTitle
        );
        
        if (!matchedCategory) {
          matchedCategory = categoriesList.find(cat => 
            cat.serviceCategory_Name?.toLowerCase().includes(appointmentTitle) ||
            appointmentTitle.includes(cat.serviceCategory_Name?.toLowerCase())
          );
        }
        
        if (matchedCategory) {
          console.log('✅ Found matching category:', matchedCategory);
          setServiceData(prev => ({
            ...prev,
            service_CategoryID: matchedCategory.serviceCategory_ID?.toString() || '',
            service_Title: matchedCategory.serviceCategory_Name
          }));
        }
      }
      
    } catch (error) {
      console.error('❌ Error loading service categories:', error);
      showNotification('Failed to load service categories', 'error');
      setServiceCategories([]);
    }
  };

  // Load parts using partApi
  const loadParts = async () => {
    try {
      console.log('🛒 Loading parts using partApi...');
      
      const response = await partApi.getParts();
      console.log('🛒 Parts API response:', response);
      
      let partsList = [];
      
      // Parse parts data
      if (response.success) {
        if (response.data?.parts && Array.isArray(response.data.parts)) {
          partsList = response.data.parts;
        } else if (response.data && Array.isArray(response.data)) {
          partsList = response.data;
        } else if (response.parts && Array.isArray(response.parts)) {
          partsList = response.parts;
        } else if (Array.isArray(response)) {
          partsList = response;
        }
      } else if (Array.isArray(response)) {
        partsList = response;
      }
      
      console.log('🛒 Parts loaded:', partsList.length);
      
      // Group parts by category
      const groupedByCategory = {};
      partsList.forEach(part => {
        const categoryId = part.part_CategoryID || part.categoryPart_ID || 0;
        if (!groupedByCategory[categoryId]) {
          groupedByCategory[categoryId] = {
            categoryId: categoryId,
            categoryName: part.categoryPart_Name || `Category ${categoryId}`,
            parts: []
          };
        }
        groupedByCategory[categoryId].parts.push(part);
      });
      
      setPartsList(partsList);
      setPartsCategories(Object.values(groupedByCategory));
      
    } catch (error) {
      console.error('❌ Error loading parts:', error);
      showNotification('Failed to load parts from database', 'error');
      setPartsList([]);
      setPartsCategories([]);
    }
  };

  // Handle part selection from dropdown
  const handlePartSelect = (e) => {
    const selectedPartId = e.target.value;
    if (!selectedPartId) {
      setNewPart({
        servicePart_PartID: '',
        part_Name: '',
        servicePart_Qty: 1,
        servicePartUnitPrice: 0,
        servicePart_SerialNb: '',
        part_UnitPrice: 0
      });
      return;
    }
    
    if (selectedPartId === 'custom') {
      setNewPart({
        servicePart_PartID: 'custom',
        part_Name: '',
        servicePart_Qty: 1,
        servicePartUnitPrice: 0,
        servicePart_SerialNb: '',
        part_UnitPrice: 0
      });
      return;
    }
    
    const selectedPart = partsList.find(p => p.part_ID == selectedPartId);
    if (selectedPart) {
      setNewPart({
        servicePart_PartID: selectedPart.part_ID,
        part_Name: selectedPart.part_Name,
        servicePart_Qty: 1,
        servicePartUnitPrice: parseFloat(selectedPart.part_UnitPrice) || 0,
        servicePart_SerialNb: '',
        part_UnitPrice: parseFloat(selectedPart.part_UnitPrice) || 0
      });
    }
  };

  // Handle quantity change
  const handleQtyChange = (e) => {
    const qty = parseInt(e.target.value) || 1;
    setNewPart({
      ...newPart,
      servicePart_Qty: qty
    });
  };

  // Handle price change
  const handlePriceChange = (e) => {
    const price = parseFloat(e.target.value) || 0;
    setNewPart({
      ...newPart,
      servicePartUnitPrice: price
    });
  };

  // Add part to service
  const addPart = () => {
    if (!newPart.part_Name) {
      showNotification('Please select a part or enter part name', 'error');
      return;
    }

    const total = newPart.servicePart_Qty * newPart.servicePartUnitPrice;
    
    let partToAdd = { ...newPart };
    if (newPart.servicePart_PartID === 'custom') {
      partToAdd.servicePart_PartID = null; // Custom parts won't have a part_ID
    }
    
    setParts([...parts, { 
      ...partToAdd, 
      part_Total: total,
      part_UnitPrice: newPart.part_UnitPrice || newPart.servicePartUnitPrice
    }]);
    
    // Reset form
    setNewPart({
      servicePart_PartID: '',
      part_Name: '',
      servicePart_Qty: 1,
      servicePartUnitPrice: 0,
      servicePart_SerialNb: '',
      part_UnitPrice: 0
    });
  };

  const removePart = (index) => {
    setParts(parts.filter((_, i) => i !== index));
  };

  // Handle service category change
  const handleServiceCategoryChange = (e) => {
    const selectedId = e.target.value;
    
    if (selectedId === 'other') {
      setServiceData({ 
        ...serviceData, 
        service_CategoryID: 'other',
        service_Title: serviceData.service_Title || ''
      });
    } else {
      const selectedCategory = serviceCategories.find(cat => 
        cat.serviceCategory_ID?.toString() === selectedId
      );
      
      if (selectedCategory) {
        setServiceData({ 
          ...serviceData, 
          service_CategoryID: selectedId,
          service_Title: selectedCategory.serviceCategory_Name
        });
      } else {
        setServiceData({ 
          ...serviceData, 
          service_CategoryID: selectedId
        });
      }
    }
  };

  /**
   * Save service with parts using centralized APIs
   */
  const handleSave = async () => {
    if (!serviceData.service_Title) {
      showNotification('Please enter a service title', 'error');
      return;
    }

    setLoading(true);

    try {
      // Prepare category ID
      let categoryId = serviceData.service_CategoryID;
      if (categoryId === 'other' || !categoryId) {
        categoryId = 1;
      }

      // Create service payload
      const servicePayload = {
        service_MechanicID: parseInt(mechanicId),
        service_VehiculeID: parseInt(appointment.vehicle?.vehicule_ID || appointment.appointment_VehiculeID),
        service_Title: serviceData.service_Title,
        service_Description: serviceData.service_Description,
        service_CategoryID: parseInt(categoryId),
        service_Status: parseInt(serviceData.service_Status),
        service_TotalFees: parseFloat(serviceData.service_TotalFees) || 0,
        service_NbHours: parseFloat(serviceData.service_NbHours) || 0,
        service_Mileage: serviceData.service_Mileage ? parseInt(serviceData.service_Mileage) : 0,
        service_StartDate: `${serviceData.service_StartDate} 10:00:00`,
        service_FinishDate: serviceData.service_FinishDate ? `${serviceData.service_FinishDate} 12:00:00` : null
      };

      console.log('🔧 Creating service:', servicePayload);

      // Use serviceApi to create service
      const serviceResponse = await serviceApi.createService(servicePayload);
      console.log('🔧 Service response:', serviceResponse);

      if (serviceResponse.success || serviceResponse.service_ID || serviceResponse.data) {
        const serviceId = serviceResponse.service_ID || serviceResponse.data?.service_ID;

        // Add parts to service if any
        if (parts.length > 0 && serviceId) {
          console.log('📦 Adding parts to service:', parts.length);
          
          for (const part of parts) {
            // Skip custom parts without part_ID
            if (!part.servicePart_PartID) {
              console.log('📝 Skipping custom part:', part.part_Name);
              continue;
            }

            const partPayload = {
              servicePart_ServiceID: serviceId,
              servicePart_PartID: part.servicePart_PartID,
              servicePart_Qty: part.servicePart_Qty,
              servicePartUnitPrice: part.servicePartUnitPrice,
              servicePart_SerialNb: part.servicePart_SerialNb || ''
            };

            console.log('📦 Adding part using servicePartApi:', partPayload);
            
            // Use servicePartApi to create service-part link
            await servicePartApi.createServicePart(partPayload);
          }
        }

        // Update appointment status to In Progress
        try {
          await appointmentApi.updateAppointment({
            appointment_ID: appointment.appointment_ID,
            appointment_Status: 2
          });
        } catch (appointmentError) {
          console.warn('⚠️ Could not update appointment status:', appointmentError);
          // Continue anyway - the service was created
        }

        showNotification('Service started successfully!', 'success');
        onSuccess();
      } else {
        throw new Error(serviceResponse.message || 'Failed to create service');
      }

    } catch (error) {
      console.error('Save error:', error);
      
      let errorMessage = error.message || 'Error starting service';
      showNotification(errorMessage, 'error');
    }

    setLoading(false);
  };

  const customer = appointment.customer || {};
  const vehicle = appointment.vehicle || {};
  
  // Calculate parts total
  const partsTotal = parts.reduce((sum, part) => sum + (part.part_Total || 0), 0);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-yellow-50 to-white">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <Wrench className="text-yellow-500" />
              Start Service
            </h2>
            <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
              <X size={24} />
            </button>
          </div>
          
          {/* Appointment Info */}
          <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4 bg-yellow-50 p-4 rounded-xl">
            <div>
              <p className="text-xs text-gray-500">Customer</p>
              <p className="font-medium text-gray-800">{customer.accUserName || 'N/A'}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Vehicle</p>
              <p className="font-medium text-gray-800">
                {vehicle.vehicule_Brand || ''} {vehicle.vehicule_Model || 'N/A'}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Plate</p>
              <p className="font-medium text-gray-800">{vehicle.vehicule_PlateNb || 'N/A'}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Appointment</p>
              <p className="font-medium text-gray-800">{appointment.appointment_Date}</p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="px-6 border-b border-gray-200">
          <div className="flex">
            <button
              onClick={() => setActiveTab('service')}
              className={`px-6 py-3 font-medium border-b-2 ${
                activeTab === 'service'
                  ? 'border-yellow-400 text-yellow-600'
                  : 'border-transparent text-gray-500'
              }`}
            >
              Service Details
            </button>
            <button
              onClick={() => setActiveTab('parts')}
              className={`px-6 py-3 font-medium border-b-2 ${
                activeTab === 'parts'
                  ? 'border-yellow-400 text-yellow-600'
                  : 'border-transparent text-gray-500'
              }`}
            >
              Parts ({parts.length})
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'service' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Service Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={serviceData.service_Title}
                    onChange={(e) => setServiceData({ ...serviceData, service_Title: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-yellow-400"
                    placeholder="e.g., Oil Change and Filter Replacement"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                  <div className="relative">
                    <select
                      value={serviceData.service_CategoryID || ''}
                      onChange={handleServiceCategoryChange}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-yellow-400 appearance-none bg-white"
                      disabled={loading}
                    >
                      <option value="">Select a service type...</option>
                      
                      {serviceCategories.map((category, idx) => {
                        const categoryId = category.serviceCategory_ID || category.id || idx + 1;
                        const categoryName = category.serviceCategory_Name || category.name || category.category_name || `Service ${idx + 1}`;
                        
                        return (
                          <option 
                            key={categoryId} 
                            value={categoryId.toString()}
                          >
                            {categoryName}
                          </option>
                        );
                      })}
                      
                      <option value="other">Other (Custom Service)</option>
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700">
                      <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                        <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>

              {/* Custom service input when "Other" is selected */}
              {serviceData.service_CategoryID === 'other' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Custom Service Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={serviceData.service_Title}
                    onChange={(e) => setServiceData({ ...serviceData, service_Title: e.target.value })}
                    className="w-full px-4 py-3 border border-yellow-300 rounded-xl focus:ring-2 focus:ring-yellow-400"
                    placeholder="Enter custom service name..."
                    required
                  />
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Start Date</label>
                  <input
                    type="date"
                    value={serviceData.service_StartDate}
                    onChange={(e) => setServiceData({ ...serviceData, service_StartDate: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Hours</label>
                  <input
                    type="number"
                    value={serviceData.service_NbHours}
                    onChange={(e) => setServiceData({ ...serviceData, service_NbHours: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl"
                    placeholder="Est. hours"
                    step="0.5"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Total Fees ($)</label>
                  <input
                    type="number"
                    value={serviceData.service_TotalFees}
                    onChange={(e) => setServiceData({ ...serviceData, service_TotalFees: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl"
                    placeholder="0.00"
                    step="0.01"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Mileage</label>
                  <input
                    type="number"
                    value={serviceData.service_Mileage}
                    onChange={(e) => setServiceData({ ...serviceData, service_Mileage: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl"
                    placeholder="Current mileage"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                <select
                  value={serviceData.service_Status}
                  onChange={(e) => setServiceData({ ...serviceData, service_Status: parseInt(e.target.value) })}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl"
                >
                  <option value={1}>Pending</option>
                  <option value={2}>In Progress</option>
                  <option value={3}>Completed</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                <textarea
                  value={serviceData.service_Description}
                  onChange={(e) => setServiceData({ ...serviceData, service_Description: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl"
                  rows="3"
                  placeholder="Describe the service to be performed..."
                />
              </div>
            </div>
          )}

          {activeTab === 'parts' && (
            <div className="space-y-6">
              {/* Add Part Form */}
              <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
                <h4 className="font-medium text-gray-700 mb-3">Add Part</h4>
                <div className="space-y-4">
                  {/* Part Selection Dropdown */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1">Select Part</label>
                      <div className="relative">
                        <select
                          value={newPart.servicePart_PartID}
                          onChange={handlePartSelect}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm appearance-none bg-white"
                          disabled={loading}
                        >
                          <option value="">-- Select a part --</option>
                          
                          {/* Show loading if parts are still loading */}
                          {loading && partsList.length === 0 && (
                            <option value="" disabled>Loading parts...</option>
                          )}
                          
                          {/* Group parts by category */}
                          {partsCategories.map(category => (
                            <optgroup key={category.categoryId} label={category.categoryName}>
                              {category.parts.map(part => (
                                <option key={part.part_ID} value={part.part_ID}>
                                  {part.part_Name} - ${parseFloat(part.part_UnitPrice || 0).toFixed(2)}
                                </option>
                              ))}
                            </optgroup>
                          ))}
                          
                          <option value="custom">-- Custom Part --</option>
                        </select>
                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700">
                          <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                            <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
                          </svg>
                        </div>
                      </div>
                    </div>
                    
                    {/* Part Name Input */}
                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1">
                        {newPart.servicePart_PartID === 'custom' ? 'Custom Part Name *' : 'Part Name'}
                      </label>
                      <input
                        type="text"
                        value={newPart.part_Name}
                        onChange={(e) => setNewPart({ ...newPart, part_Name: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                        placeholder={newPart.servicePart_PartID === 'custom' ? 'Enter custom part name' : 'Selected part name'}
                        readOnly={newPart.servicePart_PartID && newPart.servicePart_PartID !== 'custom'}
                      />
                    </div>
                  </div>

                  {/* Part Details */}
                  <div className="grid grid-cols-12 gap-3">
                    <div className="col-span-3">
                      <label className="block text-sm font-medium text-gray-600 mb-1">Serial #</label>
                      <input
                        type="text"
                        placeholder="Optional"
                        value={newPart.servicePart_SerialNb}
                        onChange={(e) => setNewPart({ ...newPart, servicePart_SerialNb: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                      />
                    </div>
                    <div className="col-span-3">
                      <label className="block text-sm font-medium text-gray-600 mb-1">Quantity</label>
                      <input
                        type="number"
                        placeholder="Qty"
                        value={newPart.servicePart_Qty}
                        onChange={handleQtyChange}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                        min="1"
                      />
                    </div>
                    <div className="col-span-3">
                      <label className="block text-sm font-medium text-gray-600 mb-1">Unit Price ($)</label>
                      <input
                        type="number"
                        placeholder="Price"
                        value={newPart.servicePartUnitPrice}
                        onChange={handlePriceChange}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                        step="0.01"
                        readOnly={newPart.servicePart_PartID && newPart.servicePart_PartID !== 'custom' && newPart.part_UnitPrice > 0}
                      />
                      {newPart.part_UnitPrice > 0 && (
                        <p className="text-xs text-gray-500 mt-1">
                          Database price: ${newPart.part_UnitPrice.toFixed(2)}
                        </p>
                      )}
                    </div>
                    <div className="col-span-3">
                      <label className="block text-sm font-medium text-gray-600 mb-1">&nbsp;</label>
                      <button
                        onClick={addPart}
                        disabled={!newPart.part_Name}
                        className="w-full px-3 py-2 bg-yellow-400 text-gray-900 rounded-lg font-medium hover:bg-yellow-500 disabled:opacity-50 text-sm flex items-center justify-center gap-1"
                      >
                        <Plus size={14} />
                        Add Part
                      </button>
                    </div>
                  </div>

                  {/* Total Calculation */}
                  {newPart.servicePart_Qty > 0 && newPart.servicePartUnitPrice > 0 && (
                    <div className="bg-yellow-50 p-2 rounded-lg border border-yellow-200">
                      <div className="flex justify-between text-sm">
                        <span>Total for this part:</span>
                        <span className="font-bold text-yellow-700">
                          ${(newPart.servicePart_Qty * newPart.servicePartUnitPrice).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Parts List */}
              {parts.length > 0 ? (
                <div className="border border-gray-200 rounded-xl overflow-hidden">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Part</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Serial</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Qty</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Unit Price</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Total</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {parts.map((part, i) => (
                        <tr key={i} className="border-t hover:bg-gray-50">
                          <td className="px-4 py-3">
                            <div>
                              <p className="font-medium">{part.part_Name}</p>
                              {!part.servicePart_PartID && (
                                <span className="text-xs text-blue-600 bg-blue-50 px-2 py-0.5 rounded">Custom</span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-gray-600">
                            {part.servicePart_SerialNb || 'N/A'}
                          </td>
                          <td className="px-4 py-3">{part.servicePart_Qty}</td>
                          <td className="px-4 py-3">
                            ${part.servicePartUnitPrice.toFixed(2)}
                            {part.part_UnitPrice > 0 && part.servicePartUnitPrice !== part.part_UnitPrice && (
                              <div className="text-xs text-gray-500 line-through">
                                ${part.part_UnitPrice.toFixed(2)}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3 font-medium">
                            ${(part.servicePart_Qty * part.servicePartUnitPrice).toFixed(2)}
                          </td>
                          <td className="px-4 py-3">
                            <button
                              onClick={() => removePart(i)}
                              className="text-red-500 hover:text-red-700 p-1 hover:bg-red-50 rounded"
                              title="Remove part"
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-yellow-50">
                      <tr>
                        <td colSpan="4" className="px-4 py-3 text-right font-medium">Parts Total:</td>
                        <td colSpan="2" className="px-4 py-3 font-bold text-yellow-700">
                          ${partsTotal.toFixed(2)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <p>No parts added yet. Select parts from the dropdown above.</p>
                </div>
              )}
              
              {/* Parts Loading/Error State */}
              {loading && partsList.length === 0 && (
                <div className="text-center py-8">
                  <Loader2 className="animate-spin mx-auto text-yellow-500 mb-2" size={24} />
                  <p className="text-gray-500">Loading parts from database...</p>
                </div>
              )}
              
              {!loading && partsList.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <AlertCircle className="mx-auto text-gray-300 mb-2" size={32} />
                  <p>No parts available in the database.</p>
                  <p className="text-sm mt-1">You can add custom parts using the "Custom Part" option.</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer with Total Calculation */}
        <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
          {/* Service Summary */}
          <div className="mb-4 bg-white p-3 rounded-lg border border-gray-200">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-sm font-medium text-gray-700">Service Total</p>
                <p className="text-xs text-gray-500">
                  Hours: {serviceData.service_NbHours || 0} | 
                  Labor: ${serviceData.service_TotalFees || 0} | 
                  Parts: ${partsTotal.toFixed(2)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-yellow-600">
                  ${(parseFloat(serviceData.service_TotalFees || 0) + partsTotal).toFixed(2)}
                </p>
                <p className="text-xs text-gray-500">Estimated total</p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end gap-3">
            <button
              onClick={onClose}
              className="px-6 py-3 border border-gray-300 text-gray-600 rounded-xl hover:bg-gray-100"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={loading}
              className="px-6 py-3 bg-yellow-400 text-gray-900 rounded-xl font-medium hover:bg-yellow-500 disabled:opacity-50 flex items-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Starting...
                </>
              ) : (
                <>
                  <Wrench size={18} />
                  Start Service
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
export default AppointmentsPage;