import React, { useState, useEffect } from 'react';
import {
  Search, Users, Mail, Phone, Loader2, RefreshCw, ChevronDown, ChevronUp,
  Wrench, Car, Calendar, Edit2, Trash2, Save, X, User, Eye, EyeOff, Lock
} from 'lucide-react';

import {
  appointmentApi,
  customerApi,
  serviceApi,
  serviceDetailsApi,
  accountApi,
  
} from './api/index'; // Import your API modules

/**
 * CustomersPage Component - Using your structured APIs
 */
const CustomersPage = ({ mechanicId, showNotification }) => {
  // State
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedCustomer, setExpandedCustomer] = useState(null);
  const [customerServices, setCustomerServices] = useState({});
  const [loadingServices, setLoadingServices] = useState({});

  // Edit states
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [editData, setEditData] = useState({});
  const [saving, setSaving] = useState(false);

  // Delete states
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [customerToDelete, setCustomerToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Password visibility states
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Load customers on mount
  useEffect(() => {
    if (mechanicId) {
      loadCustomers();
    } else {
      showNotification?.('Please login again', 'error');
    }
  }, [mechanicId]);

  /**
   * Load all customers that have appointments with this mechanic - USING YOUR APIS
   */
/**
 * Load all customers that have appointments with this mechanic - FIXED VERSION
 */
/**
 * Debug function to check service-customer relationships
 */
const debugServiceCustomerRelations = async () => {
  console.log('🔍 DEBUG: Checking service-customer relationships...');
  
  try {
    // Get all services for mechanic
    const servicesResponse = await serviceApi.getServices({
      service_MechanicID: mechanicId
    });
    
    let allServices = [];
    if (servicesResponse.success && servicesResponse.data) {
      if (servicesResponse.data.services && Array.isArray(servicesResponse.data.services)) {
        allServices = servicesResponse.data.services;
      } else if (Array.isArray(servicesResponse.data)) {
        allServices = servicesResponse.data;
      }
    }
    
    console.log(`📋 Found ${allServices.length} services`);
    
    // Check each service for customer linkage
    const servicesWithCustomerInfo = allServices.filter(service => 
      service.service_AppointmentID || 
      service.account_CustomerID || 
      service.customer_ID || 
      service.customerID
    );
    
    console.log(`📋 ${servicesWithCustomerInfo.length} services have customer linkage`);
    
    // Show sample of services with customer info
    if (servicesWithCustomerInfo.length > 0) {
      console.log('📋 Sample services with customer linkage:');
      servicesWithCustomerInfo.slice(0, 3).forEach((service, i) => {
        console.log(`  Service ${i + 1}:`, {
          id: service.service_ID,
          appointmentId: service.service_AppointmentID,
          customerId: service.account_CustomerID || service.customer_ID || service.customerID,
          title: service.service_Title,
          vehicleId: service.service_VehiculeID
        });
      });
    } else {
      console.log('⚠️ NO SERVICES HAVE CUSTOMER LINKAGE!');
      console.log('📋 Sample services without linkage:');
      allServices.slice(0, 3).forEach((service, i) => {
        console.log(`  Service ${i + 1}:`, {
          id: service.service_ID,
          allKeys: Object.keys(service)
        });
      });
    }
    
    // Check if services are linked via appointments
    const appointmentsResponse = await appointmentApi.getAppointments({
      account_MechanicID: mechanicId
    });
    
    let appointments = [];
    if (appointmentsResponse.success && appointmentsResponse.data?.appointments) {
      appointments = appointmentsResponse.data.appointments;
    }
    
    console.log(`📋 Found ${appointments.length} appointments`);
    
    // Get appointment IDs
    const appointmentIds = appointments.map(a => a.appointment_ID).filter(Boolean);
    console.log('📋 Appointment IDs:', appointmentIds);
    
    // Check which services have appointment IDs that match
    const servicesWithMatchingAppointments = allServices.filter(service => 
      service.service_AppointmentID && appointmentIds.includes(service.service_AppointmentID)
    );
    
    console.log(`📋 ${servicesWithMatchingAppointments.length} services have matching appointment IDs`);
    
    showNotification?.(`
      Services: ${allServices.length}
      With customer linkage: ${servicesWithCustomerInfo.length}
      With matching appointments: ${servicesWithMatchingAppointments.length}
    `, 'info');
    
  } catch (error) {
    console.error('❌ Debug error:', error);
    showNotification?.('Debug failed: ' + error.message, 'error');
  }
};
const loadCustomers = async () => {
  if (!mechanicId) {
    showNotification?.('Mechanic ID not found', 'error');
    return;
  }

  setLoading(true);
  try {
    console.log('🔍 Loading customers for mechanic:', mechanicId);
    
    // Step 1: Get ALL appointments for this mechanic
    const appointmentsResponse = await appointmentApi.getAppointments({
      account_MechanicID: mechanicId
    });
    
    console.log('📋 Appointments response:', appointmentsResponse);

    let appointments = [];
    if (appointmentsResponse.success && appointmentsResponse.data?.appointments) {
      appointments = appointmentsResponse.data.appointments;
    } else if (Array.isArray(appointmentsResponse.data)) {
      appointments = appointmentsResponse.data;
    } else if (Array.isArray(appointmentsResponse)) {
      appointments = appointmentsResponse;
    } else if (appointmentsResponse.appointments) {
      appointments = appointmentsResponse.appointments;
    }

    console.log(`✅ Found ${appointments.length} appointments`);
    console.log('📋 First appointment:', appointments[0]);

    // Step 2: Get ALL services for this mechanic - IMPORTANT: Check for customer linkage
    const servicesResponse = await serviceApi.getServices({
      service_MechanicID: mechanicId
    });
    
    console.log('📋 Services response structure:', servicesResponse);

    let allServices = [];
    if (servicesResponse.success && servicesResponse.data) {
      if (servicesResponse.data.services && Array.isArray(servicesResponse.data.services)) {
        allServices = servicesResponse.data.services;
      } else if (Array.isArray(servicesResponse.data)) {
        allServices = servicesResponse.data;
      } else if (servicesResponse.services) {
        allServices = servicesResponse.services;
      }
    } else if (Array.isArray(servicesResponse)) {
      allServices = servicesResponse;
    }
    
    console.log(`✅ Found ${allServices.length} services`);
    
    // DEBUG: Check service structure for customer linkage
    console.log('🔍 Checking service structure for customer linkage:');
    if (allServices.length > 0) {
      const firstService = allServices[0];
      console.log('📋 First service keys:', Object.keys(firstService));
      console.log('📋 First service customer-related fields:', {
        service_AppointmentID: firstService.service_AppointmentID,
        account_CustomerID: firstService.account_CustomerID,
        customer_ID: firstService.customer_ID,
        customerID: firstService.customerID,
        appointment_ID: firstService.appointment_ID
      });
    }

    // Step 3: Create a map of appointment ID to customer ID
    const appointmentToCustomer = new Map();
    appointments.forEach(appointment => {
      if (appointment.appointment_ID && appointment.account_CustomerID) {
        appointmentToCustomer.set(appointment.appointment_ID, appointment.account_CustomerID);
      }
    });
    
    console.log('📋 Appointment to Customer map:', Object.fromEntries(appointmentToCustomer));
    console.log('📋 Total appointments in map:', appointmentToCustomer.size);

    // Step 4: Try a different approach - Get services with customer info
    let servicesWithCustomerInfo = [];
    try {
      console.log('🔍 Trying to get services with customer info...');
      
      // Try to get services where we can see the relationship
      const detailedResponse = await serviceDetailsApi.getServiceDetails({
        service_MechanicID: mechanicId
      });
      
      console.log('📋 Detailed services response:', detailedResponse);
      
      if (detailedResponse.success && detailedResponse.data) {
        if (detailedResponse.data.services && Array.isArray(detailedResponse.data.services)) {
          servicesWithCustomerInfo = detailedResponse.data.services;
        } else if (Array.isArray(detailedResponse.data)) {
          servicesWithCustomerInfo = detailedResponse.data;
        } else if (detailedResponse.services) {
          servicesWithCustomerInfo = detailedResponse.services;
        }
      }
      
      console.log(`✅ Found ${servicesWithCustomerInfo.length} services with details`);
      
      // Check if these have customer info
      if (servicesWithCustomerInfo.length > 0) {
        const firstDetailedService = servicesWithCustomerInfo[0];
        console.log('📋 First detailed service structure:', {
          keys: Object.keys(firstDetailedService),
          values: firstDetailedService
        });
      }
    } catch (error) {
      console.log('⚠️ Could not get detailed services:', error.message);
    }

    // Step 5: Group appointments by customer
    const customersMap = new Map();
    
    appointments.forEach(appointment => {
      const customerId = appointment.account_CustomerID;
      if (!customerId) return;
      
      if (!customersMap.has(customerId)) {
        customersMap.set(customerId, {
          appointments: [],
          appointmentIds: new Set()
        });
      }
      
      const customerData = customersMap.get(customerId);
      customerData.appointments.push(appointment);
      customerData.appointmentIds.add(appointment.appointment_ID);
    });
    
    console.log(`👥 Found ${customersMap.size} customers with appointments`);

    // Step 6: Process each customer
    const customersList = [];
    
    for (const [customerId, customerData] of customersMap.entries()) {
      try {
        console.log(`\n🔍 Processing customer ${customerId}...`);
        
        // Fetch customer details
        const customerResponse = await customerApi.getCustomers({
          customerID: customerId
        });
        
        console.log(`📋 Customer ${customerId} response:`, customerResponse);
        
        let customerInfo = null;
        if (customerResponse.success && customerResponse.data) {
          // Handle different response structures
          if (customerResponse.data.customers && Array.isArray(customerResponse.data.customers)) {
            customerInfo = customerResponse.data.customers[0];
          } else if (Array.isArray(customerResponse.data)) {
            customerInfo = customerResponse.data[0];
          } else if (typeof customerResponse.data === 'object') {
            customerInfo = customerResponse.data;
          }
        } else if (Array.isArray(customerResponse)) {
          customerInfo = customerResponse[0];
        } else if (customerResponse.customers && Array.isArray(customerResponse.customers)) {
          customerInfo = customerResponse.customers[0];
        }
        
        console.log(`📋 Parsed customer info:`, customerInfo);
        
        // Step 7: Find services for this customer using multiple methods
        
        // Method 1: Check regular services
        const appointmentIdsArray = Array.from(customerData.appointmentIds);
        console.log(`📋 Customer ${customerId} appointment IDs:`, appointmentIdsArray);
        
        let customerServicesList = [];
        
        // Check regular services first
        allServices.forEach((service, index) => {
          const hasAppointmentLink = service.service_AppointmentID && 
                                     appointmentIdsArray.includes(service.service_AppointmentID);
          
          const hasDirectCustomerLink = service.account_CustomerID == customerId || 
                                       service.customer_ID == customerId ||
                                       service.customerID == customerId;
          
          if (hasAppointmentLink || hasDirectCustomerLink) {
            console.log(`  ✓ Found service ${service.service_ID} for customer ${customerId}`);
            customerServicesList.push(service);
          }
        });
        
        // Method 2: Check detailed services
        servicesWithCustomerInfo.forEach((service, index) => {
          const hasAppointmentLink = service.service_AppointmentID && 
                                     appointmentIdsArray.includes(service.service_AppointmentID);
          
          const hasDirectCustomerLink = service.account_CustomerID == customerId || 
                                       service.customer_ID == customerId ||
                                       service.customerID == customerId;
          
          if (hasAppointmentLink || hasDirectCustomerLink) {
            // Check if we already have this service
            const alreadyExists = customerServicesList.some(s => s.service_ID === service.service_ID);
            if (!alreadyExists) {
              console.log(`  ✓ Found detailed service ${service.service_ID} for customer ${customerId}`);
              customerServicesList.push(service);
            }
          }
        });
        
        console.log(`📋 Found ${customerServicesList.length} services for customer ${customerId}`);
        
        // Step 8: If no services found, try to get them via vehicle ownership
        if (customerServicesList.length === 0) {
          console.log(`🔍 Trying to find services via vehicle ownership for customer ${customerId}...`);
          
          // Get vehicles owned by this customer
          try {
            const vehiclesResponse = await vehiculeApi.getVehicles({
              customer_id: customerId
            });
            
            console.log(`📋 Vehicles for customer ${customerId}:`, vehiclesResponse);
            
            if (vehiclesResponse.success && vehiclesResponse.data) {
              let vehicles = [];
              if (Array.isArray(vehiclesResponse.data)) {
                vehicles = vehiclesResponse.data;
              } else if (vehiclesResponse.data.vehicles) {
                vehicles = vehiclesResponse.data.vehicles;
              }
              
              // Get vehicle IDs
              const vehicleIds = vehicles.map(v => v.vehicule_ID || v.id).filter(Boolean);
              console.log(`📋 Vehicle IDs for customer ${customerId}:`, vehicleIds);
              
              // Find services for these vehicles
              if (vehicleIds.length > 0) {
                allServices.forEach(service => {
                  if (vehicleIds.includes(service.service_VehiculeID)) {
                    console.log(`  ✓ Found service ${service.service_ID} via vehicle ${service.service_VehiculeID}`);
                    customerServicesList.push(service);
                  }
                });
              }
            }
          } catch (vehicleError) {
            console.log(`⚠️ Could not get vehicles for customer ${customerId}:`, vehicleError.message);
          }
        }
        
        console.log(`📋 Total services found for customer ${customerId}: ${customerServicesList.length}`);
        
        // Step 9: Calculate stats
        const serviceDates = customerServicesList
          .map(s => s.service_StartDate)
          .filter(Boolean)
          .sort();
        
        const totalSpent = customerServicesList.reduce((sum, s) => 
          sum + (parseFloat(s.service_TotalFees) || 0), 0
        );
        
        // Step 10: Extract customer information - FIXED FIELD NAMES
        const customerName = customerInfo?.accUserName || 
                           customerInfo?.customerName || 
                           customerInfo?.customer_Name || 
                           customerInfo?.name || 
                           `Customer #${customerId}`;
        
        const customerEmail = customerInfo?.accountEmail || 
                            customerInfo?.customerEmail || 
                            customerInfo?.customer_Email || 
                            customerInfo?.email || 
                            '';
        
        // FIXED: Use customerPhoneNumber from API response
        const customerPhone = customerInfo?.accountPhoneNumber || 
                            customerInfo?.accPhoneNumber || 
                            customerInfo?.customerPhoneNumber || // CHANGED FROM customerPhone TO customerPhoneNumber
                            customerInfo?.customerPhone || 
                            customerInfo?.customer_Phone || 
                            customerInfo?.phone || 
                            '';
        
        console.log(`📋 Customer ${customerId} extracted info:`, {
          name: customerName,
          email: customerEmail,
          phone: customerPhone,
          rawData: customerInfo
        });
        
        customersList.push({
          customerID: customerId,
          accID: customerInfo?.accID || customerInfo?.customerID || customerId,
          accUserName: customerName,
          accountEmail: customerEmail,
          accountPhoneNumber: customerPhone, // This will now have the correct phone number
          firstVisit: serviceDates[0] || 'No visits yet',
          lastVisit: serviceDates[serviceDates.length - 1] || 'No visits yet',
          serviceCount: customerServicesList.length,
          totalSpent: totalSpent,
          appointmentCount: customerData.appointments.length,
          appointmentIds: appointmentIdsArray,
          allServices: customerServicesList,
          rawCustomerData: customerInfo
        });
        
        console.log(`✅ Added customer: ${customerName} (${customerServicesList.length} services)`);
        
      } catch (error) {
        console.warn(`❌ Error processing customer ${customerId}:`, error);
        
        // Add placeholder customer
        customersList.push({
          customerID: customerId,
          accID: customerId,
          accUserName: `Customer #${customerId}`,
          accountEmail: '',
          accountPhoneNumber: '',
          firstVisit: 'No visits yet',
          lastVisit: 'No visits yet',
          serviceCount: 0,
          totalSpent: 0,
          appointmentCount: customerData.appointments.length,
          appointmentIds: Array.from(customerData.appointmentIds),
          allServices: [],
          rawCustomerData: null
        });
      }
    }

    // Sort customers by name
    customersList.sort((a, b) => a.accUserName.localeCompare(b.accUserName));
    
    console.log('\n✅ Final customers list:', customersList);
    setCustomers(customersList);

    if (customersList.length === 0) {
      showNotification?.('No customers found with appointments', 'info');
    } else {
      const totalServices = customersList.reduce((sum, c) => sum + c.serviceCount, 0);
      console.log(`📊 Loaded ${customersList.length} customers with ${totalServices} total services`);
      
      if (totalServices === 0) {
        console.log('⚠️ WARNING: No services found for any customers. Possible issues:');
        console.log('   1. Services may not have customer/appointment links');
        console.log('   2. Services may be linked via vehicle ownership instead');
        console.log('   3. Services may not belong to this mechanic');
        
        // Debug: Show what services are available
        console.log('🔍 Available services sample:', allServices.slice(0, 3));
      }
    }

  } catch (error) {
    console.error('❌ Error loading customers:', error);
    showNotification?.('Error loading customers: ' + error.message, 'error');
    setCustomers([]);
  }
  setLoading(false);
};
  /**
   * Load service history for a specific customer
   */
  const loadCustomerServices = async (customerId) => {
    if (!mechanicId) return;

    // Check if we already have services for this customer
    const customer = customers.find(c => c.customerID === customerId);

    if (customer && customer.allServices && customer.allServices.length > 0) {
      console.log(`✅ Using pre-loaded services for customer ${customerId}:`, customer.allServices.length);
      setCustomerServices(prev => ({ ...prev, [customerId]: customer.allServices }));
      return;
    }

    if (customerServices[customerId]) {
      return; // Already loaded
    }

    setLoadingServices(prev => ({ ...prev, [customerId]: true }));

    try {
      console.log(`🔍 Loading services for customer ${customerId}...`);

      // Try multiple approaches to get services

      // Approach 1: Get all services and filter
      const servicesResponse = await serviceApi.getServices({
        service_MechanicID: mechanicId
      });

      let allServices = [];
      if (servicesResponse.success && servicesResponse.data) {
        if (servicesResponse.data.services && Array.isArray(servicesResponse.data.services)) {
          allServices = servicesResponse.data.services;
        } else if (Array.isArray(servicesResponse.data)) {
          allServices = servicesResponse.data;
        } else if (servicesResponse.services) {
          allServices = servicesResponse.services;
        }
      } else if (Array.isArray(servicesResponse)) {
        allServices = servicesResponse;
      }

      // Approach 2: Try detailed services
      let detailedServices = [];
      try {
        const detailedResponse = await serviceDetailsApi.getServiceDetails({
          service_MechanicID: mechanicId
        });

        if (detailedResponse.success && detailedResponse.data) {
          if (Array.isArray(detailedResponse.data)) {
            detailedServices = detailedResponse.data;
          } else if (detailedResponse.data.services) {
            detailedServices = detailedResponse.data.services;
          } else if (detailedResponse.services) {
            detailedServices = detailedResponse.services;
          }
        } else if (Array.isArray(detailedResponse)) {
          detailedServices = detailedResponse;
        }
      } catch (error) {
        console.log('⚠️ Could not load detailed services:', error.message);
      }

      // Combine services
      const combinedServices = detailedServices.length > 0 ? detailedServices : allServices;

      // Get customer's appointment IDs
      const appointmentIds = customer?.appointmentIds || [];

      // Filter services
      const customerServicesList = combinedServices.filter(service => {
        // Check by appointment ID
        if (service.service_AppointmentID && appointmentIds.includes(service.service_AppointmentID)) {
          return true;
        }

        // Check by direct customer ID
        if (service.account_CustomerID == customerId ||
          service.customer_ID == customerId ||
          service.customerID == customerId) {
          return true;
        }

        // Check in detailed service data
        if (service.customer && (
          service.customer.customerID == customerId ||
          service.customer.account_CustomerID == customerId)) {
          return true;
        }

        return false;
      });

      console.log(`✅ Found ${customerServicesList.length} services for customer ${customerId}`);
      setCustomerServices(prev => ({ ...prev, [customerId]: customerServicesList }));

    } catch (error) {
      console.error('Error loading customer services:', error);
      setCustomerServices(prev => ({ ...prev, [customerId]: [] }));
    }

    setLoadingServices(prev => ({ ...prev, [customerId]: false }));
  };

  /**
   * Toggle expanded customer view
   */
  const toggleCustomerExpand = (customerId) => {
    if (expandedCustomer === customerId) {
      setExpandedCustomer(null);
    } else {
      setExpandedCustomer(customerId);
      loadCustomerServices(customerId);
    }
  };

  /**
   * Start editing a customer
   */
 /**
 * Start editing a customer - FIXED PHONE FIELD
 */
const handleStartEdit = (customer, e) => {
  e.stopPropagation();
  setEditingCustomer(customer.customerID);
  
  console.log('✏️ Starting edit for customer:', {
    customerID: customer.customerID,
    accID: customer.accID,
    accUserName: customer.accUserName,
    accountEmail: customer.accountEmail,
    accountPhoneNumber: customer.accountPhoneNumber,
    rawData: customer.rawCustomerData
  });
  
  // Use raw customer data if available for more accurate field names
  const rawData = customer.rawCustomerData || {};
  
  // Try multiple phone number fields - FIXED: Use customerPhoneNumber from API
  const phoneNumber = customer.accountPhoneNumber || 
                     rawData.customerPhoneNumber || // CHANGED: customerPhoneNumber from API
                     rawData.customerPhone || 
                     rawData.phone || 
                     rawData.phoneNumber || 
                     '';
  
  setEditData({
    accUserName: customer.accUserName || rawData.customerName || '',
    accountEmail: customer.accountEmail || rawData.customerEmail || '',
    accountPhoneNumber: phoneNumber,
    accPassword: '', // Leave empty, user can choose to change it
    confirmPassword: '' // For confirmation
  });
  setShowPassword(false);
  setShowConfirmPassword(false);
};

  /**
   * Cancel editing
   */
  const handleCancelEdit = () => {
    setEditingCustomer(null);
    setEditData({});
  };

  /**
   * Save edited customer using your accountApi
   */
  /**
 * Save edited customer using your accountApi
 */
  /**
   * Save edited customer using your accountApi
   */
  const handleSaveEdit = async (customer) => {
    // Validate password if provided
    if (editData.accPassword && editData.accPassword !== editData.confirmPassword) {
      showNotification?.('Passwords do not match', 'error');
      return;
    }

    // Validate password strength if provided
    if (editData.accPassword && editData.accPassword.length < 6) {
      showNotification?.('Password must be at least 6 characters', 'error');
      return;
    }

    setSaving(true);

    try {
      // Try to use the accID from raw data if available
      const customerAccID = customer.rawCustomerData?.accID || customer.accID || customer.customerID;

      // Build the exact structure shown in Postman
      const updateData = {
        accID: customerAccID
      };

      // Only include fields that are actually being changed
      if (editData.accountEmail && editData.accountEmail !== customer.accountEmail) {
        updateData.accountEmail = editData.accountEmail;
      }

      if (editData.accountPhoneNumber !== customer.accountPhoneNumber) {
        updateData.accountPhoneNumber = editData.accountPhoneNumber || '';
      }

      // Only include username if it's actually changing
      if (editData.accUserName && editData.accUserName !== customer.accUserName) {
        updateData.accUserName = editData.accUserName;
      }

      // Only include password if it was changed (as shown in Postman example)
      if (editData.accPassword && editData.accPassword.trim()) {
        updateData.accPassword = editData.accPassword;
      }

      console.log('💾 Updating customer data (PUT request):', updateData);

      // Check if we have any fields to update
      if (Object.keys(updateData).length <= 1) { // Only has accID
        showNotification?.('No changes to save', 'info');
        handleCancelEdit();
        return;
      }

      // Use your accountApi to update the customer with PUT method
      const res = await accountApi.updateAccount(updateData);

      console.log('✅ Customer update response:', res);

      if (res.success || res.success === undefined) {
        // Check if response indicates success
        const successMessage = res.message || 'Customer updated successfully';
        showNotification?.(successMessage, 'success');

        // Clear editing state
        setEditingCustomer(null);
        setEditData({});

        // Refresh the customer list after a short delay
        setTimeout(() => {
          loadCustomers();
        }, 500);

      } else {
        // API returned success: false
        throw new Error(res.message || 'Update failed');
      }

    } catch (error) {
      console.error('❌ Error updating customer:', error);

      // Show specific error message
      let errorMessage = error.message || 'Error updating customer';

      // Check for common errors
      if (errorMessage.includes('401') || errorMessage.includes('Session expired')) {
        errorMessage = 'Your session has expired. Please login again.';
        // Redirect to login or refresh token
        setTimeout(() => {
          window.location.href = '/login';
        }, 2000);
      } else if (errorMessage.includes('404')) {
        errorMessage = 'Update endpoint not found. Please check the API configuration.';
      } else if (errorMessage.includes('Validation error')) {
        errorMessage = 'Please check the data you entered and try again.';
      }

      showNotification?.(errorMessage, 'error');
    }

    setSaving(false);
  };

  /**
   * Open delete confirmation
   */
  const handleDeleteClick = (customer, e) => {
    e.stopPropagation();
    setCustomerToDelete(customer);
    setShowDeleteConfirm(true);
  };

  /**
   * Delete customer using your accountApi
   */
  const handleDeleteCustomer = async () => {
    if (!customerToDelete) return;

    setDeleting(true);

    try {
      console.log('🗑️ Deleting customer:', customerToDelete.customerID);

      // Use your accountApi to delete the customer
      const customerAccID = customerToDelete.rawCustomerData?.accID ||
        customerToDelete.accID ||
        customerToDelete.customerID;

      const res = await accountApi.deleteAccount(customerAccID);

      console.log('✅ Delete response:', res);

      showNotification?.('Customer deleted successfully', 'success');
      setShowDeleteConfirm(false);
      setCustomerToDelete(null);
      loadCustomers(); // Refresh list

    } catch (error) {
      console.error('❌ Error deleting customer:', error);
      showNotification?.(error.message || 'Error deleting customer', 'error');
    }

    setDeleting(false);
  };

  // Filter customers based on search
  const filteredCustomers = customers.filter(c =>
    c.accUserName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.accountEmail?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.accountPhoneNumber?.includes(searchTerm)
  );

  // Format currency
  const formatCurrency = (amount) => {
    return `SAR ${(amount || 0).toFixed(2)}`;
  };

  // Format date
  const formatDate = (dateString) => {
    if (!dateString || dateString === 'No visits yet') return dateString;
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  // Get status badge
  const getStatusBadge = (status) => {
    switch (status) {
      case 3:
        return { text: 'Completed', class: 'bg-green-100 text-green-700' };
      case 2:
        return { text: 'In Progress', class: 'bg-blue-100 text-blue-700' };
      default:
        return { text: 'Pending', class: 'bg-yellow-100 text-yellow-700' };
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-yellow-600">My Customers</h1>
          <p className="text-sm text-gray-500 mt-1">
            View and manage customers who have appointments with you
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
            {filteredCustomers.length} customer{filteredCustomers.length !== 1 ? 's' : ''}
          </span>
          <button
            onClick={loadCustomers}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 bg-yellow-100 text-yellow-700 rounded-xl hover:bg-yellow-200 transition-colors disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Search customers by name, email, or phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400"
          />
        </div>
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-yellow-100 p-12 text-center">
          <Loader2 className="animate-spin mx-auto text-yellow-500 mb-4" size={48} />
          <p className="text-gray-500">Loading customers...</p>
          <p className="text-sm text-gray-400 mt-2">Fetching customers from appointments...</p>
        </div>
      ) : filteredCustomers.length === 0 ? (
        /* Empty State */
        <div className="bg-white rounded-2xl border border-yellow-100 p-12 text-center">
          <Users className="mx-auto mb-4 text-gray-300" size={64} />
          <h3 className="text-lg font-semibold text-gray-700 mb-2">No Customers Found</h3>
          <p className="text-gray-500 mb-4">
            {searchTerm
              ? 'No customers match your search criteria.'
              : 'You don\'t have any customers with appointments yet.'}
          </p>
          <button
            onClick={loadCustomers}
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
          >
            Refresh List
          </button>
        </div>
      ) : (
        /* Customer List */
        <div className="space-y-4">
          {filteredCustomers.map((customer) => {
            const isExpanded = expandedCustomer === customer.customerID;
            const isEditing = editingCustomer === customer.customerID;
            const services = customerServices[customer.customerID] || [];
            const isLoadingServices = loadingServices[customer.customerID];

            return (
              <div
                key={customer.customerID}
                className="bg-white rounded-2xl border border-yellow-100 overflow-hidden shadow-sm hover:shadow-md transition-shadow"
              >
                {/* Customer Header */}
                <div className="p-6">
                  <div className="flex items-start justify-between">
                    <div
                      className="flex items-center gap-4 flex-1 cursor-pointer"
                      onClick={() => !isEditing && toggleCustomerExpand(customer.customerID)}
                    >
                      {/* Avatar */}
                      <div className="w-14 h-14 bg-gradient-to-br from-yellow-400 to-yellow-500 rounded-full flex items-center justify-center shadow-md">
                        <span className="text-white text-xl font-bold">
                          {(customer.accUserName || 'U')[0].toUpperCase()}
                        </span>
                      </div>

                      {/* Customer Info - Edit Mode or Display Mode */}
                      {isEditing ? (
                        <div className="flex-1 space-y-3" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="text"
                            value={editData.accUserName}
                            onChange={(e) => setEditData({ ...editData, accUserName: e.target.value })}
                            placeholder="Customer Name"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-400"
                          />
                          <div className="flex gap-3">
                            <input
                              type="email"
                              value={editData.accountEmail}
                              onChange={(e) => setEditData({ ...editData, accountEmail: e.target.value })}
                              placeholder="Email"
                              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-400"
                            />
                            <div className="relative flex-1">
                              <input
                                type="tel"
                                value={editData.accountPhoneNumber}
                                onChange={(e) => setEditData({ ...editData, accountPhoneNumber: e.target.value })}
                                placeholder="Phone (optional)"
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-400"
                              />
                              <span className="absolute -top-2 right-2 bg-white px-1 text-xs text-gray-400">
                                Optional
                              </span>
                            </div>
                          </div>

                          {/* Password Fields */}
                          <div className="space-y-3 bg-gray-50 p-3 rounded-lg">
                            <div className="flex items-center gap-2 text-sm text-gray-600">
                              <Lock size={14} />
                              <span>Change Password (optional)</span>
                            </div>
                            <div className="relative">
                              <input
                                type={showPassword ? "text" : "password"}
                                value={editData.accPassword}
                                onChange={(e) => setEditData({ ...editData, accPassword: e.target.value })}
                                placeholder="New Password"
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-400 pr-10"
                              />
                              <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                              >
                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                              </button>
                            </div>
                            <div className="relative">
                              <input
                                type={showConfirmPassword ? "text" : "password"}
                                value={editData.confirmPassword}
                                onChange={(e) => setEditData({ ...editData, confirmPassword: e.target.value })}
                                placeholder="Confirm New Password"
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-400 pr-10"
                              />
                              <button
                                type="button"
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                              >
                                {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                              </button>
                            </div>
                            <p className="text-xs text-gray-500">
                              Leave password fields empty to keep current password
                            </p>
                          </div>

                          <div className="flex gap-2">
                            <button
                              onClick={() => handleSaveEdit(customer)}
                              disabled={saving}
                              className="flex items-center gap-1 px-3 py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm"
                            >
                              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                              Save
                            </button>
                            <button
                              onClick={handleCancelEdit}
                              disabled={saving}
                              className="flex items-center gap-1 px-3 py-1.5 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 text-sm"
                            >
                              <X size={14} />
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div>
                          <h3 className="text-lg font-semibold text-gray-800">
                            {customer.accUserName}
                          </h3>
                          <div className="flex flex-wrap gap-4 mt-1 text-sm text-gray-500">
                            {customer.accountEmail && (
                              <span className="flex items-center gap-1">
                                <Mail size={14} />
                                {customer.accountEmail}
                              </span>
                            )}
                            {customer.accountPhoneNumber ? (
                              <span className="flex items-center gap-1">
                                <Phone size={14} />
                                {customer.accountPhoneNumber}
                              </span>
                            ) : (
                              <span className="flex items-center gap-1 text-gray-400 italic">
                                <Phone size={14} />
                                Phone not available
                              </span>
                            )}
                            <span className="flex items-center gap-1 bg-yellow-50 text-yellow-700 px-2 py-0.5 rounded">
                              {customer.appointmentCount} appointment{customer.appointmentCount !== 1 ? 's' : ''}
                            </span>
                            {customer.serviceCount > 0 && (
                              <span className="flex items-center gap-1 bg-green-50 text-green-700 px-2 py-0.5 rounded">
                                {customer.serviceCount} service{customer.serviceCount !== 1 ? 's' : ''}
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Actions & Stats */}
                    <div className="flex items-center gap-4">
                      {/* Action Buttons */}
                      {!isEditing && (
                        <div className="flex gap-2">
                          <button
                            onClick={(e) => handleStartEdit(customer, e)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Edit Customer"
                          >
                            <Edit2 size={18} />
                          </button>
                          <button
                            onClick={(e) => handleDeleteClick(customer, e)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete Customer"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      )}

                      {/* Stats (hidden when editing) */}
                      {!isEditing && (
                        <div className="hidden md:flex items-center gap-6 text-sm">
                          <div className="text-center">
                            <p className="text-gray-400">Services</p>
                            <p className="text-xl font-bold text-yellow-600">{customer.serviceCount}</p>
                          </div>
                          <div className="text-center">
                            <p className="text-gray-400">Total Spent</p>
                            <p className="text-xl font-bold text-green-600">{formatCurrency(customer.totalSpent)}</p>
                          </div>
                        </div>
                      )}

                      {/* Expand Icon */}
                      {!isEditing && (
                        <button
                          onClick={() => toggleCustomerExpand(customer.customerID)}
                          className="p-2 hover:bg-gray-100 rounded-lg"
                        >
                          {isExpanded ? (
                            <ChevronUp size={20} className="text-gray-500" />
                          ) : (
                            <ChevronDown size={20} className="text-gray-500" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Mobile Stats */}
                  {!isEditing && (
                    <div className="flex md:hidden items-center gap-4 mt-4 pt-4 border-t border-gray-100">
                      <div className="flex-1 text-center">
                        <p className="text-xs text-gray-400">Services</p>
                        <p className="text-lg font-bold text-yellow-600">{customer.serviceCount}</p>
                      </div>
                      <div className="flex-1 text-center">
                        <p className="text-xs text-gray-400">Spent</p>
                        <p className="text-lg font-bold text-green-600">{formatCurrency(customer.totalSpent)}</p>
                      </div>
                      <div className="flex-1 text-center">
                        <p className="text-xs text-gray-400">Last Visit</p>
                        <p className="text-sm font-medium text-gray-700">{formatDate(customer.lastVisit)}</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Expanded Content - Service History */}
                {isExpanded && !isEditing && (
                  <div className="border-t border-yellow-100 bg-yellow-50/30 p-6">
                    <h4 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
                      <Wrench size={16} className="text-yellow-500" />
                      Service History ({services.length} services)
                    </h4>

                    {isLoadingServices ? (
                      <div className="text-center py-6">
                        <Loader2 className="animate-spin mx-auto text-yellow-500" size={24} />
                        <p className="text-sm text-gray-500 mt-2">Loading services...</p>
                      </div>
                    ) : services.length === 0 ? (
                      <p className="text-sm text-gray-500 text-center py-6">
                        No service history found for this customer.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {services.map((service, idx) => {
                          const status = getStatusBadge(service.service_Status);
                          return (
                            <div
                              key={service.service_ID || idx}
                              className="bg-white rounded-xl p-4 border border-gray-100 flex items-center justify-between"
                            >
                              <div className="flex items-center gap-4">
                                <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                                  <Car size={20} className="text-yellow-600" />
                                </div>
                                <div>
                                  <p className="font-medium text-gray-800">
                                    {service.service_Title || 'Service'}
                                  </p>
                                  <div className="flex items-center gap-3 text-sm text-gray-500 mt-1">
                                    <span className="flex items-center gap-1">
                                      <Calendar size={12} />
                                      {formatDate(service.service_StartDate) || 'N/A'}
                                    </span>
                                    <span>
                                      {service.service_NbHours || 0} hours
                                    </span>
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-4">
                                <span className={`px-3 py-1 rounded-full text-xs font-medium ${status.class}`}>
                                  {status.text}
                                </span>
                                <span className="font-semibold text-gray-800">
                                  {formatCurrency(service.service_TotalFees)}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Customer Details Summary */}
                    <div className="mt-6 pt-4 border-t border-yellow-200">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <p className="text-gray-400">Customer ID</p>
                          <p className="font-medium text-gray-700">#{customer.customerID}</p>
                        </div>
                        <div>
                          <p className="text-gray-400">First Visit</p>
                          <p className="font-medium text-gray-700">{formatDate(customer.firstVisit)}</p>
                        </div>
                        <div>
                          <p className="text-gray-400">Last Visit</p>
                          <p className="font-medium text-gray-700">{formatDate(customer.lastVisit)}</p>
                        </div>
                        <div>
                          <p className="text-gray-400">Lifetime Value</p>
                          <p className="font-medium text-green-600">{formatCurrency(customer.totalSpent)}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Summary Stats */}
      {!loading && filteredCustomers.length > 0 && (
        <div className="bg-white rounded-2xl border border-yellow-100 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Customer Summary</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="text-center p-4 bg-yellow-50 rounded-xl">
              <Users className="mx-auto text-yellow-500 mb-2" size={24} />
              <p className="text-2xl font-bold text-gray-800">{filteredCustomers.length}</p>
              <p className="text-sm text-gray-500">Total Customers</p>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-xl">
              <Wrench className="mx-auto text-green-500 mb-2" size={24} />
              <p className="text-2xl font-bold text-gray-800">
                {filteredCustomers.reduce((sum, c) => sum + c.serviceCount, 0)}
              </p>
              <p className="text-sm text-gray-500">Total Services</p>
            </div>
            <div className="text-center p-4 bg-blue-50 rounded-xl">
              <Calendar className="mx-auto text-blue-500 mb-2" size={24} />
              <p className="text-2xl font-bold text-gray-800">
                {filteredCustomers.reduce((sum, c) => sum + c.appointmentCount, 0)}
              </p>
              <p className="text-sm text-gray-500">Total Appointments</p>
            </div>
            <div className="text-center p-4 bg-purple-50 rounded-xl">
              <span className="text-purple-500 text-2xl mb-2 block">$</span>
              <p className="text-2xl font-bold text-gray-800">
                {formatCurrency(filteredCustomers.reduce((sum, c) => sum + c.totalSpent, 0))}
              </p>
              <p className="text-sm text-gray-500">Total Revenue</p>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && customerToDelete && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full mx-4 shadow-xl">
            <div className="text-center">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Trash2 className="w-8 h-8 text-red-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Delete Customer?</h3>
              <p className="text-gray-600 mb-6">
                Are you sure you want to delete customer
                <br />
                <span className="font-medium">"{customerToDelete.accUserName}"</span>?
                <br />
                <span className="text-red-600 text-sm">This action cannot be undone.</span>
              </p>

              <div className="flex gap-3 justify-center">
                <button
                  onClick={() => {
                    setShowDeleteConfirm(false);
                    setCustomerToDelete(null);
                  }}
                  disabled={deleting}
                  className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteCustomer}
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

export default CustomersPage;