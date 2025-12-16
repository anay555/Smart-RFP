import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Bot, BrainCircuit, Calculator, FileCheck, CheckCircle2, 
  Loader2, Download, FileText, ChevronRight, Terminal, User, AlertCircle, RotateCcw,
  MessageSquare, Send, Trash2, Plus, Zap, ClipboardList, BadgeDollarSign, Sparkles, Activity
} from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip as RechartsTooltip, Legend, ResponsiveContainer } from 'recharts';
import { RFP, AgentState, RFPStatus, ExtractedRFPData, MatchResult, ChatMessage, CustomPricingItem } from '../types';
import { MOCK_PRODUCTS, PRICING_CONFIG } from '../constants';
import { salesAgentExtract, technicalAgentMatch, reportAgentGenerateText, chatWithRFP } from '../services/geminiService';
import { calculatePricing } from '../services/pricingService';

interface AgentWorkflowProps {
  rfp: RFP;
  onUpdateRFP: (updatedRFP: RFP) => void;
  onClose: () => void;
  notify: (type: 'success' | 'error' | 'info', message: string) => void;
}

const AgentWorkflow: React.FC<AgentWorkflowProps> = ({ rfp, onUpdateRFP, onClose, notify }) => {
  const [agentState, setAgentState] = useState<AgentState>(AgentState.IDLE);
  const [logs, setLogs] = useState<string[]>(rfp.logs || []);
  const logsRef = useRef<string[]>(rfp.logs || []); // Ref to track logs synchronously for async functions
  
  const [activeTab, setActiveTab] = useState<'summary' | 'match' | 'pricing' | 'report' | 'chat'>('summary');
  
  // Pricing State
  const [marginInput, setMarginInput] = useState<number>(15);
  const [quantityInput, setQuantityInput] = useState<number>(0);
  const [customItems, setCustomItems] = useState<CustomPricingItem[]>(rfp.pricing?.customLineItems || []);
  
  // Chat State
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>(rfp.chatHistory || []);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const [reportSummary, setReportSummary] = useState<string>('');
  
  const logsEndRef = useRef<HTMLDivElement>(null);

  // Initialize inputs from props
  useEffect(() => {
    if (rfp.extractedData?.quantity) {
        setQuantityInput(rfp.extractedData.quantity);
    }
    if (rfp.pricing?.marginPct) {
        setMarginInput(rfp.pricing.marginPct);
    }
  }, [rfp.extractedData, rfp.pricing]);

  // Scroll chat to bottom
  useEffect(() => {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory]);

  const addLog = (msg: string) => {
    const timestamp = new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute:'2-digit', second:'2-digit' });
    const newLog = `[${timestamp}] ${msg}`;
    
    setLogs(prev => [newLog, ...prev]);
    logsRef.current = [newLog, ...logsRef.current];
  };

  const startProcessing = useCallback(async () => {
    setAgentState(AgentState.SALES_EXTRACTING);
    addLog('INFO: Master Agent initialized.');
    
    // 1. Sales Agent
    addLog('SALES: Scanning RFP document structure...');
    let extracted: ExtractedRFPData;
    try {
      extracted = await salesAgentExtract(rfp.rawText);
      
      // LOGIC IMPROVEMENT: Basic validation
      if (!extracted || !extracted.specs) {
          throw new Error("Extraction returned incomplete data.");
      }

      addLog('SALES: Spec extraction successful.');
      addLog(`DATA: Requirement identified: ${extracted.quantity}m / ${extracted.specs.voltage}.`);
      
      const updatedAfterSales = { ...rfp, extractedData: extracted };
      onUpdateRFP(updatedAfterSales); 
      setQuantityInput(extracted.quantity); // Sync local state
    } catch (e) {
      addLog('ERROR: Sales Agent extraction failed. Please retry.');
      setAgentState(AgentState.ERROR);
      return;
    }

    // 2. Technical Agent
    setAgentState(AgentState.TECH_MATCHING);
    addLog('TECH: Querying Product Catalog Vector DB...');
    let matches: MatchResult[];
    try {
      matches = await technicalAgentMatch(extracted, MOCK_PRODUCTS);
      
      // LOGIC IMPROVEMENT: Handle empty matches
      if (!matches || matches.length === 0) {
         throw new Error("No suitable products found in catalog.");
      }

      const topMatch = matches[0];
      addLog(`TECH: Optimal SKU found: ${topMatch.sku} (Score: ${topMatch.matchScore}%).`);
      
      const updatedAfterTech = { 
        ...rfp, 
        extractedData: extracted, 
        matches, 
        selectedSku: topMatch.sku 
      };
      onUpdateRFP(updatedAfterTech);
    } catch (e) {
      addLog('ERROR: Technical matching failed.');
      setAgentState(AgentState.ERROR);
      return;
    }

    // 3. Pricing Agent
    setAgentState(AgentState.PRICING_CALCULATING);
    addLog('PRICE: Computing commercial margins and logistics...');
    await new Promise(r => setTimeout(r, 800)); 
    
    // Use the newly extracted quantity and default margin
    const selectedProduct = matches[0].product;
    const pricing = calculatePricing(selectedProduct, extracted.quantity, PRICING_CONFIG, 15, extracted.specs, customItems);
    addLog(`PRICE: Total Bid Value calculated: ₹${pricing.totalCost.toLocaleString()}`);
    
    const updatedAfterPricing = {
       ...rfp,
       extractedData: extracted,
       matches,
       selectedSku: matches[0].sku,
       pricing
    };
    onUpdateRFP(updatedAfterPricing);

    // 4. Report Agent
    setAgentState(AgentState.REPORT_GENERATING);
    addLog('REPORT: Generating executive summary PDF...');
    const execSummary = await reportAgentGenerateText(updatedAfterPricing, pricing, matches[0].sku);
    setReportSummary(execSummary);
    addLog('REPORT: Document ready for review.');
    addLog('SUCCESS: Workflow completed.');
    
    const finalRFP = {
      ...updatedAfterPricing,
      status: RFPStatus.NEEDS_REVIEW,
      logs: logsRef.current // Use the ref to get the most up-to-date logs
    };
    onUpdateRFP(finalRFP);
    setAgentState(AgentState.FINISHED);
    notify('success', 'RFP processing completed successfully.');

  }, [rfp, onUpdateRFP, notify]); 

  // Auto-start or Restore State
  useEffect(() => {
    if (rfp.status === RFPStatus.NEW && agentState === AgentState.IDLE) {
      startProcessing();
    } else if (rfp.status !== RFPStatus.NEW && agentState === AgentState.IDLE) {
       setAgentState(AgentState.FINISHED);
       if(rfp.matches && rfp.matches.length > 0) setActiveTab('report');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pricing Logic Updates
  const updatePricing = (newMargin: number, newQty: number, newCustomItems: CustomPricingItem[]) => {
    if (rfp.selectedSku && rfp.matches && rfp.extractedData) {
        const product = MOCK_PRODUCTS.find(p => p.sku === rfp.selectedSku) || MOCK_PRODUCTS[0];
        const updatedExtractedData = { ...rfp.extractedData, quantity: newQty };
        const newPricing = calculatePricing(product, newQty, PRICING_CONFIG, newMargin, rfp.extractedData.specs, newCustomItems);
        
        onUpdateRFP({ 
            ...rfp, 
            extractedData: updatedExtractedData,
            pricing: newPricing 
        });
    }
  };

  const handleMarginChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value) || 0;
    setMarginInput(val);
    updatePricing(val, quantityInput, customItems);
  };

  const handleQuantityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = parseFloat(e.target.value) || 0;
      setQuantityInput(val);
      updatePricing(marginInput, val, customItems);
  };
  
  const addCustomLineItem = () => {
      const newItem = { id: Date.now().toString(), label: 'Installation / Misc', value: 0 };
      const updatedItems = [...customItems, newItem];
      setCustomItems(updatedItems);
      updatePricing(marginInput, quantityInput, updatedItems);
  };

  const removeCustomLineItem = (id: string) => {
      const updatedItems = customItems.filter(i => i.id !== id);
      setCustomItems(updatedItems);
      updatePricing(marginInput, quantityInput, updatedItems);
  };

  const updateCustomLineItem = (id: string, field: 'label' | 'value', value: any) => {
      const updatedItems = customItems.map(item => {
          if (item.id === id) {
              return { ...item, [field]: value };
          }
          return item;
      });
      setCustomItems(updatedItems);
      updatePricing(marginInput, quantityInput, updatedItems);
  };

  const handleSkuSelect = (sku: string) => {
      if (rfp.extractedData) {
        const product = MOCK_PRODUCTS.find(p => p.sku === sku);
        if (product) {
            const newPricing = calculatePricing(product, quantityInput, PRICING_CONFIG, marginInput, rfp.extractedData.specs, customItems);
             onUpdateRFP({ ...rfp, selectedSku: sku, pricing: newPricing });
             notify('info', `Selected product changed to ${sku}`);
        }
      }
  };

  // Chat Logic
  const handleSendMessage = async (textOverride?: string) => {
      const textToSend = textOverride || chatInput;
      if(!textToSend.trim()) return;
      
      const newUserMsg: ChatMessage = {
          id: Date.now().toString(),
          role: 'user',
          content: textToSend,
          timestamp: new Date().toISOString()
      };
      
      const updatedHistory = [...chatHistory, newUserMsg];
      setChatHistory(updatedHistory);
      setChatInput('');
      setIsChatLoading(true);
      
      // Save history to global RFP state
      onUpdateRFP({...rfp, chatHistory: updatedHistory});

      // Call AI
      const answer = await chatWithRFP(rfp.rawText, newUserMsg.content);
      
      const newAiMsg: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: answer,
          timestamp: new Date().toISOString()
      };
      
      const finalHistory = [...updatedHistory, newAiMsg];
      setChatHistory(finalHistory);
      onUpdateRFP({...rfp, chatHistory: finalHistory});
      setIsChatLoading(false);
  };

  // PDF Generation Logic
  const handleDownloadPDF = () => {
      const element = document.getElementById('report-content');
      if (!element) return;
      
      // @ts-ignore - html2pdf loaded via CDN
      const opt = {
          margin: 0,
          filename: `Proposal_${rfp.id}.pdf`,
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
      };

      // @ts-ignore
      html2pdf().set(opt).from(element).save();
      
      notify("success", "PDF report downloading...");
      addLog("INFO: PDF report downloaded successfully.");
  };

  // Helper for Heatmap
  const getMatchClass = (specVal: string | undefined, prodVal: string | number) => {
     if (!specVal) return 'text-slate-500 dark:text-slate-500'; // Neutral if no spec
     const s = specVal.toString().toLowerCase();
     const p = prodVal.toString().toLowerCase();
     
     // Exact or substring match (robust enough for demo)
     if (s.includes(p) || p.includes(s)) {
         return 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800';
     }
     // Mismatch
     return 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800';
  };

  // --- SUB-COMPONENTS ---

  const StepIndicator = ({ state, label, icon: Icon, activeState }: any) => {
    const isActive = activeState === state;
    const isCompleted = [AgentState.FINISHED, AgentState.REPORT_GENERATING, AgentState.PRICING_CALCULATING, AgentState.TECH_MATCHING].includes(activeState) && state !== activeState && activeState !== AgentState.SALES_EXTRACTING;
    // (Simplification for "completed" logic)
    const isDone = activeState === AgentState.FINISHED || (activeState !== state && isActive === false && [AgentState.REPORT_GENERATING, AgentState.PRICING_CALCULATING, AgentState.TECH_MATCHING].indexOf(activeState) > [AgentState.SALES_EXTRACTING, AgentState.TECH_MATCHING, AgentState.PRICING_CALCULATING, AgentState.REPORT_GENERATING].indexOf(state));


    let iconColor = "text-slate-600 dark:text-slate-500";
    let textColor = "text-slate-500 dark:text-slate-500";
    let borderColor = "border-slate-800 dark:border-slate-800";
    let bg = "bg-transparent";

    if (isActive) {
        iconColor = "text-red-400";
        textColor = "text-red-200 font-semibold";
        borderColor = "border-red-500";
        bg = "bg-red-900/20";
    } else if (activeState === AgentState.FINISHED || isDone) {
        iconColor = "text-emerald-400";
        textColor = "text-slate-400 dark:text-slate-400";
        borderColor = "border-emerald-900/50";
    } else if (activeState === AgentState.ERROR && isActive) {
        iconColor = "text-red-500";
        borderColor = "border-red-600";
        textColor = "text-red-500";
    }

    return (
      <div className={`relative flex items-center gap-4 p-3 rounded-lg border transition-all duration-500 ${borderColor} ${bg}`}>
        <div className={`p-2 rounded-md bg-slate-900 ${iconColor}`}>
            {isActive && activeState !== AgentState.FINISHED && activeState !== AgentState.ERROR ? <Loader2 className="w-5 h-5 animate-spin" /> : <Icon className="w-5 h-5" />}
        </div>
        <div className="flex-1">
            <span className={`text-sm ${textColor}`}>{label}</span>
            {isActive && activeState !== AgentState.ERROR && <div className="h-1 w-12 bg-red-600 rounded mt-1 animate-pulse" />}
        </div>
        {/* Timeline connector visual */}
        {state !== AgentState.REPORT_GENERATING && (
            <div className="absolute left-6 top-12 bottom-[-18px] w-px bg-slate-800 -z-10" />
        )}
      </div>
    );
  };

  const SummaryTab = () => (
    <div className="animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <h4 className="font-semibold text-slate-800 dark:text-white mb-6 flex items-center gap-2">
            <div className="p-1.5 bg-orange-100 dark:bg-orange-900/30 rounded text-orange-600 dark:text-orange-400"><Bot className="w-4 h-4"/></div>
            Extracted Intelligence
        </h4>
        {rfp.extractedData ? (
             <div className="grid grid-cols-2 gap-y-6 gap-x-8 text-sm">
             <div className="space-y-1">
                 <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Issuer</span>
                 <div className="font-medium text-slate-900 dark:text-slate-200 text-base">{rfp.extractedData.issuer}</div>
             </div>
             <div className="space-y-1">
                 <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Deadline</span>
                 <div className="font-medium text-slate-900 dark:text-slate-200 text-base">{rfp.extractedData.deadline}</div>
             </div>
             <div className="space-y-1 col-span-2">
                 <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Scope Summary</span>
                 <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg text-slate-700 dark:text-slate-300 leading-relaxed border border-slate-100 dark:border-slate-800">
                     {rfp.extractedData.summary}
                 </div>
             </div>
             <div className="col-span-2">
                 <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Technical Specs</span>
                 <div className="mt-2 grid grid-cols-2 md:grid-cols-3 gap-3">
                     {Object.entries(rfp.extractedData.specs).map(([key, val]) => (
                         typeof val === 'string' && (
                             <div key={key} className="bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 p-2.5 rounded flex flex-col hover:border-red-200 dark:hover:border-red-900 transition-colors">
                                 <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase flex items-center gap-1.5 mb-1">
                                    {key === 'voltage' ? <Zap className="w-3 h-3"/> : <CheckCircle2 className="w-3 h-3"/>}
                                    {key.replace('_', ' ')}
                                 </span>
                                 <span className="font-mono text-slate-700 dark:text-slate-300 text-xs font-medium truncate" title={val}>{val}</span>
                             </div>
                         )
                     ))}
                 </div>
             </div>
         </div>
        ) : <div className="text-slate-400 italic flex items-center gap-2"><Loader2 className="animate-spin w-4 h-4"/> Parsing document...</div>}
      </div>
    </div>
  );

  const MatchTab = () => (
    <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
        {rfp.matches && rfp.matches.length > 0 ? (
            rfp.matches.map((match, idx) => (
           <div 
             key={match.sku} 
             onClick={() => handleSkuSelect(match.sku)}
             className={`p-5 rounded-xl border transition-all cursor-pointer group relative overflow-hidden ${
                 rfp.selectedSku === match.sku 
                 ? 'border-red-500 bg-red-50/50 dark:bg-red-900/20 ring-1 ring-red-500 shadow-md' 
                 : 'border-slate-200 dark:border-slate-800 hover:border-red-300 dark:hover:border-red-900 hover:shadow-sm bg-white dark:bg-slate-900'
             }`}
           >
               {rfp.selectedSku === match.sku && (
                   <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-red-500 to-transparent opacity-10 rounded-bl-full pointer-events-none" />
               )}

               <div className="flex justify-between items-start mb-4">
                   <div className="flex-1">
                       <div className="flex items-center gap-3 mb-1">
                           <h4 className="font-bold text-slate-800 dark:text-white text-lg">{match.sku}</h4>
                           {idx === 0 && (
                               <span className="bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 text-[10px] px-2 py-0.5 rounded-full font-bold tracking-wide border border-emerald-200 dark:border-emerald-800">
                                   RECOMMENDED
                               </span>
                           )}
                           {rfp.selectedSku === match.sku && idx !== 0 && (
                               <span className="bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 text-[10px] px-2 py-0.5 rounded-full font-bold tracking-wide border border-blue-200 dark:border-blue-800">
                                   MANUAL SELECT
                               </span>
                           )}
                       </div>
                       <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">{match.product.name}</p>
                   </div>
                   <div className="text-right pl-4">
                       <div className="text-3xl font-bold text-red-600 dark:text-red-500 tracking-tight">{match.matchScore}%</div>
                       <div className="text-[10px] uppercase text-slate-400 dark:text-slate-500 font-bold tracking-wider mt-0.5">Confidence</div>
                   </div>
               </div>
               
               <p className="text-sm text-slate-500 dark:text-slate-400 italic mb-4 border-l-2 border-slate-200 dark:border-slate-800 pl-3">
                   "{match.reasoning}"
               </p>

               {/* Comparison Table Mini with Heatmap */}
               <div className="grid grid-cols-4 gap-4 text-xs pt-3 border-t border-slate-200/60 dark:border-slate-800">
                   <div>
                       <span className="block text-slate-400 dark:text-slate-500 mb-1">Conductor</span>
                       <span className={`font-medium px-2 py-1 rounded border ${getMatchClass(rfp.extractedData?.specs.conductor, match.product.conductor)}`}>
                           {match.product.conductor}
                       </span>
                   </div>
                   <div>
                       <span className="block text-slate-400 dark:text-slate-500 mb-1">Voltage</span>
                       <span className={`font-medium px-2 py-1 rounded border ${getMatchClass(rfp.extractedData?.specs.voltage, match.product.voltage_kv + 'kV')}`}>
                           {match.product.voltage_kv} kV
                       </span>
                   </div>
                   <div>
                       <span className="block text-slate-400 dark:text-slate-500 mb-1">Armouring</span>
                       <span className={`font-medium px-2 py-1 rounded border ${getMatchClass(rfp.extractedData?.specs.armouring, match.product.armouring)}`}>
                           {match.product.armouring}
                       </span>
                   </div>
                    <div>
                       <span className="block text-slate-400 dark:text-slate-500 mb-1">Est. Price</span>
                       <span className="font-mono font-medium text-slate-700 dark:text-slate-300 px-2 py-1">₹{match.product.unit_price}</span>
                   </div>
               </div>
           </div>
       ))) : (
           <div className="flex flex-col items-center justify-center h-64 text-slate-400">
               <Loader2 className="w-8 h-8 animate-spin mb-3" />
               <p>Finding best matches...</p>
           </div>
       )}
    </div>
  );

  const PricingTab = () => {
    const pieData = rfp.pricing ? [
        { name: 'Material', value: rfp.pricing.materialCost },
        { name: 'Testing', value: rfp.pricing.testCost },
        { name: 'Freight', value: rfp.pricing.freightCost },
        { name: 'Overheads', value: rfp.pricing.overheadCost + rfp.pricing.tax },
        { name: 'Custom', value: rfp.pricing.customItemsTotal },
        { name: 'Margin', value: rfp.pricing.finalPrice - rfp.pricing.totalCost },
    ] : [];
    
    // Red/Orange/Slate palette
    const COLORS = ['#dc2626', '#f97316', '#475569', '#991b1b', '#3b82f6', '#ef4444'];

    if (!rfp.pricing) {
        return (
             <div className="flex flex-col items-center justify-center h-64 text-slate-400">
               <Loader2 className="w-8 h-8 animate-spin mb-3" />
               <p>Calculating pricing logistics...</p>
           </div>
        )
    }

    return (
      <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="flex justify-between items-center mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div>
                      <h4 className="font-bold text-slate-800 dark:text-white text-lg">Costing Worksheet</h4>
                      <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">Base metrics: <strong>{rfp.extractedData?.quantity}m</strong> of <strong>{rfp.selectedSku}</strong></p>
                  </div>
                  <div className="flex gap-4">
                      {/* LOGIC IMPROVEMENT: Editable Quantity */}
                      <div className="flex flex-col items-end">
                         <span className="text-[10px] uppercase font-bold text-slate-400 mb-1">Quantity (m)</span>
                         <input 
                            type="number" 
                            value={quantityInput} 
                            onChange={handleQuantityChange}
                            className="w-24 p-1.5 border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-900 text-right font-bold text-slate-800 dark:text-white focus:ring-2 focus:ring-red-500 outline-none"
                          />
                      </div>
                      <div className="flex flex-col items-end">
                          <span className="text-[10px] uppercase font-bold text-slate-400 mb-1">Margin %</span>
                          <div className="flex items-center gap-3">
                                <input 
                                    type="range" 
                                    min="0" 
                                    max="50" 
                                    step="0.5"
                                    value={marginInput} 
                                    onChange={handleMarginChange}
                                    className="w-24 accent-red-600 cursor-pointer"
                                />
                                <input 
                                    type="number" 
                                    value={marginInput} 
                                    onChange={handleMarginChange}
                                    className="w-16 p-1.5 border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-900 text-right font-bold text-slate-800 dark:text-white focus:ring-2 focus:ring-red-500 outline-none"
                                />
                          </div>
                      </div>
                  </div>
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                  {/* Breakdown Table */}
                  <div className="space-y-3 text-sm">
                      {[
                          { label: 'Material Cost', val: rfp.pricing.materialCost, highlight: false },
                          { label: 'Testing & Certification', val: rfp.pricing.testCost, highlight: false },
                          { label: `Freight (${PRICING_CONFIG.freightPct}%)`, val: rfp.pricing.freightCost, highlight: false },
                          { label: `Overheads (${PRICING_CONFIG.overheadPct}%)`, val: rfp.pricing.overheadCost, highlight: false },
                          { label: `GST (${PRICING_CONFIG.gstPct}%)`, val: rfp.pricing.tax, highlight: false },
                      ].map((row, i) => (
                          <div key={i} className="flex justify-between items-center py-2 px-3 rounded hover:bg-slate-50 dark:hover:bg-slate-800/50">
                              <span className="text-slate-600 dark:text-slate-400">{row.label}</span>
                              <span className="font-mono font-medium text-slate-700 dark:text-slate-200">₹{row.val.toLocaleString()}</span>
                          </div>
                      ))}

                      {/* Dynamic Rows */}
                      {customItems.map((item, idx) => (
                          <div key={item.id} className="flex justify-between items-center py-1.5 px-3 rounded bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/30 group">
                              <div className="flex-1 mr-4">
                                  <input 
                                    type="text" 
                                    value={item.label} 
                                    onChange={(e) => updateCustomLineItem(item.id, 'label', e.target.value)}
                                    className="bg-transparent text-slate-600 dark:text-slate-400 w-full outline-none text-sm border-b border-transparent focus:border-blue-300" 
                                  />
                              </div>
                              <div className="flex items-center gap-3">
                                <input 
                                    type="number" 
                                    value={item.value} 
                                    onChange={(e) => updateCustomLineItem(item.id, 'value', parseFloat(e.target.value) || 0)}
                                    className="bg-transparent text-right font-mono font-medium text-blue-700 dark:text-blue-300 w-24 outline-none border-b border-transparent focus:border-blue-300"
                                />
                                <button onClick={() => removeCustomLineItem(item.id)} className="text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                          </div>
                      ))}
                      
                      <button 
                        onClick={addCustomLineItem}
                        className="w-full py-2 border border-dashed border-slate-300 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors flex items-center justify-center gap-1"
                      >
                          <Plus className="w-3 h-3" /> Add Custom Item
                      </button>

                      <div className="mt-4 pt-4 border-t-2 border-slate-100 dark:border-slate-800 flex justify-between items-center px-3">
                          <span className="text-base font-bold text-slate-800 dark:text-white">Final Bid Price</span>
                          <span className="text-xl font-bold text-red-600 dark:text-red-400 font-mono">₹{rfp.pricing.finalPrice.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                      </div>
                      <div className="flex justify-between px-3 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                          <span>Estimated Profit</span>
                          <span>+ ₹{(rfp.pricing.finalPrice - rfp.pricing.totalCost).toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                      </div>
                  </div>
                  
                  {/* Chart Area */}
                  <div className="h-64 relative bg-slate-50 dark:bg-slate-800/20 rounded-xl border border-slate-100 dark:border-slate-800 p-4">
                      <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                              <Pie
                                  data={pieData}
                                  cx="50%"
                                  cy="50%"
                                  innerRadius={55}
                                  outerRadius={80}
                                  paddingAngle={4}
                                  dataKey="value"
                                  stroke="none"
                              >
                                  {pieData.map((entry, index) => (
                                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                  ))}
                              </Pie>
                              <RechartsTooltip 
                                formatter={(value: number) => `₹${value.toLocaleString()}`}
                                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.3)', backgroundColor: '#1e293b', color: '#f8fafc' }}
                              />
                              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                          </PieChart>
                      </ResponsiveContainer>
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none pb-8">
                         <div className="text-center">
                             <div className="text-xs text-slate-400 uppercase tracking-wide">Total</div>
                             <div className="font-bold text-slate-700 dark:text-slate-300">₹{(rfp.pricing.finalPrice / 100000).toFixed(1)}L</div>
                         </div>
                      </div>
                  </div>
              </div>
          </div>
      </div>
    );
  };

  const ChatTab = () => (
      <div className="flex flex-col h-[600px] animate-in fade-in slide-in-from-right-4 duration-300 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          {/* Header */}
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex justify-between items-center">
              <div className="flex items-center gap-2">
                  <Bot className="w-5 h-5 text-red-600" />
                  <span className="font-semibold text-slate-800 dark:text-white">RFP Assistant</span>
              </div>
              <span className="text-xs text-slate-400">Context: Current Document</span>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50 dark:bg-slate-950">
              {chatHistory.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-6 opacity-80">
                      <div className="flex flex-col items-center gap-3">
                           <div className="p-4 bg-slate-100 dark:bg-slate-800 rounded-full">
                               <MessageSquare className="w-8 h-8 text-slate-400" />
                           </div>
                           <p className="text-sm font-medium">Ask me anything about this RFP...</p>
                      </div>
                      <div className="grid grid-cols-2 gap-3 w-full max-w-md px-4">
                          {["Summarize payment terms", "List technical specs", "Any penalty clauses?", "Delivery timeline?"].map(q => (
                              <button 
                                  key={q}
                                  onClick={() => handleSendMessage(q)}
                                  className="text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-red-400 dark:hover:border-red-500 hover:text-red-500 transition-colors py-2.5 px-3 rounded-lg text-center shadow-sm"
                              >
                                  {q}
                              </button>
                          ))}
                      </div>
                  </div>
              ) : (
                  chatHistory.map(msg => (
                      <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm ${
                              msg.role === 'user' 
                              ? 'bg-red-600 text-white rounded-tr-none' 
                              : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-tl-none shadow-sm'
                          }`}>
                              {msg.content}
                          </div>
                      </div>
                  ))
              )}
              {isChatLoading && (
                  <div className="flex justify-start">
                      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl rounded-tl-none px-4 py-3 shadow-sm">
                         <Loader2 className="w-4 h-4 animate-spin text-slate-400" />
                      </div>
                  </div>
              )}
              <div ref={chatEndRef} />
          </div>

          {/* Input Area */}
          <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="relative">
                  <input 
                      type="text" 
                      value={chatInput}
                      onChange={e => setChatInput(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleSendMessage()}
                      placeholder="Ask a question about specs, penalties, or scope..." 
                      className="w-full pl-4 pr-12 py-3 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:bg-white dark:focus:bg-slate-800 dark:text-white transition-all"
                  />
                  <button 
                    onClick={() => handleSendMessage()}
                    disabled={!chatInput.trim() || isChatLoading}
                    className="absolute right-1.5 top-1.5 p-1.5 bg-red-600 text-white rounded-full hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                      <Send className="w-4 h-4" />
                  </button>
              </div>
          </div>
      </div>
  );

  const ReportTab = () => (
      <div className="flex justify-center bg-slate-100/50 dark:bg-black/20 p-6 min-h-[600px] animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div id="report-content" className="bg-white w-[210mm] min-h-[297mm] shadow-2xl relative text-slate-900 mx-auto transform hover:scale-[1.01] transition-transform duration-300">
              {/* Paper Texture/Header */}
              <div className="h-2 w-full bg-gradient-to-r from-red-600 to-rose-600"></div>
              
              <div className="p-12 space-y-8">
                  <div className="flex justify-between items-start border-b border-slate-100 pb-8">
                      <div className="flex items-center gap-4">
                           <div className="w-14 h-14 bg-red-600 text-white rounded-lg flex items-center justify-center font-bold text-2xl tracking-tighter shadow-lg shadow-red-200">
                               AP
                           </div>
                           <div>
                               <h1 className="text-xl font-bold tracking-tight text-slate-900">Asian Paints</h1>
                               <p className="text-xs text-slate-500 uppercase tracking-widest mt-1">Smart Solutions Division</p>
                           </div>
                      </div>
                      <div className="text-right">
                          <div className="text-sm font-semibold text-slate-900">Proposal Reference</div>
                          <div className="text-sm text-slate-500 font-mono mt-1">{rfp.id}</div>
                          <div className="text-xs text-slate-400 mt-1">{new Date().toLocaleDateString()}</div>
                      </div>
                  </div>

                  <div>
                      <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Prepared For</div>
                      <h2 className="text-2xl font-serif font-medium text-slate-800">{rfp.issuer}</h2>
                      <h3 className="text-lg text-slate-500 mt-1">{rfp.title}</h3>
                  </div>

                  <div className="prose prose-sm max-w-none text-slate-600">
                      <h4 className="text-slate-800 font-bold uppercase text-xs tracking-wider border-b border-slate-100 pb-2 mb-4">Executive Summary</h4>
                      <p className="leading-relaxed">
                          {reportSummary || "Based on your technical requirements, Asian Paints proposes our high-performance XLPE cables. Our solution ensures 100% compliance with 11kV standards and includes all specified Type Tests."}
                      </p>
                  </div>

                  <div>
                      <h4 className="text-slate-800 font-bold uppercase text-xs tracking-wider border-b border-slate-100 pb-2 mb-4">Commercial Details</h4>
                      <table className="w-full text-sm border-collapse">
                          <thead>
                              <tr className="bg-slate-50 text-slate-600 text-xs uppercase">
                                  <th className="p-3 text-left font-semibold">Item Description</th>
                                  <th className="p-3 text-right font-semibold">Qty</th>
                                  <th className="p-3 text-right font-semibold">Amount</th>
                              </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                              <tr>
                                  <td className="p-3">
                                      <div className="font-medium text-slate-900">Supply of Power Cable</div>
                                      <div className="text-xs text-slate-500 mt-0.5">{rfp.selectedSku} - {rfp.extractedData?.specs.voltage}</div>
                                  </td>
                                  <td className="p-3 text-right font-mono">{rfp.extractedData?.quantity}m</td>
                                  <td className="p-3 text-right font-mono font-medium">₹{rfp.pricing?.materialCost.toLocaleString()}</td>
                              </tr>
                              {rfp.pricing?.customLineItems.map(item => (
                                  <tr key={item.id}>
                                      <td className="p-3 text-slate-600">{item.label} (Custom)</td>
                                      <td className="p-3 text-right font-mono">-</td>
                                      <td className="p-3 text-right font-mono font-medium">₹{item.value.toLocaleString()}</td>
                                  </tr>
                              ))}
                              <tr className="bg-slate-50 font-bold">
                                  <td className="p-3">Total Bid Value (Incl. Taxes)</td>
                                  <td className="p-3"></td>
                                  <td className="p-3 text-right font-mono">₹{rfp.pricing?.finalPrice.toLocaleString()}</td>
                              </tr>
                          </tbody>
                      </table>
                  </div>

                  <div className="bg-red-50 border border-red-100 p-6 rounded-lg mt-8 flex items-start gap-4">
                      <CheckCircle2 className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
                      <div>
                          <h5 className="font-bold text-red-900 text-sm">Recommendation</h5>
                          <p className="text-red-800/80 text-sm mt-1 leading-relaxed">
                              This proposal is optimized for technical compliance and competitive pricing. 
                              Ready for submission pending final manager approval.
                          </p>
                      </div>
                  </div>
              </div>

              {/* Footer */}
              <div className="absolute bottom-0 w-full p-8 border-t border-slate-100 flex justify-between items-center text-xs text-slate-400">
                  <span>Generated by SmartRFP AI</span>
                  <span>Page 1 of 1</span>
              </div>
          </div>
          
          <button 
             onClick={handleDownloadPDF}
             className="fixed bottom-8 right-8 bg-slate-900 hover:bg-black text-white px-6 py-3 rounded-full shadow-2xl flex items-center gap-2 font-medium transition-all hover:scale-105 z-50"
          >
              <Download className="w-4 h-4" /> Download PDF
          </button>
      </div>
  );

  return (
    <div className="flex h-full bg-slate-50 dark:bg-slate-950 overflow-hidden">
      
      {/* LEFT: Agent Intelligence Panel (Dark Mode) */}
      <div className="w-[380px] bg-slate-950 text-slate-300 flex flex-col border-r border-slate-800 shadow-2xl z-20 relative overflow-hidden">
         {/* TECH BACKGROUND */}
         <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-black z-0 pointer-events-none"></div>
         
         <div className="p-6 border-b border-slate-800/60 bg-slate-900/30 backdrop-blur-sm relative z-10">
             <div className="flex items-center gap-3 text-white mb-1">
                 <div className="p-2 bg-gradient-to-br from-red-600 to-rose-700 rounded-lg shadow-lg shadow-red-900/40 relative">
                    <BrainCircuit className="w-5 h-5"/>
                    <span className="absolute -top-1 -right-1 flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                    </span>
                 </div>
                 <div>
                    <h2 className="font-bold tracking-tight text-lg leading-none">Agent Command</h2>
                    <p className="text-[10px] text-slate-400 font-mono mt-1">ORCHESTRATION LAYER v2.1</p>
                 </div>
             </div>
         </div>
         
         <div className="p-6 space-y-2 flex-1 overflow-y-auto relative z-10">
             <div className="flex justify-between items-end mb-4">
               <div className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                   <Activity className="w-3 h-3 text-red-500" />
                   Pipeline Status
               </div>
               {agentState === AgentState.ERROR && (
                   <button 
                    onClick={() => startProcessing()}
                    className="text-xs bg-red-900/30 hover:bg-red-900/50 text-red-400 px-2 py-1 rounded flex items-center gap-1 transition-colors border border-red-900"
                   >
                       <RotateCcw className="w-3 h-3" /> Retry
                   </button>
               )}
             </div>
             
             {/* Progress Indicators with Glow */}
             <div className="space-y-3 relative">
                 {/* Visual Line connecting steps */}
                 <div className="absolute left-6 top-4 bottom-4 w-0.5 bg-slate-800/50 -z-10"></div>
                 
                 <StepIndicator state={AgentState.SALES_EXTRACTING} activeState={agentState} label="Discovery & Extraction" icon={Bot} />
                 <StepIndicator state={AgentState.TECH_MATCHING} activeState={agentState} label="Semantic Matching" icon={FileCheck} />
                 <StepIndicator state={AgentState.PRICING_CALCULATING} activeState={agentState} label="Pricing & Logistics" icon={Calculator} />
                 <StepIndicator state={AgentState.REPORT_GENERATING} activeState={agentState} label="Report Generation" icon={FileText} />
             </div>
             
             {/* Terminal Logs */}
             <div className="mt-8 bg-black/80 rounded-lg border border-slate-800/80 p-4 font-mono text-[10px] h-64 flex flex-col-reverse overflow-hidden shadow-[inset_0_2px_10px_rgba(0,0,0,0.6)] relative group">
                 <div ref={logsEndRef} />
                 
                 {agentState === AgentState.ERROR ? (
                     <div className="absolute inset-0 bg-red-900/10 flex items-center justify-center backdrop-blur-[1px]">
                         <div className="bg-red-900/90 text-white px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-2 shadow-xl border border-red-700">
                             <AlertCircle className="w-3 h-3" /> Workflow Halted
                         </div>
                     </div>
                 ) : agentState !== AgentState.FINISHED && (
                     <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-red-500 to-transparent opacity-20 animate-[scan_2s_ease-in-out_infinite]"></div>
                 )}
                 
                 {logs.map((log, i) => {
                     const isSales = log.includes('SALES');
                     const isTech = log.includes('TECH');
                     const isPrice = log.includes('PRICE');
                     const isReport = log.includes('REPORT');
                     const isError = log.includes('ERROR');
                     
                     return (
                         <div key={i} className="mb-1.5 break-words font-medium border-l-2 border-transparent pl-2 hover:bg-slate-900/50 transition-colors" style={{
                             borderColor: isSales ? '#3b82f6' : isTech ? '#8b5cf6' : isPrice ? '#10b981' : isReport ? '#f59e0b' : 'transparent'
                         }}>
                             <span className="text-slate-600 mr-2 opacity-50">{log.split(']')[0]}]</span>
                             <span className={`${
                                 isError ? 'text-red-400 font-bold' : 
                                 isSales ? 'text-blue-400' :
                                 isTech ? 'text-purple-400' :
                                 isPrice ? 'text-emerald-400' :
                                 isReport ? 'text-amber-400' :
                                 'text-slate-300'
                             }`}>
                                 {log.split(']')[1]}
                             </span>
                         </div>
                     );
                 })}
                 <div className="flex items-center gap-2 text-slate-500 border-b border-slate-800 pb-2 mb-2">
                     <Terminal className="w-3 h-3" /> SYSTEM_OUTPUT
                 </div>
             </div>
         </div>

         {/* Footer Actions */}
         <div className="p-4 border-t border-slate-900 bg-slate-950/80 backdrop-blur text-[10px] text-center text-slate-600 font-mono relative z-10">
             Session ID: {rfp.id}
         </div>
      </div>

      {/* RIGHT: Workspace Content (Light Mode) */}
      <div className="flex-1 flex flex-col bg-white dark:bg-slate-950">
          {/* Top Bar */}
          <div className="h-16 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between px-8 bg-white dark:bg-slate-900">
              <div className="flex items-center gap-3">
                  <div className={`p-1.5 rounded-full ${rfp.status === RFPStatus.NEW ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-600'}`}>
                    <Bot className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 dark:text-white text-lg leading-tight">{rfp.title}</h3>
                    <p className="text-xs text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
                       <span className={`w-1.5 h-1.5 rounded-full ${rfp.status === RFPStatus.NEW ? 'bg-red-500' : 'bg-emerald-500'}`}></span>
                       Status: {rfp.status.replace('_', ' ')}
                    </p>
                  </div>
              </div>
              <div className="flex gap-3">
                  <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors">
                      Cancel
                  </button>
                  {agentState === AgentState.FINISHED && (
                      <button 
                        onClick={() => onUpdateRFP({...rfp, status: RFPStatus.SUBMITTED})}
                        className="px-5 py-2 bg-slate-900 hover:bg-black dark:bg-white dark:hover:bg-slate-200 dark:text-black text-white text-sm font-bold rounded-lg shadow-lg shadow-slate-900/20 flex items-center gap-2 transition-all transform hover:-translate-y-0.5"
                      >
                          <CheckCircle2 className="w-4 h-4" /> Finalize Submission
                      </button>
                  )}
              </div>
          </div>

          {/* Tab Navigation */}
          <div className="flex border-b border-slate-100 dark:border-slate-800 px-8 bg-white dark:bg-slate-900 gap-1 pt-1">
                {[
                    { id: 'summary', label: 'Summary', icon: ClipboardList },
                    { id: 'match', label: 'Match', icon: Zap },
                    { id: 'pricing', label: 'Pricing', icon: BadgeDollarSign },
                    { id: 'report', label: 'Report', icon: FileText },
                    { id: 'chat', label: 'Chat', icon: MessageSquare },
                ].map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id as any)}
                        className={`py-3 px-5 text-sm font-bold border-b-2 transition-all capitalize flex items-center gap-2 rounded-t-lg ${
                            activeTab === tab.id
                            ? 'border-red-600 text-red-600 dark:text-red-400 bg-red-50/50 dark:bg-red-900/10' 
                            : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                    >
                        <tab.icon className={`w-4 h-4 ${activeTab === tab.id ? 'text-red-600' : 'text-slate-400'}`} />
                        {tab.label}
                    </button>
                ))}
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto bg-slate-50/50 dark:bg-slate-950 p-8">
              <div className="max-w-5xl mx-auto">
                 {activeTab === 'summary' && <SummaryTab />}
                 {activeTab === 'match' && <MatchTab />}
                 {activeTab === 'pricing' && <PricingTab />}
                 {activeTab === 'report' && <ReportTab />}
                 {activeTab === 'chat' && <ChatTab />}
              </div>
          </div>
      </div>
    </div>
  );
};

export default AgentWorkflow;