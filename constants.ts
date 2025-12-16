import { Product, PricingConfig, RFP, RFPStatus } from './types';

export const MOCK_PRODUCTS: Product[] = [
  {
    sku: 'SKU123',
    name: 'XLPE 11kV Copper 240mm2 GI',
    conductor: 'Copper',
    cross_section_mm2: 240,
    insulation: 'XLPE',
    voltage_kv: 11,
    armouring: 'GI tape',
    lead_time_days: 14,
    unit_price: 1200
  },
  {
    sku: 'SKU456',
    name: 'XLPE 6kV Aluminum 150mm2',
    conductor: 'Aluminum',
    cross_section_mm2: 150,
    insulation: 'XLPE',
    voltage_kv: 6,
    armouring: 'None',
    lead_time_days: 10,
    unit_price: 800
  },
  {
    sku: 'SKU789',
    name: 'XLPE 11kV Copper 185mm2 GI',
    conductor: 'Copper',
    cross_section_mm2: 185,
    insulation: 'XLPE',
    voltage_kv: 11,
    armouring: 'GI tape',
    lead_time_days: 12,
    unit_price: 1050
  },
  {
    sku: 'SKU999',
    name: 'PVC 1.1kV Copper 240mm2 Unarmoured',
    conductor: 'Copper',
    cross_section_mm2: 240,
    insulation: 'PVC',
    voltage_kv: 1.1,
    armouring: 'None',
    lead_time_days: 7,
    unit_price: 600
  },
  {
    sku: 'SKU555',
    name: 'XLPE 33kV Aluminum 300mm2',
    conductor: 'Aluminum',
    cross_section_mm2: 300,
    insulation: 'XLPE',
    voltage_kv: 33,
    armouring: 'Steel Wire',
    lead_time_days: 21,
    unit_price: 1500
  },
  {
    sku: 'SKU222',
    name: 'Fire Survival 1.1kV Copper 2.5mm2',
    conductor: 'Copper',
    cross_section_mm2: 2.5,
    insulation: 'Mica+XLPE',
    voltage_kv: 1.1,
    armouring: 'Braided',
    lead_time_days: 30,
    unit_price: 150
  }
];

export const PRICING_CONFIG: PricingConfig = {
  routineTestPrice: 5000,
  typeTestPrice: 20000,
  freightPct: 2.5,
  overheadPct: 10,
  gstPct: 18
};

export const INITIAL_RFPS: RFP[] = [
  {
    id: 'RFP-2025-538',
    title: 'Low Voltage (Copper) - Cyber Towers',
    issuer: 'Prestige Tech Parks Ltd.',
    publishDate: '2025-05-12',
    deadline: '2025-05-19',
    status: RFPStatus.NEW,
    rawText: `
REQUEST FOR QUOTATION (RFQ)
Client: Prestige Tech Parks Ltd.
Site: Prestige Cyber Towers, Bangalore
Date: 12th May 2025

Requirement:
Supply of LT Power Cables for internal building electrification.
Specs:
- Voltage: 1.1 kV
- Conductor Material: Copper
- Cross Section: 240 sq mm
- Core: 3.5 Core or 4 Core
- Type: Unarmoured PVC Cables
- Standard: IS 1554 Part-1

Total Quantity: 3,500 Meters
Delivery: Immediate (within 14 days)
    `,
    logs: [],
    chatHistory: []
  },
  {
    id: 'RFP-2025-542',
    title: 'Plant Expansion - Fire Survival Cabling',
    issuer: 'Tata Motors (Sanand)',
    publishDate: '2025-05-15',
    deadline: '2025-06-10',
    status: RFPStatus.NEW,
    rawText: `
Tender Notice: Fire Safety Upgrade
Location: Tata Motors Plant, Sanand, Gujarat.
Scope: Supply of Fire Survival (FS) Cables for emergency lighting and alarm systems.
Specifications:
1. Voltage: 1.1kV
2. Conductor: Copper, 2.5 sqmm
3. Insulation: Mica Tape + XLPE
4. Armouring: Braided
5. Compliance: BS 6387 CWZ standards (Fire resistance 950°C for 3 hours).

Quantity: 12,000 Meters
    `,
    logs: [],
    chatHistory: []
  },
  {
    id: 'RFP-2025-510',
    title: 'Metro Line 6 - 33kV Transmission',
    issuer: 'L&T Construction',
    publishDate: '2025-05-01',
    deadline: '2025-05-25',
    status: RFPStatus.COMPLETED,
    rawText: `
Project: Mumbai Metro Line 6 Power Transmission.
Contractor: L&T Construction / MMRDA.
Item: High Voltage Power Cables (33kV).
Conductor: Aluminium, Stranded Compacted.
Size: 300 sq.mm.
Armouring: Steel Wire Armoured (SWA).
Sheath: HDPE Black.
Total Run Length: 8.5 KM (8,500 Meters).
    `,
    logs: ['[09:15:22] INFO: Master Agent initialized.', '[09:15:23] SALES: Spec extraction successful.', '[09:15:25] TECH: Optimal SKU found: SKU555 (Score: 98%).', '[09:15:27] PRICE: Total Bid Value calculated: ₹17,399,250', '[09:15:30] REPORT: Document ready for review.', '[09:15:30] SUCCESS: Workflow completed.'],
    chatHistory: [],
    extractedData: {
      summary: 'Supply of 33kV HV Aluminium Cables for Metro Line 6.',
      specs: { voltage: '33kV', conductor: 'Aluminium', cross_section: '300mm2', armouring: 'Steel Wire' },
      quantity: 8500,
      deadline: '2025-05-25',
      issuer: 'L&T Construction'
    },
    matches: [
        {
            sku: 'SKU555',
            product: MOCK_PRODUCTS.find(p => p.sku === 'SKU555')!,
            matchScore: 98,
            reasoning: "Perfect match for 33kV Aluminum 300mm2 specification.",
            isRecommended: true
        }
    ],
    selectedSku: 'SKU555',
    pricing: {
      materialCost: 12750000,
      testCost: 25000,
      freightCost: 318750,
      overheadCost: 1309375,
      tax: 2592750,
      totalCost: 16995875,
      marginPct: 12,
      finalPrice: 19035380,
      customItemsTotal: 0,
      customLineItems: []
    }
  }
];