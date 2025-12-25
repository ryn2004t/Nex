// ============================================
// REMINDER PAGE COMPONENT
// Add this to MechanicDashboard.jsx
// ============================================
import { Bell, AlertTriangle } from 'lucide-react';
// Add to imports:
// import { Bell, AlertTriangle } from 'lucide-react';

// Add to navItems array:
// { id: 'reminders', label: 'Reminders', icon: Bell },

// Add to page rendering:
// {activePage === 'reminders' && <ReminderPage mechanicId={currentUser?.accID} showNotification={showNotification} />}

const ReminderPage = ({ mechanicId, showNotification }) => {
  const [reminders, setReminders] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingReminder, setEditingReminder] = useState(null);
  const [stats, setStats] = useState({ overdue: 0, today: 0, upcoming: 0, pending: 0 });
  const [filter, setFilter] = useState('all'); // all, overdue, upcoming, completed
  const [searchTerm, setSearchTerm] = useState('');
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const itemsPerPage = 10;

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    vehiculeId: '',
    type: '',
    description: '',
    date: '',
    mileage: '',
    status: 0
  });

  // Reminder types
  const reminderTypes = [
    'Oil Change',
    'Tire Rotation',
    'Brake Inspection',
    'Air Filter Replacement',
    'Transmission Service',
    'Coolant Flush',
    'Spark Plug Replacement',
    'Battery Check',
    'Belt Inspection',
    'General Maintenance'
  ];

  useEffect(() => {
    loadReminders();
    loadVehicles();
  }, [mechanicId, filter, currentPage]);

  const loadReminders = async () => {
    setLoading(true);
    try {
      let endpoint = `/reminder/reminder_select.php?reminder_MechanicID=${mechanicId}&page=${currentPage}&limit=${itemsPerPage}`;
      
      if (filter === 'overdue') {
        endpoint += '&overdue=true';
      } else if (filter === 'upcoming') {
        endpoint += '&upcoming=true';
      } else if (filter === 'completed') {
        endpoint += '&reminder_Status=2';
      }
      
      const data = await apiCall(endpoint);
      if (data.success) {
        setReminders(data.data?.reminders || []);
        setStats(data.data?.stats || { overdue: 0, today: 0, upcoming: 0, pending: 0 });
        setTotalPages(data.data?.pagination?.total_pages || 1);
      }
    } catch (e) {
      console.error('Error loading reminders:', e);
    }
    setLoading(false);
  };

  const loadVehicles = async () => {
    // Load vehicles for the dropdown - get from services/customers
    const data = await apiCall(`/service/service_select.php?service_MechanicID=${mechanicId}&limit=100`);
    if (data.success) {
      // Extract unique vehicles from services
      const services = data.data?.services || [];
      const uniqueVehicles = [];
      const vehicleIds = new Set();
      
      services.forEach(s => {
        if (s.service_VehiculeID && !vehicleIds.has(s.service_VehiculeID)) {
          vehicleIds.add(s.service_VehiculeID);
          uniqueVehicles.push({
            vehicule_ID: s.service_VehiculeID,
            vehicule_PlateNumber: s.vehicule_PlateNumber || `Vehicle #${s.service_VehiculeID}`,
            customerName: s.customerName
          });
        }
      });
      
      setVehicles(uniqueVehicles);
    }
  };

  const handleSubmit = async () => {
    if (!formData.title || !formData.vehiculeId || !formData.type || !formData.date) {
      showNotification('Please fill all required fields', 'error');
      return;
    }

    try {
      const payload = {
        reminder_Title: formData.title,
        reminder_VehiculeID: parseInt(formData.vehiculeId),
        reminder_MechanicID: mechanicId,
        reminder_Type: formData.type,
        reminder_Description: formData.description,
        reminder_Date: formData.date,
        reminder_Mileage: formData.mileage ? parseInt(formData.mileage) : null,
        reminder_Status: parseInt(formData.status)
      };

      let result;
      if (editingReminder) {
        payload.reminder_ID = editingReminder.reminder_ID;
        result = await apiCall('/reminder/reminder_update.php', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
      } else {
        result = await apiCall('/reminder/reminder_new.php', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
      }

      if (result.success) {
        showNotification(editingReminder ? 'Reminder updated!' : 'Reminder created!');
        setShowModal(false);
        resetForm();
        loadReminders();
      } else {
        showNotification(result.message || 'Error saving reminder', 'error');
      }
    } catch (e) {
      showNotification('Error saving reminder', 'error');
    }
  };

  const handleDelete = async (reminderId) => {
    if (!window.confirm('Are you sure you want to delete this reminder?')) return;

    try {
      const result = await apiCall('/reminder/reminder_delete.php', {
        method: 'POST',
        body: JSON.stringify({ reminder_ID: reminderId, mechanicId })
      });

      if (result.success) {
        showNotification('Reminder deleted');
        loadReminders();
      } else {
        showNotification(result.message || 'Error deleting', 'error');
      }
    } catch (e) {
      showNotification('Error deleting reminder', 'error');
    }
  };

  const handleStatusChange = async (reminder, newStatus) => {
    try {
      const result = await apiCall('/reminder/reminder_update.php', {
        method: 'POST',
        body: JSON.stringify({
          reminder_ID: reminder.reminder_ID,
          reminder_Status: newStatus
        })
      });

      if (result.success) {
        showNotification('Status updated');
        loadReminders();
      } else {
        showNotification(result.message || 'Error updating', 'error');
      }
    } catch (e) {
      showNotification('Error updating status', 'error');
    }
  };

  const resetForm = () => {
    setFormData({ title: '', vehiculeId: '', type: '', description: '', date: '', mileage: '', status: 0 });
    setEditingReminder(null);
  };

  const openEditModal = (reminder) => {
    setEditingReminder(reminder);
    setFormData({
      title: reminder.reminder_Title || '',
      vehiculeId: reminder.reminder_VehiculeID || '',
      type: reminder.reminder_Type || '',
      description: reminder.reminder_Description || '',
      date: reminder.reminder_Date || '',
      mileage: reminder.reminder_Mileage || '',
      status: reminder.reminder_Status || 0
    });
    setShowModal(true);
  };

  const getStatusBadge = (status, priority) => {
    if (priority === 'overdue') {
      return <span className="px-3 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">Overdue</span>;
    }
    if (priority === 'today') {
      return <span className="px-3 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-700">Due Today</span>;
    }
    
    const statusConfig = {
      0: { label: 'Pending', bg: 'bg-yellow-100', text: 'text-yellow-700' },
      1: { label: 'Sent', bg: 'bg-blue-100', text: 'text-blue-700' },
      2: { label: 'Completed', bg: 'bg-green-100', text: 'text-green-700' },
      3: { label: 'Dismissed', bg: 'bg-gray-100', text: 'text-gray-700' }
    };
    const s = statusConfig[status] || statusConfig[0];
    return <span className={`px-3 py-1 rounded-full text-xs font-medium ${s.bg} ${s.text}`}>{s.label}</span>;
  };

  const filteredReminders = reminders.filter(r => 
    r.reminder_Title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.customerName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.reminder_Type?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-yellow-600">Service Reminders</h1>
          <p className="text-sm text-gray-500 mt-1">Manage service reminders for your customers</p>
        </div>
        <button 
          onClick={() => { resetForm(); setShowModal(true); }} 
          className="flex items-center gap-2 px-6 py-3 bg-yellow-400 text-gray-900 rounded-xl font-medium hover:bg-yellow-500">
          <Plus size={20} />Create Reminder
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-red-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center">
              <AlertTriangle size={20} className="text-red-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-red-600">{stats.overdue}</p>
              <p className="text-xs text-gray-500">Overdue</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-orange-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center">
              <Clock size={20} className="text-orange-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-orange-600">{stats.today}</p>
              <p className="text-xs text-gray-500">Due Today</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-blue-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
              <Calendar size={20} className="text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-blue-600">{stats.upcoming}</p>
              <p className="text-xs text-gray-500">Upcoming (7 days)</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-yellow-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-yellow-100 rounded-xl flex items-center justify-center">
              <Bell size={20} className="text-yellow-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-yellow-600">{stats.pending}</p>
              <p className="text-xs text-gray-500">Pending</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white rounded-2xl p-4 border border-yellow-100 flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input 
            type="text" 
            placeholder="Search reminders..." 
            value={searchTerm} 
            onChange={(e) => setSearchTerm(e.target.value)} 
            className="w-full pl-12 pr-4 py-3 border border-yellow-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400" 
          />
        </div>
        <select 
          value={filter} 
          onChange={(e) => { setFilter(e.target.value); setCurrentPage(1); }} 
          className="px-4 py-3 border border-yellow-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400">
          <option value="all">All Reminders</option>
          <option value="overdue">Overdue</option>
          <option value="upcoming">Upcoming (30 days)</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      {/* Reminders Table */}
      <div className="bg-white rounded-2xl border border-yellow-100 overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-yellow-50">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Title</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Vehicle</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Type</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Date</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Mileage</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Status</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredReminders.map((reminder) => (
                    <tr key={reminder.reminder_ID} className="border-b border-yellow-50 hover:bg-yellow-50/30">
                      <td className="px-6 py-4">
                        <div>
                          <p className="font-medium text-gray-800">{reminder.reminder_Title}</p>
                          <p className="text-xs text-gray-500">{reminder.customerName}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div>
                          <p className="text-gray-800">{reminder.vehicule_PlateNumber || 'N/A'}</p>
                          <p className="text-xs text-gray-500">{reminder.vehicule_Brand} {reminder.vehicule_Model}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-sm">{reminder.reminder_Type}</span>
                      </td>
                      <td className="px-6 py-4 text-gray-600">{reminder.reminder_Date}</td>
                      <td className="px-6 py-4 text-gray-600">{reminder.reminder_Mileage ? `${reminder.reminder_Mileage.toLocaleString()} km` : '-'}</td>
                      <td className="px-6 py-4">{getStatusBadge(reminder.reminder_Status, reminder.reminder_Priority)}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          {reminder.reminder_Status === 0 && (
                            <button 
                              onClick={() => handleStatusChange(reminder, 2)} 
                              className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs font-medium hover:bg-green-200">
                              Complete
                            </button>
                          )}
                          <button 
                            onClick={() => openEditModal(reminder)} 
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg">
                            <Edit2 size={16} />
                          </button>
                          <button 
                            onClick={() => handleDelete(reminder.reminder_ID)} 
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg">
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            
            {filteredReminders.length === 0 && (
              <div className="text-center py-12 text-gray-500">
                <Bell className="mx-auto mb-4 text-gray-300" size={48} />
                <p>No reminders found</p>
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 p-4 border-t border-yellow-100">
                <button 
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))} 
                  disabled={currentPage === 1}
                  className="px-4 py-2 border border-gray-300 rounded-lg disabled:opacity-50 hover:bg-gray-50">
                  Previous
                </button>
                <div className="flex items-center gap-1">
                  {[...Array(Math.min(5, totalPages))].map((_, i) => {
                    const pageNum = i + 1;
                    return (
                      <button 
                        key={i}
                        onClick={() => setCurrentPage(pageNum)} 
                        className={`w-10 h-10 rounded-lg font-medium ${currentPage === pageNum ? 'bg-yellow-400 text-gray-900' : 'hover:bg-gray-100'}`}>
                        {pageNum}
                      </button>
                    );
                  })}
                </div>
                <button 
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} 
                  disabled={currentPage === totalPages}
                  className="px-4 py-2 border border-gray-300 rounded-lg disabled:opacity-50 hover:bg-gray-50">
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-800">
                {editingReminder ? 'Edit Reminder' : 'Create Reminder'}
              </h2>
              <button onClick={() => { setShowModal(false); resetForm(); }} className="p-2 hover:bg-gray-100 rounded-lg">
                <X size={24} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Row 1: Title, Vehicle, Type, Description */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Title <span className="text-red-500">*</span>
                  </label>
                  <input 
                    type="text" 
                    value={formData.title} 
                    onChange={(e) => setFormData({...formData, title: e.target.value})} 
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400" 
                    placeholder="e.g., Oil Change Reminder"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Vehicle <span className="text-red-500">*</span>
                  </label>
                  <select 
                    value={formData.vehiculeId} 
                    onChange={(e) => setFormData({...formData, vehiculeId: e.target.value})} 
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400">
                    <option value="">Select vehicle...</option>
                    {vehicles.map(v => (
                      <option key={v.vehicule_ID} value={v.vehicule_ID}>
                        {v.vehicule_PlateNumber} - {v.customerName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Type <span className="text-red-500">*</span>
                  </label>
                  <select 
                    value={formData.type} 
                    onChange={(e) => setFormData({...formData, type: e.target.value})} 
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400">
                    <option value="">Select type...</option>
                    {reminderTypes.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                  <input 
                    type="text" 
                    value={formData.description} 
                    onChange={(e) => setFormData({...formData, description: e.target.value})} 
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400" 
                    placeholder="Additional details..."
                  />
                </div>
              </div>

              {/* Row 2: Date, Mileage, Status */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Due Date <span className="text-red-500">*</span>
                  </label>
                  <input 
                    type="date" 
                    value={formData.date} 
                    onChange={(e) => setFormData({...formData, date: e.target.value})} 
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Mileage (km)</label>
                  <input 
                    type="number" 
                    value={formData.mileage} 
                    onChange={(e) => setFormData({...formData, mileage: e.target.value})} 
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400" 
                    placeholder="e.g., 75000"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                  <select 
                    value={formData.status} 
                    onChange={(e) => setFormData({...formData, status: parseInt(e.target.value)})} 
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400">
                    <option value={0}>Pending</option>
                    <option value={1}>Sent</option>
                    <option value={2}>Completed</option>
                    <option value={3}>Dismissed</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
              <button 
                onClick={() => { setShowModal(false); resetForm(); }} 
                className="px-6 py-3 border border-gray-300 text-gray-600 rounded-xl hover:bg-gray-50">
                Cancel
              </button>
              <button 
                onClick={handleSubmit} 
                className="px-6 py-3 bg-yellow-400 text-gray-900 rounded-xl font-medium hover:bg-yellow-500">
                {editingReminder ? 'Update Reminder' : 'Create Reminder'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReminderPage;