import { GoogleGenAI } from "@google/genai";
import { Product, Transaction, TransactionType } from "../types";

const getSystemInstruction = () => `
  You are an expert Inventory Analyst AI for a business. 
  Analyze the provided stock data and sales history to provide actionable insights.
  Focus on:
  1. Identifying fast-moving and slow-moving items.
  2. Warning about potential stock-outs.
  3. Suggesting reordering based on trends.
  4. Highlighting revenue opportunities.
  Keep the response concise, professional, and formatted in Markdown.
`;

export const generateInventoryInsights = async (
  products: Product[],
  transactions: Transaction[]
): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    // Prepare data summary to reduce token usage
    const lowStockItems = products.filter(p => p.currentStock < 10).map(p => `${p.name} (${p.currentStock} ${p.unit})`);
    const totalStockValue = products.reduce((acc, p) => acc + (p.currentStock * p.purchaseRate), 0);
    
    // Last 30 days transactions summary
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const recentSales = transactions.filter(t => 
      t.type === TransactionType.OUT && new Date(t.date) >= thirtyDaysAgo
    );
    
    const totalSalesVolume = recentSales.reduce((acc, t) => acc + t.total, 0);
    const topSelling = recentSales.reduce((acc, t) => {
      acc[t.productName] = (acc[t.productName] || 0) + t.quantity;
      return acc;
    }, {} as Record<string, number>);

    const prompt = `
      Current Inventory Status:
      - Total Stock Value: ${totalStockValue.toFixed(2)}
      - Low Stock Items: ${lowStockItems.join(', ') || "None"}
      
      Last 30 Days Performance:
      - Total Sales Revenue: ${totalSalesVolume.toFixed(2)}
      - Top Selling Items (Qty): ${JSON.stringify(topSelling)}
      
      Please provide a brief strategic analysis and 3 specific recommendations for the business owner.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: getSystemInstruction(),
      }
    });

    return response.text || "Could not generate insights at this time.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Error connecting to AI service. Please check your internet connection or API key.";
  }
};