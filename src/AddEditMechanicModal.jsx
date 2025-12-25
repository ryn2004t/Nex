import React, { useState, useEffect, useRef } from 'react';
import {
  X, Save, User, Building, Phone, Mail, Lock,
  Image, ToggleLeft, ToggleRight, MapPin, FileText,
  Link as LinkIcon, AlertCircle, Check, Loader2, Upload, Camera
} from 'lucide-react';
import { mechanicApi, accountApi, workshopApi } from './api';

const AddEditMechanicModal = ({ mechanic, mode, onClose, onSuccess }) => {
  const [activeTab, setActiveTab] = useState('account');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [notification, setNotification] = useState(null);
  const [zombieUser, setZombieUser] = useState(null); // State for handling existing user conflict
  const [photoPreview, setPhotoPreview] = useState(null);
  const fileInputRef = useRef(null);

  const [accountData, setAccountData] = useState({
    accUserName: '',
    accountEmail: '',
    accPassword: '',
    accPhoneNumber: '',
    accIsActive: true,
    Role: 2
  });

  const [workshopData, setWorkshopData] = useState({
    workshop_Name: '',
    workshop_Address: '',
    workshop_ContactPhone: '',
    workshop_Description: '',
    workshop_FaceBook: '',
    workshop_Instagram: '',
    workshop_Twiter: ''
  });

  // Photo file state
  const [photoFile, setPhotoFile] = useState(null);

 useEffect(() => {
  if (mode === 'edit' && mechanic) {
    // Debug: See what data we're receiving
    console.log('🔧 Editing mechanic:', mechanic);
    
    setAccountData({
      // ✅ FIXED: Check MechanicName first (from API), then fallback
      accUserName: mechanic.MechanicName || mechanic.accUserName || '',
      
      // ✅ FIXED: Check both possible field names
      accountEmail: mechanic.accountEmail || mechanic.email || '',
      
      accPassword: '', // Always empty for edit (security)
      
      // ✅ FIXED: Check both field name variants
      accPhoneNumber: mechanic.accPhoneNumber || mechanic.phone || '',
      
      // ✅ Handle boolean/number status
      accIsActive: mechanic.accIsActive !== undefined ? mechanic.accIsActive : true,
      
      Role: 2 // Always mechanic
    });

    setWorkshopData({
      workshop_ID: mechanic.workshop_ID || null,
      workshop_Name: mechanic.workshop_Name || mechanic.workshopName || '',
      workshop_Address: mechanic.workshop_Address || mechanic.workshopAddress || '',
      workshop_ContactPhone: mechanic.workshop_ContactPhone || '',
      workshop_Description: mechanic.workshop_Description || '',
      workshop_FaceBook: mechanic.workshop_FaceBook || '',
      workshop_Instagram: mechanic.workshop_Instagram || '',
      workshop_Twiter: mechanic.workshop_Twiter || ''
    });
    
    console.log('✅ Loaded data:', {
      name: mechanic.MechanicName || mechanic.accUserName,
      email: mechanic.accountEmail || mechanic.email
    });
    
  } else if (mode === 'add') {
    // Clear everything for add mode
    setAccountData({
      accUserName: '',
      accountEmail: '',
      accPassword: '',
      accPhoneNumber: '',
      accIsActive: true,
      Role: 2
    });

    setWorkshopData({
      workshop_Name: '',
      workshop_Address: '',
      workshop_ContactPhone: '',
      workshop_Description: '',
      workshop_FaceBook: '',
      workshop_Instagram: '',
      workshop_Twiter: ''
    });

    setPhotoPreview(null);
    setPhotoFile(null);
  }
}, [mode, mechanic]);
  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000); // Show for 5 seconds for errors
  };

  const validateAccountData = () => {
    const newErrors = {};
    if (!accountData.accUserName.trim()) newErrors.accUserName = 'Name is required';
    if (!accountData.accountEmail.trim()) {
      newErrors.accountEmail = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(accountData.accountEmail)) {
      newErrors.accountEmail = 'Invalid email format';
    }
    if (mode === 'add' && !accountData.accPassword.trim()) {
      newErrors.accPassword = 'Password is required';
    } else if (accountData.accPassword && accountData.accPassword.length < 6) {
      newErrors.accPassword = 'Min 6 characters';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleFullSave = async () => {
    if (!validateAccountData()) {
      showNotification('Please fix all errors', 'error');
      return;
    }

    setLoading(true);
    setZombieUser(null);
    setErrors({});

    try {
      const payload = {
        ...accountData,
        ...workshopData,
      };

      if (!payload.accPassword) delete payload.accPassword;

      // Ensure ID is included for updates
      if (mode === 'edit' && (mechanic?.accID || mechanic?.mechanicID)) {
        payload.mechanicID = mechanic.accID || mechanic.mechanicID;
      }
      let response;
      if (mode === 'add') {
        response = await mechanicApi.createMechanic(payload);
      } else {
        response = await mechanicApi.updateMechanic(payload);
      }

      if (response && (response.success || response.status === 'success')) {
        showNotification('✅ Mechanic saved successfully!', 'success');
        setTimeout(() => onSuccess(response), 1000);
      } else {
        throw new Error(response?.data?.message || response?.message || 'Failed to save');
      }

    } catch (error) {
      const errorMsg = error.message || '';
      console.error('Save error:', errorMsg);

      // Handle 409 Conflict - Email/Username already exists
      if (errorMsg.includes('Conflict') || errorMsg.includes('409') || errorMsg.includes('already exists')) {
        showNotification(
          `⚠️ Email Already Registered!\n\nThe email "${accountData.accountEmail}" is already in use. Please try:\n• Use a different email address\n• Check if this mechanic already exists\n• Contact admin if you believe this is an error`,
          'error'
        );
        setErrors({ accountEmail: 'This email is already registered' });
        setActiveTab('account'); // Switch to account tab to show the error
      }
      // Handle validation errors
      else if (errorMsg.includes('Validation') || errorMsg.includes('422')) {
        showNotification(`❌ Validation Error: ${errorMsg}`, 'error');
      }
      // Handle rollback scenarios
      else if (errorMsg.includes('rolled back') || errorMsg.includes('rollback')) {
        showNotification(`⚠️ ${errorMsg}`, 'warning');
      }
      // Generic error
      else {
        showNotification(`❌ ${errorMsg || 'Failed to save mechanic'}`, 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForceDeleteAndRetry = async () => {
    if (!zombieUser || !zombieUser.accID) return;

    setLoading(true);
    try {
      // 1. Delete the "Zombie"
      const deletePayload = {
        accID: zombieUser.accID,
        mechanicID: zombieUser.accID // Just in case backend expects this
      };

      await accountApi.deleteAccount(zombieUser.accID);
      showNotification('Existing account deleted. Retrying creation...', 'success');

      // 2. Clear state
      setZombieUser(null);

      // 3. Retry creation (calls handleFullSave again)
      setTimeout(handleFullSave, 500);

    } catch (err) {
      showNotification('Failed to cleanup account: ' + err.message, 'error');
      setLoading(false);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-800">
              {mode === 'add' ? 'Add Mechanic' : 'Edit Mechanic'}
            </h2>
            <p className="text-sm text-gray-500">Manage account and workshop</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X size={24} />
          </button>
        </div>

        {notification && (
          <div className={`mx-6 mt-4 flex items-start gap-3 px-4 py-3 rounded-lg ${notification.type === 'success' ? 'bg-green-50 border border-green-200' :
              notification.type === 'warning' ? 'bg-amber-50 border border-amber-200' :
                'bg-red-50 border border-red-200'
            }`}>
            {notification.type === 'success' ? <Check size={20} className="text-green-600 shrink-0 mt-0.5" /> :
              <AlertCircle size={20} className={`shrink-0 mt-0.5 ${notification.type === 'warning' ? 'text-amber-600' : 'text-red-600'}`} />}
            <div className={`text-sm ${notification.type === 'success' ? 'text-green-800' :
                notification.type === 'warning' ? 'text-amber-800' :
                  'text-red-800'
              }`}>
              <p className="font-semibold mb-1">
                {notification.type === 'success' ? 'Success!' :
                  notification.type === 'warning' ? 'Warning' : 'Error'}
              </p>
              <p className="whitespace-pre-line">{notification.message}</p>
            </div>
          </div>
        )}

        {/* Zombie User Resolver */}
        {zombieUser && (
          <div className="mx-6 mt-2 p-4 bg-red-50 border border-red-200 rounded-lg flex flex-col gap-3">
            <div className="flex items-start gap-3">
              <AlertCircle className="text-red-500 shrink-0 mt-0.5" size={20} />
              <div className="text-sm text-red-800">
                <p className="font-semibold">Conflict Detected</p>
                <p>An account with this email already exists but seems incomplete (Zombie).</p>
                <p className="mt-1 text-xs text-red-600">ID: {zombieUser.accID} | Name: {zombieUser.accUserName} | Role: {zombieUser.Role}</p>
              </div>
            </div>
            <button
              onClick={handleForceDeleteAndRetry}
              disabled={loading}
              className="self-end px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 transition-colors flex items-center gap-2"
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : <AlertCircle size={16} />}
              Force Delete & Retry
            </button>
          </div>
        )}

        {/* Tabs */}
        <div className="px-6 pt-4 border-b border-gray-200">
          <div className="flex">
            <button
              onClick={() => setActiveTab('account')}
              className={`px-6 py-3 font-medium border-b-2 flex items-center gap-2 ${activeTab === 'account'
                  ? 'border-yellow-400 text-yellow-600 bg-yellow-50'
                  : 'border-transparent text-gray-500'
                }`}
            >
              <User size={18} /> Account
            </button>
            <button
              onClick={() => setActiveTab('workshop')}
              className={`px-6 py-3 font-medium border-b-2 flex items-center gap-2 ${activeTab === 'workshop'
                  ? 'border-yellow-400 text-yellow-600 bg-yellow-50'
                  : 'border-transparent text-gray-500'
                }`}
            >
              <Building size={18} /> Workshop
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'account' && (
            <div className="space-y-6">
              <div className="flex items-center gap-2 mb-4">
                <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                  Role = 2 (Mechanic)
                </span>
              </div>

              <h3 className="text-lg font-semibold text-gray-800 border-b pb-2">Account Management</h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Name *</label>
                  <input
                    type="text"
                    value={accountData.accUserName}
                    onChange={(e) => setAccountData({ ...accountData, accUserName: e.target.value })}
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-yellow-400 ${errors.accUserName ? 'border-red-500' : 'border-gray-200'}`}
                    placeholder="Enter name"
                  />
                  {errors.accUserName && <p className="text-red-500 text-xs mt-1">{errors.accUserName}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Email *</label>
                  <input
                    type="email"
                    value={accountData.accountEmail}
                    onChange={(e) => {
                      setAccountData({ ...accountData, accountEmail: e.target.value });
                      // Clear error when user starts typing
                      if (errors.accountEmail) {
                        setErrors({ ...errors, accountEmail: '' });
                      }
                    }}
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-yellow-400 ${errors.accountEmail ? 'border-red-500 bg-red-50' : 'border-gray-200'}`}
                    placeholder="Enter email"
                  />
                  {errors.accountEmail && (
                    <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                      <AlertCircle size={12} />
                      {errors.accountEmail}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Password {mode === 'add' ? '*' : ''}
                  </label>
                  <input
                    type="password"
                    value={accountData.accPassword}
                    onChange={(e) => setAccountData({ ...accountData, accPassword: e.target.value })}
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-yellow-400 ${errors.accPassword ? 'border-red-500' : 'border-gray-200'}`}
                    placeholder={mode === 'edit' ? 'Leave blank to keep' : 'Enter password'}
                  />
                  {errors.accPassword && <p className="text-red-500 text-xs mt-1">{errors.accPassword}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
                  <input
                    type="tel"
                    value={accountData.accPhoneNumber}
                    onChange={(e) => setAccountData({ ...accountData, accPhoneNumber: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-yellow-400"
                    placeholder="Enter phone"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Active</label>
                  <button
                    type="button"
                    onClick={() => setAccountData({ ...accountData, accIsActive: !accountData.accIsActive })}
                    className={`w-full px-4 py-3 border rounded-lg flex items-center justify-between ${accountData.accIsActive ? 'border-green-300 bg-green-50' : 'border-gray-200'
                      }`}
                  >
                    <span className={accountData.accIsActive ? 'text-green-700' : 'text-gray-500'}>
                      {accountData.accIsActive ? 'Active' : 'Inactive'}
                    </span>
                    {accountData.accIsActive ? (
                      <ToggleRight size={24} className="text-green-500" />
                    ) : (
                      <ToggleLeft size={24} className="text-gray-400" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t">
                <button onClick={onClose} className="px-5 py-2.5 text-gray-600 hover:bg-gray-100 rounded-lg">
                  Cancel
                </button>
                <button
                  onClick={handleFullSave}
                  disabled={loading}
                  className="px-5 py-2.5 bg-yellow-400 text-gray-900 rounded-lg font-medium flex items-center gap-2 hover:bg-yellow-500 disabled:opacity-50"
                >
                  {loading ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                  Save
                </button>
              </div>
            </div>
          )}

          {activeTab === 'workshop' && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-gray-800 border-b pb-2">Workshop Management</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Name</label>
                  <input
                    type="text"
                    value={workshopData.workshop_Name}
                    onChange={(e) => setWorkshopData({ ...workshopData, workshop_Name: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-yellow-400"
                    placeholder="Workshop name"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Address</label>
                  <input
                    type="text"
                    value={workshopData.workshop_Address}
                    onChange={(e) => setWorkshopData({ ...workshopData, workshop_Address: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-yellow-400"
                    placeholder="Workshop address"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
                  <input
                    type="tel"
                    value={workshopData.workshop_ContactPhone}
                    onChange={(e) => setWorkshopData({ ...workshopData, workshop_ContactPhone: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-yellow-400"
                    placeholder="Workshop phone"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                  <input
                    type="text"
                    value={workshopData.workshop_Description}
                    onChange={(e) => setWorkshopData({ ...workshopData, workshop_Description: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-yellow-400"
                    placeholder="Workshop description"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Social Media</label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Facebook</label>
                    <input
                      type="url"
                      value={workshopData.workshop_FaceBook}
                      onChange={(e) => setWorkshopData({ ...workshopData, workshop_FaceBook: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-yellow-400"
                      placeholder="https://facebook.com/..."
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Instagram</label>
                    <input
                      type="text"
                      value={workshopData.workshop_Instagram}
                      onChange={(e) => setWorkshopData({ ...workshopData, workshop_Instagram: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-yellow-400"
                      placeholder="@username or url"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Twitter (X)</label>
                    <input
                      type="text"
                      value={workshopData.workshop_Twiter}
                      onChange={(e) => setWorkshopData({ ...workshopData, workshop_Twiter: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-yellow-400"
                      placeholder="@username"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t">
                <button onClick={onClose} className="px-5 py-2.5 text-gray-600 hover:bg-gray-100 rounded-lg">
                  Cancel
                </button>
                <button
                  onClick={handleFullSave}
                  disabled={loading}
                  className="px-5 py-2.5 bg-yellow-400 text-gray-900 rounded-lg font-medium flex items-center gap-2 hover:bg-yellow-500 disabled:opacity-50"
                >
                  {loading ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                  Save
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">
              {mode === 'add' ? 'Create new mechanic' : 'Update mechanic'}
            </p>
            <button
              onClick={handleFullSave}
              disabled={loading}
              className="px-6 py-3 bg-green-500 text-white rounded-xl font-semibold hover:bg-green-600 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? <Loader2 size={20} className="animate-spin" /> : <Save size={20} />}
              {mode === 'add' ? 'Create Mechanic' : 'Save All Changes'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddEditMechanicModal;