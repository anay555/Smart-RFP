# SmartRFP — Agentic AI for RFP Automation (Asian Paints)

![Status](https://img.shields.io/badge/Status-Prototype-orange) ![Tech](https://img.shields.io/badge/Stack-React_|_Gemini_2.5-blue)

**SmartRFP** is an advanced "Agentic AI" application designed to automate the complex process of responding to Requests for Proposals (RFPs) and Tenders.

Built for the **Asian Paints Smart Solutions Division**, it utilizes a multi-agent architecture where specialized AI agents (Sales, Technical, Pricing, and Reporting) collaborate to analyze documents, match products from a catalog, calculate costs based on live logic, and generate professional proposals.

---

## 🚀 Key Features

*   **📄 Real PDF Analysis:** Drag-and-drop RFP documents (PDF) for client-side text extraction (using `pdf.js`).
*   **🤖 Multi-Agent Workflow:** A visualized orchestration layer where four distinct AI agents autonomously process the tender.
*   **💬 Chat with RFP:** Context-aware chat agent that answers specific questions about the document (e.g., "What are the penalty clauses?").
*   **🔍 Semantic Matching:** Vector-based product matching with confidence heatmaps to find the right SKU.
*   **💰 Dynamic Pricing:** Real-time costing worksheet allowing custom line items, margin adjustments, and profit visualization.
*   **🖨️ PDF Report Generation:** One-click generation of a professional executive summary and proposal PDF.
*   **📊 Market Intelligence:** Dashboard with mock real-time copper/commodity price trends to inform pricing decisions.

---

## 💻 Installation & Setup

Follow these steps to run the project locally.

### 1. Clone the Repository
```bash
git clone https://github.com/anay555/smartrfp-agentic.git
cd smartrfp-agentic
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure API Key
This project requires a **Google Gemini API Key** to power the AI agents.
1.  Create a file named `.env` in the root directory.
2.  Add your key:
    ```env
    API_KEY=your_google_gemini_api_key_here
    ```
    *(Note: Ensure you do not commit this file to GitHub. It is already added to .gitignore)*

### 4. Run the Application
```bash
npm start
```
The app should launch in your browser at `http://localhost:3000`.

---

## 📖 How to Operate

### 1. The Dashboard
Upon loading the app, you land on the **Executive Dashboard**.
*   **Overview:** View key metrics like Total RFPs, Win Rate, and Action Items.
*   **Activity Feed:** See real-time actions taken by agents and users (e.g., Anany Sharma).

### 2. Adding a New Tender
1.  Click the **"New RFP"** button in the top navigation bar.
2.  **Upload PDF:** Drag and drop a standard text-based PDF file into the upload zone.
3.  **Paste Text:** Alternatively, use the "Paste Text" tab to manually input requirements.
4.  Click **"Initialize Agents"**.

### 3. Running the Automation Agents
1.  Navigate to the **"RFP Pipeline"** tab via the sidebar.
2.  Find your newly created tender (Status: `NEW`).
3.  Click the **"Auto-Process"** button.
4.  **Watch the Log:** The left-hand "Agent Command" panel will visualize the thought process:
    *   **Discovery:** Extracting voltage, quantity, and specs.
    *   **Matching:** Querying the catalog.
    *   **Pricing:** Calculating freight and taxes.
    *   **Reporting:** Drafting the executive summary.

### 4. Human-in-the-Loop Review
Once automation finishes, review the output:
*   **Summary Tab:** Verify extracted data.
*   **Match Tab:** Review the recommended product. Green boxes indicate exact spec matches.
*   **Pricing Tab:** Adjust **Margin %**, **Quantity**, or add **Custom Line Items**.
*   **Chat Tab:** Ask the AI questions about the specific document.
*   **Report Tab:** Click **"Download PDF"** to save the proposal.

### 5. Finalize
*   Click **"Finalize Submission"** to mark the RFP as `SUBMITTED`.

---

## 📝 Demo Data for Testing

You can use these samples in the **"Paste Text"** tab:

### Sample 1: High Voltage (Aluminum)
```text
TENDER NOTICE: SUPPLY OF HT CABLES
Issuer: National Thermal Power Corp (NTPC)
Project Reference: Green Energy Corridor Phase III
Submission Deadline: 2025-11-30

Scope of Work:
Supply of 33kV Grade High Voltage Cables for solar farm evacuation.
Technical Specifications:
1. Voltage Grade: 33kV (E)
2. Conductor: Stranded Compacted Circular Aluminium
3. Size: 300 Sq.mm
4. Insulation: XLPE
5. Armouring: Galvanized Steel Flat Strip or Wire
6. Sheath: FRLS PVC

Quantity Required: 15,000 Meters
Note: Type Test certificates from CPRI/ERDA are mandatory.
```

### Sample 2: Low Voltage (Copper)
```text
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
```

---

## 🛠️ Technical Stack

*   **Frontend:** React 18, TypeScript, Tailwind CSS
*   **AI Models:** Google Gemini 2.5 Flash (via `@google/genai`)
*   **Visuals:** Recharts (Data Viz), Lucide React (Icons)
*   **Utilities:** `pdf.js` (Extraction), `html2pdf.js` (Generation)

## ⚠️ Requirements

*   A valid **Google Gemini API Key** is required.
*   **Node.js** v18+ recommended.

---
*Created for Asian Paints Internal Hackathon / Proof of Concept.*
