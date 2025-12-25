import React, { useState, useEffect } from 'react';
import { 
  Search, Plus, Eye, Edit2, Trash2, Star, MapPin,
  Clock, Filter, Send, Phone, Mail, Building, Users,
  Calendar, Wrench, Tag, Bell, Image, Video, X, Save,
  AlertCircle, Check, Key
} from 'lucide-react';

const API_BASE_URL = 'http://localhost:8000';

// ============================================
// MECHANICS PAGE
// ============================================
const MechanicsPage = ({ mechanics, onDelete, onEdit, onAdd, onPasswordReset }) => {
  // Add state for loading and error
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Handle delete with confirmation and loading state
  const handleDelete = async (mechanicId, mechanicName) => {
    if (!mechanicId) {
      setError('Cannot delete: Mechanic ID is missing');
      return;
    }
    
    if (!window.confirm(`Are you sure you want to delete "${mechanicName}"? This action cannot be undone.`)) {
      return;
    }
    
    setIsLoading(true);
    setError('');
    
    try {
      await onDelete(mechanicId);
    } catch (err) {
      setError(`Failed to delete mechanic: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };
  
  // Handle edit with validation
  const handleEdit = (mechanic) => {
    if (!mechanic || !mechanic.accID) {
      setError('Cannot edit: Mechanic data is incomplete');
      return;
    }
    
    console.log('Editing mechanic:', {
      id: mechanic.accID,
      name: mechanic.accUserName,
      hasWorkshopAddress: !!mechanic.workshop_Address,
      hasWorkshopName: !!mechanic.workshop_Name
    });
    
    onEdit(mechanic);
  };
  
  // Fix duplicate key warning by adding index
  const renderMechanics = () => {
    if (!mechanics || mechanics.length === 0) {
      return (
        <tr>
          <td colSpan="6" className="px-6 py-12 text-center text-gray-500">
            No mechanics found
          </td>
        </tr>
      );
    }
    
    // Check for duplicate IDs
    const duplicateIds = {};
    mechanics.forEach((mechanic, index) => {
      const id = mechanic.accID || mechanic.mechanicID;
      if (id) {
        if (!duplicateIds[id]) duplicateIds[id] = [];
        duplicateIds[id].push(index);
      }
    });
    
    // Log duplicates for debugging
    Object.keys(duplicateIds).forEach(id => {
      if (duplicateIds[id].length > 1) {
        console.warn(`Duplicate ID ${id} found at indices:`, duplicateIds[id]);
      }
    });
    
    return mechanics.map((mechanic, index) => {
      const mechanicId = mechanic.accID || mechanic.mechanicID;
      const mechanicName = mechanic.accUserName || mechanic.mechanicName || 'Unknown';
      
      // Create a unique key with ID and index
      const uniqueKey = mechanicId ? `${mechanicId}-${index}` : `mechanic-${index}`;
      
      return (
        <tr key={uniqueKey} className="border-t border-gray-100 hover:bg-gray-50">
          <td className="px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-yellow-400 to-yellow-500 rounded-full flex items-center justify-center text-white font-bold">
                {mechanicName.charAt(0).toUpperCase()}
              </div>
              <div>
                <span className="font-medium text-gray-800 block">
                  {mechanicName}
                </span>
                <span className="text-xs text-gray-500">
                  ID: {mechanicId || 'N/A'}
                </span>
              </div>
            </div>
          </td>
          <td className="px-6 py-4 text-gray-600">
            {mechanic.accountEmail || mechanic.email || 'N/A'}
          </td>
          <td className="px-6 py-4 text-gray-600">
            {mechanic.accPhoneNumber || mechanic.phone || 'N/A'}
          </td>
          <td className="px-6 py-4">
            <div>
              <span className="text-gray-800 font-medium block">
                {mechanic.workshop_Name || mechanic.workshopName || 'N/A'}
              </span>
              {mechanic.workshop_Address && (
                <span className="text-xs text-gray-500 truncate block max-w-xs">
                  {mechanic.workshop_Address}
                </span>
              )}
            </div>
          </td>
          <td className="px-6 py-4">
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${
              mechanic.accIsActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
            }`}>
              {mechanic.accIsActive ? 'Active' : 'Inactive'}
            </span>
          </td>
          <td className="px-6 py-4">
            <div className="flex items-center justify-end gap-2">
              {/* Reset Password Button */}
              <button
                onClick={() => onPasswordReset(mechanic)}
                className="p-2 text-yellow-600 hover:bg-yellow-50 rounded-lg transition-colors disabled:opacity-50"
                title="Reset Password"
                disabled={isLoading}
              >
                <Key size={18} />
              </button>
              
              {/* Edit Button */}
              <button
                onClick={() => handleEdit(mechanic)}
                className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors disabled:opacity-50"
                title="Edit"
                disabled={isLoading}
              >
                <Edit2 size={18} />
              </button>
              
              {/* Delete Button */}
              <button
                onClick={() => handleDelete(mechanicId, mechanicName)}
                className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                title="Delete"
                disabled={isLoading}
              >
                <Trash2 size={18} />
              </button>
            </div>
          </td>
        </tr>
      );
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-800">Manage Mechanics</h2>
          <p className="text-sm text-gray-500 mt-1">
            Total: {mechanics?.length || 0} mechanics
          </p>
        </div>
        <button
          onClick={onAdd}
          className="flex items-center gap-2 px-4 py-2 bg-yellow-400 text-gray-900 rounded-xl font-medium hover:bg-yellow-500 transition-all disabled:opacity-50"
          disabled={isLoading}
        >
          <Plus size={20} />
          Add Mechanic
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center gap-2">
          <AlertCircle size={18} />
          <span>{error}</span>
          <button 
            onClick={() => setError('')}
            className="ml-auto text-red-500 hover:text-red-700"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* Loading Overlay */}
      {isLoading && (
        <div className="fixed inset-0 bg-black bg-opacity-20 z-50 flex items-center justify-center">
          <div className="bg-white p-6 rounded-xl shadow-lg">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-yellow-400 mx-auto"></div>
            <p className="mt-3 text-gray-600">Processing...</p>
          </div>
        </div>
      )}

      {/* Mechanics Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px]">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Mechanic</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Email</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Phone</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Workshop</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Status</th>
                <th className="px-6 py-4 text-right text-sm font-semibold text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {renderMechanics()}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// Export with improved validation
export { MechanicsPage };

// ... rest of your code (AppointmentsPage, ServicesPage, etc.) remains the same
// ============================================
// APPOINTMENTS PAGE
// ============================================
export const AppointmentsPage = ({ appointments, mechanics, onDelete, onEdit, onAdd, onRefresh }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const filteredAppointments = Array.isArray(appointments) ? appointments.filter(a => {
    const matchesSearch = 
      String(a.appointmentID)?.includes(searchTerm) ||
      a.statusText?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = !statusFilter || a.appointmentStatus === parseInt(statusFilter);
    const matchesDate = !dateFilter || a.appointmentDate === dateFilter;
    return matchesSearch && matchesStatus && matchesDate;
  }) : [];

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const formatTime = (timeStr) => {
    if (!timeStr) return '-';
    // Handle datetime format
    const date = new Date(timeStr);
    if (!isNaN(date.getTime())) {
      return date.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true
      });
    }
    return timeStr;
  };

  const getStatusBadge = (status) => {
    const styles = {
      1: 'bg-yellow-100 text-yellow-700',
      2: 'bg-blue-100 text-blue-700',
      3: 'bg-green-100 text-green-700',
      4: 'bg-red-100 text-red-700'
    };
    const labels = {
      1: 'Scheduled',
      2: 'In Progress',
      3: 'Completed',
      4: 'Cancelled'
    };
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-medium ${styles[status] || 'bg-gray-100 text-gray-700'}`}>
        {labels[status] || 'Unknown'}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Appointments Management</h2>
          <p className="text-gray-500 mt-1">Manage and track all mechanic appointments</p>
        </div>
        <button 
          onClick={onAdd}
          className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-yellow-400 to-yellow-500 text-gray-900 rounded-xl hover:from-yellow-500 hover:to-yellow-600 font-medium shadow-lg shadow-yellow-400/30 transition-all"
        >
          <Plus size={20} />
          New Appointment
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search appointments..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400"
          >
            <option value="">All Status</option>
            <option value="1">Scheduled</option>
            <option value="2">In Progress</option>
            <option value="3">Completed</option>
            <option value="4">Cancelled</option>
          </select>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400"
          />
        </div>
      </div>

      {/* Appointments Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">ID</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Date</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Time</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Status</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredAppointments.map((apt, index) => (
                <tr key={apt.appointmentID || index} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <span className="font-mono text-yellow-600 font-medium">
                      #{apt.appointmentID}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Calendar size={14} className="text-gray-400" />
                      <span className="text-gray-800">{formatDate(apt.appointmentDate)}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Clock size={14} className="text-gray-400" />
                      <span className="text-gray-600">{formatTime(apt.appointmentTime)}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    {getStatusBadge(apt.appointmentStatus)}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1">
                      <button 
                        onClick={() => onEdit(apt)}
                        className="p-2 text-yellow-600 hover:bg-yellow-50 rounded-lg transition-colors"
                      >
                        <Edit2 size={18} />
                      </button>
                      <button 
                        onClick={() => onDelete(apt.appointmentID)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredAppointments.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              <Calendar className="mx-auto mb-4 text-gray-300" size={48} />
              <p>No appointments found</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================
// SERVICES PAGE
// ============================================
export const ServicesPage = ({ services }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredServices = Array.isArray(services) ? services.filter(s =>
    s.serviceTitle?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.mechanicName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.serviceType?.toLowerCase().includes(searchTerm.toLowerCase())
  ) : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Service Records</h2>
          <p className="text-gray-500 mt-1">View all mechanic service records</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Search services..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Service ID</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Title</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Mechanic</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Type</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Date</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Duration</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Cost</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Media</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredServices.map((service, index) => (
                <tr key={service.serviceID || index} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <span className="font-mono text-yellow-600 font-medium">
                      #{service.serviceID || `S${String(index + 1).padStart(3, '0')}`}
                    </span>
                  </td>
                  <td className="px-6 py-4 font-medium text-gray-800">{service.serviceTitle || 'N/A'}</td>
                  <td className="px-6 py-4">
                    <div>
                      <p className="text-gray-800">{service.mechanicName || 'N/A'}</p>
                      <p className="text-sm text-gray-500">{service.workshopName || ''}</p>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-600">{service.serviceType || 'N/A'}</td>
                  <td className="px-6 py-4 text-gray-600">{service.serviceStartDate || 'N/A'}</td>
                  <td className="px-6 py-4 text-gray-600">{service.serviceDuration || '0'} hrs</td>
                  <td className="px-6 py-4 font-medium text-green-600">${service.serviceCost || '0.00'}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1">
                      <Image size={16} className="text-gray-400" />
                      <span className="text-gray-600">{service.mediaCount || 0}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      service.serviceStatus === 3 ? 'bg-green-100 text-green-700' :
                      service.serviceStatus === 2 ? 'bg-blue-100 text-blue-700' :
                      'bg-yellow-100 text-yellow-700'
                    }`}>
                      {service.statusText || 'Pending'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredServices.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              <Wrench className="mx-auto mb-4 text-gray-300" size={48} />
              <p>No service records found</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================
// MEDIA PAGE
// ============================================
export const MediaPage = ({ mediaFiles }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  const filteredMedia = Array.isArray(mediaFiles) ? mediaFiles.filter(m => {
    const matchesSearch = 
      m.mechanicName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.workshopName?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = !typeFilter || m.mediaType?.toLowerCase() === typeFilter.toLowerCase();
    return matchesSearch && matchesType;
  }) : [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800">Media Gallery</h2>
        <p className="text-gray-500 mt-1">Browse service photos and videos uploaded by mechanics</p>
      </div>

      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search by mechanic or workshop..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400"
          >
            <option value="">All Types</option>
            <option value="photo">Photos</option>
            <option value="video">Videos</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredMedia.length > 0 ? (
          filteredMedia.map((media, index) => (
            <div key={media.mediaID || index} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow">
              <div className="bg-gray-100 h-48 flex items-center justify-center">
                {media.mediaType?.toLowerCase() === 'video' ? (
                  <Video size={64} className="text-gray-400" />
                ) : (
                  <Image size={64} className="text-gray-400" />
                )}
              </div>
              <div className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    media.mediaType?.toLowerCase() === 'video' 
                      ? 'bg-purple-100 text-purple-700' 
                      : 'bg-blue-100 text-blue-700'
                  }`}>
                    {media.mediaType || 'Photo'}
                  </span>
                </div>
                <p className="font-medium text-gray-800 mb-1">{media.serviceTitle || 'Service Media'}</p>
                <p className="text-sm text-gray-500">{media.mechanicName}</p>
                <p className="text-sm text-gray-500">{media.workshopName}</p>
                <p className="text-xs text-gray-400 mt-2">{media.uploadDate || 'N/A'}</p>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-full text-center py-12 text-gray-500">
            <Image className="mx-auto mb-4 text-gray-300" size={48} />
            <p>No media files found</p>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================
// PROMOTIONS PAGE
// ============================================
export const PromotionsPage = ({ promotions, onDelete, onEdit, onAdd }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredPromotions = Array.isArray(promotions) ? promotions.filter(p =>
    p.serviceOfferTitle?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.mechanicName?.toLowerCase().includes(searchTerm.toLowerCase())
  ) : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Promotions & Offers</h2>
          <p className="text-gray-500 mt-1">Manage promotional offers and discounts</p>
        </div>
        <button 
          onClick={onAdd}
          className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-yellow-400 to-yellow-500 text-gray-900 rounded-xl hover:from-yellow-500 hover:to-yellow-600 font-medium shadow-lg shadow-yellow-400/30 transition-all"
        >
          <Plus size={20} />
          Create Promotion
        </button>
      </div>

      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Search promotions..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Promo ID</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Title</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Mechanic</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Discount</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Valid Period</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Times Used</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Status</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPromotions.map((promo, index) => (
                <tr key={promo.serviceOfferID || index} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <span className="font-mono text-yellow-600 font-medium">
                      #{promo.serviceOfferID || `P${String(index + 1).padStart(3, '0')}`}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Tag size={16} className="text-yellow-500" />
                      <span className="font-medium text-gray-800">{promo.serviceOfferTitle || 'N/A'}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-gray-800">{promo.mechanicName || 'All Mechanics'}</p>
                    <p className="text-sm text-gray-500">{promo.workshopName || ''}</p>
                  </td>
                  <td className="px-6 py-4">
                    <span className="font-bold text-green-600">{promo.discountDisplay || '0%'}</span>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-gray-800">{promo.serviceOfferStartDate || 'N/A'}</p>
                    <p className="text-sm text-gray-500">to {promo.serviceOfferEndDate || 'N/A'}</p>
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                      {promo.timesUsed || 0}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      promo.serviceOfferIsActive && promo.daysRemaining >= 0
                        ? 'bg-green-100 text-green-700' 
                        : 'bg-gray-100 text-gray-700'
                    }`}>
                      {promo.serviceOfferIsActive && promo.daysRemaining >= 0 ? 'Active' : 'Expired'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1">
                      <button 
                        onClick={() => onEdit(promo)}
                        className="p-2 text-yellow-600 hover:bg-yellow-50 rounded-lg transition-colors"
                      >
                        <Edit2 size={18} />
                      </button>
                      <button 
                        onClick={() => onDelete(promo.serviceOfferID)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredPromotions.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              <Tag className="mx-auto mb-4 text-gray-300" size={48} />
              <p>No promotions found</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================
// NOTIFICATIONS PAGE
// ============================================
export const NotificationsPage = ({ notifications, mechanics, onAdd, onDelete }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredNotifications = Array.isArray(notifications) ? notifications.filter(n =>
    n.notificationTitle?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    n.notificationMessage?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    n.recipientName?.toLowerCase().includes(searchTerm.toLowerCase())
  ) : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Notifications & Alerts</h2>
          <p className="text-gray-500 mt-1">Manage system notifications to mechanics</p>
        </div>
        <button 
          onClick={onAdd}
          className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-yellow-400 to-yellow-500 text-gray-900 rounded-xl hover:from-yellow-500 hover:to-yellow-600 font-medium shadow-lg shadow-yellow-400/30 transition-all"
        >
          <Send size={20} />
          Send Notification
        </button>
      </div>

      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Search notifications..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">ID</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Type</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Recipient</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Title & Message</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Sent At</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Status</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredNotifications.map((notif, index) => (
                <tr key={notif.notificationID || index} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <span className="font-mono text-yellow-600 font-medium">
                      #{notif.notificationID || `N${String(index + 1).padStart(3, '0')}`}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      notif.notificationType === 1 ? 'bg-blue-100 text-blue-700' :
                      notif.notificationType === 2 ? 'bg-green-100 text-green-700' :
                      notif.notificationType === 3 ? 'bg-purple-100 text-purple-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>
                      {notif.notificationTypeText || 'General'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-gray-800">{notif.recipientName || 'N/A'}</p>
                    <p className="text-sm text-gray-500">{notif.recipientWorkshop || ''}</p>
                  </td>
                  <td className="px-6 py-4">
                    <p className="font-medium text-gray-800">{notif.notificationTitle || 'N/A'}</p>
                    <p className="text-sm text-gray-500 truncate max-w-[200px]">{notif.notificationMessage || ''}</p>
                  </td>
                  <td className="px-6 py-4 text-gray-600 text-sm">{notif.notificationSendAt || 'N/A'}</td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      notif.notificationIsRead ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                    }`}>
                      {notif.readStatus || 'Unread'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <button 
                      onClick={() => onDelete(notif.notificationID)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredNotifications.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              <Bell className="mx-auto mb-4 text-gray-300" size={48} />
              <p>No notifications found</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================
// PROFILE PAGE
// ============================================
// ============================================
// PROFILE PAGE - FIXED TO USE API CONFIGURATION
// Replace the ProfilePage in your Pages.jsx with this
// ============================================

// At the TOP of Pages.jsx, add this import:
import { accountApi } from './api';

// Then replace the entire ProfilePage export with this:

export const ProfilePage = ({ user, onUpdate }) => {
  const [formData, setFormData] = useState({
    accUserName: user?.accUserName || '',
    accountEmail: user?.accountEmail || '',
    accPhoneNumber: user?.accPhoneNumber || '',
    newPassword: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    if (user) {
      setFormData(prev => ({
        ...prev,
        accUserName: user.accUserName || '',
        accountEmail: user.accountEmail || '',
        accPhoneNumber: user.accPhoneNumber || ''
      }));
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    if (!user?.accID) {
      setMessage({ type: 'error', text: 'User session not found. Please login again.' });
      setLoading(false);
      return;
    }

    if (formData.newPassword && formData.newPassword !== formData.confirmPassword) {
      setMessage({ type: 'error', text: 'New passwords do not match' });
      setLoading(false);
      return;
    }

    if (formData.newPassword && formData.newPassword.length < 6) {
      setMessage({ type: 'error', text: 'Password must be at least 6 characters' });
      setLoading(false);
      return;
    }

    try {
      const updateData = {
        accID: user.accID,
        accUserName: formData.accUserName,
        accountEmail: formData.accountEmail,
        accPhoneNumber: formData.accPhoneNumber
      };

      if (formData.newPassword && formData.newPassword.trim()) {
        updateData.accPassword = formData.newPassword;
      }

      console.log('📤 Updating profile for user ID:', user.accID);

      const response = await accountApi.updateAccount(updateData);

      console.log('📥 Profile update response:', response);

      if (response.success || response.status === 'success') {
        setMessage({ type: 'success', text: '✅ Profile updated successfully!' });
        
        onUpdate({
          accUserName: formData.accUserName,
          accountEmail: formData.accountEmail,
          accPhoneNumber: formData.accPhoneNumber
        });
        
        setFormData(prev => ({ 
          ...prev, 
          newPassword: '', 
          confirmPassword: '' 
        }));

        setTimeout(() => setMessage(null), 3000);
      } else {
        throw new Error(response.message || 'Failed to update profile');
      }
    } catch (error) {
      console.error('❌ Profile update error:', error);
      setMessage({ 
        type: 'error', 
        text: `Failed to update: ${error.message}` 
      });
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto p-8 text-center">
        <AlertCircle className="mx-auto mb-4 text-yellow-500" size={48} />
        <h2 className="text-xl font-bold text-gray-800 mb-2">Session Not Found</h2>
        <p className="text-gray-500">Please login again to access your profile.</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800">Profile Settings</h2>
        <p className="text-gray-500 mt-1">Manage your account settings and password</p>
      </div>

      {message && (
        <div className={`p-4 rounded-xl flex items-center gap-3 ${
          message.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'
        }`}>
          {message.type === 'success' ? <Check size={20} /> : <AlertCircle size={20} />}
          <span className="flex-1">{message.text}</span>
          <button 
            onClick={() => setMessage(null)}
            className="text-gray-500 hover:text-gray-700"
          >
            <X size={18} />
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 space-y-6">
        <div className="flex items-center gap-4 pb-6 border-b border-gray-200">
          <div className="w-20 h-20 bg-gradient-to-br from-yellow-400 to-yellow-500 rounded-2xl flex items-center justify-center text-white text-3xl font-bold">
            {formData.accUserName?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div>
            <h3 className="text-xl font-bold text-gray-800">{formData.accUserName || 'User'}</h3>
            <p className="text-gray-500">{user?.Role === 1 ? 'Administrator' : user?.Role === 2 ? 'Mechanic' : 'User'}</p>
            <p className="text-xs text-gray-400 mt-1">ID: {user?.accID}</p>
          </div>
        </div>

        <div className="space-y-4">
          <h4 className="font-semibold text-gray-800">Personal Information</h4>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Full Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.accUserName}
              onChange={(e) => setFormData({ ...formData, accUserName: e.target.value })}
              required
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400"
              placeholder="Enter your full name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email Address <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              value={formData.accountEmail}
              onChange={(e) => setFormData({ ...formData, accountEmail: e.target.value })}
              required
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400"
              placeholder="your@email.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number</label>
            <input
              type="tel"
              value={formData.accPhoneNumber}
              onChange={(e) => setFormData({ ...formData, accPhoneNumber: e.target.value })}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400"
              placeholder="+961 XX XXX XXX"
            />
          </div>
        </div>

        <div className="space-y-4 pt-6 border-t border-gray-200">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold text-gray-800">Change Password</h4>
            <span className="text-xs text-gray-500">Optional</span>
          </div>
          
         

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">New Password</label>
            <input
              type="password"
              value={formData.newPassword}
              onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400"
              placeholder="Enter new password (min 6 characters)"
              minLength={6}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Confirm New Password</label>
            <input
              type="password"
              value={formData.confirmPassword}
              onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400"
              placeholder="Confirm new password"
              minLength={6}
            />
          </div>

          {formData.newPassword && formData.confirmPassword && formData.newPassword !== formData.confirmPassword && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-center gap-2">
              <AlertCircle size={16} className="text-red-600" />
              <span className="text-sm text-red-800">Passwords do not match</span>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={loading || (formData.newPassword && formData.newPassword !== formData.confirmPassword)}
          className="w-full py-3 bg-gradient-to-r from-yellow-400 to-yellow-500 text-gray-900 font-semibold rounded-xl hover:from-yellow-500 hover:to-yellow-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg hover:shadow-xl"
        >
          {loading ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-2 border-gray-900 border-t-transparent"></div>
              Saving Changes...
            </>
          ) : (
            <>
              <Save size={20} />
              Save Changes
            </>
          )}
        </button>
      </form>
    </div>
  );
};