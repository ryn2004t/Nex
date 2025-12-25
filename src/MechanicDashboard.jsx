import React, { useState, useEffect ,useRef} from 'react';
import UploadMediaPage from './UploadMediaPage';
import AppointmentsPage from './AppointmentsPage';
import ServiceHistoryPage from './ServiceHistoryPage';
import CustomersPage from './CustomersPage';
import {
  LayoutDashboard, Calendar, Users, History, Tag, Settings,
  LogOut, Loader2,ChevronLeft, Menu, Bell, Search, Star, CheckCircle,
  Plus, Eye, Trash2, X, Image,Upload, UserPlus, Video, AlertTriangle, AlertCircle,
  Edit2, Clock, MapPin, Phone, Mail, DollarSign, TrendingUp, Package,
  Save, Check, Filter, Car,MessageSquare,User, RefreshCw, ChevronDown, ChevronUp,Wrench
} from 'lucide-react';

import { API_BASE_URL } from './api/config';
import { mechanicDashboardApi, vehiculeApi, appointmentApi, customerApi, serviceApi, offerApi, mediaApi, workshopApi, reminderApi } from './api';

/**
 * Helper function to make API calls with proper error handling
 */
const apiCall = async (endpoint, options = {}) => {
  try {
    const url = `${API_BASE_URL}/${endpoint}`;
    console.log('API Call:', url, options);

    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log('API Response:', data);

    return data;
  } catch (error) {
    console.error('API Error:', error);
    throw error;
  }
};

/**
 * MechanicDashboard Component
 */
const MechanicDashboard = ({ user, onLogout }) => {
  const [currentUser, setCurrentUser] = useState(user);
  const [activePage, setActivePage] = useState('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState(null);

  const [dashboardData, setDashboardData] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [services, setServices] = useState([]);
  const [offers, setOffers] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [workshopSettings, setWorkshopSettings] = useState(null);
  const [adminUser, setAdminUser] = useState(null);

  // Load admin user details from the correct endpoint
  useEffect(() => {
    loadAdminUser();
  }, []);

  // Update user when prop changes
  useEffect(() => {
    if (user) setCurrentUser(user);
  }, [user]);

  // Load data when page changes
  useEffect(() => {
    if (currentUser) loadData();
  }, [activePage, currentUser]);

  const loadAdminUser = async () => {
    try {
      const response = await apiCall('mechanic/admin_detail.php', { method: 'GET' });
      console.log('Admin User Response:', response);

      let adminData = null;

      // Handle "accounts" array nested in data
      if (response?.data?.accounts && Array.isArray(response.data.accounts) && response.data.accounts.length > 0) {
        adminData = response.data.accounts[0];
      }
      // Handle direct array
      else if (Array.isArray(response) && response.length > 0) {
        adminData = response[0];
      }
      // Handle data as array
      else if (response?.data && Array.isArray(response.data) && response.data.length > 0) {
        adminData = response.data[0];
      }
      // Handle data as object
      else if (response?.data && typeof response.data === 'object') {
        adminData = response.data;
      }
      // Handle direct object
      else if (response && typeof response === 'object') {
        adminData = response;
      }

      if (adminData) {
        setAdminUser({
          accountEmail: adminData.accountEmail || adminData.email || adminData.admin_email || '',
          accPhoneNumber: adminData.accPhoneNumber || adminData.accountPhoneNumber || adminData.phone || adminData.admin_phone || '',
          accUserName: adminData.accUserName || adminData.name || adminData.admin_name || 'Admin'
        });
      }
    } catch (error) {
      console.error('Error loading admin user:', error);
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const mechanicId = currentUser?.accID;

      if (!mechanicId) {
        throw new Error('Mechanic ID not found');
      }

      switch (activePage) {
        case 'dashboard':
          await loadDashboardData(mechanicId);
          break;

        case 'appointments':
          await loadAppointments(mechanicId);
          break;

        case 'customers':
        
          break;

        case 'services':
          await loadServices(mechanicId);
          break;

        case 'offers':
          await loadOffers(mechanicId);
          break;

        case 'reminders':
          await loadReminders(mechanicId);
          break;

        case 'settings':
          await loadWorkshopSettings(mechanicId);
          break;

        default:
          // Load dashboard by default
          await loadDashboardData(mechanicId);
          break;
      }
    } catch (error) {
      console.error('Error loading data:', error);
      showNotification('Error loading data: ' + error.message, 'error');
    }
    setLoading(false);
  };

  const loadDashboardData = async (mechanicId) => {
    try {
      console.log('🔄 Loading dashboard data for mechanic:', mechanicId);

      // fetch in parallel
      const [
        customersRes,
        todayAppointmentsRes,
        futureAppointmentsRes,
        pendingRes,
        progressRes,
        completedRes
      ] = await Promise.all([
        mechanicDashboardApi.getCustomersCount(mechanicId),
        mechanicDashboardApi.getTodayAppointments(mechanicId),
        mechanicDashboardApi.getFutureAppointmentsCount(mechanicId),
        mechanicDashboardApi.getServiceCountByStatus(mechanicId, 1),
        mechanicDashboardApi.getServiceCountByStatus(mechanicId, 2),
        mechanicDashboardApi.getServiceCountByStatus(mechanicId, 3)
      ]);

      console.log('📊 Dashboard API Responses (JSON):', {
        customers: JSON.stringify(customersRes),
        today: JSON.stringify(todayAppointmentsRes),
        future: JSON.stringify(futureAppointmentsRes),
        pending: JSON.stringify(pendingRes),
        progress: JSON.stringify(progressRes),
        completed: JSON.stringify(completedRes)
      });

      // Helper to extract count safely from various possible structures
      const getCount = (res) => {
        if (res === undefined || res === null) return 0;
        if (typeof res === 'number') return res;

        // 1. Check direct properties
        if (res.count !== undefined) return parseInt(res.count) || 0;
        if (res.total !== undefined) return parseInt(res.total) || 0;
        if (res.total_count !== undefined) return parseInt(res.total_count) || 0;

        // 2. Check inner data object
        const target = res.data;
        if (target) {
          if (typeof target === 'number') return target;

          if (Array.isArray(target)) {
            // If array of objects, take the first one's count or just length
            if (target.length > 0 && typeof target[0] === 'object') {
              if (target[0].count !== undefined) return parseInt(target[0].count) || 0;
              if (target[0].total !== undefined) return parseInt(target[0].total) || 0;
            }
            return target.length;
          }

          if (typeof target === 'object') {
            if (target.count !== undefined) return parseInt(target.count) || 0;
            if (target.total !== undefined) return parseInt(target.total) || 0;
            if (target.total_count !== undefined) return parseInt(target.total_count) || 0;

            // Scan keys for anything with 'count' or 'total'
            for (const key in target) {
              if (key.toLowerCase().includes('count') || key.toLowerCase().includes('total')) {
                return parseInt(target[key]) || 0;
              }
            }
          }
        }

        // 3. Scan top-level keys if no data object found or it was empty
        if (typeof res === 'object') {
          for (const key in res) {
            if (key.toLowerCase().includes('count') || key.toLowerCase().includes('total')) {
              if (typeof res[key] === 'number' || (typeof res[key] === 'string' && !isNaN(res[key]))) {
                return parseInt(res[key]) || 0;
              }
            }
          }
        }

        return 0;
      };

      // Safely extract appointments list
      const todayAppointments = Array.isArray(todayAppointmentsRes)
        ? todayAppointmentsRes
        : (todayAppointmentsRes?.data || []);

      setDashboardData({
        totalCustomers: getCount(customersRes),
        todayAppointments: todayAppointments.length, // List length is most accurate
        futureAppointments: getCount(futureAppointmentsRes),
        pendingServices: getCount(pendingRes),
        inProgressServices: getCount(progressRes),
        completedServices: getCount(completedRes),
        appointmentsList: todayAppointments
      });

    } catch (error) {
      console.error('❌ Error loading dashboard stats:', error);
      showNotification('Failed to load dashboard statistics', 'error');
    }
  };


  const loadAppointments = async (mechanicId) => {
    try {
      const data = await appointmentApi.getAppointments({ appointment_MechanicID: mechanicId });
      // Robustly parse appointments from various potential structures
      let apps = [];
      if (Array.isArray(data)) apps = data;
      else if (data.data?.appointments) apps = data.data.appointments;
      else if (data.data && Array.isArray(data.data)) apps = data.data;
      else if (data.appointments) apps = data.appointments;
      else if (data.success && Array.isArray(data.data)) apps = data.data;

      setAppointments(apps || []);
    } catch (error) {
      console.error("Failed to load appointments", error);
    }
  };

  const loadCustomers = async () => {
    try {
      // Instead of directly getting customers, get appointments to find mechanic's customers
      const appointmentsRes = await apiCall(`appointment/appointment_select.php?appointment_MechanicID=${mechanicId}`);

      console.log('📋 Appointments for mechanic:', appointmentsRes);

      let appointmentsList = [];
      if (appointmentsRes.success && appointmentsRes.data?.appointments) {
        appointmentsList = appointmentsRes.data.appointments;
      } else if (Array.isArray(appointmentsRes.data)) {
        appointmentsList = appointmentsRes.data;
      } else if (Array.isArray(appointmentsRes)) {
        appointmentsList = appointmentsRes;
      }

      // Extract unique customers from appointments
      const uniqueCustomers = new Map();

      appointmentsList.forEach(appointment => {
        // Robust extraction of customer data
        const customer = appointment.customer || {};
        const customerId = customer.accID || customer.customerID || appointment.account_CustomerID || appointment.customerID;
        const customerName = customer.accUserName || customer.customerName || appointment.accUserName || appointment.customerName || `Customer #${customerId}`;

        if (customerId && !uniqueCustomers.has(customerId)) {
          uniqueCustomers.set(customerId, {
            accID: customerId,
            displayName: customerName,
            accountEmail: customer.accountEmail || customer.email || appointment.accountEmail || appointment.email || '',
            accountPhoneNumber: customer.accountPhoneNumber || customer.phone || appointment.accPhoneNumber || appointment.phone || ''
          });
        }
      });

      setCustomers(Array.from(uniqueCustomers.values()));

    } catch (error) {
      console.error('Error loading customers:', error);
      showNotification('Error loading customers', 'error');
    }
  };

  const loadServices = async (mechanicId) => {
    try {
      const data = await serviceApi.getServices({ service_MechanicID: mechanicId });
      const list = data.services || data.data?.services || (Array.isArray(data) ? data : []) || [];
      setServices(list);
    } catch (error) {
      console.error("Failed to load services", error);
    }
  };

  const loadOffers = async (mechanicId) => {
    try {
      const data = await apiCall(`offer/offer_select.php?serviceOffer_MechanicID=${mechanicId}`);
      console.log('📋 Offers loaded:', data);

      let list = [];
      // Handle various possible response structures
      if (data.success && data.data) {
        if (Array.isArray(data.data)) {
          list = data.data;
        } else if (data.data.offers && Array.isArray(data.data.offers)) {
          list = data.data.offers;
        } else if (data.data.serviceOffers && Array.isArray(data.data.serviceOffers)) {
          list = data.data.serviceOffers;
        }
      } else if (data.offers && Array.isArray(data.offers)) {
        list = data.offers;
      } else if (data.serviceOffers && Array.isArray(data.serviceOffers)) {
        list = data.serviceOffers;
      } else if (Array.isArray(data)) {
        list = data;
      }

      console.log('✅ Parsed offers:', list);
      setOffers(list);
    } catch (error) {
      console.error("Failed to load offers", error);
      setOffers([]);
    }
  };

  const loadReminders = async (mechanicId) => {
    try {
      const data = await reminderApi.getReminders({ account_MechanicID: mechanicId });
      const list = data.reminders || data.data?.reminders || (Array.isArray(data) ? data : []) || [];
      setReminders(list);
    } catch (error) {
      console.error("Failed to load reminders", error);
    }
  };

  const loadWorkshopSettings = async (mechanicId) => {
    try {
      const data = await workshopApi.getWorkshop(null, mechanicId);
      setWorkshopSettings(data || null);
    } catch (error) {
      console.error("Failed to load workshop settings", error);
    }
  };

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleLogout = () => {
    if (onLogout) {
      onLogout();
    } else {
      localStorage.removeItem('nexfixUser');
      localStorage.removeItem('nexfixToken');
      window.location.reload();
    }
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'appointments', label: 'My Appointments', icon: Calendar },
    { id: 'customers', label: 'My Customers', icon: Users },
    { id: 'services', label: 'Service History', icon: History },
    { id: 'media', label: 'Upload Media', icon: Image },
    { id: 'offers', label: 'Send Offers', icon: Tag },
    { id: 'reminders', label: 'Reminders', icon: Bell },
    { id: 'settings', label: 'Workshop Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-yellow-50/50 to-orange-50/30 flex flex-col">
      {notification && (
        <div className={`fixed top-4 right-4 z-50 px-6 py-3 rounded-xl shadow-lg ${notification.type === 'error' ? 'bg-red-500' : 'bg-green-500'} text-white flex items-center gap-2`}>
          {notification.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle size={18} />}
          {notification.message}
        </div>
      )}

      {mobileSidebarOpen && <div className="fixed inset-0 bg-black/50 z-30 lg:hidden" onClick={() => setMobileSidebarOpen(false)} />}

      <aside className={`fixed left-0 top-0 h-full bg-yellow-50 border-r border-yellow-100 transition-all duration-300 z-40 flex flex-col ${sidebarCollapsed ? 'w-20' : 'w-64'} ${mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="p-4 border-b border-yellow-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-yellow-400 rounded-xl flex items-center justify-center">
              <span className="text-lg font-bold text-white">N</span>
            </div>
            {!sidebarCollapsed && (
              <div>
                <h1 className="font-bold text-gray-800">NEXFIX</h1>
                <p className="text-xs text-gray-500">Mechanic Portal</p>
              </div>
            )}
            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="ml-auto p-2 hover:bg-yellow-100 rounded-lg hidden lg:block"
            >
              <ChevronLeft className={`w-5 h-5 text-gray-600 transition-transform ${sidebarCollapsed ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setActivePage(item.id);
                setMobileSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activePage === item.id ? 'bg-yellow-400 text-gray-900 shadow-lg' : 'text-gray-600 hover:bg-yellow-100'}`}
            >
              <item.icon size={20} />
              {!sidebarCollapsed && <span className="font-medium">{item.label}</span>}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-yellow-100">
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-3 text-gray-600 hover:bg-red-50 hover:text-red-600 rounded-xl w-full"
          >
            <LogOut size={18} />
            {!sidebarCollapsed && <span className="font-medium">Logout</span>}
          </button>
        </div>

        {!sidebarCollapsed && adminUser && (
          <div className="p-4 border-t border-yellow-100 text-center">
            <p className="text-xs text-gray-500 mb-1">Contact Admin</p>
            <p className="text-xs text-yellow-600 font-medium">{adminUser.accountEmail}</p>
            <p className="text-xs text-gray-500">{adminUser.accPhoneNumber}</p>
            <a
              href="https://its4solution.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-blue-500 hover:underline mt-2 block"
            >
              Developed by ITS4Solution.com
            </a>
          </div>
        )}
      </aside>

      <main className={`flex-1 flex flex-col transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-20' : 'lg:ml-64'}`}>
        <header className="bg-white/80 backdrop-blur-sm border-b border-gray-100 px-6 py-4 sticky top-0 z-30">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileSidebarOpen(true)}
                className="lg:hidden p-2 hover:bg-gray-100 rounded-lg"
              >
                <Menu size={20} className="text-gray-600" />
              </button>
              <div>
                <h2 className="text-lg font-semibold text-gray-800">
                  {currentUser?.accUserName || 'Mechanic'}
                </h2>
                <p className="text-sm text-gray-500">
                  {workshopSettings?.workshop_Name || 'My Workshop'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <button className="p-2 hover:bg-gray-100 rounded-xl relative">
                <Bell size={18} className="text-gray-600" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
              </button>
              <div className="hidden lg:flex items-center gap-3 pl-4 border-l border-gray-200">
                <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center">
                  <span className="font-bold text-yellow-600">
                    {currentUser?.accUserName?.charAt(0) || 'M'}
                  </span>
                </div>
                <div>
                  <span className="font-medium text-gray-700 block">
                    {currentUser?.accUserName}
                  </span>
                  <button
                    onClick={handleLogout}
                    className="text-xs text-red-500 hover:underline"
                  >
                    Logout
                  </button>
                </div>
              </div>
            </div>
          </div>
        </header>

        <div className="flex-1 p-6">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="w-8 h-8 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : (
            <>
              {activePage === 'dashboard' && <DashboardPage data={dashboardData} mechanicId={currentUser?.accID} />}
              {activePage === 'appointments' && <AppointmentsPage appointments={appointments} mechanicId={currentUser?.accID} onRefresh={loadData} showNotification={showNotification} />}

              {activePage === 'customers' && <CustomersPage mechanicId={currentUser?.accID} showNotification={showNotification} />}              {activePage === 'services' && <ServiceHistoryPage services={services} mechanicId={currentUser?.accID} onRefresh={loadData} showNotification={showNotification} />}
              {activePage === 'media' && <UploadMediaPage mechanicId={currentUser?.accID} showNotification={showNotification} />}
              {activePage === 'offers' && <OffersPage offers={offers} mechanicId={currentUser?.accID} onRefresh={loadData} showNotification={showNotification} />}
              {activePage === 'reminders' && <MechanicReminderPage mechanicId={currentUser?.accID} showNotification={showNotification} />}
              {activePage === 'settings' && <WorkshopSettingsPage user={currentUser} showNotification={showNotification} />}
            </>
          )}
        </div>

        {/* Footer - Always show admin contact info */}
        <footer className="bg-yellow-50 border-t border-yellow-200 p-4 text-center">
          {adminUser ? (
            <>
              <p className="text-sm text-gray-600">
                <span className="font-medium">Contact Admin:</span> {adminUser.accountEmail} | {adminUser.accPhoneNumber}
              </p>
              <a
                href="https://its4solution.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-blue-500 hover:underline mt-1 inline-block"
              >
                Developed by ITS4Solution.com
              </a>
            </>
          ) : (
            <p className="text-sm text-gray-500">Loading admin information...</p>
          )}
        </footer>
      </main>
    </div>
  );
};

// Enhanced DashboardPage with API data
const DashboardPage = ({ data, mechanicId }) => {
  const stats = [
    {
      label: "Total Customers",
      value: data?.totalCustomers || 0,
      icon: Users,
      color: 'bg-blue-100 text-blue-600',
      change: "+12%"
    },
    {
      label: "Today's Appointments",
      value: data?.todayAppointments || 0,
      icon: Calendar,
      color: 'bg-yellow-100 text-yellow-600'
    },
    {
      label: 'Future Appointments',
      value: data?.futureAppointments || 0,
      icon: Calendar,
      color: 'bg-purple-100 text-purple-600'
    },
    {
      label: 'Revenue',
      value: "SAR 12,450",
      icon: DollarSign,
      color: 'bg-green-100 text-green-600',
      change: "+15%"
    },
  ];

  const serviceStats = [
    {
      label: 'Pending Services',
      value: data?.pendingServices || 0,
      color: 'bg-yellow-100 text-yellow-600'
    },
    {
      label: 'In Progress',
      value: data?.inProgressServices || 0,
      color: 'bg-blue-100 text-blue-600'
    },
    {
      label: 'Completed',
      value: data?.completedServices || 0,
      color: 'bg-green-100 text-green-600'
    }
  ];

  const getStatusBadge = (status) => {
    if (status === 2) return <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">In Progress</span>;
    if (status === 3) return <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">Done</span>;
    return <span className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-xs font-medium">Scheduled</span>;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-yellow-600">Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">Overview of your workshop activity</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <div key={i} className="bg-white rounded-2xl p-6 border border-yellow-200 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${stat.color}`}>
                <stat.icon size={24} />
              </div>
              {stat.change && (
                <span className={`text-sm font-medium ${stat.change.startsWith('+') ? 'text-green-600' : 'text-red-600'}`}>
                  {stat.change}
                </span>
              )}
            </div>
            <p className="text-sm text-gray-600 mb-1">{stat.label}</p>
            <p className="text-3xl font-bold text-gray-800">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-yellow-200 overflow-hidden">
          <div className="p-6 border-b border-yellow-100 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-yellow-600">Today's Appointments</h2>
            <span className="text-sm text-gray-500">{data?.appointmentsList?.length || 0} total</span>
          </div>
          <div className="p-4">
            {data?.appointmentsList && data.appointmentsList.length > 0 ? (
              <div className="space-y-4">
                {data.appointmentsList.slice(0, 5).map((apt, i) => (
                  <div key={i} className="flex items-center justify-between p-3 hover:bg-yellow-50/30 rounded-xl">
                    <div>
                      <p className="font-medium text-gray-800">
                        {apt.customer?.accUserName || apt.accUserName || apt.customerName || 'Customer'}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <Clock size={12} className="text-gray-400" />
                        <p className="text-xs text-gray-500">
                          {apt.appointment_Time || 'N/A'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {getStatusBadge(apt.appointment_Status)}
                      <div className="w-2 h-2 rounded-full bg-gray-300"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Calendar className="mx-auto mb-4 text-gray-300" size={48} />
                <p className="text-gray-500">No appointments scheduled for today</p>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-yellow-200 overflow-hidden">
          <div className="p-6 border-b border-yellow-100">
            <h2 className="text-xl font-semibold text-yellow-600">Service Status</h2>
          </div>
          <div className="p-6 space-y-6">
            {serviceStats.map((stat, index) => (
              <div key={index}>
                <div className="flex justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">{stat.label}</span>
                  <span className={`text-sm font-bold ${stat.color.split(' ')[1]}`}>
                    {stat.value}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${stat.color.split(' ')[0]}`}
                    style={{ width: `${Math.min(100, (stat.value || 0) * 20)}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};


// APPOINTMENTS PAGE - Updated to match your API


// SERVICE HISTORY PAGE


// UPLOAD MEDIA PAGE








// OFFERS PAGE - Updated to match your API
const OffersPage = ({ offers, mechanicId, onRefresh, showNotification }) => {
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    serviceOffer_Title: '',
    serviceOffer_Description: '',
    serviceOfferDiscountType: 'Percentage',
    serviceOffer_DiscountValue: '',
    serviceOffer_StartDate: '',
    serviceOffer_EndDate: '',
    serviceOfferIsActive: 1
  });
  const [editingOffer, setEditingOffer] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Filter states - ENHANCED WITH DATE FILTERS
  const [searchTerm, setSearchTerm] = useState('');
  const [filterActive, setFilterActive] = useState('all'); // 'all', 'active', 'inactive'
  const [dateFilterType, setDateFilterType] = useState('any'); // 'any', 'start_date', 'end_date', 'range'
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState('serviceOffer_ID');
  const [sortOrder, setSortOrder] = useState('DESC');

  const handleSubmit = async () => {
    if (!formData.serviceOffer_Title || !formData.serviceOffer_DiscountValue || !formData.serviceOffer_StartDate || !formData.serviceOffer_EndDate) {
      showNotification('Please fill all required fields', 'error');
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        serviceOffer_MechanicID: parseInt(mechanicId),
        ...formData,
        serviceOffer_DiscountValue: parseFloat(formData.serviceOffer_DiscountValue)
      };

      if (editingOffer) {
        payload.serviceOffer_ID = editingOffer.serviceOffer_ID;
      }

      const endpoint = editingOffer ? 'offer/offer_update.php' : 'offer/offer_new.php';

      const response = await apiCall(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      if (response.success) {
        showNotification(editingOffer ? 'Offer updated successfully' : 'Offer created successfully');
        setShowModal(false);
        resetForm();
        onRefresh();
      } else {
        throw new Error(response.message || 'Error saving offer');
      }
    } catch (error) {
      showNotification(error.message || 'Error saving offer', 'error');
    }

    setSubmitting(false);
  };

  const handleDelete = async (offerId) => {
    if (!window.confirm('Are you sure you want to delete this offer?')) return;

    try {
      const response = await apiCall('offer/offer_delete.php', {
        method: 'DELETE',
        body: JSON.stringify({ serviceOffer_ID: offerId })
      });

      if (response.success) {
        showNotification('Offer deleted');
        onRefresh();
      } else {
        throw new Error(response.message || 'Error deleting offer');
      }
    } catch (error) {
      showNotification(error.message || 'Error deleting offer', 'error');
    }
  };

  const openEditModal = (offer) => {
    setEditingOffer(offer);
    setFormData({
      serviceOffer_Title: offer.serviceOffer_Title || '',
      serviceOffer_Description: offer.serviceOffer_Description || '',
      serviceOfferDiscountType: offer.serviceOfferDiscountType || 'Percentage',
      serviceOffer_DiscountValue: offer.serviceOffer_DiscountValue || '',
      serviceOffer_StartDate: offer.serviceOffer_StartDate || '',
      serviceOffer_EndDate: offer.serviceOffer_EndDate || '',
      serviceOfferIsActive: parseInt(offer.serviceOfferIsActive) || 0
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setEditingOffer(null);
    setFormData({
      serviceOffer_Title: '',
      serviceOffer_Description: '',
      serviceOfferDiscountType: 'Percentage',
      serviceOffer_DiscountValue: '',
      serviceOffer_StartDate: '',
      serviceOffer_EndDate: '',
      serviceOfferIsActive: 1
    });
  };

  // Function to filter offers based on date criteria
  const filterOffersByDate = (offer) => {
    if (dateFilterType === 'any') return true;
    
    const startDate = new Date(offer.serviceOffer_StartDate);
    const endDate = new Date(offer.serviceOffer_EndDate);
    const today = new Date();
    
    switch (dateFilterType) {
      case 'start_date':
        if (!dateFrom) return true;
        return startDate >= new Date(dateFrom);
        
      case 'end_date':
        if (!dateFrom) return true;
        return endDate <= new Date(dateFrom);
        
      case 'range':
        if (!dateFrom || !dateTo) return true;
        const fromDate = new Date(dateFrom);
        const toDate = new Date(dateTo);
        return startDate >= fromDate && endDate <= toDate;
        
      case 'active_now':
        return startDate <= today && endDate >= today;
        
      case 'upcoming':
        return startDate > today;
        
      case 'expired':
        return endDate < today;
        
      default:
        return true;
    }
  };

  // Get status text based on dates
  const getOfferStatus = (offer) => {
    const startDate = new Date(offer.serviceOffer_StartDate);
    const endDate = new Date(offer.serviceOffer_EndDate);
    const today = new Date();
    
    if (startDate > today) return 'Upcoming';
    if (endDate < today) return 'Expired';
    return 'Active';
  };

  const filteredOffers = Array.isArray(offers) ? offers
    .filter(offer => {
      // Search filter
      const matchesSearch = !searchTerm ||
        offer.serviceOffer_Title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        offer.serviceOffer_Description?.toLowerCase().includes(searchTerm.toLowerCase());

      // Active filter
      const matchesActive = filterActive === 'all' ||
        (filterActive === 'active' && offer.serviceOfferIsActive == 1) ||
        (filterActive === 'inactive' && offer.serviceOfferIsActive != 1);

      // Date filter
      const matchesDate = filterOffersByDate(offer);

      return matchesSearch && matchesActive && matchesDate;
    })
    .sort((a, b) => {
      let aVal = a[sortBy];
      let bVal = b[sortBy];

      if (sortBy.includes('Date')) {
        aVal = new Date(aVal);
        bVal = new Date(bVal);
      }

      if (sortOrder === 'ASC') {
        return aVal > bVal ? 1 : -1;
      } else {
        return aVal < bVal ? 1 : -1;
      }
    }) : [];

  // Reset date filters when changing date filter type
  const handleDateFilterTypeChange = (type) => {
    setDateFilterType(type);
    // Reset dates when switching to types that don't need them
    if (type === 'active_now' || type === 'upcoming' || type === 'expired') {
      setDateFrom('');
      setDateTo('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-yellow-600">Special Offers</h1>
          <p className="text-sm text-gray-500 mt-1">Create and manage promotional offers</p>
        </div>
        <button onClick={() => { resetForm(); setShowModal(true); }}
          className="flex items-center gap-2 px-6 py-3 bg-yellow-400 text-gray-900 rounded-xl font-medium hover:bg-yellow-500 shadow-sm transition-all">
          <Plus size={20} />Create Offer
        </button>
      </div>

      {/* Enhanced Search & Filter Bar with Date Filters */}
      <div className="bg-white rounded-2xl p-6 border border-yellow-200 shadow-sm space-y-4">
        {/* Search Row */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search offers by title or description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 border border-yellow-200 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 outline-none"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter size={18} className="text-gray-500" />
            <select
              value={filterActive}
              onChange={(e) => setFilterActive(e.target.value)}
              className="px-4 py-3 border border-yellow-200 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 outline-none min-w-[140px]">
              <option value="all">All Offers</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>
          </div>
        </div>

        {/* Date Filter Row */}
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
          <div>
            <label className="block text-sm text-gray-600 mb-1">Date Filter</label>
            <select
              value={dateFilterType}
              onChange={(e) => handleDateFilterTypeChange(e.target.value)}
              className="w-full px-4 py-3 border border-yellow-200 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 outline-none">
              <option value="any">Any Date</option>
              <option value="start_date">Start Date From</option>
              <option value="end_date">End Date Before</option>
              <option value="range">Date Range</option>
              
            </select>
          </div>

          {/* Date From Field - Show based on selected filter */}
          {(dateFilterType === 'start_date' || dateFilterType === 'range' || dateFilterType === 'end_date') && (
            <div>
              <label className="block text-sm text-gray-600 mb-1">
                {dateFilterType === 'start_date' ? 'Start From' : 
                 dateFilterType === 'end_date' ? 'End Before' : 'From Date'}
              </label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full px-4 py-3 border border-yellow-200 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 outline-none"
              />
            </div>
          )}

          {/* Date To Field - Only show for range */}
          {dateFilterType === 'range' && (
            <div>
              <label className="block text-sm text-gray-600 mb-1">To Date</label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full px-4 py-3 border border-yellow-200 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 outline-none"
              />
            </div>
          )}

          {/* Clear Date Filters Button */}
          {(dateFrom || dateTo || dateFilterType !== 'any') && (
            <div className="flex items-end">
              <button
                onClick={() => {
                  setDateFilterType('any');
                  setDateFrom('');
                  setDateTo('');
                }}
                className="px-4 py-3 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-colors w-full">
                Clear Dates
              </button>
            </div>
          )}
        </div>

        {/* Sort Row */}
      
      </div>

      {/* Results Summary */}
      <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="text-sm">
            <span className="font-medium">{filteredOffers.length}</span> offers found
          </div>
          {dateFilterType !== 'any' && (
            <div className="text-sm text-gray-600">
              <span className="font-medium">Filter:</span> {dateFilterType.replace('_', ' ')}
              {dateFrom && ` from ${dateFrom}`}
              {dateTo && ` to ${dateTo}`}
            </div>
          )}
        </div>
        <button
          onClick={() => {
            setSearchTerm('');
            setFilterActive('all');
            setDateFilterType('any');
            setDateFrom('');
            setDateTo('');
          }}
          className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 hover:bg-yellow-100 rounded-lg transition-colors">
          Clear All Filters
        </button>
      </div>

      {/* Offers Table */}
      <div className="bg-white rounded-2xl border border-yellow-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-yellow-50 border-b border-yellow-100">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Title</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Discount</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Description</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Start Date</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">End Date</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Status</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Active</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredOffers.map((offer, i) => {
                const status = getOfferStatus(offer);
                const statusColor = status === 'Active' ? 'green' : status === 'Upcoming' ? 'blue' : 'gray';
                
                return (
                  <tr key={i} className="border-b border-yellow-50 hover:bg-yellow-50/30">
                    <td className="px-6 py-4 font-medium text-gray-800">{offer.serviceOffer_Title}</td>
                    <td className="px-6 py-4 text-gray-600">
                      <span className="font-semibold">
                        {offer.serviceOffer_DiscountValue}
                        {(offer.serviceOfferDiscountType || offer.serviceOffer_DiscountType) === 'Percentage' ? '%' : ' SAR'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      {offer.serviceOffer_Description ? (
                        <span className="text-sm line-clamp-1" title={offer.serviceOffer_Description}>
                          {offer.serviceOffer_Description}
                        </span>
                      ) : '-'}
                    </td>
                    <td className="px-6 py-4 text-gray-600 font-mono text-sm">
                      <div className="flex items-center gap-2">
                        <Calendar size={14} className="text-gray-400" />
                        {offer.serviceOffer_StartDate}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-600 font-mono text-sm">
                      <div className="flex items-center gap-2">
                        <Calendar size={14} className="text-gray-400" />
                        {offer.serviceOffer_EndDate}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium bg-${statusColor}-100 text-${statusColor}-700`}>
                        {status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${offer.serviceOfferIsActive == 1 ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                        {offer.serviceOfferIsActive == 1 ? 'Yes' : 'No'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button onClick={() => openEditModal(offer)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Edit">
                          <Edit2 size={16} />
                        </button>
                        <button onClick={() => handleDelete(offer.serviceOffer_ID)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Delete">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {filteredOffers.length === 0 && (
            <div className="text-center py-16 text-gray-500">
              <Tag className="mx-auto mb-4 text-gray-300" size={48} />
              <p className="text-lg font-medium">No offers found</p>
              <p className="text-sm mt-1">
                {searchTerm || filterActive !== 'all' || dateFilterType !== 'any' 
                  ? 'Try changing your search or filter criteria' 
                  : 'Create your first offer to get started'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Create/Edit Modal (keep existing modal code) */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-800">{editingOffer ? 'Edit Offer' : 'Create Offer'}</h2>
              <button onClick={() => { setShowModal(false); resetForm(); }} className="p-2 hover:bg-gray-100 rounded-lg">
                <X size={24} />
              </button>
            </div>

            <div className="space-y-4">
              <input type="text" placeholder="Offer Title *" value={formData.serviceOffer_Title}
                onChange={(e) => setFormData({ ...formData, serviceOffer_Title: e.target.value })}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl" />

              <div className="grid grid-cols-2 gap-4">
                <select value={formData.serviceOfferDiscountType}
                  onChange={(e) => setFormData({ ...formData, serviceOfferDiscountType: e.target.value })}
                  className="px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-yellow-400 outline-none">
                  <option value="Percentage">Percentage (%)</option>
                  <option value="Fixed">Fixed Amount (SAR)</option>
                </select>
                <input type="number" placeholder="Value *" value={formData.serviceOffer_DiscountValue}
                  onChange={(e) => setFormData({ ...formData, serviceOffer_DiscountValue: e.target.value })}
                  className="px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-yellow-400 outline-none"
                  step={formData.serviceOfferDiscountType === 'Percentage' ? '0.1' : '0.01'} />
              </div>

              <textarea placeholder="Description (optional)" value={formData.serviceOffer_Description}
                onChange={(e) => setFormData({ ...formData, serviceOffer_Description: e.target.value })}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl" rows="3" />

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-600 mb-1">Start Date *</label>
                  <input type="date" value={formData.serviceOffer_StartDate}
                    onChange={(e) => setFormData({ ...formData, serviceOffer_StartDate: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl" />
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">End Date *</label>
                  <input type="date" value={formData.serviceOffer_EndDate}
                    onChange={(e) => setFormData({ ...formData, serviceOffer_EndDate: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl" />
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer group">
                <input type="checkbox" checked={formData.serviceOfferIsActive === 1}
                  onChange={(e) => setFormData({ ...formData, serviceOfferIsActive: e.target.checked ? 1 : 0 })}
                  className="w-4 h-4 text-yellow-400 rounded focus:ring-yellow-400" />
                <span className="text-sm text-gray-700 group-hover:text-gray-900 transition-colors">Active</span>
              </label>
            </div>

            <div className="flex gap-4 mt-6">
              <button onClick={handleSubmit} disabled={submitting}
                className="flex-1 py-3 bg-yellow-400 text-gray-900 rounded-xl font-semibold hover:bg-yellow-500 disabled:opacity-50 shadow-md transform active:scale-95 transition-all">
                {submitting ? 'Saving...' : (editingOffer ? 'Update Offer' : 'Create Offer')}
              </button>
              <button onClick={() => { setShowModal(false); resetForm(); }}
                className="px-6 py-3 border border-gray-300 text-gray-600 rounded-xl hover:bg-gray-50 transition-colors">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// MECHANIC-REMINDER PAGE - Complete with Database-Driven Dropdowns
// All dropdowns load from APIs as requested


const MechanicReminderPage = ({ mechanicId, showNotification }) => {
  const [showModal, setShowModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [loading, setLoading] = useState(false);
  const [reminders, setReminders] = useState([]);

  // Database-driven dropdowns

  const [vehicles, setVehicles] = useState([]);
  const [serviceCategories, setServiceCategories] = useState([]);
  const [customers, setCustomers] = useState([]);

  const [formData, setFormData] = useState({
    serviceReminder_Title: '', // Custom name
    serviceType: '', // From database categories
    serviceReminder_VehiculeID: '',
    selectedCustomerId: '', // For dependent dropdown
    serviceReminder_Type: 1, // 1=time, 2=mileage, 3=both
    serviceReminder_Description: '',
    serviceReminder_DueDate: '',
    serviceReminder_DueMileage: '',
    serviceReminder_SendAt: '',
    account_MechanicID: mechanicId
  });
  const [editingReminder, setEditingReminder] = useState(null);

  // Add this function to debug the API responses
  const debugAPIs = async () => {
    console.log('🔍 DEBUGGING API RESPONSES');

    // Test appointments API
    console.log('1. Testing appointments API...');
    try {
      const appointmentsTest = await apiCall(`appointment/appointment_select.php?account_MechanicID=${mechanicId}`);
      console.log('Appointments API response:', JSON.stringify(appointmentsTest, null, 2));

      if (appointmentsTest.data?.appointments) {
        const firstApp = appointmentsTest.data.appointments[0];
        console.log('First appointment keys:', Object.keys(firstApp));
        console.log('First appointment values:', firstApp);
      }
    } catch (error) {
      console.error('Appointments API error:', error);
    }

    // Test customers API
    console.log('2. Testing customers API...');
    try {
      const customersTest = await apiCall('customer/customer_select.php');
      console.log('Customers API response structure:', customersTest);

      if (customersTest.data) {
        console.log('First customer:', customersTest.data);
      }
    } catch (error) {
      console.error('Customers API error:', error);
    }

    // Test vehicles API - CORRECTED ENDPOINT
    console.log('3. Testing vehicles API...');
    try {
      const vehiclesTest = await apiCall('vehicule/vehicule_details.php');
      console.log('Vehicles API response structure:', vehiclesTest);

      if (vehiclesTest.success && vehiclesTest.data) {
        if (Array.isArray(vehiclesTest.data)) {
          console.log('First vehicle:', vehiclesTest.data[0]);
          console.log('Total vehicles:', vehiclesTest.data.length);
        } else if (vehiclesTest.data.vehicles) {
          console.log('First vehicle:', vehiclesTest.data.vehicles[0]);
          console.log('Total vehicles:', vehiclesTest.data.vehicles.length);
        }
      }
    } catch (error) {
      console.error('Vehicles API error:', error);
    }

    // Test individual vehicle by customer
    console.log('4. Testing vehicle by customer API...');
    try {
      const vehicleByCustomerTest = await apiCall('vehicule/vehicule_details.php?customer_id=7');
      console.log('Vehicle by customer response:', vehicleByCustomerTest);
    } catch (error) {
      console.error('Vehicle by customer API error:', error);
    }
  };

  // Call this in useEffect to debug
  useEffect(() => {
    if (mechanicId) {
      loadData();
      // Uncomment to debug
      debugAPIs();
    }
  }, [mechanicId]);

  const loadData = async () => {
    setLoading(true);
    await Promise.all([
      loadReminders(),
      loadVehiclesCombined(),
      loadServiceCategories()
    ]);
    setLoading(false);
  };

  const loadServiceCategories = async () => {
    try {
      const data = await serviceApi.getServiceCategories();
      const categories = data.data?.categories || data.categories || (Array.isArray(data) ? data : []);
      setServiceCategories(categories);
    } catch (error) {
      console.error('Error loading service categories:', error);
    }
  };

  const loadReminders = async () => {
    try {
      // Use the API with account_MechanicID parameter
      const data = await apiCall(`reminder/reminder_select.php?account_MechanicID=${mechanicId}`);

      console.log('📋 Reminders loaded:', data);

      let reminderList = [];
      if (data.success && data.data?.reminders) {
        reminderList = data.data.reminders;
      } else if (Array.isArray(data.data)) {
        reminderList = data.data;
      } else if (Array.isArray(data)) {
        reminderList = data;
      } else if (data.reminders) {
        reminderList = data.reminders;
      }

      // Additional safety filter on client side
      const filteredReminders = reminderList.filter(reminder =>
        reminder.account_MechanicID === parseInt(mechanicId)
      );

      setReminders(filteredReminders);
    } catch (error) {
      console.error('Error loading reminders:', error);
      setReminders([]);
    }
  };
  const loadVehiclesCombined = async () => {
    try {
      console.log('🔄 Loading vehicles and customers for mechanic ID:', mechanicId);

      // Get appointments for this mechanic
      const appointmentsRes = await apiCall(`appointment/appointment_select.php?account_MechanicID=${mechanicId}`);

      console.log('📋 Raw Appointments response:', JSON.stringify(appointmentsRes, null, 2));

      let appointmentsList = [];
      if (appointmentsRes.success && appointmentsRes.data?.appointments) {
        appointmentsList = appointmentsRes.data.appointments;
      } else if (Array.isArray(appointmentsRes.data)) {
        appointmentsList = appointmentsRes.data;
      } else if (Array.isArray(appointmentsRes)) {
        appointmentsList = appointmentsRes;
      }

      if (appointmentsList.length > 0) {
        console.log('✅ Found appointments:', appointmentsList.length);

        // Get ALL customers with appointments
        const customerIds = new Set();
        const appointmentVehicleIds = new Set();
        const appointmentVehicleMap = new Map(); // vehicleId -> customerId

        appointmentsList.forEach(appointment => {
          const customerId = appointment.account_CustomerID;
          const vehicleId = appointment.appointment_VehiculeID;

          if (customerId) {
            customerIds.add(customerId);
          }

          if (vehicleId) {
            appointmentVehicleIds.add(vehicleId);
            appointmentVehicleMap.set(vehicleId, customerId);
          }
        });

        console.log('👥 Customer IDs from appointments:', Array.from(customerIds));
        console.log('🚗 Vehicle IDs from appointments:', Array.from(appointmentVehicleIds));
        console.log('🗺️ Appointment Vehicle Map:', Object.fromEntries(appointmentVehicleMap));

        // Get customer details
        const customersList = [];
        for (const customerId of customerIds) {
          try {
            const customerRes = await apiCall(`customer/customer_select.php?customerID=${customerId}`);
            console.log(`📋 Customer ${customerId} response:`, customerRes);

            let customerData = null;

            if (customerRes.success && customerRes.data) {
              if (customerRes.data.customers && Array.isArray(customerRes.data.customers) && customerRes.data.customers.length > 0) {
                customerData = customerRes.data.customers[0];
              } else if (typeof customerRes.data === 'object') {
                customerData = customerRes.data;
              }
            }

            if (customerData) {
              customersList.push({
                accID: customerId,
                displayName: customerData.accUserName || customerData.customerName || `Customer #${customerId}`,
                accountEmail: customerData.accountEmail || customerData.email || '',
                accountPhoneNumber: customerData.accountPhoneNumber || customerData.phone || ''
              });
            } else {
              customersList.push({
                accID: customerId,
                displayName: `Customer #${customerId}`,
                accountEmail: '',
                accountPhoneNumber: ''
              });
            }
          } catch (error) {
            console.warn(`❌ Error fetching customer ${customerId}:`, error);
            customersList.push({
              accID: customerId,
              displayName: `Customer #${customerId}`,
              accountEmail: '',
              accountPhoneNumber: ''
            });
          }
        }

        // Get ALL vehicles for EACH customer
        const vehiclesList = [];

        console.log(`\n🚗 Fetching vehicles for ${customerIds.size} customers...`);

        for (const customerId of customerIds) {
          try {
            console.log(`\n🔍 Fetching vehicles for customer ${customerId}...`);
            const customerVehiclesRes = await apiCall(`vehicule/vehicule_details.php?customer_id=${customerId}`);
            console.log(`📋 Vehicles API response for customer ${customerId}:`, customerVehiclesRes);

            let customerVehicles = [];

            // CORRECTED: Parse the response structure based on your Postman response
            if (customerVehiclesRes.success && customerVehiclesRes.data) {
              // Check for different possible structures
              if (customerVehiclesRes.data.vehicule && Array.isArray(customerVehiclesRes.data.vehicule)) {
                customerVehicles = customerVehiclesRes.data.vehicule;
              } else if (Array.isArray(customerVehiclesRes.data)) {
                customerVehicles = customerVehiclesRes.data;
              } else if (customerVehiclesRes.data.data && Array.isArray(customerVehiclesRes.data.data)) {
                customerVehicles = customerVehiclesRes.data.data;
              } else if (customerVehiclesRes.data.vehicles && Array.isArray(customerVehiclesRes.data.vehicles)) {
                customerVehicles = customerVehiclesRes.data.vehicles;
              }
            }

            console.log(`✅ Found ${customerVehicles.length} vehicles for customer ${customerId}:`, customerVehicles);

            const customer = customersList.find(c => c.accID == customerId);
            const ownerName = customer ? customer.displayName : `Customer #${customerId}`;

            // Process each vehicle for this customer
            customerVehicles.forEach(vehicle => {
              const vehicleId = vehicle.vehicule_ID || vehicle.id;

              if (!vehicleId) {
                console.warn('Skipping vehicle without ID:', vehicle);
                return;
              }

              // Create display label
              let displayLabel = '';
              const plate = vehicle.vehicule_PlateNb || '';
              const model = vehicle.vehicule_Model || '';
              const brandId = vehicle.vehicule_BrandID || '';

              if (plate && model) {
                displayLabel = `${model} (${plate})`;
              } else if (model) {
                displayLabel = model;
              } else if (plate) {
                displayLabel = `Vehicle ${plate}`;
              } else {
                displayLabel = `Vehicle #${vehicleId}`;
              }

              // Add brand if available (you might need to fetch brand names separately)
              if (brandId) {
                // You could map brand IDs to names if you have that data
                const brandMap = {
                  1: 'Toyota',
                  2: 'Honda',
                  3: 'Ford',
                  4: 'Jeep'
                  // Add more brands as needed
                };
                const brandName = brandMap[brandId] || `Brand ${brandId}`;
                displayLabel = `${brandName} ${displayLabel}`;
              }

              // Check if this vehicle appears in appointments
              const appearsInAppointments = appointmentVehicleIds.has(vehicleId);

              vehiclesList.push({
                vehicule_ID: vehicleId,
                vehicule_CustomerID: customerId,
                displayLabel: displayLabel,
                ownerName: ownerName,
                rawVehicle: vehicle,
                source: appearsInAppointments ? 'Customer Vehicles + Appointments' : 'Customer Vehicles Only'
              });

              console.log(`  - Vehicle ${vehicleId}: ${displayLabel}`);
            });

          } catch (customerVehicleError) {
            console.warn(`❌ Error fetching vehicles for customer ${customerId}:`, customerVehicleError);
          }
        }

        console.log(`\n✅ Found ${vehiclesList.length} total vehicles from customer vehicle lists`);

        // Now check for vehicles that appear in appointments but weren't found in customer vehicle lists
        console.log('\n🔍 Checking for appointment vehicles not found in customer lists...');

        for (const vehicleId of appointmentVehicleIds) {
          const vehicleInList = vehiclesList.find(v => v.vehicule_ID == vehicleId);

          if (!vehicleInList) {
            console.warn(`⚠️ Vehicle ${vehicleId} appears in appointments but not in customer vehicle lists`);

            // Find which customer has appointment with this vehicle
            const relevantAppointments = appointmentsList.filter(a => a.appointment_VehiculeID == vehicleId);

            relevantAppointments.forEach(async appointment => {
              const customerId = appointment.account_CustomerID;
              const customer = customersList.find(c => c.accID == customerId);
              const ownerName = customer ? customer.displayName : `Customer #${customerId}`;

              console.log(`  - Customer ${customerId} has appointment with vehicle ${vehicleId}`);

              // Try to fetch this specific vehicle from general API
              try {
                // First try to get ALL vehicles to find this one
                const allVehiclesRes = await apiCall('vehicule/vehicule_details.php');
                let allVehicles = [];

                if (allVehiclesRes.success && allVehiclesRes.data) {
                  if (allVehiclesRes.data.vehicule && Array.isArray(allVehiclesRes.data.vehicule)) {
                    allVehicles = allVehiclesRes.data.vehicule;
                  } else if (Array.isArray(allVehiclesRes.data)) {
                    allVehicles = allVehiclesRes.data;
                  }
                }

                const foundVehicle = allVehicles.find(v =>
                  (v.vehicule_ID == vehicleId) || (v.id == vehicleId)
                );

                if (foundVehicle) {
                  // Vehicle exists in system but not linked to this customer in API
                  const plate = foundVehicle.vehicule_PlateNb || '';
                  const model = foundVehicle.vehicule_Model || '';
                  const displayLabel = model && plate ? `${model} (${plate})` : `Vehicle #${vehicleId}`;

                  vehiclesList.push({
                    vehicule_ID: vehicleId,
                    vehicule_CustomerID: customerId,
                    displayLabel: `${displayLabel} (Data Conflict!)`,
                    ownerName: `${ownerName} ⚠️`,
                    conflictNote: 'Appointment references vehicle not linked to customer in API',
                    source: 'Appointment (Data Conflict)',
                    rawVehicle: foundVehicle
                  });
                } else {
                  // Vehicle doesn't exist in system at all
                  vehiclesList.push({
                    vehicule_ID: vehicleId,
                    vehicule_CustomerID: customerId,
                    displayLabel: `Vehicle #${vehicleId} (Not Found in System)`,
                    ownerName: `${ownerName} ⚠️`,
                    conflictNote: 'Vehicle does not exist in vehicle system',
                    source: 'Appointment Only'
                  });
                }
              } catch (error) {
                console.warn(`Error checking vehicle ${vehicleId}:`, error);

                // Add as appointment-only vehicle
                vehiclesList.push({
                  vehicule_ID: vehicleId,
                  vehicule_CustomerID: customerId,
                  displayLabel: `Vehicle #${vehicleId}`,
                  ownerName: ownerName,
                  source: 'Appointment (Error checking)'
                });
              }
            });
          }
        }

        // Remove duplicates (in case same vehicle appears multiple times)
        const uniqueVehicles = [];
        const seenIds = new Set();

        vehiclesList.forEach(vehicle => {
          if (!seenIds.has(vehicle.vehicule_ID)) {
            seenIds.add(vehicle.vehicule_ID);
            uniqueVehicles.push(vehicle);
          }
        });

        console.log('✅ Final customers list:', customersList);
        console.log('✅ Final vehicles list (unique):', uniqueVehicles);

        setCustomers(customersList);
        setVehicles(uniqueVehicles);

        console.log(`✅ Loaded ${customersList.length} customers and ${uniqueVehicles.length} vehicles`);

        // Show a summary
        console.log('\n📊 SUMMARY:');
        uniqueVehicles.forEach(v => {
          console.log(`Vehicle ${v.vehicule_ID}: ${v.displayLabel} -> ${v.ownerName} (Source: ${v.source})`);
        });

      } else {
        console.log('⚠️ No appointments found for this mechanic');
        setCustomers([]);
        setVehicles([]);
        showNotification('No appointments found. Create an appointment first.', 'info');
      }

    } catch (error) {
      console.error('❌ Error in loadVehiclesCombined:', error);
      showNotification('Error loading customer and vehicle data', 'error');
      setVehicles([]);
      setCustomers([]);
    }
  };
  // Helper to sanitize date (YYYY-MM-DD)
  const sanitizeDate = (dateStr) => {
    if (!dateStr) return null;
    // In case it's a timestamp or ISO string with time
    return dateStr.split('T')[0].split(' ')[0];
  };
  const handleSubmit = async () => {
    // Validation
    if (!formData.serviceReminder_Title) {
      showNotification('Please select a reminder type', 'error');
      return;
    }

    if (!formData.serviceReminder_VehiculeID) {
      showNotification('Please select a vehicle', 'error');
      return;
    }

    // Security check: Verify this vehicle exists in our list
    const selectedVehicle = vehicles.find(v =>
      v.vehicule_ID === parseInt(formData.serviceReminder_VehiculeID)
    );

    if (!selectedVehicle) {
      showNotification('Invalid vehicle selection', 'error');
      return;
    }

    // Check if we have customer info for this vehicle
    if (selectedVehicle.vehicule_CustomerID) {
      const isCustomerValid = customers.some(c =>
        c.accID === selectedVehicle.vehicule_CustomerID
      );

      if (!isCustomerValid) {
        showNotification('Vehicle owner information not found. Please reload data.', 'warning');
      }
    }

    setLoading(true);

    try {
      // Construct payload
      const payload = {
        account_MechanicID: parseInt(mechanicId),
        serviceReminder_Title: formData.serviceReminder_Title || formData.serviceType || 'Service Reminder',
        serviceReminder_Description: formData.serviceReminder_Description || '',
        serviceReminder_VehiculeID: parseInt(formData.serviceReminder_VehiculeID),
        serviceReminder_Type: parseInt(formData.serviceReminder_Type),
        serviceReminder_DueDate: sanitizeDate(formData.serviceReminder_DueDate),
        serviceReminder_DueMileage: formData.serviceReminder_DueMileage ? parseInt(formData.serviceReminder_DueMileage) : null,
        serviceReminder_SendAt: sanitizeDate(formData.serviceReminder_SendAt)
      };

      console.log('📤 Final Payload for Submission:', payload);

      let data;
      if (editingReminder) {
        // First verify this reminder belongs to the current mechanic
        if (editingReminder.account_MechanicID !== parseInt(mechanicId)) {
          showNotification('You can only edit reminders you created', 'error');
          setLoading(false);
          return;
        }

        const rId = editingReminder.serviceReminder_ID || editingReminder.reminder_ID || editingReminder.id;
        data = await apiCall('reminder/reminder_update.php', {
          method: 'PUT',
          body: JSON.stringify({
            serviceReminder_ID: parseInt(rId),
            ...payload
          })
        });
      } else {
        data = await apiCall('reminder/reminder_new.php', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
      }

      console.log('📥 Response from Server:', data);

      if (data.success) {
        showNotification(editingReminder ? 'Reminder updated!' : 'Reminder created!');
        setShowModal(false);
        resetForm();
        loadReminders();
      } else {
        throw new Error(data.message || 'Error saving reminder');
      }
    } catch (error) {
      console.error('❌ handleSubmit Error:', error);
      showNotification(error.message || 'Error saving reminder', 'error');
    }

    setLoading(false);
  };
  const handleDelete = async (reminderId) => {
    if (!window.confirm('Are you sure you want to delete this reminder?')) return;

    try {
      // First, verify this reminder belongs to the current mechanic
      const reminderToDelete = reminders.find(r =>
        (r.serviceReminder_ID === reminderId || r.reminder_ID === reminderId) &&
        r.account_MechanicID === parseInt(mechanicId)
      );

      if (!reminderToDelete) {
        showNotification('You can only delete reminders you created', 'error');
        return;
      }

      const data = await apiCall('reminder/reminder_delete.php', {
        method: 'DELETE',
        body: JSON.stringify({ serviceReminder_ID: reminderId })
      });

      if (data.success) {
        showNotification('Reminder deleted');
        loadReminders();
      } else {
        throw new Error(data.message || 'Error deleting reminder');
      }
    } catch (error) {
      showNotification(error.message || 'Error deleting reminder', 'error');
    }
  };

  const resetForm = () => {
    setFormData({
      serviceReminder_Title: '',
      serviceType: '',
      serviceReminder_VehiculeID: '',
      selectedCustomerId: '',
      serviceReminder_Type: 1,
      serviceReminder_Description: '',
      serviceReminder_DueDate: '',
      serviceReminder_DueMileage: '',
      serviceReminder_SendAt: '',
      account_MechanicID: mechanicId
    });
    setEditingReminder(null);
  };

  const openEditModal = (reminder) => {
    // Security check - only allow editing if reminder belongs to this mechanic
    if (reminder.account_MechanicID !== parseInt(mechanicId)) {
      showNotification('You can only edit reminders you created', 'error');
      return;
    }

    setEditingReminder(reminder);
    setFormData({
      serviceReminder_Title: reminder.serviceReminder_Title || reminder.reminder_Title || '',
      serviceType: reminder.serviceType || '',
      serviceReminder_VehiculeID: reminder.serviceReminder_VehiculeID || reminder.reminder_VehiculeID || '',
      selectedCustomerId: String(reminder.vehicle?.vehicule_CustomerID || reminder.vehicule_CustomerID || reminder.customer_id || ''),
      serviceReminder_Type: parseInt(reminder.serviceReminder_Type || reminder.reminder_Type) || 1,
      serviceReminder_Description: reminder.serviceReminder_Description || reminder.reminder_Description || '',
      serviceReminder_DueDate: sanitizeDate(reminder.serviceReminder_DueDate || reminder.reminder_Date || reminder.date),
      serviceReminder_DueMileage: reminder.serviceReminder_DueMileage || reminder.serviceReminder_DueMilleage || reminder.reminder_Mileage || reminder.reminder_Milleage || '',
      serviceReminder_SendAt: sanitizeDate(reminder.serviceReminder_SendAt || reminder.reminder_SendAt),
      account_MechanicID: mechanicId
    });

    setShowModal(true);
  };


  const getStatusBadge = (dueDate) => {
    if (!dueDate) return <span className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-xs font-medium">No Date</span>;

    const today = new Date();
    const due = new Date(dueDate);

    if (due < today) {
      return <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs font-medium">Overdue</span>;
    } else if (due.toDateString() === today.toDateString()) {
      return <span className="px-3 py-1 bg-orange-100 text-orange-700 rounded-full text-xs font-medium">Due Today</span>;
    } else {
      return <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">Upcoming</span>;
    }
  };

  const getReminderTypeLabel = (type) => {
    const types = {
      1: 'Time-based',
      2: 'Mileage-based',
      3: 'Both'
    };
    return types[type] || 'Unknown';
  };

  const filteredReminders = Array.isArray(reminders) ?
    reminders.filter(r => {
      const matchesSearch =
        r.serviceReminder_Title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.vehicle?.vehicule_PlateNb?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.vehicle?.vehicule_Brand?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesFilter = filterType === 'all' ||
        (filterType === 'upcoming' && new Date(r.serviceReminder_DueDate) >= new Date()) ||
        (filterType === 'overdue' && new Date(r.serviceReminder_DueDate) < new Date());

      return matchesSearch && matchesFilter;
    }) : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">


      </div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-yellow-600">Mechanic-Reminder</h1>
          <p className="text-sm text-gray-500 mt-1">Manage service reminders for your customers</p>
        </div>
        <button
          onClick={() => { resetForm(); setShowModal(true); }}
          className="flex items-center gap-2 px-6 py-3 bg-yellow-400 text-gray-900 rounded-xl font-medium hover:bg-yellow-500 shadow-lg hover:shadow-xl transition-all">
          <Plus size={20} />
          Create Reminder
        </button>
      </div>

      {/* Search & Filter */}
      <div className="bg-white rounded-2xl p-4 border border-yellow-200 shadow-sm flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Search reminders by type, vehicle..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3 border border-yellow-200 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400"
          />
        </div>

      </div>

      {/* Reminders Table */}
      <div className="bg-white rounded-2xl border border-yellow-200 shadow-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-yellow-50 border-b border-yellow-200">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Type</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Customer</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Description</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Due Date</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Mileage</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Send At</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredReminders.map((reminder, i) => (
                <tr key={i} className="border-b border-yellow-100 hover:bg-yellow-50/30 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Bell size={16} className="text-yellow-500" />
                      <span className="font-medium text-gray-800">{reminder.serviceReminder_Title}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    <div className="flex items-center gap-2">
                      <Users size={14} className="text-gray-400" />
                      <span className="font-medium text-gray-900">
                        {(() => {
                          const vehicleId = reminder.serviceReminder_VehiculeID || reminder.reminder_VehiculeID;
                          const vehicle = vehicles.find(v => v.vehicule_ID == vehicleId);
                          return vehicle ? vehicle.ownerName : (reminder.vehicle?.ownerName || `Customer #${reminder.account_CustomerID || '?'}`);
                        })()}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    {reminder.serviceReminder_Description ? (
                      <span className="text-sm">{reminder.serviceReminder_Description.substring(0, 40)}...</span>
                    ) : (
                      <span className="text-gray-400 italic text-sm">No description</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    <div className="flex items-center gap-2">
                      <Calendar size={14} className="text-gray-400" />
                      <span className="text-sm">{reminder.serviceReminder_DueDate || '-'}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    <span className="text-sm">
                      {(reminder.serviceReminder_DueMileage || reminder.serviceReminder_DueMilleage) ? `${reminder.serviceReminder_DueMileage || reminder.serviceReminder_DueMilleage} km` : '-'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    <div className="flex items-center gap-2">
                      <Clock size={14} className="text-gray-400" />
                      <span className="text-sm">{reminder.serviceReminder_SendAt || '-'}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openEditModal(reminder)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Edit">
                        <Edit2 size={16} />
                      </button>
                      <button
                        onClick={() => handleDelete(reminder.serviceReminder_ID)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredReminders.length === 0 && (
            <div className="text-center py-16 text-gray-500">
              <Bell className="mx-auto mb-4 text-gray-300" size={56} />
              <p className="text-lg font-medium">No reminders found</p>
              <p className="text-sm mt-1">Create your first reminder to get started</p>
            </div>
          )}
        </div>
      </div>

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-gray-200 bg-yellow-50 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-800">
                {editingReminder ? 'Edit Reminder' : 'Create New Reminder'}
              </h2>
              <button
                onClick={() => { setShowModal(false); resetForm(); }}
                className="p-2 hover:bg-yellow-100 rounded-lg transition-colors">
                <X size={24} className="text-gray-600" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Reminder Name (Custom Title) */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  <Bell size={16} className="inline mr-1" />
                  Reminder Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.serviceReminder_Title}
                  onChange={(e) => setFormData({ ...formData, serviceReminder_Title: e.target.value })}
                  placeholder="e.g., Annual Service, Front Brakes..."
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400"
                  required
                />
              </div>

              {/* Reminder Type - From Database */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  <Filter size={16} className="inline mr-1" />
                  Service Category <span className="text-gray-400 text-xs font-normal ml-1">(Used to categorize)</span>
                </label>
                <select
                  value={formData.serviceType}
                  onChange={(e) => {
                    const selectedCat = serviceCategories.find(c => c.serviceCategory_Name === e.target.value);
                    setFormData({
                      ...formData,
                      serviceType: e.target.value,
                      // If Title is empty, populate it with selection
                      serviceReminder_Title: formData.serviceReminder_Title || e.target.value
                    });
                  }}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400">
                  <option value="">Select service type...</option>
                  {serviceCategories.map((cat, idx) => (
                    <option key={cat.serviceCategory_ID || `cat-${idx}`} value={cat.serviceCategory_Name}>
                      {cat.serviceCategory_Name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Customer Dropdown */}
              {/* Customer Dropdown - Updated */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  <Users size={16} className="inline mr-1" />
                  Choose Customer <span className="text-red-500">*</span>
                  {customers.length > 0 && (
                    <span className="text-xs text-gray-500 ml-2">
                      ({customers.length} available)
                    </span>
                  )}
                </label>
                <select
                  value={formData.selectedCustomerId}
                  onChange={(e) => {
                    const newCustomerId = e.target.value;
                    setFormData({
                      ...formData,
                      selectedCustomerId: newCustomerId,
                      serviceReminder_VehiculeID: '' // Reset vehicle when customer changes
                    });

                    // Debug: Show vehicles for this customer
                    const customerVehicles = vehicles.filter(v =>
                      String(v.vehicule_CustomerID) === String(newCustomerId)
                    );
                    console.log(`🔍 Vehicles for customer ${newCustomerId}:`, customerVehicles);
                  }}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400"
                  required
                >
                  <option value="">
                    {customers.length === 0 ? 'No customers available' : 'Select customer...'}
                  </option>
                  {customers.map((c, idx) => (
                    <option key={c.accID || `cust-${idx}`} value={c.accID}>
                      {c.displayName}
                      {c.accountEmail ? ` (${c.accountEmail})` : ''}
                      {c.displayName.startsWith('Customer #') && ' [Placeholder]'}
                    </option>
                  ))}
                </select>

                {customers.length === 0 && !loading && (
                  <div className="mt-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <p className="text-sm text-yellow-800 flex items-center gap-2">
                      <AlertTriangle size={16} />
                      <span>
                        No customers found. Possible reasons:
                        <ul className="mt-1 ml-4 list-disc">
                          <li>No appointments created yet</li>
                          <li>Customer API not returning data</li>
                          <li>Network/API connectivity issue</li>
                        </ul>
                      </span>
                    </p>
                    <div className="flex gap-2 mt-2">
                      <button
                        onClick={loadVehiclesCombined}
                        className="px-3 py-1.5 bg-yellow-100 text-yellow-800 rounded text-sm hover:bg-yellow-200"
                      >
                        Retry Loading
                      </button>
                      <button
                        onClick={() => setActivePage('appointments')}
                        className="px-3 py-1.5 bg-blue-100 text-blue-800 rounded text-sm hover:bg-blue-200"
                      >
                        Go to Appointments
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Vehicle Dropdown - Updated */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  <Car size={16} className="inline mr-1" />
                  Vehicle <span className="text-red-500">*</span>
                  {formData.selectedCustomerId && (
                    <span className="text-xs text-gray-500 ml-2">
                      ({vehicles.filter(v => String(v.vehicule_CustomerID) === String(formData.selectedCustomerId)).length} available)
                    </span>
                  )}
                </label>
                <select
                  value={formData.serviceReminder_VehiculeID}
                  onChange={(e) => {
                    const vehicleId = e.target.value;
                    setFormData({ ...formData, serviceReminder_VehiculeID: vehicleId });

                    // Debug: Show selected vehicle details
                    const selectedVehicle = vehicles.find(v =>
                      String(v.vehicule_ID) === String(vehicleId)
                    );
                    console.log('🔍 Selected vehicle:', selectedVehicle);
                  }}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400"
                  required
                  disabled={!formData.selectedCustomerId}
                >
                  <option value="">
                    {!formData.selectedCustomerId
                      ? 'Please select a customer first'
                      : vehicles.filter(v => String(v.vehicule_CustomerID) === String(formData.selectedCustomerId)).length === 0
                        ? 'No vehicles available for this customer'
                        : 'Select vehicle...'}
                  </option>
                  {vehicles
                    .filter(v => !formData.selectedCustomerId || String(v.vehicule_CustomerID) === String(formData.selectedCustomerId))
                    .map((v, idx) => (
                      <option key={v.vehicule_ID ? `veh-${v.vehicule_ID}-${idx}` : `v-idx-${idx}`} value={v.vehicule_ID}>
                        {v.displayLabel} - {v.ownerName}
                        {v.displayLabel.startsWith('Vehicle #') && ' [Placeholder]'}
                      </option>
                    ))
                  }
                </select>

                {formData.selectedCustomerId &&
                  vehicles.filter(v => String(v.vehicule_CustomerID) === String(formData.selectedCustomerId)).length === 0 && (
                    <div className="mt-2 p-2 bg-gray-50 border border-gray-200 rounded text-sm text-gray-600">
                      <p>No vehicles found for this customer in appointments.</p>
                      <p className="text-xs mt-1">Try selecting a different customer or create an appointment with a vehicle.</p>
                    </div>
                  )}
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={formData.serviceReminder_Description}
                  onChange={(e) => setFormData({ ...formData, serviceReminder_Description: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400"
                  rows="3"
                  placeholder="Add notes or special instructions..." />
              </div>

              {/* Time/Mileage Type Selection */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Reminder Trigger <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.serviceReminder_Type}
                  onChange={(e) => setFormData({ ...formData, serviceReminder_Type: parseInt(e.target.value) })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400">
                  <option value={1}>Time-based (Due Date)</option>
                  <option value={2}>Mileage-based (Due Mileage)</option>
                  <option value={3}>Both (Time & Mileage)</option>
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Due Date */}
                {(formData.serviceReminder_Type === 1 || formData.serviceReminder_Type === 3) && (
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      <Calendar size={16} className="inline mr-1" />
                      Due Date <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={formData.serviceReminder_DueDate}
                      onChange={(e) => setFormData({ ...formData, serviceReminder_DueDate: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400"
                    />
                  </div>
                )}

                {/* Mileage */}
                {(formData.serviceReminder_Type === 2 || formData.serviceReminder_Type === 3) && (
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Due Mileage (km) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      value={formData.serviceReminder_DueMileage}
                      onChange={(e) => setFormData({ ...formData, serviceReminder_DueMileage: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400"
                      placeholder="e.g., 75000"
                    />
                  </div>
                )}
              </div>

              {/* Send At */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  <Clock size={16} className="inline mr-1" />
                  Send Reminder At
                </label>
                <input
                  type="date"
                  value={formData.serviceReminder_SendAt}
                  onChange={(e) => setFormData({ ...formData, serviceReminder_SendAt: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400"
                />
                <p className="text-xs text-gray-500 mt-1">When should the reminder notification be sent to the customer?</p>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex justify-end gap-3">
              <button
                onClick={() => { setShowModal(false); resetForm(); }}
                className="px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-100 transition-colors font-medium">
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={loading || !formData.serviceReminder_VehiculeID || !formData.serviceReminder_Title}
                className="px-8 py-3 bg-yellow-400 text-gray-900 rounded-xl font-semibold hover:bg-yellow-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-lg hover:shadow-xl transition-all">
                {loading ? (
                  <>
                    <Loader2 size={20} className="animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Check size={20} />
                    {editingReminder ? 'Update Reminder' : 'Create Reminder'}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};




const WorkshopSettingsPage = ({ user, showNotification }) => {
  const [formData, setFormData] = useState({
    workshop_Name: '',
    workshop_Address: '',
    workshop_ContactPhone: '',
    workshop_Description: '',
    workshop_FaceBook: '',
    workshop_Instagram: '',
    workshop_Twiter: ''
  });
  const [workshopId, setWorkshopId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  // Load workshop data on mount
  useEffect(() => {
    loadWorkshopData();
  }, [user]);

  const loadWorkshopData = async () => {
    if (!user || !user.accID) {
      console.error('No user logged in');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      console.log('📍 Loading workshop for mechanic ID:', user.accID);

      // Fetch workshop by mechanic ID
      // API: GET workshop_select.php?workshop_MechanicID=2
      const response = await workshopApi.getWorkshop(null, user.accID);

      console.log('📍 Workshop response:', response);

      // Handle response structure
      // Handle response structure
      let workshopData = null;

      // Check if response has workshops array
      if (response.workshops && Array.isArray(response.workshops)) {
        console.log('📋 Found workshops array:', response.workshops);

        // Find the workshop for this mechanic
        workshopData = response.workshops.find(w =>
          w.workshop_MechanicID === user.accID ||
          w.mechanicID === user.accID
        );

        if (workshopData) {
          console.log('✅ Found workshop for mechanic:', workshopData);
        } else {
          console.log('⚠️ No workshop found for mechanic ID:', user.accID);
          console.log('Available workshops:', response.workshops.map(w => ({
            id: w.workshop_ID,
            mechanicID: w.workshop_MechanicID,
            name: w.workshop_Name
          })));
        }
      }
      // Original checks
      else if (response.success && response.data) {
        workshopData = response.data;
      } else if (response.workshop_ID) {
        workshopData = response;
      }

      if (workshopData) {
        console.log('✅ Workshop found:', workshopData);

        setWorkshopId(workshopData.workshop_ID);
        setFormData({
          workshop_Name: workshopData.workshop_Name || '',
          workshop_Address: workshopData.workshop_Address || '',
          workshop_ContactPhone: workshopData.workshop_ContactPhone || '',
          workshop_Description: workshopData.workshop_Description || '',
          workshop_FaceBook: workshopData.workshop_FaceBook || '',
          workshop_Instagram: workshopData.workshop_Instagram || '',
          workshop_Twiter: workshopData.workshop_Twiter || ''
        });
      } else {
        console.log('ℹ️ No workshop found - will create new one on save');
        setWorkshopId(null);
      }

    } catch (error) {
      console.error('❌ Error loading workshop:', error);
      // If 404 or no workshop, that's okay - we'll create one
      if (!error.message.includes('404')) {
        showMessage(`Error loading workshop: ${error.message}`, 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  const showMessage = (text, type = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 3000);
  };

  const handleSave = async () => {
    // Validation
    if (!formData.workshop_Name.trim()) {
      showMessage('Workshop name is required', 'error');
      return;
    }

    if (!user || !user.accID) {
      showMessage('User session not found. Please login again.', 'error');
      return;
    }

    setSaving(true);

    try {
      let response;
      const payload = {
        ...formData,
        workshop_MechanicID: user.accID
      };

      if (workshopId) {
        // Update existing workshop
        console.log('📝 Updating workshop ID:', workshopId);
        response = await workshopApi.updateWorkshop({
          workshop_ID: workshopId,
          ...payload
        });
      } else {
        // Create new workshop
        console.log('➕ Creating new workshop');
        response = await workshopApi.createWorkshop(payload);
      }

      console.log('✅ Save response:', response);

      if (response.success || response.status === 'success') {
        showMessage(workshopId ? '✅ Workshop updated successfully!' : '✅ Workshop created successfully!', 'success');

        // Reload workshop data
        await loadWorkshopData();

        if (showNotification) {
          showNotification(workshopId ? 'Settings saved!' : 'Workshop created!', 'success');
        }
      } else {
        throw new Error(response.message || 'Failed to save workshop');
      }

    } catch (error) {
      console.error('❌ Error saving workshop:', error);
      showMessage(`Failed to save: ${error.message}`, 'error');

      if (showNotification) {
        showNotification(`Error: ${error.message}`, 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Loader2 className="animate-spin mx-auto mb-4 text-yellow-500" size={48} />
          <p className="text-gray-500">Loading workshop settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-yellow-600">Workshop Settings</h1>
        <p className="text-sm text-gray-500 mt-1">Manage your workshop information</p>
        {!workshopId && (
          <div className="mt-2 px-4 py-2 bg-blue-50 border border-blue-200 rounded-lg flex items-center gap-2">
            <AlertCircle size={16} className="text-blue-600" />
            <p className="text-sm text-blue-800">
              You haven't set up your workshop yet. Fill in the details below to create it.
            </p>
          </div>
        )}
      </div>

      {/* Success/Error Message */}
      {message && (
        <div className={`p-4 rounded-xl flex items-center gap-3 ${message.type === 'success'
          ? 'bg-green-50 text-green-700 border border-green-200'
          : 'bg-red-50 text-red-700 border border-red-200'
          }`}>
          {message.type === 'success' ? <Check size={20} /> : <AlertCircle size={20} />}
          <span className="flex-1">{message.text}</span>
          <button onClick={() => setMessage(null)} className="text-gray-500 hover:text-gray-700">
            ×
          </button>
        </div>
      )}

      {/* Basic Information */}
      <div className="bg-white rounded-2xl border border-yellow-200 p-6 shadow-sm">
        <h3 className="text-lg font-semibold mb-4 text-gray-800">Basic Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium mb-2 text-gray-700">
              Workshop Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.workshop_Name}
              onChange={(e) => setFormData({ ...formData, workshop_Name: e.target.value })}
              className="w-full px-4 py-3 border border-yellow-200 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400"
              placeholder="Quick Fix Auto Center"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2 text-gray-700">
              <Phone size={16} className="inline mr-1" />
              Phone
            </label>
            <input
              type="tel"
              value={formData.workshop_ContactPhone}
              onChange={(e) => setFormData({ ...formData, workshop_ContactPhone: e.target.value })}
              className="w-full px-4 py-3 border border-yellow-200 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400"
              placeholder="+966 50 123 4567"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-2 text-gray-700">
              <MapPin size={16} className="inline mr-1" />
              Address
            </label>
            <input
              type="text"
              value={formData.workshop_Address}
              onChange={(e) => setFormData({ ...formData, workshop_Address: e.target.value })}
              className="w-full px-4 py-3 border border-yellow-200 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400"
              placeholder="Riyadh, Al Malqa District"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-2 text-gray-700">Description</label>
            <textarea
              value={formData.workshop_Description}
              onChange={(e) => setFormData({ ...formData, workshop_Description: e.target.value })}
              className="w-full px-4 py-3 border border-yellow-200 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400"
              rows="3"
              placeholder="Professional auto service center specializing in..."
            />
          </div>
        </div>
      </div>

      {/* Social Media */}
      <div className="bg-white rounded-2xl border border-yellow-200 p-6 shadow-sm">
        <h3 className="text-lg font-semibold mb-4 text-gray-800">Social Media</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2 text-gray-700">Facebook</label>
            <input
              type="url"
              value={formData.workshop_FaceBook}
              onChange={(e) => setFormData({ ...formData, workshop_FaceBook: e.target.value })}
              className="w-full px-4 py-3 border border-yellow-200 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400"
              placeholder="https://facebook.com/..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2 text-gray-700">Instagram</label>
            <input
              type="text"
              value={formData.workshop_Instagram}
              onChange={(e) => setFormData({ ...formData, workshop_Instagram: e.target.value })}
              className="w-full px-4 py-3 border border-yellow-200 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400"
              placeholder="@yourhandle"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2 text-gray-700">Twitter (X)</label>
            <input
              type="text"
              value={formData.workshop_Twiter}
              onChange={(e) => setFormData({ ...formData, workshop_Twiter: e.target.value })}
              className="w-full px-4 py-3 border border-yellow-200 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400"
              placeholder="@yourhandle"
            />
          </div>
        </div>
      </div>

      {/* Save Button */}
      <div className="flex justify-end gap-4">
        <button
          onClick={loadWorkshopData}
          className="px-6 py-3 border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors"
          disabled={saving}
        >
          Cancel
        </button>
        <button
          onClick={handleSave}
          disabled={saving || !formData.workshop_Name.trim()}
          className="px-8 py-3 bg-yellow-400 rounded-xl font-semibold hover:bg-yellow-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-lg hover:shadow-xl transition-all"
        >
          {saving ? (
            <>
              <Loader2 size={20} className="animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save size={20} />
              {workshopId ? 'Save Changes' : 'Create Workshop'}
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default MechanicDashboard;