export enum RFPStatus {
  NEW = 'NEW',
  PROCESSING = 'PROCESSING',
  NEEDS_REVIEW = 'NEEDS_REVIEW',
  COMPLETED = 'COMPLETED',
  SUBMITTED = 'SUBMITTED'
}

export enum AgentState {
  IDLE = 'IDLE',
  SALES_EXTRACTING = 'SALES_EXTRACTING',
  TECH_MATCHING = 'TECH_MATCHING',
  PRICING_CALCULATING = 'PRICING_CALCULATING',
  REPORT_GENERATING = 'REPORT_GENERATING',
  FINISHED = 'FINISHED',
  ERROR = 'ERROR'
}

export interface Product {
  sku: string;
  name: string;
  conductor: string;
  cross_section_mm2: number;
  insulation: string;
  voltage_kv: number;
  armouring: string;
  lead_time_days: number;
  unit_price: number;
}

export interface RFPSpecs {
  conductor?: string;
  cross_section?: string;
  insulation?: string;
  voltage?: string;
  armouring?: string;
  test_requirements?: string[];
}

export interface ExtractedRFPData {
  summary: string;
  specs: RFPSpecs;
  quantity: number;
  deadline: string;
  issuer: string;
}

export interface MatchResult {
  sku: string;
  product: Product;
  matchScore: number;
  reasoning: string;
  isRecommended: boolean;
}

export interface CustomPricingItem {
  id: string;
  label: string;
  value: number;
}

export interface PricingBreakdown {
  materialCost: number;
  testCost: number;
  freightCost: number;
  overheadCost: number;
  tax: number;
  customItemsTotal: number;
  totalCost: number;
  marginPct: number;
  finalPrice: number;
  customLineItems: CustomPricingItem[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface RFP {
  id: string;
  title: string;
  rawText: string;
  issuer: string;
  publishDate: string;
  deadline: string;
  status: RFPStatus;
  
  // Enriched Data
  extractedData?: ExtractedRFPData;
  matches?: MatchResult[];
  selectedSku?: string; // The SKU chosen by user or agent
  pricing?: PricingBreakdown;
  generatedReportUrl?: string;
  
  // Interaction Data
  chatHistory: ChatMessage[];
  logs: string[];
}

export interface PricingConfig {
  routineTestPrice: number;
  typeTestPrice: number;
  freightPct: number;
  overheadPct: number;
  gstPct: number;
}