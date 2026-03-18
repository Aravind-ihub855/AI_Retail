import axios from 'axios';

const api = axios.create({ baseURL: 'http://localhost:5000/api' });

export const fetchDashboard = async () => (await api.get('/dashboard')).data;

export const fetchProductIntelligence = async () => (await api.get('/product-intelligence')).data;
export const createProductRecord = async (data: any) => (await api.post('/product-intelligence', data)).data;
export const updateProductRecord = async (productId: number | string, data: any) =>
  (await api.put(`/product-intelligence/${productId}`, data)).data;
export const deleteProductRecord = async (productId: number | string) =>
  (await api.delete(`/product-intelligence/${productId}`)).data;

export const fetchPerformanceAnalytics = async () => (await api.get('/performance-analytics')).data;
export const createPerformanceRecord = async (data: any) => (await api.post('/performance-analytics', data)).data;
export const updatePerformanceRecord = async (productId: number | string, data: any) =>
  (await api.put(`/performance-analytics/${productId}`, data)).data;
export const deletePerformanceRecord = async (productId: number | string) =>
  (await api.delete(`/performance-analytics/${productId}`)).data;

export const fetchSupplyChain = async () => (await api.get('/supply-chain')).data;
export const createSupplyChainRecord = async (data: any) => (await api.post('/supply-chain', data)).data;
export const updateSupplyChainRecord = async (purchaseId: number | string, data: any) =>
  (await api.put(`/supply-chain/${purchaseId}`, data)).data;
export const deleteSupplyChainRecord = async (purchaseId: number | string) =>
  (await api.delete(`/supply-chain/${purchaseId}`)).data;

const WEBHOOK_URL = 'https://api.agents.snsihub.ai/webhook/ac7809ce-f994-4eef-be68-9a28cc499089';

export type WebhookAction = 'sales_analysis' | 'inventory_optimization' | 'demand_forecasting';

export const triggerWebhook = async (action: WebhookAction, payload?: any) => {
  try {
    const res = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({ action, timestamp: new Date().toISOString(), ...payload }),
    });

    if (!res.ok) {
      const text = await res.text();
      return { message: `Webhook error (${res.status}): ${text || res.statusText}` };
    }

    const text = await res.text();
    if (!text) {
      return { message: 'Webhook triggered but returned no data (204 No Content). Check n8n Respond to Webhook node.' };
    }

    try {
      return JSON.parse(text);
    } catch {
      return { message: text }; // Return raw text if not JSON
    }
  } catch (error: any) {
    return { message: `Request failed: ${error.message}` };
  }
};

export default api;
