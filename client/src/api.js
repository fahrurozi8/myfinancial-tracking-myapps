// API client utility functions using fetch

const handleResponse = async (response) => {
    if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `HTTP error! status: ${response.status}`);
    }
    return response.json();
};

export const api = {
    // Dashboard Stats
    async getDashboard() {
        return fetch('/api/dashboard').then(handleResponse);
    },

    // Wallets
    async getWallets() {
        return fetch('/api/wallets').then(handleResponse);
    },
    async createWallet(data) {
        return fetch('/api/wallets', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        }).then(handleResponse);
    },
    async updateWallet(id, data) {
        return fetch(`/api/wallets/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        }).then(handleResponse);
    },
    async deleteWallet(id) {
        return fetch(`/api/wallets/${id}`, {
            method: 'DELETE'
        }).then(handleResponse);
    },

    // Categories
    async getCategories() {
        return fetch('/api/categories').then(handleResponse);
    },
    async createCategory(data) {
        return fetch('/api/categories', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        }).then(handleResponse);
    },

    // Transactions
    async getTransactions() {
        return fetch('/api/transactions').then(handleResponse);
    },
    async createTransaction(data) {
        return fetch('/api/transactions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        }).then(handleResponse);
    },
    async deleteTransaction(id) {
        return fetch(`/api/transactions/${id}`, {
            method: 'DELETE'
        }).then(handleResponse);
    },

    // Budgets
    async getBudgets() {
        return fetch('/api/budgets').then(handleResponse);
    },
    async saveBudget(data) {
        return fetch('/api/budgets', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        }).then(handleResponse);
    }
};
