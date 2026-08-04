import React, { useState, useEffect } from 'react';
import { getSeats, getEmployees, assignSeat } from '../services/api';
import { User, Monitor, Info, Trash2, UserCheck, X } from 'lucide-react';

const SeatingLayout = ({ showToast }) => {
  const [seats, setSeats] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSeat, setSelectedSeat] = useState(null);
  
  // Dialog trigger
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedEmpId, setSelectedEmpId] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [seatsRes, empRes] = await Promise.all([getSeats(), getEmployees()]);
      setSeats(seatsRes.data);
      setEmployees(empRes.data);
    } catch (err) {
      showToast('Failed to load seating grid details', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const getEmployeeForSeat = (employeeId) => {
    return employees.find(emp => emp.employeeId === employeeId);
  };

  const handleSeatClick = (seat) => {
    setSelectedSeat(seat);
  };

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!selectedEmpId || !selectedSeat) return;

    try {
      await assignSeat({
        employeeId: selectedEmpId,
        seatNumber: selectedSeat.seatNumber
      });
      showToast(`Assigned seat ${selectedSeat.seatNumber} successfully!`);
      setShowAssignModal(false);
      setSelectedEmpId('');
      
      // Reload and re-select updated seat
      const [seatsRes, empRes] = await Promise.all([getSeats(), getEmployees()]);
      setSeats(seatsRes.data);
      setEmployees(empRes.data);
      setSelectedSeat(seatsRes.data.find(s => s.seatNumber === selectedSeat.seatNumber));
    } catch (err) {
      showToast(err.response?.data?.error || 'Assignment failed.', 'error');
    }
  };

  const handleUnassign = async (seat) => {
    const employee = getEmployeeForSeat(seat.employeeId);
    if (!employee) return;

    try {
      await assignSeat({
        employeeId: employee.employeeId,
        seatNumber: '' // Empty seatNumber unassigns
      });
      showToast(`Removed allocation for ${employee.name}.`);
      
      // Reload
      const [seatsRes, empRes] = await Promise.all([getSeats(), getEmployees()]);
      setSeats(seatsRes.data);
      setEmployees(empRes.data);
      setSelectedSeat(seatsRes.data.find(s => s.seatNumber === seat.seatNumber));
    } catch (err) {
      showToast(err.response?.data?.error || 'Unassignment failed.', 'error');
    }
  };

  // Group seats by row (A, B, C, D, E)
  const rows = ['A', 'B', 'C', 'D', 'E'];
  const getSeatsByRow = (rowLetter) => {
    return seats.filter(s => s.seatNumber.startsWith(rowLetter)).sort((a,b) => a.seatNumber.localeCompare(b.seatNumber));
  };

  const unassignedEmployees = employees.filter(emp => !emp.seatNumber);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-fade-in">
      {/* Seating Grid (Cols 1 & 2) */}
      <div className="lg:col-span-2 space-y-6">
        <div className="flex justify-between items-center bg-slate-950/20 p-4 border border-slate-900 rounded-2xl">
          <span className="text-xs text-slate-400 font-medium">Click any seat to view info, assign employees, or change seat allocations.</span>
          <div className="flex gap-4 text-xs font-semibold">
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-md bg-emerald-500/10 border border-emerald-500 shadow-sm shadow-emerald-500/20"></span>
              <span className="text-emerald-400">Available</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-md bg-blue-500/10 border border-blue-500 shadow-sm shadow-blue-500/20"></span>
              <span className="text-blue-400">Occupied</span>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-36">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
          </div>
        ) : (
          <div className="space-y-6 bg-slate-950/10 p-6 border border-slate-900/50 rounded-2xl">
            {rows.map(row => (
              <div key={row} className="flex flex-col sm:flex-row sm:items-center gap-4">
                {/* Row Label */}
                <div className="w-16 flex items-center justify-center font-extrabold text-slate-500 font-mono text-sm border-r border-slate-900 py-2 sm:py-0">
                  Row {row}
                </div>
                
                {/* Seats Grid */}
                <div className="flex-1 grid grid-cols-4 gap-4">
                  {getSeatsByRow(row).map(seat => {
                    const employee = getEmployeeForSeat(seat.employeeId);
                    const isOccupied = !!employee;
                    const isSelected = selectedSeat?.seatNumber === seat.seatNumber;

                    return (
                      <button
                        key={seat.seatNumber}
                        onClick={() => handleSeatClick(seat)}
                        className={`aspect-[4/3] rounded-xl flex flex-col justify-between p-3 border text-left transition-all duration-200 relative ${
                          isOccupied
                            ? 'bg-blue-950/20 border-blue-600/70 hover:border-blue-500 text-blue-400 shadow-lg shadow-blue-600/5'
                            : 'bg-emerald-950/10 border-emerald-600/30 hover:border-emerald-500 text-emerald-400'
                        } ${
                          isSelected ? 'ring-2 ring-indigo-500 ring-offset-2 ring-offset-darkBg scale-102 font-bold' : ''
                        }`}
                      >
                        {/* Seat Code */}
                        <span className="text-[10px] font-mono font-extrabold opacity-75">{seat.seatNumber}</span>

                        {/* Occupant Preview */}
                        <div className="flex items-center gap-1.5 min-w-0">
                          {isOccupied ? (
                            <>
                              <User size={12} className="shrink-0 text-blue-500" />
                              <span className="text-[10px] truncate text-slate-200 font-medium">{employee.name.split(' ')[0]}</span>
                            </>
                          ) : (
                            <>
                              <Monitor size={12} className="shrink-0 text-emerald-500 opacity-60" />
                              <span className="text-[9px] text-slate-500 font-normal">Empty</span>
                            </>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Details sidebar */}
      <div className="glass-panel p-6 h-fit space-y-6">
        <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2 pb-3 border-b border-slate-900">
          <Info size={16} className="text-indigo-500" /> Seat Inspector
        </h3>

        {selectedSeat ? (
          (() => {
            const employee = getEmployeeForSeat(selectedSeat.employeeId);
            return (
              <div className="space-y-6">
                {/* Seat Info Badge */}
                <div className="flex justify-between items-center">
                  <div className="space-y-1">
                    <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider">Active Seat</span>
                    <h4 className="text-2xl font-black font-mono text-slate-100">{selectedSeat.seatNumber}</h4>
                  </div>
                  <span className={`px-2.5 py-1 text-[10px] uppercase font-bold rounded-lg ${
                    employee ? 'bg-blue-950/50 border border-blue-950 text-blue-400' : 'bg-emerald-950/50 border border-emerald-950 text-emerald-400'
                  }`}>
                    {employee ? 'Occupied' : 'Vacant'}
                  </span>
                </div>

                {employee ? (
                  // Occupant details
                  <div className="space-y-5">
                    <div className="space-y-3 bg-slate-950/40 p-4 border border-slate-900 rounded-xl">
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <span className="text-slate-500 font-medium">Occupant:</span>
                        <span className="text-slate-200 font-bold">{employee.name}</span>
                        
                        <span className="text-slate-500 font-medium">ID:</span>
                        <span className="text-slate-400 font-mono font-semibold">{employee.employeeId}</span>

                        <span className="text-slate-500 font-medium">Department:</span>
                        <span className="text-slate-300">{employee.department}</span>

                        <span className="text-slate-500 font-medium">Role:</span>
                        <span className="text-slate-300">{employee.designation}</span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleUnassign(selectedSeat)}
                      className="w-full flex items-center justify-center gap-2 py-2.5 border border-red-900/60 bg-red-950/20 hover:bg-red-950 hover:border-red-800/80 rounded-xl text-xs font-semibold text-red-400 transition-all"
                    >
                      <Trash2 size={14} /> Remove Seating Allocation
                    </button>
                  </div>
                ) : (
                  // Empty actions
                  <div className="space-y-4">
                    <p className="text-xs text-slate-400 leading-relaxed">
                      This desk is empty. You can allocate it to an unassigned employee from your roster.
                    </p>
                    <button
                      onClick={() => setShowAssignModal(true)}
                      className="w-full flex items-center justify-center gap-2 py-2.5 bg-blue-600 hover:bg-blue-500 rounded-xl text-xs font-semibold text-white shadow-lg shadow-blue-600/10 transition-all"
                    >
                      <UserCheck size={14} /> Assign Employee
                    </button>
                  </div>
                )}
              </div>
            );
          })()
        ) : (
          <div className="text-center py-16 text-xs text-slate-500">
            Select a seat to inspect or modify allocation
          </div>
        )}
      </div>

      {/* Manual Seat Assignment Dialog */}
      {showAssignModal && (
        <div className="fixed inset-0 z-40 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass-panel w-full max-w-sm p-6 relative animate-scale-up">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-sm font-bold text-slate-100">
                Assign Seat {selectedSeat?.seatNumber}
              </h3>
              <button 
                onClick={() => setShowAssignModal(false)}
                className="text-slate-500 hover:text-white p-1 rounded-lg"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAssign} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Unassigned Employee</label>
                {unassignedEmployees.length > 0 ? (
                  <select
                    required
                    className="w-full bg-slate-950 border border-slate-900 focus:border-blue-600 focus:outline-none rounded-xl px-4 py-2.5 text-xs text-slate-300"
                    value={selectedEmpId}
                    onChange={(e) => setSelectedEmpId(e.target.value)}
                  >
                    <option value="">-- Select Employee --</option>
                    {unassignedEmployees.map(emp => (
                      <option key={emp.employeeId} value={emp.employeeId}>
                        {emp.name} ({emp.department} - {emp.designation})
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="text-xs text-slate-500 italic p-3 bg-slate-950 border border-slate-900 rounded-xl text-center">
                    All employees are currently assigned seats. Add new unassigned staff in Employees tab.
                  </div>
                )}
              </div>

              <div className="flex gap-3 justify-end pt-4">
                <button
                  type="button"
                  onClick={() => setShowAssignModal(false)}
                  className="px-4 py-2 bg-slate-900 border border-slate-800 text-xs font-semibold rounded-xl hover:bg-slate-850"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={unassignedEmployees.length === 0}
                  className="px-4 py-2 bg-blue-600 disabled:opacity-50 text-xs font-semibold rounded-xl hover:bg-blue-500 text-white shadow-lg shadow-blue-600/10"
                >
                  Confirm Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SeatingLayout;
