import React, { useState, useEffect } from 'react';
import { getDashboard } from '../services/api';
import { Users, Grid, CheckCircle, Ban, RefreshCw, Layers } from 'lucide-react';

const Dashboard = ({ showToast }) => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const res = await getDashboard();
      setStats(res.data);
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to load dashboard statistics.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading && !stats) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  const statCards = [
    {
      label: 'Total Employees',
      value: stats?.totalEmployees || 0,
      icon: Users,
      color: 'from-blue-600 to-cyan-500',
      shadow: 'shadow-blue-500/10'
    },
    {
      label: 'Total Seats',
      value: stats?.totalSeats || 0,
      icon: Grid,
      color: 'from-purple-600 to-indigo-500',
      shadow: 'shadow-purple-500/10'
    },
    {
      label: 'Occupied Seats',
      value: stats?.occupiedSeats || 0,
      icon: CheckCircle,
      color: 'from-blue-600 to-indigo-500',
      shadow: 'shadow-blue-600/10'
    },
    {
      label: 'Available Seats',
      value: stats?.availableSeats || 0,
      icon: Ban,
      color: 'from-emerald-600 to-teal-500',
      shadow: 'shadow-emerald-500/10'
    }
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header controls */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-100">Overview</h2>
          <p className="text-slate-400 text-xs">Real-time statistics of office allocations</p>
        </div>
        <button
          onClick={fetchStats}
          disabled={loading}
          className="p-2.5 bg-slate-900 border border-slate-800 hover:border-slate-700/80 rounded-xl transition-all text-slate-400 hover:text-white"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((card, i) => {
          const Icon = card.icon;
          return (
            <div key={i} className={`glass-panel p-6 flex items-center justify-between shadow-lg ${card.shadow}`}>
              <div>
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{card.label}</span>
                <h3 className="text-3xl font-extrabold mt-2 text-white">{card.value}</h3>
              </div>
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-tr ${card.color} flex items-center justify-center text-white shadow-lg`}>
                <Icon size={20} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Sub sections: Department Breakdown & Seat Occupancy Visualizer */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Department chart mockup */}
        <div className="glass-panel p-6 lg:col-span-2 space-y-6">
          <div className="flex justify-between items-center">
            <span className="text-sm font-bold text-slate-200">Department Allocations</span>
            <Layers size={16} className="text-slate-500" />
          </div>

          <div className="space-y-4">
            {stats?.deptBreakdown && Object.keys(stats.deptBreakdown).length > 0 ? (
              Object.entries(stats.deptBreakdown).map(([dept, count]) => {
                const maxCount = Math.max(...Object.values(stats.deptBreakdown));
                const percent = (count / maxCount) * 100;
                return (
                  <div key={dept} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-300">{dept}</span>
                      <span className="text-slate-500">{count} staff</span>
                    </div>
                    <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden border border-slate-900">
                      <div
                        className="bg-gradient-to-r from-blue-600 to-indigo-500 h-full rounded-full transition-all duration-500"
                        style={{ width: `${percent}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-8 text-xs text-slate-500">
                No active employee seat assignments. Go to Seating Layout or AI Assistant to assign seats.
              </div>
            )}
          </div>
        </div>

        {/* Quick Help / Info */}
        <div className="glass-panel p-6 flex flex-col justify-between">
          <div className="space-y-4">
            <h4 className="text-sm font-bold text-slate-200">AI Quick Commands</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Navigate to the **AI Assistant** tab and try typing simple phrases. The system parses them automatically and modifies the layout live!
            </p>
            <div className="space-y-2.5 font-mono text-[10px] text-slate-400 bg-slate-950/60 p-4 border border-slate-900 rounded-xl">
              <div>• "Move Rahul from A2 to B4"</div>
              <div>• "Assign Priya to seat C3"</div>
              <div>• "Swap seats of Rahul and Anjali"</div>
              <div>• "Remove Amit from his seat"</div>
            </div>
          </div>
          <div className="pt-4 border-t border-slate-900/60 text-[10px] text-slate-500">
            Persistent state stored in MongoDB or falling back to local storage file.
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
