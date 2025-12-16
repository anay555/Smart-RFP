import { GoogleGenAI, Type } from "@google/genai";
import { ExtractedRFPData, Product, MatchResult } from "../types";

// Initialize Gemini Client
// NOTE: In a production app, this would be a backend proxy to protect the key.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

const MODEL_NAME = 'gemini-2.5-flash';

/**
 * SALES AGENT: Summarizes and extracts structured data from raw RFP text.
 */
export const salesAgentExtract = async (rfpText: string): Promise<ExtractedRFPData> => {
  try {
    const prompt = `
      You are an expert Sales Agent for Asian Paints.
      Analyze the following RFP text and extract key technical specifications and commercial details.
      
      RFP Text:
      ${rfpText}
    `;

    // Define schema for strict JSON output
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING, description: "A concise 1-sentence summary of the RFP scope." },
            issuer: { type: Type.STRING, description: "Name of the company/entity issuing the RFP." },
            deadline: { type: Type.STRING, description: "Submission deadline in YYYY-MM-DD format." },
            quantity: { type: Type.NUMBER, description: "Total quantity of main cable required (in meters)." },
            specs: {
              type: Type.OBJECT,
              properties: {
                conductor: { type: Type.STRING },
                cross_section: { type: Type.STRING },
                insulation: { type: Type.STRING },
                voltage: { type: Type.STRING },
                armouring: { type: Type.STRING },
                test_requirements: { type: Type.ARRAY, items: { type: Type.STRING } }
              }
            }
          }
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as ExtractedRFPData;
    }
    throw new Error("Empty response from Sales Agent");
  } catch (error) {
    console.error("Sales Agent Error:", error);
    // Fallback for demo if API fails or key is missing
    return {
      summary: "Simulated Summary: Supply of High Voltage Cables",
      issuer: "Unknown Entity",
      deadline: "2025-12-31",
      quantity: 1000,
      specs: { conductor: "Copper", voltage: "11kV" }
    };
  }
};

/**
 * TECHNICAL AGENT: Matches extracted specs against the product catalog.
 */
export const technicalAgentMatch = async (
  extractedData: ExtractedRFPData, 
  catalog: Product[]
): Promise<MatchResult[]> => {
  try {
    const prompt = `
      You are a Technical Engineer Agent.
      Match the extracted RFP specifications to the provided Product Catalog.
      
      RFP Specs:
      ${JSON.stringify(extractedData.specs)}
      
      Product Catalog:
      ${JSON.stringify(catalog)}
      
      Return the top 3 matches. For each, calculate a confidence score (0-100) based on how well attributes match.
      Provide a short 'reasoning' string explaining why it matches or what is different.
    `;

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              sku: { type: Type.STRING },
              matchScore: { type: Type.NUMBER },
              reasoning: { type: Type.STRING },
              isRecommended: { type: Type.BOOLEAN }
            }
          }
        }
      }
    });

    if (response.text) {
      const aiMatches = JSON.parse(response.text) as any[];
      
      // Hydrate with full product details
      return aiMatches.map(m => {
        const product = catalog.find(p => p.sku === m.sku);
        return {
          ...m,
          product: product || catalog[0] // Fallback
        };
      });
    }
    throw new Error("Empty response from Technical Agent");
  } catch (error) {
    console.error("Tech Agent Error:", error);
    // Fallback simple matching logic
    return catalog.slice(0, 3).map((p, i) => ({
      sku: p.sku,
      product: p,
      matchScore: 90 - (i * 10),
      reasoning: "Fallback match based on availability.",
      isRecommended: i === 0
    }));
  }
};

/**
 * REPORT AGENT: Generates the text content for the PDF report.
 */
export const reportAgentGenerateText = async (rfp: any, pricing: any, winnerSku: string): Promise<string> => {
   try {
    const prompt = `
      You are a Proposal Writing Agent. 
      Write a professional Executive Summary and "Action Plan" for a technical proposal based on this data:
      
      Client: ${rfp.extractedData.issuer}
      Project: ${rfp.extractedData.summary}
      Proposed Solution: SKU ${winnerSku}
      Total Bid Value: ${pricing.finalPrice}
      
      Tone: Professional, confident, concise.
    `;
    
    const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt
    });
    
    return response.text || "Executive Summary not generated.";
   } catch (e) {
       return "Simulated Executive Summary due to API error.";
   }
}

/**
 * CHAT AGENT: Allows user to ask questions against the RFP context.
 */
export const chatWithRFP = async (rfpText: string, question: string): Promise<string> => {
    try {
        const prompt = `
          You are an intelligent RFP Analyst Assistant.
          Answer the user's question specifically based on the provided RFP Text below.
          If the answer is not in the text, say "I cannot find that information in the document."
          
          RFP TEXT DOCUMENT:
          ${rfpText}
          
          USER QUESTION:
          ${question}
        `;

        const response = await ai.models.generateContent({
            model: MODEL_NAME,
            contents: prompt,
        });
        
        return response.text || "I couldn't process that question.";
    } catch (e) {
        console.error("Chat Agent Error", e);
        return "Sorry, I encountered an error analyzing the document.";
    }
};