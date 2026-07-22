import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { Bar, Doughnut, Pie } from 'react-chartjs-2';
import { 
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, 
  Title, Tooltip, Legend, ArcElement, PointElement, LineElement 
} from 'chart.js';
import { Calendar, Users, CheckSquare, Wallet, ArrowUpRight, TrendingUp } from 'lucide-react';

ChartJS.register(
  CategoryScale, LinearScale, BarElement, Title, Tooltip, 
  Legend, ArcElement, PointElement, LineElement
);

const Dashboard = () => {
  const { api } = useAuth();
  const socket = useSocket();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      const response = await api.get('/analytics/dashboard');
      setData(response.data);
    } catch (error) {
      console.error('Failed to fetch dashboard analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Socket.io Real-time update listeners
  useEffect(() => {
    if (socket) {
      const handleUpdate = () => {
        console.log('Real-time dashboard update received!');
        fetchDashboardData();
      };

      socket.on('dashboardUpdate', handleUpdate);
      socket.on('budgetUpdate', handleUpdate);
      socket.on('taskUpdate', handleUpdate);
      socket.on('eventStatusChanged', handleUpdate);

      return () => {
        socket.off('dashboardUpdate', handleUpdate);
        socket.off('budgetUpdate', handleUpdate);
        socket.off('taskUpdate', handleUpdate);
        socket.off('eventStatusChanged', handleUpdate);
      };
    }
  }, [socket]);

  if (loading || !data) {
    return (
      <div className="flex justify-center items-center h-[70vh]">
        <div className="w-12 h-12 border-4 border-violet-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const { stats, charts } = data;

  // Chart 1: Monthly Events
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyDataArr = Array(12).fill(0);
  charts.monthlyEvents.forEach(item => {
    if (item._id && item._id.month) {
      monthlyDataArr[item._id.month - 1] = item.count;
    }
  });

  const monthlyEventsData = {
    labels: months,
    datasets: [{
      label: 'Events Count',
      data: monthlyDataArr,
      backgroundColor: 'rgba(124, 58, 237, 0.8)',
      borderRadius: 8,
    }]
  };

  // Chart 2: Budget Usage
  const budgetUsageData = {
    labels: ['Spent Expenses', 'Remaining Allocated'],
    datasets: [{
      data: [charts.budgetUsage.spent, Math.max(0, charts.budgetUsage.allocated - charts.budgetUsage.spent)],
      backgroundColor: ['#ef4444', '#10b981'],
      borderWidth: 0,
    }]
  };

  // Chart 3: Expense Breakdown
  const expenseLabels = charts.expenseBreakdown.map(item => item._id);
  const expenseValues = charts.expenseBreakdown.map(item => item.total);
  const expenseColors = ['#f43f5e', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#6b7280'];

  const expenseBreakdownData = {
    labels: expenseLabels.length > 0 ? expenseLabels : ['No Expenses Logged'],
    datasets: [{
      data: expenseValues.length > 0 ? expenseValues : [1],
      backgroundColor: expenseLabels.length > 0 ? expenseColors.slice(0, expenseLabels.length) : ['#e2e8f0'],
      borderWidth: 0,
    }]
  };

  // Chart 4: Vendor Distribution
  const vendorLabels = charts.vendorDistribution.map(item => item._id);
  const vendorValues = charts.vendorDistribution.map(item => item.count);

  const vendorDistributionData = {
    labels: vendorLabels.length > 0 ? vendorLabels : ['No Vendors Logged'],
    datasets: [{
      data: vendorValues.length > 0 ? vendorValues : [1],
      backgroundColor: vendorLabels.length > 0 ? ['#8b5cf6', '#3b82f6', '#10b981', '#ec4899', '#f59e0b', '#06b6d4'] : ['#e2e8f0'],
      borderWidth: 0,
    }]
  };

  const statCards = [
    { title: 'Total Events', value: stats.totalEvents, icon: Calendar, color: 'text-violet-600 dark:text-violet-400 bg-violet-100 dark:bg-violet-900/40' },
    { title: 'Active Events', value: stats.activeEvents, icon: TrendingUp, color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/40' },
    { title: 'Completed Events', value: stats.completedEvents, icon: ArrowUpRight, color: 'text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/40' },
    { title: 'Total Vendors', value: stats.totalVendors, icon: Users, color: 'text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/40' },
    { title: 'Pending Tasks', value: stats.pendingTasks, icon: CheckSquare, color: 'text-rose-600 dark:text-rose-400 bg-rose-100 dark:bg-rose-900/40' },
    { title: 'Total Expenses', value: `$${stats.totalExpenses.toFixed(2)}`, icon: Wallet, color: 'text-indigo-600 dark:text-indigo-400 bg-indigo-100 dark:bg-indigo-900/40' },
  ];

  return (
    <div className="space-y-6">
      
      {/* Welcome header */}
      <div>
        <h1 className="text-2xl font-black">MemoEvents Live Dashboard</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Real-time statistics updates via Socket.IO</p>
      </div>

      {/* Statistics Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {statCards.map((card, i) => {
          const Icon = card.icon;
          return (
            <div key={i} className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50 flex items-center justify-between shadow-sm hover:shadow-md transition-shadow">
              <div>
                <span className="text-xs text-slate-400 font-semibold">{card.title}</span>
                <h3 className="text-xl font-bold mt-1.5">{card.value}</h3>
              </div>
              <div className={`p-3 rounded-xl ${card.color}`}>
                <Icon size={20} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Monthly Events Chart */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50">
          <h3 className="text-sm font-bold mb-4">Monthly Events distribution</h3>
          <div className="h-64">
            <Bar 
              data={monthlyEventsData} 
              options={{ 
                responsive: true, 
                maintainAspectRatio: false,
                plugins: { legend: { display: false } }
              }} 
            />
          </div>
        </div>

        {/* Budget Usage Chart */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50">
          <h3 className="text-sm font-bold mb-4">Total Budget Usage</h3>
          <div className="h-64 flex items-center justify-center">
            <div className="w-52 h-52">
              <Doughnut data={budgetUsageData} options={{ responsive: true, maintainAspectRatio: false }} />
            </div>
          </div>
        </div>

        {/* Expense Breakdown Chart */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50">
          <h3 className="text-sm font-bold mb-4">Expense breakdown by Category</h3>
          <div className="h-64 flex items-center justify-center">
            <div className="w-52 h-52">
              <Pie data={expenseBreakdownData} options={{ responsive: true, maintainAspectRatio: false }} />
            </div>
          </div>
        </div>

        {/* Vendor Distribution Chart */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50">
          <h3 className="text-sm font-bold mb-4">Vendor Distribution</h3>
          <div className="h-64 flex items-center justify-center">
            <div className="w-52 h-52">
              <Doughnut data={vendorDistributionData} options={{ responsive: true, maintainAspectRatio: false }} />
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};

export default Dashboard;
