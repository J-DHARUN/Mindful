// src/api/mindfulAPI.js

const API_URL = 'YOUR_GOOGLE_APPS_SCRIPT_URL';

class MindfulAPI {
    async request(action, params = {}) {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // Apps Script requires simple content type or JSON treated as text
            body: JSON.stringify({ action, ...params })
        });
        return await response.json();
    }

    // User methods
    async register(email, password, firstName, lastName) {
        return this.request('register', { email, password, firstName, lastName });
    }

    async login(email, password) {
        return this.request('login', { email, password });
    }

    // Entry methods
    async createEntry(userId, title, content, category, tags) {
        return this.request('createEntry', { userId, title, content, category, tags });
    }

    async getEntries(userId, filters = {}) {
        return this.request('getEntries', { userId, ...filters });
    }

    // Goal methods
    async createGoal(userId, title, description, category, targetValue) {
        return this.request('createGoal', { userId, title, description, category, targetValue });
    }

    // Dashboard
    async getDashboardStats(userId) {
        return this.request('getDashboardStats', { userId });
    }

    // AI processing
    async processAI(userId, feature, content) {
        return this.request('processAI', { userId, feature, content });
    }
}

export default new MindfulAPI();
