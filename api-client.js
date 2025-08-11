// API Client for backend communication
const API_URL = 'http://localhost:5000/api';

class APIClient {
    constructor() {
        this.token = localStorage.getItem('token');
        this.user = JSON.parse(localStorage.getItem('user') || '{}');
    }

    // Check authentication
    checkAuth() {
        return !!this.token;
    }

    // Make authenticated request
    async request(endpoint, options = {}) {
        if (!this.token) {
            console.error('No token for API request');
            window.location.replace('login.html');
            return;
        }

        const config = {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.token}`,
                ...options.headers
            }
        };

        try {
            const response = await fetch(`${API_URL}${endpoint}`, config);
            
            if (response.status === 401) {
                // Token expired or invalid
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                window.location.href = '/login.html';
                return;
            }

            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.error || 'Request failed');
            }

            return data;
        } catch (error) {
            console.error('API request failed:', error);
            throw error;
        }
    }

    // Auth methods
    logout() {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login.html';
    }

    // Invoice methods
    async getInvoices() {
        return this.request('/invoices');
    }

    async getInvoice(id) {
        return this.request(`/invoices/${id}`);
    }

    async createInvoice(invoice) {
        return this.request('/invoices', {
            method: 'POST',
            body: JSON.stringify(invoice)
        });
    }

    async updateInvoice(id, updates) {
        return this.request(`/invoices/${id}`, {
            method: 'PUT',
            body: JSON.stringify(updates)
        });
    }

    async deleteInvoice(id) {
        return this.request(`/invoices/${id}`, {
            method: 'DELETE'
        });
    }

    async getDashboardStats() {
        return this.request('/invoices/stats');
    }

    // Client methods
    async getClients() {
        return this.request('/clients');
    }

    async getClient(id) {
        return this.request(`/clients/${id}`);
    }

    async createClient(client) {
        return this.request('/clients', {
            method: 'POST',
            body: JSON.stringify(client)
        });
    }

    async updateClient(id, updates) {
        return this.request(`/clients/${id}`, {
            method: 'PUT',
            body: JSON.stringify(updates)
        });
    }

    async deleteClient(id) {
        return this.request(`/clients/${id}`, {
            method: 'DELETE'
        });
    }

    // Profile methods
    async getProfile() {
        return this.request('/auth/profile');
    }

    async updateProfile(updates) {
        return this.request('/auth/profile', {
            method: 'PUT',
            body: JSON.stringify(updates)
        });
    }

    async changePassword(currentPassword, newPassword) {
        return this.request('/auth/change-password', {
            method: 'PUT',
            body: JSON.stringify({ currentPassword, newPassword })
        });
    }

    // Job methods
    async getJobs() {
        return this.request('/jobs');
    }

    async getJob(id) {
        return this.request(`/jobs/${id}`);
    }

    async createJob(job) {
        return this.request('/jobs', {
            method: 'POST',
            body: JSON.stringify(job)
        });
    }

    async updateJob(id, updates) {
        return this.request(`/jobs/${id}`, {
            method: 'PUT',
            body: JSON.stringify(updates)
        });
    }

    async deleteJob(id) {
        return this.request(`/jobs/${id}`, {
            method: 'DELETE'
        });
    }
}

// Export for use in app.js
const apiClient = new APIClient();