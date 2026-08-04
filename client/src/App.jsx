import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, Grid, Sparkles, Terminal, Bell } from 'lucide-react';
import Dashboard from './pages/Dashboard';
import Employees from './pages/Employees';
import SeatingLayout from './pages/SeatingLayout';
import AiAssistant from './pages/AiAssistant';

// Layout wrapper that highlights active routes in the sidebar
const NavigationLayout = ({ children, notification }) => {
  const location = useLocation();
  
  const navItems = [
    { path: '/', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/employees', label: 'Employees', icon: Users },
    { path: '/seating', label: 'Seating Layout', icon: Grid },
    { path: '/ai', label: 'AI Assistant', icon: Sparkles }
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-darkBg text-gray-100">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-950/60 backdrop-blur-md border-r border-slate-900 flex flex-col z-30">
        {/* Logo */}
        <div className="p-6 border-b border-slate-900/80 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Grid size={18} className="text-white" />
          </div>
          <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-white via-slate-200 to-indigo-300 bg-clip-text text-transparent">
            Seating Arrangement
          </span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1">
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/10'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
                }`}
              >
                <Icon size={18} className={isActive ? 'text-white' : 'text-slate-400'} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-slate-900/80">
          <div className="flex items-center gap-3 px-3 py-2 bg-slate-900/30 rounded-xl border border-slate-900/50">
            <Terminal size={14} className="text-blue-500" />
            <div className="text-[10px] text-slate-500 font-mono">
              v1.0.0 • AI-Enabled
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Header */}
        <header className="h-16 border-b border-slate-900 bg-slate-950/20 px-8 flex items-center justify-between z-20">
          <div>
            <h1 className="text-lg font-bold text-slate-200">
              {navItems.find(n => n.path === location.pathname)?.label || 'System'}
            </h1>
          </div>
          <div className="flex items-center gap-4">
            {/* Quick API Key Info */}
            <div className="text-[11px] px-3 py-1 bg-slate-900/50 border border-slate-800 rounded-full text-slate-400 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500"></span>
              Backend Active
            </div>
          </div>
        </header>

        {/* Active Page View */}
        <main className="flex-1 overflow-y-auto p-8 relative">
          {children}
        </main>
      </div>

      {/* Toast Notification */}
      {notification && (
        <div className="fixed bottom-5 right-5 z-50 animate-bounce">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl border shadow-xl ${
            notification.type === 'success'
              ? 'bg-emerald-950/80 border-emerald-800 text-emerald-300'
              : 'bg-rose-950/80 border-rose-800 text-rose-300'
          } backdrop-blur-md`}>
            <Bell size={16} />
            <span className="text-xs font-semibold">{notification.text}</span>
          </div>
        </div>
      )}
    </div>
  );
};

function App() {
  const [notification, setNotification] = useState(null);

  const showToast = (text, type = 'success') => {
    setNotification({ text, type });
    setTimeout(() => setNotification(null), 3500);
  };

  return (
    <Router>
      <NavigationLayout notification={notification}>
        <Routes>
          <Route path="/" element={<Dashboard showToast={showToast} />} />
          <Route path="/employees" element={<Employees showToast={showToast} />} />
          <Route path="/seating" element={<SeatingLayout showToast={showToast} />} />
          <Route path="/ai" element={<AiAssistant showToast={showToast} />} />
        </Routes>
      </NavigationLayout>
    </Router>
  );
}

export default App;
