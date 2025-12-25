// Create this file: EditMechanicModal.jsx
import React, { useState, useEffect } from 'react';
import { X, Save, AlertCircle } from 'lucide-react';

const API_BASE_URL = 'http://localhost:8000';

const EditMechanicModal = ({ mechanic, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    accUserName: '',
    accountEmail: '',
    accPhoneNumber: '',
    workshopName: '',
    workshopAddress: '',
    workshopContactPhone: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  useEffect(() => {
    if (mechanic) {
      console.log('EditMechanicModal - Received mechanic:', mechanic);
      setFormData({
        accUserName: mechanic.accUserName || '',
        accountEmail: mechanic.accountEmail || '',
        accPhoneNumber: mechanic.accPhoneNumber || '',
        workshopName: mechanic.workshop_Name || '',
        workshopAddress: mechanic.workshop_Address || '',
        workshopContactPhone: mechanic.workshop_ContactPhone || ''
      });
    }
  }, [mechanic]);
  
  // In EditMechanicModal.jsx - only send fields that are being updated
const handleSubmit = async (e) => {
  e.preventDefault();
  setError('');
  setSuccess('');
  
  // Validate required fields
  if (!formData.workshopName.trim()) {
    setError('Workshop name is required');
    return;
  }
  if (!formData.workshopAddress.trim()) {
    setError('Workshop address is required');
    return;
  }
  
  setLoading(true);
  
  try {
    // Only include fields that have been changed or are required
    const updateData = {
      // Always include workshop data
      workshopName: formData.workshopName,
      workshopAddress: formData.workshopAddress,
      workshopContactPhone: formData.workshopContactPhone || '',
      
      // Only include other fields if they're different from original
      ...(formData.accUserName !== mechanic.accUserName && { accUserName: formData.accUserName }),
      ...(formData.accountEmail !== mechanic.accountEmail && { accountEmail: formData.accountEmail }),
      ...(formData.accPhoneNumber !== mechanic.accPhoneNumber && { accPhoneNumber: formData.accPhoneNumber })
    };
    
    console.log('Submitting update for mechanic ID:', mechanic.accID);
    console.log('Update data (only changed fields):', updateData);
    
    const response = await fetch(`${API_BASE_URL}/mechanics.php?id=${mechanic.accID}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(updateData)
    });
    
    const data = await response.json();
    console.log('Update response:', data);
    
    if (data.success) {
      setSuccess('Mechanic updated successfully!');
      
      // Call onSuccess with the updated data
      if (onSuccess) {
        onSuccess(data.data || data);
      }
      
      // Close modal after 1.5 seconds
      setTimeout(() => {
        onClose();
      }, 1500);
    } else {
      setError(data.message || 'Failed to update mechanic');
    }
  } catch (err) {
    console.error('Update error:', err);
    setError('Failed to update mechanic: ' + err.message);
  } finally {
    setLoading(false);
  }
};
  if (!mechanic) return null;
  
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b sticky top-0 bg-white">
          <div>
            <h3 className="text-lg font-semibold text-gray-800">Edit Mechanic</h3>
            <p className="text-sm text-gray-500 mt-1">
              ID: {mechanic.accID} • {mechanic.accUserName}
            </p>
          </div>
          <button 
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 p-1"
          >
            <X size={20} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Success Message */}
          {success && (
            <div className="bg-green-50 border border-green-200 text-green-700 p-3 rounded-lg text-sm flex items-center gap-2">
              <AlertCircle size={16} />
              {success}
            </div>
          )}
          
          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-sm flex items-center gap-2">
              <AlertCircle size={16} />
              {error}
            </div>
          )}
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Owner Name *
            </label>
            <input
              type="text"
              required
              value={formData.accUserName}
              onChange={(e) => setFormData({...formData, accUserName: e.target.value})}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-transparent"
              placeholder="Enter owner name"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email *
            </label>
            <input
              type="email"
              required
              value={formData.accountEmail}
              onChange={(e) => setFormData({...formData, accountEmail: e.target.value})}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-transparent"
              placeholder="Enter email address"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Phone Number
            </label>
            <input
              type="tel"
              value={formData.accPhoneNumber}
              onChange={(e) => setFormData({...formData, accPhoneNumber: e.target.value})}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-transparent"
              placeholder="+966 5XX XXX XXX"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Workshop Name *
            </label>
            <input
              type="text"
              required
              value={formData.workshopName}
              onChange={(e) => setFormData({...formData, workshopName: e.target.value})}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-transparent"
              placeholder="Enter workshop name"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Workshop Address *
            </label>
            <textarea
              required
              value={formData.workshopAddress}
              onChange={(e) => setFormData({...formData, workshopAddress: e.target.value})}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-transparent"
              rows="3"
              placeholder="Enter full workshop address"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Workshop Contact Phone
            </label>
            <input
              type="tel"
              value={formData.workshopContactPhone}
              onChange={(e) => setFormData({...formData, workshopContactPhone: e.target.value})}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-transparent"
              placeholder="+966 5XX XXX XXX"
            />
          </div>
          
          <div className="pt-4 flex justify-end gap-3 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-yellow-400 text-gray-900 font-medium rounded-lg hover:bg-yellow-500 disabled:opacity-50 flex items-center gap-2"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-900"></div>
                  Updating...
                </>
              ) : (
                <>
                  <Save size={18} />
                  Update Mechanic
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditMechanicModal;