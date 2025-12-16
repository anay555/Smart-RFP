import React, { useState, useEffect, useRef } from 'react';
import { 
  LayoutDashboard, FileText, Settings, Bell, Search, PlusCircle, 
  ChevronRight, Bot, Zap, X, UploadCloud, Package, LogOut, Moon, Sun, Loader2,
  CheckCircle, AlertCircle, Info, Filter, ArrowUpDown, User, ChevronDown, CreditCard, HelpCircle
} from 'lucide-react';
import Dashboard from './components/Dashboard';
import AgentWorkflow from './components/AgentWorkflow';
import { INITIAL_RFPS, MOCK_PRODUCTS } from './constants';
import { RFP, RFPStatus } from './types';

// Helper to extract text from PDF file using pdf.js
const extractTextFromPDF = async (file: File): Promise<string> => {
    try {
        const arrayBuffer = await file.arrayBuffer();
        // @ts-ignore - pdfjsLib is loaded via CDN in index.html
        const pdf = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        
        let fullText = '';
        for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            const pageText = textContent.items.map((item: any) => item.str).join(' ');
            fullText += pageText + '\n';
        }
        return fullText;
    } catch (error) {
        console.error("PDF Extraction Failed", error);
        throw new Error("Failed to parse PDF file.");
    }
};

// --- TOAST SYSTEM ---
interface Toast {
    id: number;
    type: 'success' | 'error' | 'info';
    message: string;
}

const ToastContainer = ({ toasts, removeToast }: { toasts: Toast[]; removeToast: (id: number) => void }) => {
    return (
        <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-3 pointer-events-none">
            {toasts.map((toast) => (
                <div 
                    key={toast.id}
                    className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl border backdrop-blur-md transform transition-all duration-300 animate-in slide-in-from-right-10 fade-in ${
                        toast.type === 'success' ? 'bg-emerald-50/90 dark:bg-emerald-900/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200' :
                        toast.type === 'error' ? 'bg-red-50/90 dark:bg-red-900/40 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200' :
                        'bg-blue-50/90 dark:bg-blue-900/40 border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200'
                    }`}
                >
                    {toast.type === 'success' && <CheckCircle className="w-5 h-5" />}
                    {toast.type === 'error' && <AlertCircle className="w-5 h-5" />}
                    {toast.type === 'info' && <Info className="w-5 h-5" />}
                    <span className="text-sm font-medium">{toast.message}</span>
                    <button onClick={() => removeToast(toast.id)} className="ml-2 hover:opacity-70"><X className="w-4 h-4" /></button>
                </div>
            ))}
        </div>
    );
};

// --- NOTIFICATION DROPDOWN ---
const NotificationDropdown = ({ onClose }: { onClose: () => void }) => (
    <div className="absolute top-14 right-0 w-80 bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-100 dark:border-slate-800 z-50 animate-in fade-in slide-in-from-top-2 overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/50">
            <h4 className="font-bold text-sm text-slate-800 dark:text-white">Notifications</h4>
            <button onClick={onClose}><X className="w-4 h-4 text-slate-400 hover:text-slate-600" /></button>
        </div>
        <div className="max-h-64 overflow-y-auto">
           {[
               { title: "New RFP Discovered", desc: "Found via email crawler: 'Solar Plant Cabling'", time: "2m ago", icon: Bot, color: "bg-blue-100 text-blue-600" },
               { title: "Analysis Complete", desc: "RFP-2025-001 processing finished.", time: "1h ago", icon: CheckCircle, color: "bg-emerald-100 text-emerald-600" },
               { title: "Copper Price Alert", desc: "LME Copper up by 2.1% today.", time: "4h ago", icon: Zap, color: "bg-orange-100 text-orange-600" }
           ].map((notif, i) => (
               <div key={i} className="p-4 border-b border-slate-50 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer group">
                   <div className="flex gap-3">
                       <div className={`${notif.color} p-2 rounded-full h-8 w-8 flex items-center justify-center shrink-0`}>
                           <notif.icon className="w-4 h-4" />
                       </div>
                       <div>
                           <p className="text-sm font-medium text-slate-800 dark:text-slate-200 group-hover:text-red-600 transition-colors">{notif.title}</p>
                           <p className="text-xs text-slate-500 mt-0.5">{notif.desc}</p>
                           <p className="text-[10px] text-slate-400 mt-1.5 font-medium">{notif.time}</p>
                       </div>
                   </div>
               </div>
           ))}
        </div>
        <div className="p-3 text-center border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
            <button className="text-xs font-bold text-red-600 hover:text-red-700 uppercase tracking-wide">Mark all read</button>
        </div>
    </div>
);

// --- PROFILE DROPDOWN ---
const ProfileDropdown = ({ onClose, notify }: { onClose: () => void, notify: any }) => (
    <div className="absolute top-16 right-0 w-64 bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-100 dark:border-slate-800 z-50 animate-in fade-in slide-in-from-top-2 overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3 bg-slate-50/50 dark:bg-slate-800/50">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-red-500 to-orange-500 flex items-center justify-center text-white text-sm font-bold shadow-lg shadow-red-500/20">AS</div>
            <div>
                <h4 className="font-bold text-sm text-slate-800 dark:text-white">Anany Sharma</h4>
                <p className="text-xs text-slate-500">Sales Manager</p>
            </div>
        </div>
        <div className="p-2 space-y-0.5">
           {[
               { label: "My Profile", icon: User },
               { label: "Account Settings", icon: Settings },
               { label: "Billing & Plans", icon: CreditCard },
               { label: "Help Center", icon: HelpCircle },
           ].map((item, i) => (
               <button key={i} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors text-sm font-medium group">
                   <item.icon className="w-4 h-4 text-slate-400 group-hover:text-red-500 transition-colors" />
                   {item.label}
               </button>
           ))}
        </div>
        <div className="p-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-800/30">
            <button 
                onClick={() => { notify('info', 'Logging out...'); onClose(); }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600 dark:text-red-400 transition-colors text-sm font-medium"
            >
                <LogOut className="w-4 h-4" />
                Sign Out
            </button>
        </div>
    </div>
);

// Modal Component for Uploading RFP
const UploadRFPModal = ({ isOpen, onClose, onUpload, notify }: { isOpen: boolean; onClose: () => void; onUpload: (rfp: any) => void; notify: any }) => {
  const [activeTab, setActiveTab] = useState<'text' | 'file'>('file');
  const [formData, setFormData] = useState({
    title: '',
    issuer: '',
    deadline: '',
    text: ''
  });
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [fileName, setFileName] = useState('');

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      
      if (file.type !== 'application/pdf') {
          notify('error', "Please upload a valid PDF file.");
          return;
      }

      setFileName(file.name);
      setIsProcessingFile(true);
      try {
          const text = await extractTextFromPDF(file);
          setFormData(prev => ({ ...prev, text: text }));
          notify('success', "PDF extracted successfully.");
      } catch (err) {
          notify('error', "Failed to read PDF. Try simple text paste.");
      } finally {
          setIsProcessingFile(false);
      }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.text) {
        notify('error', "RFP content is required.");
        return;
    }
    onUpload({
      ...formData,
      id: `RFP-${new Date().getFullYear()}-${Math.floor(Math.random() * 1000)}`,
      status: RFPStatus.NEW,
      logs: []
    });
    // Reset
    setFormData({ title: '', issuer: '', deadline: '', text: '' });
    setFileName('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm transition-opacity">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden transform transition-all scale-100 border border-slate-200 dark:border-slate-800">
        <div className="flex justify-between items-center p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
          <h3 className="text-lg font-bold text-slate-800 dark:text-white">Upload New Tender</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-8 space-y-5">
          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5">Project Title</label>
            <input 
              required
              type="text" 
              className="w-full border border-slate-200 dark:border-slate-700 bg-slate-800 text-white rounded-lg px-4 py-2.5 text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all shadow-sm placeholder:text-slate-400"
              placeholder="e.g. Metro Line 4 Cabling"
              value={formData.title}
              onChange={e => setFormData({...formData, title: e.target.value})}
            />
          </div>
          <div className="grid grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5">Issuer</label>
              <input 
                required
                type="text" 
                className="w-full border border-slate-200 dark:border-slate-700 bg-slate-800 text-white rounded-lg px-4 py-2.5 text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all shadow-sm placeholder:text-slate-400"
                placeholder="Client Name"
                value={formData.issuer}
                onChange={e => setFormData({...formData, issuer: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5">Deadline</label>
              <input 
                required
                type="date" 
                className="w-full border border-slate-200 dark:border-slate-700 bg-slate-800 text-white rounded-lg px-4 py-2.5 text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all shadow-sm"
                value={formData.deadline}
                onChange={e => setFormData({...formData, deadline: e.target.value})}
              />
            </div>
          </div>
          
          {/* Tabs for Input Method */}
          <div>
              <div className="flex gap-4 mb-2 border-b border-slate-100 dark:border-slate-800">
                  <button type="button" onClick={() => setActiveTab('file')} className={`pb-2 text-xs font-bold uppercase tracking-wide transition-colors ${activeTab === 'file' ? 'text-red-600 border-b-2 border-red-600' : 'text-slate-400 hover:text-slate-600'}`}>Upload PDF</button>
                  <button type="button" onClick={() => setActiveTab('text')} className={`pb-2 text-xs font-bold uppercase tracking-wide transition-colors ${activeTab === 'text' ? 'text-red-600 border-b-2 border-red-600' : 'text-slate-400 hover:text-slate-600'}`}>Paste Text</button>
              </div>

              {activeTab === 'file' ? (
                   <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg p-6 flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors relative">
                       <input 
                         type="file" 
                         accept="application/pdf"
                         onChange={handleFileChange}
                         className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                       />
                       {isProcessingFile ? (
                           <div className="flex flex-col items-center text-red-600">
                               <Loader2 className="w-8 h-8 animate-spin mb-2" />
                               <span className="text-sm font-medium">Extracting Text...</span>
                           </div>
                       ) : fileName ? (
                            <div className="flex flex-col items-center text-emerald-600">
                               <FileText className="w-8 h-8 mb-2" />
                               <span className="text-sm font-medium">{fileName}</span>
                               <span className="text-xs text-slate-400 mt-1">Ready to upload</span>
                            </div>
                       ) : (
                           <>
                               <UploadCloud className="w-8 h-8 text-slate-400 mb-2" />
                               <span className="text-sm font-medium text-slate-600 dark:text-slate-300">Drop PDF here or Click to Browse</span>
                               <span className="text-xs text-slate-400 mt-1">Supports standard PDF documents</span>
                           </>
                       )}
                   </div>
              ) : (
                  <textarea 
                    rows={5}
                    className="w-full border border-slate-200 dark:border-slate-700 bg-slate-800 text-white rounded-lg px-4 py-2.5 text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all shadow-sm font-mono text-xs placeholder:text-slate-400"
                    placeholder="Paste the raw RFP text here..."
                    value={formData.text}
                    onChange={e => setFormData({...formData, text: e.target.value})}
                  ></textarea>
              )}
          </div>
          
          <div className="pt-4">
            <button 
              type="submit"
              disabled={isProcessingFile}
              className="w-full bg-slate-900 dark:bg-red-600 hover:bg-black dark:hover:bg-red-700 text-white font-bold py-3 rounded-xl shadow-lg shadow-slate-900/20 dark:shadow-red-900/20 transition-all transform hover:scale-[1.02] flex justify-center items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Bot className="w-5 h-5" /> Initialize Agents
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const CatalogView = () => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredProducts = MOCK_PRODUCTS.filter(prod => 
    prod.sku.toLowerCase().includes(searchTerm.toLowerCase()) || 
    prod.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    prod.conductor.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-8 animate-in fade-in duration-500">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-[0_2px_15px_-3px_rgba(0,0,0,0.07),0_10px_20px_-2px_rgba(0,0,0,0.04)] border border-slate-100 dark:border-slate-800 overflow-hidden">
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-white dark:bg-slate-900">
            <h3 className="font-bold text-slate-800 dark:text-white flex items-center gap-2 text-lg">
              <Package className="w-5 h-5 text-red-600" /> Product Catalog
            </h3>
            <div className="flex gap-3">
              <div className="relative">
                  <input 
                    type="text" 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search SKU or Name..." 
                    className="border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 dark:text-white rounded-lg pl-9 pr-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-red-500 w-64 transition-all" 
                  />
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              </div>
              <button className="text-sm bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400 font-medium px-4 py-2 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors">Import CSV</button>
            </div>
        </div>
        <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-400 dark:text-slate-500 uppercase bg-slate-50/50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800">
                <tr>
                    <th className="px-6 py-4 font-semibold tracking-wider">SKU</th>
                    <th className="px-6 py-4 font-semibold tracking-wider">Product Name</th>
                    <th className="px-6 py-4 font-semibold tracking-wider">Conductor</th>
                    <th className="px-6 py-4 font-semibold tracking-wider">Voltage (kV)</th>
                    <th className="px-6 py-4 font-semibold tracking-wider text-right">Unit Price (₹)</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                {filteredProducts.length === 0 ? (
                    <tr>
                        <td colSpan={5} className="px-6 py-8 text-center text-slate-500 dark:text-slate-400">
                            No products match your search.
                        </td>
                    </tr>
                ) : (
                    filteredProducts.map((prod) => (
                        <tr key={prod.sku} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                            <td className="px-6 py-4 font-mono font-medium text-slate-700 dark:text-slate-300">{prod.sku}</td>
                            <td className="px-6 py-4 text-slate-600 dark:text-slate-400 font-medium">{prod.name}</td>
                            <td className="px-6 py-4 text-slate-500 dark:text-slate-500">{prod.conductor}</td>
                            <td className="px-6 py-4 text-slate-500 dark:text-slate-500">
                            <span className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-2 py-0.5 rounded text-xs font-bold">{prod.voltage_kv} kV</span>
                            </td>
                            <td className="px-6 py-4 text-right font-mono text-slate-700 dark:text-slate-300 font-medium">{prod.unit_price}</td>
                        </tr>
                    ))
                )}
            </tbody>
        </table>
      </div>
    </div>
  );
};


const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<'dashboard' | 'rfps' | 'settings'>('dashboard');
  
  // Logic Improvement: Persistence via localStorage
  const [rfps, setRfps] = useState<RFP[]>(() => {
    try {
      const saved = localStorage.getItem('smartrfp_data');
      return saved ? JSON.parse(saved) : INITIAL_RFPS;
    } catch (e) {
      console.warn("Failed to parse local storage", e);
      return INITIAL_RFPS;
    }
  });
  
  const [selectedRFP, setSelectedRFP] = useState<RFP | null>(null);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  
  // Toast State
  const [toasts, setToasts] = useState<Toast[]>([]);
  // Notification State
  const [showNotifications, setShowNotifications] = useState(false);
  // Profile State
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | RFPStatus>('ALL');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

  // Logic Improvement: Save to localStorage on change
  useEffect(() => {
    localStorage.setItem('smartrfp_data', JSON.stringify(rfps));
  }, [rfps]);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const addToast = (type: 'success' | 'error' | 'info', message: string) => {
      const id = Date.now();
      setToasts(prev => [...prev, { id, type, message }]);
      setTimeout(() => {
          setToasts(prev => prev.filter(t => t.id !== id));
      }, 4000);
  };

  const removeToast = (id: number) => {
      setToasts(prev => prev.filter(t => t.id !== id));
  };

  const handleUpdateRFP = (updated: RFP) => {
    setRfps(prev => prev.map(r => r.id === updated.id ? updated : r));
    setSelectedRFP(updated);
  };

  const handleProcessClick = (rfp: RFP) => {
    setSelectedRFP(rfp);
  };

  const handleAddRFP = (formData: any) => {
    const newRFP: RFP = {
      id: formData.id,
      title: formData.title,
      issuer: formData.issuer,
      deadline: formData.deadline,
      publishDate: new Date().toISOString().split('T')[0],
      status: RFPStatus.NEW,
      rawText: formData.text,
      logs: [],
      chatHistory: [] // Initialize empty chat
    };
    setRfps(prev => [newRFP, ...prev]);
    // Automatically open the workflow for the new RFP
    setSelectedRFP(newRFP); 
    addToast('success', 'New RFP pipeline initialized.');
  };

  // Filter Logic
  const filteredRFPs = rfps
    .filter(rfp => {
        const matchesSearch = rfp.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            rfp.issuer.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            rfp.id.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesStatus = statusFilter === 'ALL' || rfp.status === statusFilter;
        return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
        if (sortOrder === 'newest') return new Date(b.publishDate).getTime() - new Date(a.publishDate).getTime();
        return new Date(a.publishDate).getTime() - new Date(b.publishDate).getTime();
    });

  const toggleStatusFilter = () => {
      const statuses: ('ALL' | RFPStatus)[] = ['ALL', RFPStatus.NEW, RFPStatus.PROCESSING, RFPStatus.NEEDS_REVIEW, RFPStatus.SUBMITTED];
      const currentIndex = statuses.indexOf(statusFilter);
      const nextIndex = (currentIndex + 1) % statuses.length;
      setStatusFilter(statuses[nextIndex]);
      addToast('info', `Filter applied: ${statuses[nextIndex].replace('_', ' ')}`);
  };

  const toggleSortOrder = () => {
      setSortOrder(prev => prev === 'newest' ? 'oldest' : 'newest');
      addToast('info', `Sorted by ${sortOrder === 'newest' ? 'Oldest' : 'Newest'}`);
  };

  // Helper for Random Avatar Color
  const getAvatarColor = (name: string) => {
      const colors = ['bg-red-500', 'bg-blue-500', 'bg-emerald-500', 'bg-purple-500', 'bg-orange-500', 'bg-pink-500'];
      let hash = 0;
      for (let i = 0; i < name.length; i++) {
          hash = name.charCodeAt(i) + ((hash << 5) - hash);
      }
      return colors[Math.abs(hash) % colors.length];
  }

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans selection:bg-red-100 dark:selection:bg-red-900/30">
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      {/* Sidebar */}
      <div className="w-72 bg-slate-900 dark:bg-slate-950 text-slate-300 flex flex-col shadow-2xl z-30 border-r border-slate-800/0 dark:border-slate-800 relative">
        <div className="p-8 flex items-center gap-3 text-white mb-2">
          <div className="p-2.5 bg-gradient-to-br from-red-600 to-rose-600 rounded-xl shadow-lg shadow-red-900/50">
             <Zap className="w-6 h-6 text-white" />
          </div>
          <div>
            <span className="font-bold text-xl tracking-tight block leading-none">SmartRFP</span>
            <span className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">Enterprise AI</span>
          </div>
        </div>

        <nav className="flex-1 px-4 space-y-2">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
            { id: 'rfps', label: 'RFP Pipeline', icon: FileText, badge: rfps.filter(r => r.status === RFPStatus.NEW).length },
            { id: 'settings', label: 'Catalog & Admin', icon: Settings },
          ].map((item) => (
            <button 
              key={item.id}
              onClick={() => { setCurrentView(item.id as any); setSelectedRFP(null); }}
              className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-300 group relative overflow-hidden ${
                currentView === item.id 
                ? 'bg-gradient-to-r from-red-600 to-red-700 text-white shadow-lg shadow-red-900/40 ring-1 ring-white/10' 
                : 'hover:bg-slate-800/50 hover:text-white'
              }`}
            >
              <item.icon className={`w-5 h-5 ${currentView === item.id ? 'text-white' : 'text-slate-400 group-hover:text-white'}`} />
              <span className="font-medium text-sm tracking-wide">{item.label}</span>
              {item.badge ? (
                <span className="ml-auto bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm">
                   {item.badge}
                </span>
              ) : null}
              {currentView === item.id && <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1.5 h-8 bg-white/30 rounded-l-full backdrop-blur-md"></div>}
            </button>
          ))}
        </nav>

        <div className="p-6 border-t border-slate-800/50 flex flex-col gap-4 bg-slate-900/50">
           {/* Theme Toggle in Footer */}
           <button 
             onClick={() => setIsDarkMode(!isDarkMode)}
             className="flex items-center justify-between w-full px-4 py-2.5 rounded-lg bg-slate-800/50 hover:bg-slate-800 text-slate-400 hover:text-white transition-colors text-xs font-medium uppercase tracking-wider border border-slate-800"
           >
             <span className="flex items-center gap-2">
                {isDarkMode ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                {isDarkMode ? 'Dark Mode' : 'Light Mode'}
             </span>
             <div className={`w-8 h-4 rounded-full p-0.5 flex transition-colors ${isDarkMode ? 'bg-red-600 justify-end' : 'bg-slate-600 justify-start'}`}>
                <div className="w-3 h-3 bg-white rounded-full"></div>
             </div>
           </button>

           <button 
             onClick={() => addToast('info', 'Logged in as Anany Sharma')}
             className="flex items-center gap-3 w-full p-3 rounded-xl hover:bg-slate-800 transition-colors group border border-transparent hover:border-slate-700"
           >
               <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-red-500 to-orange-500 flex items-center justify-center text-white text-xs font-bold ring-2 ring-slate-800 group-hover:ring-slate-700 transition-all shadow-md">AS</div>
               <div className="text-left">
                   <p className="text-sm text-white font-medium group-hover:text-red-200 transition-colors">Anany Sharma</p>
                   <p className="text-xs text-slate-500">Sales Manager</p>
               </div>
               <LogOut className="w-4 h-4 text-slate-600 ml-auto group-hover:text-slate-400" />
           </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden relative bg-slate-50 dark:bg-slate-950">
        {/* Top Header */}
        <header className="h-20 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200/60 dark:border-slate-800 flex items-center justify-between px-8 z-10 sticky top-0">
            <div>
              {selectedRFP ? (
                 <div className="flex items-center gap-2">
                     <button 
                       onClick={() => setSelectedRFP(null)} 
                       className="text-sm font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
                     >
                         Pipeline
                     </button>
                     <ChevronRight className="w-4 h-4 text-slate-400" />
                     <h1 className="text-xl font-bold text-slate-800 dark:text-white tracking-tight">
                        Workflow Engine
                     </h1>
                     <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 text-xs font-mono">
                         {selectedRFP.id}
                     </span>
                 </div>
              ) : (
                  <>
                    <h1 className="text-xl font-bold text-slate-800 dark:text-white tracking-tight">
                        {currentView === 'dashboard' ? 'Overview' : 'Tender Pipeline'}
                    </h1>
                    <p className="text-xs text-slate-400 dark:text-slate-500 font-medium mt-1">Welcome back, ready to automate.</p>
                  </>
              )}
            </div>
            
            <div className="flex items-center gap-5">
                <div className="relative group">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-red-500 transition-colors" />
                    <input 
                      type="text" 
                      placeholder="Search tenders by title or ID..." 
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10 pr-4 py-2 bg-slate-100/50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:bg-white dark:focus:bg-slate-800 dark:text-white w-64 transition-all" 
                    />
                </div>
                
                {/* Notification Dropdown */}
                <div className="relative">
                    <button 
                      onClick={() => setShowNotifications(!showNotifications)}
                      className={`relative p-2.5 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors ${showNotifications ? 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-white' : ''}`}
                    >
                        <Bell className="w-5 h-5" />
                        <span className="absolute top-2 right-2.5 w-2 h-2 bg-red-500 rounded-full ring-2 ring-white dark:ring-slate-900"></span>
                    </button>
                    {showNotifications && (
                        <>
                           <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)}></div>
                           <NotificationDropdown onClose={() => setShowNotifications(false)} />
                        </>
                    )}
                </div>

                {/* Profile Dropdown */}
                <div className="relative">
                    <button 
                        onClick={() => setShowProfileMenu(!showProfileMenu)}
                        className="flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full p-1 pl-1 pr-3 transition-colors border border-transparent hover:border-slate-200 dark:hover:border-slate-700"
                    >
                        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-red-500 to-orange-500 flex items-center justify-center text-white text-xs font-bold ring-2 ring-white dark:ring-slate-900 shadow-md">AS</div>
                        <ChevronDown className={`w-3 h-3 text-slate-400 transition-transform duration-200 ${showProfileMenu ? 'rotate-180' : ''}`} />
                    </button>
                    {showProfileMenu && (
                        <>
                            <div className="fixed inset-0 z-40" onClick={() => setShowProfileMenu(false)}></div>
                            <ProfileDropdown onClose={() => setShowProfileMenu(false)} notify={addToast} />
                        </>
                    )}
                </div>

                {!selectedRFP && (
                  <button 
                    onClick={() => setIsUploadModalOpen(true)}
                    className="bg-slate-900 dark:bg-white hover:bg-black dark:hover:bg-slate-200 text-white dark:text-slate-900 px-5 py-2.5 rounded-full text-sm font-bold shadow-lg shadow-slate-900/20 dark:shadow-white/5 flex items-center gap-2 transition-transform hover:scale-105 ml-2"
                  >
                      <PlusCircle className="w-4 h-4" /> New RFP
                  </button>
                )}
            </div>
        </header>

        {/* Dynamic Content Area */}
        <main className="flex-1 overflow-auto bg-slate-50 dark:bg-slate-950 scroll-smooth">
            {selectedRFP ? (
                <AgentWorkflow 
                    rfp={selectedRFP} 
                    onUpdateRFP={handleUpdateRFP} 
                    onClose={() => setSelectedRFP(null)}
                    notify={addToast}
                />
            ) : (
                <div className="p-8 max-w-[1600px] mx-auto">
                    {currentView === 'dashboard' && <Dashboard />}
                    
                    {currentView === 'rfps' && (
                        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-[0_2px_15px_-3px_rgba(0,0,0,0.07),0_10px_20px_-2px_rgba(0,0,0,0.04)] border border-slate-100 dark:border-slate-800 overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-white dark:bg-slate-900">
                                <h3 className="font-bold text-slate-800 dark:text-white text-lg">Active Tenders</h3>
                                <div className="flex gap-2">
                                    <button 
                                      onClick={toggleStatusFilter}
                                      className="px-3 py-1.5 text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors flex items-center gap-2"
                                    >
                                        <Filter className="w-3 h-3" />
                                        Filter: <span className="text-slate-900 dark:text-white">{statusFilter.replace('_', ' ')}</span>
                                    </button>
                                    <button 
                                      onClick={toggleSortOrder}
                                      className="px-3 py-1.5 text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors flex items-center gap-2"
                                    >
                                        <ArrowUpDown className="w-3 h-3" />
                                        Sort: <span className="text-slate-900 dark:text-white capitalize">{sortOrder}</span>
                                    </button>
                                </div>
                            </div>
                            <table className="w-full text-sm text-left">
                                <thead className="text-xs text-slate-400 dark:text-slate-500 uppercase bg-slate-50/50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800">
                                    <tr>
                                        <th className="px-8 py-4 font-semibold tracking-wider">ID</th>
                                        <th className="px-8 py-4 font-semibold tracking-wider">Title</th>
                                        <th className="px-8 py-4 font-semibold tracking-wider">Issuer</th>
                                        <th className="px-8 py-4 font-semibold tracking-wider">Deadline</th>
                                        <th className="px-8 py-4 font-semibold tracking-wider">Status</th>
                                        <th className="px-8 py-4 font-semibold tracking-wider text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                                    {filteredRFPs.length === 0 ? (
                                        <tr>
                                            <td colSpan={6} className="px-8 py-12 text-center text-slate-500 dark:text-slate-400">
                                                No RFPs match your search filters.
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredRFPs.map((rfp) => (
                                        <tr key={rfp.id} className="hover:bg-red-50/30 dark:hover:bg-red-900/10 transition-colors group">
                                            <td className="px-8 py-5 font-mono text-slate-500 dark:text-slate-400 text-xs">{rfp.id}</td>
                                            <td className="px-8 py-5 text-slate-800 dark:text-slate-200 font-medium max-w-xs truncate">{rfp.title}</td>
                                            <td className="px-8 py-5 text-slate-600 dark:text-slate-400">
                                                <div className="flex items-center gap-3">
                                                    <div className={`w-6 h-6 rounded-full ${getAvatarColor(rfp.issuer)} flex items-center justify-center text-[10px] font-bold text-white shadow-sm`}>
                                                        {rfp.issuer.substring(0, 2).toUpperCase()}
                                                    </div>
                                                    {rfp.issuer}
                                                </div>
                                            </td>
                                            <td className="px-8 py-5 text-slate-600 dark:text-slate-400">{rfp.deadline}</td>
                                            <td className="px-8 py-5">
                                                <div className="flex flex-col gap-1.5 w-32">
                                                    <div className={`inline-flex items-center text-xs font-bold ${
                                                        rfp.status === RFPStatus.NEW ? 'text-red-600 dark:text-red-400' :
                                                        rfp.status === RFPStatus.COMPLETED ? 'text-emerald-600 dark:text-emerald-400' :
                                                        rfp.status === RFPStatus.SUBMITTED ? 'text-slate-600 dark:text-slate-400' :
                                                        'text-amber-600 dark:text-amber-400'
                                                    }`}>
                                                        {rfp.status.replace('_', ' ')}
                                                    </div>
                                                    {/* Progress Bar Visual */}
                                                    <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                                        <div 
                                                            className={`h-full rounded-full transition-all duration-500 ${
                                                                rfp.status === RFPStatus.NEW ? 'w-[5%] bg-red-500' :
                                                                rfp.status === RFPStatus.PROCESSING ? 'w-[50%] bg-amber-500 animate-pulse' :
                                                                rfp.status === RFPStatus.NEEDS_REVIEW ? 'w-[80%] bg-blue-500' :
                                                                rfp.status === RFPStatus.COMPLETED ? 'w-[100%] bg-emerald-500' : 'w-[100%] bg-slate-500'
                                                            }`} 
                                                        />
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-8 py-5 text-right">
                                                <button 
                                                    onClick={() => handleProcessClick(rfp)}
                                                    className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 font-semibold text-xs inline-flex items-center gap-1 transition-all"
                                                >
                                                    {rfp.status === RFPStatus.NEW ? (
                                                        <> <Bot className="w-3 h-3" /> Auto-Process </>
                                                    ) : (
                                                        <> Details <ChevronRight className="w-3 h-3" /> </>
                                                    )}
                                                </button>
                                            </td>
                                        </tr>
                                    )))}
                                </tbody>
                            </table>
                        </div>
                    )}
                    
                    {currentView === 'settings' && <CatalogView />}
                </div>
            )}
        </main>

        <UploadRFPModal 
          isOpen={isUploadModalOpen} 
          onClose={() => setIsUploadModalOpen(false)} 
          onUpload={handleAddRFP}
          notify={addToast}
        />
      </div>
    </div>
  );
};

export default App;