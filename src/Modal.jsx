import React, { useState, useEffect } from 'react';
import { X, Save, Send, Loader2 } from 'lucide-react';

const API_BASE_URL = 'http://localhost:8000';

const Modal = ({ type, item, mechanics, currentUser, onClose, onSave }) => {
  const [formData, setFormData] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (item) {
      console.log('Modal received item:', item);
      
      // Map API field names to form field names based on type
      if (type === 'mechanic') {
        setFormData({
          // Account fields
          accID: item.accID,
          accUserName: item.accUserName || item.ownerName || '',
          accountEmail: item.accountEmail || item.email || '',
          accPhoneNumber: item.accPhoneNumber || item.phone || '',
          
          // Workshop fields
          workshopName: item.workshop_Name || item.workshopName || '',
          workshopAddress: item.workshop_Address || item.workshopAddress || '',
          workshopContactPhone: item.workshop_ContactPhone || item.workshopContactPhone || '',
          
          // For backward compatibility
          ownerName: item.accUserName || item.ownerName || '',
          email: item.accountEmail || item.email || '',
          phone: item.accPhoneNumber || item.phone || '',
          mechanicID: item.accID // For compatibility with old code
        });
      } else {
        setFormData(item || {});
      }
    } else {
      setFormData({});
    }
  }, [item, type]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      let url = '';
      let method = item ? 'PUT' : 'POST';
      let body = {};

      switch (type) {
        case 'mechanic':
          url = item 
            ? `${API_BASE_URL}/mechanics.php?id=${item.accID}`  // Use accID not mechanicID
            : `${API_BASE_URL}/mechanics.php`;
          
          // Debug logging
          console.log('Submitting mechanic data:', {
            originalItem: item,
            formData: formData,
            accID: item?.accID
          });
          
          body = {
            // Map to API field names
            accUserName: formData.accUserName || formData.ownerName || '',
            accountEmail: formData.accountEmail || formData.email || '',
            accPhoneNumber: formData.accPhoneNumber || formData.phone || '',
            workshopName: formData.workshopName || formData.workshop_Name || '',
            workshopAddress: formData.workshopAddress || formData.workshop_Address || '',
            workshopContactPhone: formData.workshopContactPhone || formData.workshop_ContactPhone || '',
            ...(!item && formData.accPassword && { accPassword: formData.accPassword }) // Only for new mechanics
          };
          break;

        case 'appointment':
          url = item 
            ? `${API_BASE_URL}/appointments2.php?id=${item.appointmentID}` 
            : `${API_BASE_URL}/appointments2.php`;
          body = {
            appointmentDate: formData.appointmentDate,
            appointmentTime: formData.appointmentTime,
            appointmentStatus: parseInt(formData.appointmentStatus) || 1,
            appointmentMechanicID: parseInt(formData.mechanicID) || formData.mechanicID
          };
          break;

        case 'promotion':
          // Validate mechanic selection
          if (!formData.mechanicID) {
            setError('Please select a mechanic for this promotion');
            setLoading(false);
            return;
          }
          
          url = item 
            ? `${API_BASE_URL}/promotions.php?id=${item.serviceOfferID}` 
            : `${API_BASE_URL}/promotions.php`;
          body = {
            serviceOfferTitle: formData.serviceOfferTitle,
            serviceOfferDiscountType: formData.serviceOfferDiscountType || 'Percentage',
            serviceOfferDiscountValue: parseFloat(formData.serviceOfferDiscountValue) || 0,
            serviceOfferStartDate: formData.serviceOfferStartDate,
            serviceOfferEndDate: formData.serviceOfferEndDate,
            serviceOfferIsActive: formData.serviceOfferIsActive !== false ? 1 : 0,
            mechanicID: parseInt(formData.mechanicID)
          };
          break;

        case 'notification':
          url = `${API_BASE_URL}/notifications.php`;
          method = 'POST';
          
          // Determine if broadcasting or sending to specific recipient
          const isBroadcast = formData.broadcastToMechanics === true || formData.recipientID === 'all' || !formData.recipientID;
          
          // Get sender ID from currentUser
          const senderID = currentUser?.accID || null;
          
          if (!senderID) {
            setError('User session not found. Please login again.');
            setLoading(false);
            return;
          }
          
          body = {
            notificationTitle: formData.notificationTitle,
            notificationMessage: formData.notificationMessage,
            notificationType: parseInt(formData.notificationType) || 4,
            senderID: senderID,
            broadcastToMechanics: isBroadcast,
            ...((!isBroadcast && formData.recipientID) && { recipientID: parseInt(formData.recipientID) })
          };
          break;

        default:
          throw new Error('Unknown form type');
      }

      console.log('API Request:', { url, method, body });

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body)
      });

      const result = await response.json();
      console.log('API Response:', result);

      if (result.success) {
        onSave(result.data || result);
      } else {
        setError(result.message || result.error || 'Operation failed');
      }
    } catch (err) {
      console.error('Modal submit error:', err);
      setError(err.message || 'An error occurred');
    }

    setLoading(false);
  };

  const getTitle = () => {
    const action = item ? 'Edit' : 'Add';
    const types = {
      mechanic: 'Mechanic',
      appointment: 'Appointment',
      promotion: 'Promotion',
      notification: 'Send Notification'
    };
    return `${action} ${types[type] || 'Item'}`;
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-800">{getTitle()}</h2>
          <button 
            onClick={onClose} 
            className="text-gray-500 hover:text-gray-700 p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1">
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700">
              <p className="font-medium">Error:</p>
              <p>{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* MECHANIC FORM */}
            {type === 'mechanic' && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Owner Name *</label>
                    <input
                      type="text"
                      value={formData.accUserName || formData.ownerName || ''}
                      onChange={(e) => setFormData({...formData, accUserName: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Email *</label>
                    <input
                      type="email"
                      value={formData.accountEmail || formData.email || ''}
                      onChange={(e) => setFormData({...formData, accountEmail: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400"
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
                    <input
                      type="tel"
                      value={formData.accPhoneNumber || formData.phone || ''}
                      onChange={(e) => setFormData({...formData, accPhoneNumber: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400"
                    />
                  </div>
                  {!item && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Password *</label>
                      <input
                        type="password"
                        value={formData.accPassword || ''}
                        onChange={(e) => setFormData({...formData, accPassword: e.target.value})}
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400"
                        required={!item}
                      />
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Workshop Name *</label>
                  <input
                    type="text"
                    value={formData.workshopName || formData.workshop_Name || ''}
                    onChange={(e) => setFormData({...formData, workshopName: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Workshop Address *</label>
                  <textarea
                    value={formData.workshopAddress || formData.workshop_Address || ''}
                    onChange={(e) => setFormData({...formData, workshopAddress: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400"
                    rows="2"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Workshop Contact Phone</label>
                  <input
                    type="tel"
                    value={formData.workshopContactPhone || formData.workshop_ContactPhone || ''}
                    onChange={(e) => setFormData({...formData, workshopContactPhone: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400"
                  />
                </div>
              </>
            )}

            {/* APPOINTMENT FORM */}
            {type === 'appointment' && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Date *</label>
                    <input
                      type="date"
                      value={formData.appointmentDate || ''}
                      onChange={(e) => setFormData({...formData, appointmentDate: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Time *</label>
                    <input
                      type="time"
                      value={formData.appointmentTime?.slice(0, 5) || ''}
                      onChange={(e) => setFormData({...formData, appointmentTime: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                  <select
                    value={formData.appointmentStatus || '1'}
                    onChange={(e) => setFormData({...formData, appointmentStatus: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400"
                  >
                    <option value="1">Scheduled</option>
                    <option value="2">In Progress</option>
                    <option value="3">Completed</option>
                    <option value="4">Cancelled</option>
                  </select>
                </div>
              </>
            )}

            {/* PROMOTION FORM */}
            {type === 'promotion' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Promotion Title *</label>
                  <input
                    type="text"
                    value={formData.serviceOfferTitle || ''}
                    onChange={(e) => setFormData({...formData, serviceOfferTitle: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Select Mechanic *</label>
                  <select
                    value={formData.mechanicID || ''}
                    onChange={(e) => setFormData({...formData, mechanicID: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400"
                    required
                  >
                    <option value="">Select a mechanic...</option>
                    {Array.isArray(mechanics) && mechanics.map(m => (
                      <option key={m.accID || m.mechanicID} value={m.accID || m.mechanicID}>
                        {m.accUserName || m.ownerName} - {m.workshop_Name || m.workshopName}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Discount Type</label>
                    <select
                      value={formData.serviceOfferDiscountType || 'Percentage'}
                      onChange={(e) => setFormData({...formData, serviceOfferDiscountType: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400"
                    >
                      <option value="Percentage">Percentage (%)</option>
                      <option value="Fixed">Fixed Amount (SAR)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Discount Value *</label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.serviceOfferDiscountValue || ''}
                      onChange={(e) => setFormData({...formData, serviceOfferDiscountValue: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400"
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Start Date *</label>
                    <input
                      type="date"
                      value={formData.serviceOfferStartDate || ''}
                      onChange={(e) => setFormData({...formData, serviceOfferStartDate: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">End Date *</label>
                    <input
                      type="date"
                      value={formData.serviceOfferEndDate || ''}
                      onChange={(e) => setFormData({...formData, serviceOfferEndDate: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400"
                      required
                    />
                  </div>
                </div>
              </>
            )}

            {/* NOTIFICATION FORM */}
            {type === 'notification' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Notification Type</label>
                  <select
                    value={formData.notificationType || '4'}
                    onChange={(e) => setFormData({...formData, notificationType: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400"
                  >
                    <option value="1">Service Reminder</option>
                    <option value="2">Promotion</option>
                    <option value="3">Appointment</option>
                    <option value="4">General</option>
                    <option value="5">Alert</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Send To</label>
                  <select
                    value={formData.recipientID || 'all'}
                    onChange={(e) => {
                      if (e.target.value === 'all') {
                        setFormData({...formData, broadcastToMechanics: true, recipientID: 'all'});
                      } else {
                        setFormData({...formData, broadcastToMechanics: false, recipientID: e.target.value});
                      }
                    }}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400"
                  >
                    <option value="all">All Mechanics (Broadcast)</option>
                    {Array.isArray(mechanics) && mechanics.map(m => (
                      <option key={m.accID || m.mechanicID} value={m.accID || m.mechanicID}>
                        {m.accUserName || m.ownerName} - {m.workshop_Name || m.workshopName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Title *</label>
                  <input
                    type="text"
                    value={formData.notificationTitle || ''}
                    onChange={(e) => setFormData({...formData, notificationTitle: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400"
                    maxLength="50"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Message *</label>
                  <textarea
                    value={formData.notificationMessage || ''}
                    onChange={(e) => setFormData({...formData, notificationMessage: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400"
                    rows="4"
                    required
                  />
                </div>
              </>
            )}

            {/* Footer Buttons */}
            <div className="flex gap-4 pt-6 border-t border-gray-200">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-6 py-3 border border-gray-200 text-gray-700 rounded-xl hover:bg-gray-50 font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-yellow-400 to-yellow-500 text-gray-900 rounded-xl hover:from-yellow-500 hover:to-yellow-600 font-medium transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin" size={20} />
                    Saving...
                  </>
                ) : (
                  <>
                    {type === 'notification' ? <Send size={20} /> : <Save size={20} />}
                    {type === 'notification' ? 'Send' : (item ? 'Update' : 'Create')}
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Modal;