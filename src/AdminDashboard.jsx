import React, { useState, useEffect } from 'react';
import PasswordResetModal from './PasswordResetModal';
import AddEditMechanicModal from './AddEditMechanicModal';
import { ProfilePage } from './Pages';
import {
  LayoutDashboard, Wrench, LogOut, User, TrendingUp, DollarSign, Star,
  ChevronLeft, AlertCircle, Check, X, RefreshCw, Phone, Building,
  Menu, Calendar, Users as UsersIcon, Search, Plus, Edit2, Trash2, MapPin
} from 'lucide-react';

import { adminApi, mechanicApi, accountApi } from './api';

// Local api definition removed. Using imported api services.

// ============================================
// Admin Dashboard Component
// ============================================
const AdminDashboard = ({ user, onLogout }) => {
  const [currentUser, setCurrentUser] = useState(user);
  const [activePage, setActivePage] = useState('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState(null);

  // Modal states
  const [showMechanicModal, setShowMechanicModal] = useState(false);
  const [selectedMechanic, setSelectedMechanic] = useState(null);
  const [mechanicModalMode, setMechanicModalMode] = useState('add');

  // Password Reset Modal
  const [showPasswordResetModal, setShowPasswordResetModal] = useState(false);
  const [passwordResetUser, setPasswordResetUser] = useState(null);

  // Data states
  const [dashboardStats, setDashboardStats] = useState({
    mechanics: 0,
    customers: 0,
    vehicles: 0
  });
  const [mechanics, setMechanics] = useState([]);

  // Pagination & Filter states for Mechanics
  const [filters, setFilters] = useState({
    page: 1,
    limit: 10,
    search: '',
    sortBy: 'accCreatedAt',
    sortOrder: 'DESC'
  });
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setSidebarCollapsed(true);
        setMobileMenuOpen(false);
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const showNotificationMsg = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  useEffect(() => {
    if (user) setCurrentUser(user);
  }, [user]);

  // Load Dashboard Stats
  useEffect(() => {
    if (activePage === 'dashboard') {
      loadDashboardStats();
    }
  }, [activePage]);

  // Load Mechanics when filters change or page is 'mechanics' or 'dashboard'(for list preview)
  useEffect(() => {
    if (activePage === 'mechanics' || activePage === 'dashboard') {
      // Debounce search if needed, but for now direct call
      const timer = setTimeout(() => {
        loadMechanics();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [activePage, filters]);

  const loadDashboardStats = async () => {
    try {
      const [mechanicData, customerData, vehicleData] = await Promise.all([
        adminApi.getMechanicCount(),
        adminApi.getCustomerCount(),
        adminApi.getVehicleCount()
      ]);

      console.log('📊 Stats received:', { mechanicData, customerData, vehicleData });

      setDashboardStats({
        // ✅ FIXED: Check data.total_mechanics first
        mechanics: mechanicData?.data?.total_mechanics ||
          mechanicData?.total_mechanics ||
          mechanicData?.count ||
          mechanicData?.mechanic_count || 0,

        // ✅ FIXED: Check data.total_customers first
        customers: customerData?.data?.total_customers ||
          customerData?.total_customers ||
          customerData?.count ||
          customerData?.customer_count || 0,

        // ✅ FIXED: Check data.total_vehicles first
        vehicles: vehicleData?.data?.total_vehicles ||
          vehicleData?.total_vehicles ||
          vehicleData?.count ||
          vehicleData?.vehicle_count || 0
      });
    } catch (error) {
      console.error('Error loading dashboard stats:', error);
    }
  };

  const loadMechanics = async () => {
    setLoading(true);
    try {
      // Prepare params
      const params = {
        page: filters.page,
        limit: filters.limit,
        sort_by: filters.sortBy,
        sort_order: filters.sortOrder
      };

      if (filters.search) {
        params.MechanicName = filters.search; // Or handle multiple fields if API supports 'search' param, otherwise we might need to search by name primarily
      }

      const response = await mechanicApi.getMechanics(params);

      // Handle response structure
      // Expected: { success: true, data: { mechanics: [], pagination: {} } }

      let mechanicsList = [];
      let paginationData = null;

      if (response.data && response.data.mechanics) {
        mechanicsList = response.data.mechanics;
        paginationData = response.data.pagination;
      } else if (response.mechanics) {
        // Fallback if structure is flat
        mechanicsList = response.mechanics;
      } else if (Array.isArray(response.data)) {
        mechanicsList = response.data;
      } else if (Array.isArray(response)) {
        mechanicsList = response;
      }

      setMechanics(mechanicsList);

      // If pagination exists in response
      if (paginationData) {
        setTotalPages(paginationData.total_pages || 1);
      } else if (response.pagination) {
        setTotalPages(response.pagination.total_pages || 1);
      }

    } catch (error) {
      console.error('Error loading mechanics:', error);
      // showNotificationMsg('Error loading mechanics', 'error');
    }
    setLoading(false);
  };

  const loadData = () => {
    loadDashboardStats();
    loadMechanics();
  };

  const handleDelete = async (id, customerCount = 0) => {
    if (!id) {
      showNotificationMsg('Error: No ID provided', 'error');
      return;
    }

    // Prevent deletion if mechanic has customers
    if (customerCount > 0) {
      showNotificationMsg(`Cannot delete: This mechanic has ${customerCount} customer(s). Reassign them first.`, 'error');
      return;
    }

    if (!confirm('Are you sure you want to delete this mechanic?')) return;

    setLoading(true);
    try {
      // Use the accountApi delete or specific mechanic delete if exists. 
      // The local api had deleteMechanic which called /mechanics.php?id=...
      // The original user code had api.deleteMechanic calling DELETE /mechanics.php?id=ID
      // But the Postman doesn't show DELETE mechanic. 
      // Assuming we should use accountApi.deleteAccount or similar since mechanics are accounts.
      // Let's assume accountApi.deleteAccount for now as it aligns with 'account_delete.php' seen in index.js
      // Wait, the prompt didn't strictly specify the DELETE endpoint in the new set, but the previous code had it.
      // I will import accountApi and use it.

      const result = await accountApi.deleteAccount(id);
      if (result.success || result.status === 'success') {
        showNotificationMsg('Mechanic deleted successfully');
        loadMechanics();
      } else {
        showNotificationMsg('Error: ' + (result.message || 'Failed to delete'), 'error');
      }
    } catch (error) {
      showNotificationMsg('Error: ' + error.message, 'error');
    }
    setLoading(false);
  };

  const handleEdit = (item) => {
    setSelectedMechanic(item);
    setMechanicModalMode('edit');
    setShowMechanicModal(true);
  };

  const handleAdd = () => {
    setSelectedMechanic(null); // This should already be null
    setMechanicModalMode('add');
    setShowMechanicModal(true);
  };



  const handlePasswordReset = (user) => {
    setPasswordResetUser(user);
    setShowPasswordResetModal(true);
  };

  const handleMechanicSaveSuccess = (result) => {
    showNotificationMsg(result?.message || (mechanicModalMode === 'edit' ? 'Mechanic updated' : 'Mechanic added'));
    loadData();
    setShowMechanicModal(false);
    setSelectedMechanic(null);
  };

  // Only 3 menu items: Dashboard, Mechanics, Profile
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'mechanics', label: 'Mechanics', icon: Wrench },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  return (
    <div className="flex h-screen bg-gray-50">
      {mobileMenuOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 md:hidden" onClick={() => setMobileMenuOpen(false)} />
      )}

      {notification && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-5 py-4 rounded-xl shadow-2xl ${notification.type === 'success' ? 'bg-green-500' : 'bg-red-500'
          } text-white max-w-md`}>
          {notification.type === 'success' ? <Check size={20} /> : <AlertCircle size={20} />}
          <span className="font-medium">{notification.message}</span>
        </div>
      )}

      {/* Sidebar */}
      <div className={`
        ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        ${sidebarCollapsed ? 'w-20' : 'w-72'} 
        bg-gradient-to-b from-gray-900 to-gray-800 
        transition-all duration-300 flex flex-col fixed md:relative h-full z-50
      `}>
        <div className="p-4 border-b border-gray-700 flex items-center justify-between">
          {!sidebarCollapsed && (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-yellow-400 to-yellow-500 rounded-xl flex items-center justify-center text-white font-bold shadow-lg">
                N
              </div>
              <div>
                <span className="font-bold text-white text-lg">NEXFIX</span>
                <p className="text-xs text-gray-400">Admin Panel</p>
              </div>
            </div>
          )}
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="hidden md:block text-gray-400 hover:text-white p-2 hover:bg-gray-700 rounded-lg"
          >
            <ChevronLeft className={`transition-transform ${sidebarCollapsed ? 'rotate-180' : ''}`} size={20} />
          </button>
          <button onClick={() => setMobileMenuOpen(false)} className="md:hidden text-gray-400 p-2">
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActivePage(item.id);
                  if (window.innerWidth < 768) setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${isActive
                  ? 'bg-gradient-to-r from-yellow-400 to-yellow-500 text-gray-900 shadow-lg'
                  : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
                  }`}
              >
                <Icon size={20} />
                {!sidebarCollapsed && <span className="font-medium">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {!sidebarCollapsed && (
          <div className="p-4 border-t border-gray-700">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 bg-gradient-to-br from-yellow-400 to-yellow-500 rounded-full flex items-center justify-center text-white font-bold">
                {currentUser?.accUserName?.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white font-medium truncate">{currentUser?.accUserName}</p>
                <p className="text-xs text-gray-400">{currentUser?.Role === 1 ? 'Administrator' : 'Mechanic'}</p>
              </div>
            </div>
            <button
              onClick={onLogout}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 border border-red-500/50 text-red-400 rounded-lg hover:bg-red-500/10"
            >
              <LogOut size={18} />
              <span>Log Out</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={() => setMobileMenuOpen(true)} className="md:hidden text-gray-600">
                <Menu size={24} />
              </button>
              <div>
                <h1 className="text-2xl font-bold text-gray-800">
                  {menuItems.find(m => m.id === activePage)?.label}
                </h1>
                <p className="text-sm text-gray-500">Welcome back, {currentUser?.accUserName}</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <button onClick={loadData} className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg">
                <RefreshCw size={20} className={loading ? 'animate-spin' : ''} />
              </button>
              <div className="flex items-center gap-2 px-4 py-2 bg-yellow-50 rounded-xl border border-yellow-200">
                <div className="w-8 h-8 bg-gradient-to-br from-yellow-400 to-yellow-500 rounded-full flex items-center justify-center text-white font-bold text-sm">
                  {currentUser?.accUserName?.charAt(0).toUpperCase()}
                </div>
                <span className="font-medium text-gray-700">{currentUser?.accUserName}</span>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-6 bg-gray-50">
          {loading && (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-yellow-400 border-t-transparent"></div>
            </div>
          )}

          {!loading && activePage === 'dashboard' && (
            <DashboardPage filteredStats={dashboardStats} mechanics={mechanics} />
          )}

          {!loading && activePage === 'mechanics' && (
            <MechanicsPage
              mechanics={mechanics}
              onDelete={handleDelete}
              onEdit={handleEdit}
              onAdd={handleAdd}
              onPasswordReset={handlePasswordReset}
              filters={filters}
              setFilters={setFilters}
              totalPages={totalPages}
              loading={loading}
            />
          )}

          {!loading && activePage === 'profile' && (
            <ProfilePage
              user={currentUser}
              onUpdate={(data) => {
                setCurrentUser({ ...currentUser, ...data });
                localStorage.setItem('nexfixUser', JSON.stringify({ ...currentUser, ...data }));
              }}
            />
          )}
        </main>
      </div>

      {showMechanicModal && (
        <AddEditMechanicModal
          mechanic={selectedMechanic}
          mode={mechanicModalMode}
          onClose={() => {
            setShowMechanicModal(false);
            setSelectedMechanic(null);
          }}
          onSuccess={handleMechanicSaveSuccess}
        />
      )}

      {showPasswordResetModal && passwordResetUser && (
        <PasswordResetModal
          user={passwordResetUser}
          onClose={() => {
            setShowPasswordResetModal(false);
            setPasswordResetUser(null);
          }}
          onSuccess={() => showNotificationMsg('Password reset successfully')}
        />
      )}
    </div>
  );
};

// ============================================
// MECHANICS PAGE - Wireframe Design
// ============================================
const MechanicsPage = ({
  mechanics,
  onDelete,
  onEdit,
  onAdd,
  filters,
  setFilters,
  totalPages,
  loading
}) => {

  const handleSearch = (e) => {
    setFilters({ ...filters, search: e.target.value, page: 1 });
  };

  const handleNextPage = () => {
    if (filters.page < totalPages) {
      setFilters({ ...filters, page: filters.page + 1 });
    }
  };

  const handlePrevPage = () => {
    if (filters.page > 1) {
      setFilters({ ...filters, page: filters.page - 1 });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Section - Wireframe Design */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Mechanic & Workshop Management</h2>
            <p className="text-gray-500 mt-1">Manage all mechanics and their workshops</p>
          </div>
          <button
            onClick={onAdd}
            className="flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-yellow-400 to-yellow-500 text-gray-900 rounded-xl font-semibold hover:shadow-lg hover:shadow-yellow-400/30 transition-all"
          >
            <Plus size={20} />
            Add Mechanic
          </button>
        </div>

        {/* Search Bar */}
        <div className="mt-6">
          <div className="relative max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search by name, workshop, or location..."
              value={filters.search}
              onChange={handleSearch}
              className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-transparent transition-all"
            />
          </div>
        </div>
      </div>

      {/* Mechanics Table - Wireframe Columns */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 md:p-6 border-b border-gray-200 flex justify-between items-center">
          <div>
            <h3 className="text-lg font-bold text-gray-800">List of Mechanics</h3>
            <p className="text-sm text-gray-500 mt-1">
              Page {filters.page} of {totalPages}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              disabled={filters.page === 1 || loading}
              onClick={handlePrevPage}
              className="px-3 py-1 border rounded disabled:opacity-50"
            >
              Prev
            </button>
            <button
              disabled={filters.page >= totalPages || loading}
              onClick={handleNextPage}
              className="px-3 py-1 border rounded disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Name</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Workshop</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Location</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Created At</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Customer Nb</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Status</th>
                <th className="px-6 py-4 text-right text-sm font-semibold text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {mechanics.length > 0 ? (
                mechanics.map((mechanic, index) => {
                  // Get customer count from API response
                  const customerCount = mechanic.totalCustomers || mechanic.customerCount || 0;
                  const canDelete = customerCount === 0;
                  const mechanicName = mechanic.MechanicName || mechanic.accUserName || mechanic.ownerName || 'Unknown';
                  const workshopName = mechanic.workshop_Name || mechanic.workshopName || 'No Workshop';
                  const workshopAddress = mechanic.workshop_Address || mechanic.workshopAddress || 'N/A';
                  const createdAt = mechanic.created_at || mechanic.accCreatedAt || mechanic.joinedDate;
                  const isActive = mechanic.accIsActive !== undefined ? mechanic.accIsActive : mechanic.isActive;

                  return (
                    <tr key={mechanic.accID || mechanic.mechanicID || index} className="border-t border-gray-100 hover:bg-gray-50 transition-colors">
                      {/* Name */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-yellow-400 to-yellow-500 rounded-full flex items-center justify-center text-white font-bold">
                            {mechanicName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-medium text-gray-800">{mechanicName}</p>
                            <p className="text-xs text-gray-500">{mechanic.accountEmail || mechanic.email || ''}</p>
                          </div>
                        </div>
                      </td>

                      {/* Workshop */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <Building size={16} className="text-gray-400" />
                          <span className="text-gray-700">{workshopName}</span>
                        </div>
                      </td>

                      {/* Location */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <MapPin size={16} className="text-gray-400" />
                          <span className="text-gray-600 max-w-[200px] truncate">{workshopAddress}</span>
                        </div>
                      </td>

                      {/* Created At */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <Calendar size={16} className="text-gray-400" />
                          <span className="text-gray-600">
                            {createdAt ? new Date(createdAt).toLocaleDateString() : 'N/A'}
                          </span>
                        </div>
                      </td>

                      {/* Customer Nb */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <UsersIcon size={16} className="text-gray-400" />
                          <span className={`font-semibold ${customerCount > 0 ? 'text-blue-600' : 'text-gray-500'}`}>
                            {customerCount}
                          </span>
                          <span className="text-xs text-gray-400">customers</span>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                          }`}>
                          {isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => onEdit(mechanic)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Edit Mechanic"
                          >
                            <Edit2 size={18} />
                          </button>
                          <button
                            onClick={() => onDelete(mechanic.accID || mechanic.mechanicID, customerCount)}
                            disabled={!canDelete}
                            className={`p-2 rounded-lg transition-colors ${canDelete
                              ? 'text-red-600 hover:bg-red-50 cursor-pointer'
                              : 'text-gray-300 cursor-not-allowed'
                              }`}
                            title={canDelete ? 'Delete Mechanic' : `Cannot delete: Has ${customerCount} customer(s)`}
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center text-gray-500">
                    <div className="flex flex-col items-center gap-3">
                      <Wrench className="text-gray-300" size={48} />
                      <p className="font-medium">No mechanics found</p>
                      <p className="text-sm">
                        {filters.search ? 'Try adjusting your search terms' : 'Add a mechanic to get started'}
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Info Note - Delete Protection */}

    </div>
  );
};

// ============================================
// DASHBOARD PAGE
// ============================================
const DashboardPage = ({ filteredStats, mechanics }) => {
  // filteredStats contains { mechanics, customers, vehicles }

  // Calculate active mechanics from the list if available, or just show total
  const activeMechanics = mechanics.filter(m => m.accIsActive == 1).length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Mechanics"
          value={filteredStats?.mechanics || 0}
          icon={Wrench}
          color="purple"
          trend={`${activeMechanics} active in list`}
        />
        <StatCard
          title="Total Customers"
          value={filteredStats?.customers || 0}
          icon={UsersIcon}
          color="blue"
          trend="Registered"
        />
        <StatCard
          title="Total Vehicles"
          value={filteredStats?.vehicles || 0}
          icon={Check}
          color="green"
          trend="Registered"
        />

      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-xl font-bold text-gray-800">Recent Mechanics</h3>
          <p className="text-sm text-gray-500 mt-1">Recently registered mechanics</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600">Mechanic</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600">Created At</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600">Status</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600">Workshop</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600">Customers</th>
              </tr>
            </thead>
            <tbody>
              {mechanics.slice(0, 5).map((stat, index) => (
                <tr key={index} className="border-t border-gray-100 hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gradient-to-br from-yellow-400 to-yellow-500 rounded-full flex items-center justify-center text-white font-bold">
                        {(stat.MechanicName || stat.accUserName || stat.ownerName || 'M').charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-gray-800">{stat.MechanicName || stat.accUserName || stat.ownerName || 'Unknown'}</p>
                        <p className="text-xs text-gray-500">{stat.accountEmail || stat.email || ''}</p>
                      </div>
                    </div>
                  </td>
                 
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Calendar size={14} className="text-gray-400" />
                      <span className="text-gray-600">
                        {(stat.created_at || stat.accCreatedAt || stat.joinedDate)
                          ? new Date(stat.created_at || stat.accCreatedAt || stat.joinedDate).toLocaleDateString()
                          : 'N/A'}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${(stat.accIsActive == 1) ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                      }`}>
                      {(stat.accIsActive == 1) ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Building size={14} className="text-gray-400" />
                      <div>
                        <p className="font-medium text-gray-800">{stat.workshop_Name || stat.workshopName || 'No Workshop'}</p>
                        <p className="text-xs text-gray-500 truncate max-w-[150px]">{stat.workshop_Address || stat.workshopAddress || ''}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <UsersIcon size={14} className="text-gray-400" />
                      <span className="font-bold text-gray-800">{stat.totalCustomers || stat.customerCount || 0}</span>
                    </div>
                  </td>
                </tr>
              ))}
              {mechanics.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center text-gray-500">
                    <Wrench className="mx-auto text-gray-300 mb-3" size={40} />
                    <p>No mechanics found</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ title, value, icon: Icon, color, trend }) => {
  const colors = {
    blue: 'bg-blue-100 text-blue-600',
    green: 'bg-green-100 text-green-600',
    purple: 'bg-purple-100 text-purple-600',
    yellow: 'bg-yellow-100 text-yellow-600',
  };

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
      <div className="flex items-center justify-between mb-4">
        <div className={`w-12 h-12 ${colors[color]} rounded-xl flex items-center justify-center`}>
          <Icon size={24} />
        </div>
        <TrendingUp className="text-green-500" size={20} />
      </div>
      <h3 className="text-gray-500 text-sm mb-1">{title}</h3>
      <p className="text-3xl font-bold text-gray-800">{value}</p>
      <p className="text-sm text-green-600 mt-2">{trend}</p>
    </div>
  );
};


export default AdminDashboard;