import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area } from 'recharts';
import { TrendingUp, FileText, CheckCircle, Clock, ArrowUpRight, DollarSign, Activity, Zap } from 'lucide-react';

const data = [
  { name: 'Jan', rfps: 4, won: 2 },
  { name: 'Feb', rfps: 3, won: 1 },
  { name: 'Mar', rfps: 6, won: 4 },
  { name: 'Apr', rfps: 8, won: 5 },
  { name: 'May', rfps: 5, won: 3 },
];

const pieData = [
  { name: 'Power Cables', value: 400 },
  { name: 'Solar', value: 300 },
  { name: 'Control', value: 300 },
];

const priceTrendData = [
  { month: 'Jan', copper: 8200, aluminum: 2400 },
  { month: 'Feb', copper: 8350, aluminum: 2420 },
  { month: 'Mar', copper: 8100, aluminum: 2380 },
  { month: 'Apr', copper: 8600, aluminum: 2450 },
  { month: 'May', copper: 8900, aluminum: 2500 },
  { month: 'Jun', copper: 8850, aluminum: 2480 },
];

// Red-oriented color palette
const COLORS = ['#dc2626', '#ea580c', '#475569', '#b91c1c'];

const StatCard = ({ title, value, subtext, icon: Icon, color, trendColor }: any) => (
  <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-[0_2px_10px_-3px_rgba(220,38,38,0.1)] dark:shadow-none border border-slate-100 dark:border-slate-800 flex items-start justify-between hover:-translate-y-1 transition-transform duration-300">
    <div>
      <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">{title}</p>
      <h3 className="text-3xl font-bold text-slate-800 dark:text-white tracking-tight">{value}</h3>
      <div className="flex items-center mt-2">
        <span className={`text-xs font-semibold ${trendColor} bg-opacity-10 dark:bg-opacity-20 py-0.5 px-2 rounded-full flex items-center`}>
           <TrendingUp className="w-3 h-3 mr-1" /> {subtext}
        </span>
      </div>
    </div>
    <div className={`p-3.5 rounded-xl ${color} shadow-lg shadow-red-900/5`}>
      <Icon className="w-6 h-6 text-white" />
    </div>
  </div>
);

const RecentActivityItem = ({ user, action, project, time }: any) => (
    <div className="flex items-center gap-4 py-3 border-b border-slate-50 dark:border-slate-800/50 last:border-0 hover:bg-slate-50 dark:hover:bg-slate-800/30 rounded-lg px-2 transition-colors">
        <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-xs font-bold text-slate-600 dark:text-slate-300">
            {user.substring(0, 2).toUpperCase()}
        </div>
        <div className="flex-1">
            <p className="text-sm text-slate-800 dark:text-white">
                <span className="font-semibold">{user}</span> {action} <span className="font-medium text-slate-600 dark:text-slate-400">{project}</span>
            </p>
            <p className="text-xs text-slate-400 mt-0.5">{time}</p>
        </div>
    </div>
);

const Dashboard: React.FC = () => {
  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* KPI Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Total RFPs Found" 
          value="24" 
          subtext="+12%" 
          icon={FileText} 
          color="bg-red-600" 
          trendColor="text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900"
        />
        <StatCard 
          title="Win Rate" 
          value="42%" 
          subtext="+5.4%" 
          icon={ArrowUpRight} 
          color="bg-emerald-500" 
          trendColor="text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900"
        />
        <StatCard 
          title="Auto-Processed" 
          value="18" 
          subtext="Avg: 1m 30s" 
          icon={CheckCircle} 
          color="bg-orange-500" 
          trendColor="text-orange-600 dark:text-orange-400 bg-orange-100 dark:bg-orange-900"
        />
        <StatCard 
          title="Action Required" 
          value="6" 
          subtext="High Priority" 
          icon={Clock} 
          color="bg-slate-700" 
          trendColor="text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800"
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Bar Chart */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-[0_2px_10px_-3px_rgba(220,38,38,0.1)] dark:shadow-none border border-slate-100 dark:border-slate-800">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-lg font-bold text-slate-800 dark:text-white">RFP Pipeline Performance</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">Tenders discovered vs. Tenders won</p>
            </div>
            <button className="text-sm text-red-600 dark:text-red-400 font-medium hover:bg-red-50 dark:hover:bg-red-900/20 px-3 py-1 rounded-lg transition-colors">
              View Report
            </button>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} barGap={8}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.1} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                <Tooltip 
                  cursor={{ fill: '#334155', opacity: 0.1 }}
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.3)', backgroundColor: '#1e293b', color: '#f8fafc' }}
                />
                <Bar dataKey="rfps" name="Discovered" fill="#94a3b8" radius={[4, 4, 4, 4]} barSize={32} />
                <Bar dataKey="won" name="Won" fill="#dc2626" radius={[4, 4, 4, 4]} barSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Commodity Price Chart */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-[0_2px_10px_-3px_rgba(220,38,38,0.1)] dark:shadow-none border border-slate-100 dark:border-slate-800">
            <div className="flex justify-between items-start mb-2">
                <div>
                    <h3 className="text-lg font-bold text-slate-800 dark:text-white">LME Copper</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Global Spot Price (USD/T)</p>
                </div>
                <div className="p-2 bg-orange-100 dark:bg-orange-900/20 rounded-lg text-orange-600 dark:text-orange-400">
                    <DollarSign className="w-5 h-5" />
                </div>
            </div>
            <div className="h-48 w-full mt-4">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={priceTrendData}>
                        <defs>
                            <linearGradient id="colorCopper" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#ea580c" stopOpacity={0.3}/>
                                <stop offset="95%" stopColor="#ea580c" stopOpacity={0}/>
                            </linearGradient>
                        </defs>
                        <Tooltip 
                            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.3)', backgroundColor: '#1e293b', color: '#f8fafc', fontSize: '12px' }}
                        />
                        <Area type="monotone" dataKey="copper" stroke="#ea580c" strokeWidth={3} fillOpacity={1} fill="url(#colorCopper)" />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
            <div className="flex justify-between items-center mt-4 text-xs">
                <span className="text-slate-500">Current: <span className="text-slate-900 dark:text-white font-bold">$8,850</span></span>
                <span className="text-emerald-500 font-bold flex items-center">+4.2% <TrendingUp className="w-3 h-3 ml-1"/></span>
            </div>
        </div>

        {/* Recent Activity Feed */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-[0_2px_10px_-3px_rgba(220,38,38,0.1)] dark:shadow-none border border-slate-100 dark:border-slate-800">
             <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-slate-100 dark:bg-slate-800 rounded-lg text-slate-600 dark:text-slate-400">
                    <Activity className="w-5 h-5" />
                </div>
                <div>
                   <h3 className="text-lg font-bold text-slate-800 dark:text-white">Live System Activity</h3>
                   <p className="text-sm text-slate-500 dark:text-slate-400">Real-time actions from agents and users</p>
                </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
               <div className="space-y-1">
                   <RecentActivityItem user="SmartRFP Bot" action="auto-processed" project="Tata Motors Expansion (RFP-2025-542)" time="2 mins ago" />
                   <RecentActivityItem user="Anany Sharma" action="updated margin for" project="Cyber Towers (RFP-2025-538)" time="15 mins ago" />
                   <RecentActivityItem user="Sales Agent" action="extracted specs from" project="L&T Metro Line 6" time="1 hour ago" />
               </div>
               <div className="space-y-1">
                   <RecentActivityItem user="System" action="synced catalog prices with" project="SAP ERP Connector" time="3 hours ago" />
                   <RecentActivityItem user="Technical Agent" action="flagged compliance issue in" project="NTPC Solar Project" time="5 hours ago" />
                   <RecentActivityItem user="Sarah Lee" action="approved proposal for" project="Reliance Refinery Cabling" time="Yesterday" />
               </div>
            </div>
        </div>

        {/* Donut Chart */}
        <div className="lg:col-span-1 bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-[0_2px_10px_-3px_rgba(220,38,38,0.1)] dark:shadow-none border border-slate-100 dark:border-slate-800">
          <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-1">Category Split</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">Distribution by product type</p>
          <div className="h-48 relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={70}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.3)', backgroundColor: '#1e293b', color: '#f8fafc' }} />
              </PieChart>
            </ResponsiveContainer>
            {/* Center Text overlay */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-xl font-bold text-slate-800 dark:text-white">1k+</span>
              <span className="text-[10px] text-slate-400 uppercase tracking-wide">Units</span>
            </div>
          </div>
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 mt-2">
            {pieData.map((entry, index) => (
              <div key={index} className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[index] }}></div>
                <span className="text-xs text-slate-600 dark:text-slate-300 font-medium">{entry.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;