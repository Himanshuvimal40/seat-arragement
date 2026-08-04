import React, { useState, useEffect } from 'react';
import { 
  getEmployees, 
  createEmployee, 
  updateEmployee, 
  deleteEmployee 
} from '../services/api';
import { Search, UserPlus, Edit2, Trash2, X, AlertOctagon, Check } from 'lucide-react';

const Employees = ({ showToast }) => {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  
  // Modals state
  const [showFormModal, setShowFormModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedEmp, setSelectedEmp] = useState(null);
  
  // Form state
  const [formData, setFormData] = useState({
    employeeId: '',
    name: '',
    department: 'Engineering',
    designation: '',
    seatNumber: ''
  });

  const fetchEmployees = async () => {
    setLoading(true);
    try {
      const res = await getEmployees();
      setEmployees(res.data);
    } catch (err) {
      showToast('Failed to load employees list', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  const openAddModal = () => {
    setSelectedEmp(null);
    setFormData({
      employeeId: '',
      name: '',
      department: 'Engineering',
      designation: '',
      seatNumber: ''
    });
    setShowFormModal(true);
  };

  const openEditModal = (emp) => {
    setSelectedEmp(emp);
    setFormData({
      employeeId: emp.employeeId,
      name: emp.name,
      department: emp.department,
      designation: emp.designation,
      seatNumber: emp.seatNumber || ''
    });
    setShowFormModal(true);
  };

  const openDeleteModal = (emp) => {
    setSelectedEmp(emp);
    setShowDeleteConfirm(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    try {
      if (selectedEmp) {
        // Edit mode
        await updateEmployee(selectedEmp.employeeId, formData);
        showToast(`Employee "${formData.name}" updated successfully!`);
      } else {
        // Create mode
        await createEmployee(formData);
        showToast(`Employee "${formData.name}" created successfully!`);
      }
      setShowFormModal(false);
      fetchEmployees();
    } catch (err) {
      showToast(err.response?.data?.error || 'Operation failed. Verify seat layout conflicts.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!selectedEmp) return;
    try {
      await deleteEmployee(selectedEmp.employeeId);
      showToast(`Employee "${selectedEmp.name}" removed successfully!`);
      setShowDeleteConfirm(false);
      setSelectedEmp(null);
      fetchEmployees();
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to delete employee.', 'error');
    }
  };

  // Filter list
  const filteredEmployees = employees.filter(emp => {
    const q = search.toLowerCase();
    const matchesSearch = 
      emp.name.toLowerCase().includes(q) || 
      emp.employeeId.toLowerCase().includes(q) ||
      emp.designation.toLowerCase().includes(q);
      
    const matchesDept = deptFilter === 'All' || emp.department === deptFilter;
    
    return matchesSearch && matchesDept;
  });

  const departments = ['All', 'Engineering', 'Marketing', 'Sales', 'HR', 'Product & Design'];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Search and filter controls */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-stretch sm:items-center">
        <div className="flex flex-1 gap-3 max-w-xl">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Search by name, ID, or role..."
              className="w-full bg-slate-900 border border-slate-800 focus:border-blue-600 focus:outline-none rounded-xl pl-10 pr-4 py-2.5 text-sm transition-all"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-300 focus:outline-none focus:border-blue-600"
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
          >
            {departments.map(d => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>

        <button
          onClick={openAddModal}
          className="flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl transition-all shadow-lg shadow-blue-600/10"
        >
          <UserPlus size={16} /> Add Employee
        </button>
      </div>

      {/* Main Table */}
      <div className="glass-panel overflow-hidden border border-slate-900">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
            </div>
          ) : filteredEmployees.length > 0 ? (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-900/60 bg-slate-950/20 text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                  <th className="px-6 py-4">Employee ID</th>
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Department</th>
                  <th className="px-6 py-4">Designation</th>
                  <th className="px-6 py-4">Seat Allocation</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/40 text-xs">
                {filteredEmployees.map((emp) => (
                  <tr key={emp.employeeId} className="hover:bg-slate-900/20 transition-all text-slate-300">
                    <td className="px-6 py-4 font-mono font-bold text-blue-500">{emp.employeeId}</td>
                    <td className="px-6 py-4 font-semibold text-slate-100">{emp.name}</td>
                    <td className="px-6 py-4">{emp.department}</td>
                    <td className="px-6 py-4 text-slate-400">{emp.designation}</td>
                    <td className="px-6 py-4">
                      {emp.seatNumber ? (
                        <span className="px-2.5 py-1 bg-blue-950/40 border border-blue-800/80 text-blue-400 rounded-lg font-mono font-bold">
                          {emp.seatNumber}
                        </span>
                      ) : (
                        <span className="text-slate-500 italic">Unassigned</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <button
                        onClick={() => openEditModal(emp)}
                        className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-slate-400 hover:text-white transition-all"
                        title="Edit employee"
                      >
                        <Edit2 size={13} />
                      </button>
                      <button
                        onClick={() => openDeleteModal(emp)}
                        className="p-2 bg-slate-900 hover:bg-red-950 border border-slate-800 hover:border-red-900 rounded-xl text-slate-400 hover:text-red-400 transition-all"
                        title="Delete employee"
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="text-center py-20 text-slate-500 text-sm">
              No employees found matching filters
            </div>
          )}
        </div>
      </div>

      {/* CRUD Form Modal */}
      {showFormModal && (
        <div className="fixed inset-0 z-40 bg-black/70 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass-panel w-full max-w-md p-6 relative animate-scale-up">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-slate-100">
                {selectedEmp ? 'Edit Employee Details' : 'Add New Employee'}
              </h3>
              <button 
                onClick={() => setShowFormModal(false)}
                className="text-slate-500 hover:text-white p-1 rounded-lg"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Employee ID</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. EMP005"
                  disabled={!!selectedEmp} // Can't change ID on edit
                  className="w-full bg-slate-950 border border-slate-900 focus:border-blue-600 focus:outline-none rounded-xl px-4 py-2.5 text-xs text-slate-300 disabled:opacity-50"
                  value={formData.employeeId}
                  onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Anjali Gupta"
                  className="w-full bg-slate-950 border border-slate-900 focus:border-blue-600 focus:outline-none rounded-xl px-4 py-2.5 text-xs text-slate-300"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Department</label>
                  <select
                    className="w-full bg-slate-950 border border-slate-900 focus:border-blue-600 focus:outline-none rounded-xl px-4 py-2.5 text-xs text-slate-300"
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  >
                    <option value="Engineering">Engineering</option>
                    <option value="Marketing">Marketing</option>
                    <option value="Sales">Sales</option>
                    <option value="HR">HR</option>
                    <option value="Product & Design">Product & Design</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Designation</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. UX Designer"
                    className="w-full bg-slate-950 border border-slate-900 focus:border-blue-600 focus:outline-none rounded-xl px-4 py-2.5 text-xs text-slate-300"
                    value={formData.designation}
                    onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Seat Allocation (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. A3 or leave blank to unassign"
                  className="w-full bg-slate-950 border border-slate-900 focus:border-blue-600 focus:outline-none rounded-xl px-4 py-2.5 text-xs text-slate-300 font-mono"
                  value={formData.seatNumber}
                  onChange={(e) => setFormData({ ...formData, seatNumber: e.target.value })}
                />
                <span className="text-[10px] text-slate-500">Rows A-E, seats 1-4. E.g., B2</span>
              </div>

              <div className="flex gap-3 justify-end pt-4">
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  className="px-5 py-2.5 bg-slate-900 border border-slate-800 text-xs font-semibold rounded-xl hover:bg-slate-850"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-blue-600 text-xs font-semibold rounded-xl hover:bg-blue-500 text-white shadow-lg shadow-blue-600/10"
                >
                  {selectedEmp ? 'Save Changes' : 'Create Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-45 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass-panel w-full max-w-sm p-6 relative text-center space-y-4 animate-scale-up">
            <div className="w-12 h-12 rounded-full bg-red-950 border border-red-800 text-red-400 flex items-center justify-center mx-auto">
              <AlertOctagon size={24} />
            </div>
            <div className="space-y-2">
              <h4 className="font-bold text-slate-100">Confirm Deletion</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Are you sure you want to delete **{selectedEmp?.name}**? This will remove their record and free seat **{selectedEmp?.seatNumber || 'N/A'}** immediately.
              </p>
            </div>
            <div className="flex gap-3 justify-center pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 bg-slate-900 border border-slate-800 text-xs font-semibold rounded-xl hover:bg-slate-850"
              >
                No, Keep Record
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="px-4 py-2 bg-red-600 hover:bg-red-500 text-xs font-semibold rounded-xl text-white shadow-lg shadow-red-600/10"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Employees;
