import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Bar, Doughnut } from 'react-chartjs-2';
import { 
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, 
  Title, Tooltip, Legend, ArcElement 
} from 'chart.js';
import { Filter, RotateCcw } from 'lucide-react';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement);

const AnalyticsModule = () => {
  const { api } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Filters state
  const [eventType, setEventType] = useState('');
  const [status, setStatus] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchAnalyticsData = async (filters = {}) => {
    setLoading(true);
    try {
      const params = {};
      if (filters.eventType) params.type = filters.eventType;
      if (filters.status) params.status = filters.status;
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;

      const response = await api.get('/analytics/summary', { params });
      setData(response.data);
    } catch (error) {
      console.error('Failed to load deep analytics data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalyticsData();
  }, []);

  const handleApplyFilter = (e) => {
    e.preventDefault();
    fetchAnalyticsData({ eventType, status, startDate, endDate });
  };

  const handleResetFilter = () => {
    setEventType('');
    setStatus('');
    setStartDate('');
    setEndDate('');
    fetchAnalyticsData({});
  };

  if (loading || !data) {
    return (
      <div className="flex justify-center items-center h-[70vh]">
        <div className="w-12 h-12 border-4 border-violet-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const { eventCategories, budgetDistribution, expenseAnalysis, monthlyRevenue, vendorDistribution } = data;

  // Chart 1: Event Categories (Doughnut)
  const catLabels = eventCategories.map(c => c._id);
  const catCounts = eventCategories.map(c => c.count);
  const categoryChartData = {
    labels: catLabels.length > 0 ? catLabels : ['No Events Mapped'],
    datasets: [{
      data: catCounts.length > 0 ? catCounts : [1],
      backgroundColor: ['#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#ec4899'],
      borderWidth: 0
    }]
  };

  // Chart 2: Budget Distribution by Category (Bar)
  const budgetDistributionData = {
    labels: budgetDistribution.map(b => b._id).length > 0 ? budgetDistribution.map(b => b._id) : ['Venue', 'Catering', 'Decoration', 'Photography'],
    datasets: [{
      label: 'Estimated Projected Cost ($)',
      data: budgetDistribution.map(b => b.total).length > 0 ? budgetDistribution.map(b => b.total) : [0, 0, 0, 0],
      backgroundColor: 'rgba(139, 92, 246, 0.85)',
      borderRadius: 6
    }]
  };

  // Chart 3: Expense Analysis by Category (Bar)
  const expenseAnalysisData = {
    labels: expenseAnalysis.map(e => e._id).length > 0 ? expenseAnalysis.map(e => e._id) : ['Venue', 'Catering', 'Decoration', 'Photography'],
    datasets: [{
      label: 'Actual Cost Paid Out ($)',
      data: expenseAnalysis.map(e => e.total).length > 0 ? expenseAnalysis.map(e => e.total) : [0, 0, 0, 0],
      backgroundColor: 'rgba(239, 68, 68, 0.85)',
      borderRadius: 6
    }]
  };

  // Chart 4: Monthly Revenue (Bar)
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const revenueArr = Array(12).fill(0);
  monthlyRevenue.forEach(item => {
    if (item._id && item._id.month) {
      revenueArr[item._id.month - 1] = item.total;
    }
  });

  const monthlyRevenueData = {
    labels: months,
    datasets: [{
      label: 'Invoiced Revenue ($)',
      data: revenueArr,
      backgroundColor: 'rgba(16, 185, 129, 0.85)',
      borderRadius: 6
    }]
  };

  // Chart 5: Vendor distribution
  const vendorLabels = vendorDistribution.map(v => v._id);
  const vendorCounts = vendorDistribution.map(v => v.count);
  const vendorChartData = {
    labels: vendorLabels.length > 0 ? vendorLabels : ['No Vendors Mapped'],
    datasets: [{
      data: vendorCounts.length > 0 ? vendorCounts : [1],
      backgroundColor: ['#6366f1', '#f43f5e', '#10b981', '#f59e0b', '#a855f7'],
      borderWidth: 0
    }]
  };

  const eventTypes = [
    'Weddings', 'Birthday Parties', 'Corporate Events', 'College Functions',
    'Cultural Programs', 'Product Launches', 'Conferences', 'Engagement Functions',
    'Anniversary Celebrations', 'Private Parties'
  ];

  const allowedStatuses = ['Draft', 'Submitted', 'Approved', 'Planning', 'Ongoing', 'Completed', 'Cancelled'];

  return (
    <div className="space-y-6">
      
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-black">Deep Analytics Summary</h1>
        <p className="text-xs text-slate-500 mt-1">Run complex aggregation queries on budgets, invoices, and categories</p>
      </div>

      {/* Filter Control Bar */}
      <form onSubmit={handleApplyFilter} className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 items-end">
        <div>
          <label className="block text-[10px] font-bold text-slate-400 mb-1">Event Type</label>
          <select 
            value={eventType} 
            onChange={(e) => setEventType(e.target.value)}
            className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-3 py-2 border-none outline-none text-xs"
          >
            <option value="">All Categories...</option>
            {eventTypes.map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-400 mb-1">Event Status</label>
          <select 
            value={status} 
            onChange={(e) => setStatus(e.target.value)}
            className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-3 py-2 border-none outline-none text-xs"
          >
            <option value="">All Statuses...</option>
            {allowedStatuses.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-400 mb-1">Start Date</label>
          <input 
            type="date" 
            value={startDate} 
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-3 py-2 border-none outline-none text-xs"
          />
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-400 mb-1">End Date</label>
          <input 
            type="date" 
            value={endDate} 
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-3 py-2 border-none outline-none text-xs"
          />
        </div>

        <div className="col-span-1 sm:col-span-2 md:col-span-4 flex justify-end gap-3 pt-2">
          <button 
            type="button" 
            onClick={handleResetFilter}
            className="flex items-center gap-1 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-200 px-4 py-2 rounded-xl text-xs font-semibold"
          >
            <RotateCcw size={14} /> Reset
          </button>
          <button 
            type="submit"
            className="flex items-center gap-1 bg-violet-600 hover:bg-violet-500 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow-md shadow-violet-500/10"
          >
            <Filter size={14} /> Apply Filters
          </button>
        </div>
      </form>

      {/* Analytics Charts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Monthly Revenue */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm col-span-1 md:col-span-2">
          <h3 className="text-sm font-bold mb-4">Monthly Invoiced Revenue</h3>
          <div className="h-64">
            <Bar data={monthlyRevenueData} options={{ responsive: true, maintainAspectRatio: false }} />
          </div>
        </div>

        {/* Budget Distribution */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm">
          <h3 className="text-sm font-bold mb-4">Budget Allocations by Category</h3>
          <div className="h-64">
            <Bar data={budgetDistributionData} options={{ responsive: true, maintainAspectRatio: false }} />
          </div>
        </div>

        {/* Expense Analysis */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm">
          <h3 className="text-sm font-bold mb-4">Actual Spending by Category</h3>
          <div className="h-64">
            <Bar data={expenseAnalysisData} options={{ responsive: true, maintainAspectRatio: false }} />
          </div>
        </div>

        {/* Event Categories */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm">
          <h3 className="text-sm font-bold mb-4">Event Categories Distribution</h3>
          <div className="h-64 flex items-center justify-center">
            <div className="w-52 h-52">
              <Doughnut data={categoryChartData} options={{ responsive: true, maintainAspectRatio: false }} />
            </div>
          </div>
        </div>

        {/* Vendor Categories */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm">
          <h3 className="text-sm font-bold mb-4">Registered Vendor Distribution</h3>
          <div className="h-64 flex items-center justify-center">
            <div className="w-52 h-52">
              <Doughnut data={vendorChartData} options={{ responsive: true, maintainAspectRatio: false }} />
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};

export default AnalyticsModule;
