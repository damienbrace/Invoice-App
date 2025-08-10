// App State
let appState = {
    invoices: [],
    clients: [],
    company: {
        name: '',
        email: '',
        phone: '',
        address: ''
    },
    settings: {
        invoicePrefix: 'INV-',
        taxRate: 10,
        currency: 'USD',
        paymentTerms: 'Payment is due within 30 days'
    },
    currentInvoiceNumber: 1
};

// Currency symbols
const currencySymbols = {
    USD: '$',
    EUR: '€',
    GBP: '£',
    CAD: '$',
    AUD: '$'
};

// Show notification
function showNotification(message, type = 'success') {
    // You can enhance this with a toast notification later
    if (type === 'error') {
        console.error(message);
        alert('Error: ' + message);
    } else {
        console.log(message);
        alert(message);
    }
}

// Initialize app
document.addEventListener('DOMContentLoaded', async () => {
    // Clear old localStorage data (from before authentication)
    localStorage.removeItem('invoiceAppState');
    
    // Initialize UI
    initializeNavigation();
    initializeForms();
    
    // Load data from API instead of localStorage
    await loadDataFromAPI();
    
    updateDashboard();
    renderInvoices();
    renderClients();
    loadSettings();
    generateInvoiceNumber();
});

// Load data from API
async function loadDataFromAPI() {
    try {
        // Load invoices
        const invoicesData = await apiClient.getInvoices();
        appState.invoices = invoicesData.invoices || [];
        
        // Load clients
        const clientsData = await apiClient.getClients();
        appState.clients = clientsData.clients || [];
        
        // Load user profile for company info
        const profileData = await apiClient.getProfile();
        if (profileData && profileData.user) {
            appState.company = {
                name: profileData.user.company_name || '',
                email: profileData.user.company_email || '',
                phone: profileData.user.company_phone || '',
                address: profileData.user.company_address || ''
            };
        }
        
        // Get dashboard stats
        const statsData = await apiClient.getDashboardStats();
        appState.stats = statsData.stats;
        
    } catch (error) {
        console.error('Error loading data from API:', error);
    }
}

// Note: Removing localStorage save/load since we're using API now
function saveToLocalStorage() {
    // Deprecated - using API instead
}

function loadFromLocalStorage() {
    // Deprecated - using API instead
}

// Navigation
function initializeNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    const pages = document.querySelectorAll('.page');

    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const targetPage = item.dataset.page;

            // Update active nav
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');

            // Update active page
            pages.forEach(page => page.classList.remove('active'));
            document.getElementById(targetPage).classList.add('active');
        });
    });
}

// Form Initialization
function initializeForms() {
    // New Invoice Form
    const newInvoiceForm = document.getElementById('newInvoiceForm');
    newInvoiceForm.addEventListener('submit', handleNewInvoice);

    // New Client Form
    const newClientForm = document.getElementById('newClientForm');
    newClientForm.addEventListener('submit', handleNewClient);

    // Company Settings Form
    const companySettingsForm = document.getElementById('companySettingsForm');
    companySettingsForm.addEventListener('submit', handleCompanySettings);

    // Invoice Settings Form
    const invoiceSettingsForm = document.getElementById('invoiceSettingsForm');
    invoiceSettingsForm.addEventListener('submit', handleInvoiceSettings);

    // Line items calculation
    document.getElementById('lineItemsBody').addEventListener('input', calculateTotals);

    // Set today's date as default
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('invoiceDate').value = today;
    
    // Set due date to 30 days from today
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 30);
    document.getElementById('dueDate').value = dueDate.toISOString().split('T')[0];
}

// Dashboard Functions
function updateDashboard() {
    const totalRevenue = appState.invoices
        .filter(inv => inv.status === 'paid')
        .reduce((sum, inv) => sum + inv.total, 0);
    
    const pendingCount = appState.invoices.filter(inv => inv.status === 'pending').length;
    const paidCount = appState.invoices.filter(inv => inv.status === 'paid').length;
    const overdueCount = appState.invoices.filter(inv => inv.status === 'overdue').length;

    // Update stats
    document.querySelector('.stat-card:nth-child(1) .stat-value').textContent = 
        formatCurrency(totalRevenue);
    document.querySelector('.stat-card:nth-child(2) .stat-value').textContent = 
        pendingCount;
    document.querySelector('.stat-card:nth-child(3) .stat-value').textContent = 
        paidCount;
    document.querySelector('.stat-card:nth-child(4) .stat-value').textContent = 
        overdueCount;

    // Update recent invoices
    renderRecentInvoices();
}

function renderRecentInvoices() {
    const tbody = document.getElementById('recentInvoicesTable');
    const recentInvoices = appState.invoices.slice(-5).reverse();

    if (recentInvoices.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="empty-state">No invoices yet. Create your first invoice!</td></tr>';
        return;
    }

    tbody.innerHTML = recentInvoices.map(invoice => `
        <tr>
            <td>${invoice.number}</td>
            <td>${invoice.clientName}</td>
            <td>${formatDate(invoice.date)}</td>
            <td>${formatCurrency(invoice.total)}</td>
            <td><span class="status-badge ${invoice.status}">${invoice.status}</span></td>
            <td>
                <button class="btn btn-action" onclick="viewInvoice('${invoice.id}')">View</button>
                <button class="btn btn-action" onclick="deleteInvoice('${invoice.id}')">Delete</button>
            </td>
        </tr>
    `).join('');
}

// Invoice Functions
function renderInvoices() {
    const tbody = document.getElementById('invoicesTable');
    
    if (appState.invoices.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="empty-state">No invoices found</td></tr>';
        return;
    }

    tbody.innerHTML = appState.invoices.map(invoice => `
        <tr>
            <td>${invoice.number}</td>
            <td>${invoice.clientName}</td>
            <td>${formatDate(invoice.date)}</td>
            <td>${formatDate(invoice.dueDate)}</td>
            <td>${formatCurrency(invoice.total)}</td>
            <td><span class="status-badge ${invoice.status}">${invoice.status}</span></td>
            <td>
                <button class="btn btn-action" onclick="viewInvoice('${invoice.id}')">View</button>
                <button class="btn btn-action" onclick="markAsPaid('${invoice.id}')">Mark Paid</button>
                <button class="btn btn-action" onclick="deleteInvoice('${invoice.id}')">Delete</button>
            </td>
        </tr>
    `).join('');
}

async function handleNewInvoice(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const lineItems = getLineItems();
    
    // Get selected client ID
    const clientSelect = document.getElementById('clientSelect');
    const clientId = clientSelect ? clientSelect.value : null;
    
    const invoiceData = {
        client_id: clientId ? parseInt(clientId) : null,
        invoice_number: formData.get('invoiceNumber'),
        issue_date: formData.get('invoiceDate'),
        due_date: formData.get('dueDate'),
        status: new Date(formData.get('dueDate')) < new Date() ? 'overdue' : 'pending',
        notes: formData.get('invoiceNotes'),
        payment_terms: appState.settings.paymentTerms,
        tax_rate: appState.settings.taxRate,
        items: lineItems.map(item => ({
            description: item.description,
            quantity: item.quantity,
            rate: item.rate
        }))
    };

    try {
        const result = await apiClient.createInvoice(invoiceData);
        
        // Reload invoices from API
        const invoicesData = await apiClient.getInvoices();
        appState.invoices = invoicesData.invoices || [];
        
        appState.currentInvoiceNumber++;
        
        closeNewInvoiceModal();
        updateDashboard();
        renderInvoices();
        
        // Reset form
        e.target.reset();
        showNotification('Invoice created successfully!');
    } catch (error) {
        console.error('Error creating invoice:', error);
        showNotification('Failed to create invoice', 'error');
    }
    generateInvoiceNumber();
}

function getLineItems() {
    const rows = document.querySelectorAll('#lineItemsBody .line-item');
    return Array.from(rows).map(row => ({
        description: row.querySelector('input[type="text"]').value,
        quantity: parseFloat(row.querySelector('.quantity').value),
        rate: parseFloat(row.querySelector('.rate').value),
        amount: parseFloat(row.querySelector('.quantity').value) * parseFloat(row.querySelector('.rate').value)
    }));
}

function getClientName() {
    const select = document.getElementById('clientSelect');
    const newName = document.getElementById('newClientName').value;
    
    if (newName) {
        // Add new client if doesn't exist
        if (!appState.clients.find(c => c.name === newName)) {
            const newClient = {
                id: generateId(),
                name: newName,
                email: document.getElementById('newClientEmail').value,
                phone: '',
                address: ''
            };
            appState.clients.push(newClient);
            saveToLocalStorage();
        }
        return newName;
    }
    
    return select.options[select.selectedIndex]?.text || '';
}

function getClientEmail() {
    const select = document.getElementById('clientSelect');
    const newEmail = document.getElementById('newClientEmail').value;
    
    if (newEmail) return newEmail;
    
    const clientId = select.value;
    const client = appState.clients.find(c => c.id === clientId);
    return client?.email || '';
}

function generateInvoiceNumber() {
    const prefix = appState.settings.invoicePrefix;
    const number = String(appState.currentInvoiceNumber).padStart(4, '0');
    document.getElementById('invoiceNumber').value = prefix + number;
}

function markAsPaid(invoiceId) {
    const invoice = appState.invoices.find(inv => inv.id === invoiceId);
    if (invoice) {
        invoice.status = 'paid';
        saveToLocalStorage();
        updateDashboard();
        renderInvoices();
    }
}

function deleteInvoice(invoiceId) {
    if (confirm('Are you sure you want to delete this invoice?')) {
        appState.invoices = appState.invoices.filter(inv => inv.id !== invoiceId);
        saveToLocalStorage();
        updateDashboard();
        renderInvoices();
    }
}

function viewInvoice(invoiceId) {
    const invoice = appState.invoices.find(inv => inv.id === invoiceId);
    if (invoice) {
        // Create invoice preview
        const preview = `
            <div style="padding: 2rem; font-family: Arial, sans-serif;">
                <h1>Invoice ${invoice.number}</h1>
                <p>Date: ${formatDate(invoice.date)}</p>
                <p>Due Date: ${formatDate(invoice.dueDate)}</p>
                <p>Client: ${invoice.clientName}</p>
                <p>Email: ${invoice.clientEmail}</p>
                <hr>
                <h3>Items:</h3>
                ${invoice.lineItems.map(item => `
                    <p>${item.description} - Qty: ${item.quantity} × ${formatCurrency(item.rate)} = ${formatCurrency(item.amount)}</p>
                `).join('')}
                <hr>
                <p>Subtotal: ${formatCurrency(invoice.subtotal)}</p>
                <p>Tax: ${formatCurrency(invoice.tax)}</p>
                <p><strong>Total: ${formatCurrency(invoice.total)}</strong></p>
                ${invoice.notes ? `<p>Notes: ${invoice.notes}</p>` : ''}
            </div>
        `;
        
        const newWindow = window.open('', '_blank');
        newWindow.document.write(preview);
        newWindow.document.close();
    }
}

// Client Functions
function renderClients() {
    const grid = document.getElementById('clientsGrid');
    
    if (appState.clients.length === 0) {
        grid.innerHTML = `
            <div class="empty-state">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="empty-icon">
                    <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"></path>
                    <circle cx="9" cy="7" r="4"></circle>
                    <path d="M23 21v-2a4 4 0 00-3-3.87"></path>
                    <path d="M16 3.13a4 4 0 010 7.75"></path>
                </svg>
                <p>No clients yet. Add your first client!</p>
            </div>
        `;
        return;
    }

    grid.innerHTML = appState.clients.map(client => `
        <div class="client-card">
            <h3>${client.name}</h3>
            <p class="client-info">${client.email}</p>
            ${client.phone ? `<p class="client-info">${client.phone}</p>` : ''}
            ${client.address ? `<p class="client-info">${client.address}</p>` : ''}
            <div class="client-actions">
                <button class="btn btn-action" onclick="editClient('${client.id}')">Edit</button>
                <button class="btn btn-action" onclick="deleteClient('${client.id}')">Delete</button>
            </div>
        </div>
    `).join('');

    // Update client select in invoice form
    updateClientSelect();
}

function updateClientSelect() {
    const select = document.getElementById('clientSelect');
    select.innerHTML = '<option value="">Choose a client...</option>' +
        appState.clients.map(client => 
            `<option value="${client.id}">${client.name}</option>`
        ).join('');
}

async function handleNewClient(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    
    const clientData = {
        name: formData.get('clientName'),
        email: formData.get('clientEmail'),
        phone: formData.get('clientPhone'),
        address: formData.get('clientAddress')
    };

    try {
        await apiClient.createClient(clientData);
        
        // Reload clients from API
        const clientsData = await apiClient.getClients();
        appState.clients = clientsData.clients || [];
        
        closeNewClientModal();
        renderClients();
        
        e.target.reset();
        showNotification('Client added successfully!');
    } catch (error) {
        console.error('Error creating client:', error);
        showNotification('Failed to create client', 'error');
    }
}

function deleteClient(clientId) {
    if (confirm('Are you sure you want to delete this client?')) {
        appState.clients = appState.clients.filter(c => c.id !== clientId);
        saveToLocalStorage();
        renderClients();
    }
}

function editClient(clientId) {
    const client = appState.clients.find(c => c.id === clientId);
    if (client) {
        // Populate form with client data
        document.getElementById('clientName').value = client.name;
        document.getElementById('clientEmail').value = client.email;
        document.getElementById('clientPhone').value = client.phone || '';
        document.getElementById('clientAddress').value = client.address || '';
        
        // Show modal
        showNewClientModal();
        
        // Update form handler to edit instead of create
        const form = document.getElementById('newClientForm');
        form.onsubmit = (e) => {
            e.preventDefault();
            
            client.name = document.getElementById('clientName').value;
            client.email = document.getElementById('clientEmail').value;
            client.phone = document.getElementById('clientPhone').value;
            client.address = document.getElementById('clientAddress').value;
            
            saveToLocalStorage();
            closeNewClientModal();
            renderClients();
            
            // Reset form handler
            form.onsubmit = handleNewClient;
            form.reset();
            
            alert('Client updated successfully!');
        };
    }
}

// Settings Functions
function loadSettings() {
    // Load company settings
    document.getElementById('companyName').value = appState.company.name || '';
    document.getElementById('companyEmail').value = appState.company.email || '';
    document.getElementById('companyPhone').value = appState.company.phone || '';
    document.getElementById('companyAddress').value = appState.company.address || '';
    
    // Load invoice settings
    document.getElementById('invoicePrefix').value = appState.settings.invoicePrefix;
    document.getElementById('taxRate').value = appState.settings.taxRate;
    document.getElementById('currency').value = appState.settings.currency;
    document.getElementById('paymentTerms').value = appState.settings.paymentTerms;
    
    // Update tax rate display
    document.getElementById('taxRateDisplay').textContent = appState.settings.taxRate;
}

function handleCompanySettings(e) {
    e.preventDefault();
    
    appState.company = {
        name: document.getElementById('companyName').value,
        email: document.getElementById('companyEmail').value,
        phone: document.getElementById('companyPhone').value,
        address: document.getElementById('companyAddress').value
    };
    
    saveToLocalStorage();
    alert('Company settings saved successfully!');
}

function handleInvoiceSettings(e) {
    e.preventDefault();
    
    appState.settings = {
        invoicePrefix: document.getElementById('invoicePrefix').value,
        taxRate: parseFloat(document.getElementById('taxRate').value) || 0,
        currency: document.getElementById('currency').value,
        paymentTerms: document.getElementById('paymentTerms').value
    };
    
    saveToLocalStorage();
    
    // Update tax rate display
    document.getElementById('taxRateDisplay').textContent = appState.settings.taxRate;
    
    // Recalculate totals with new tax rate
    calculateTotals();
    
    alert('Invoice settings saved successfully!');
}

// Line Items Functions
function addLineItem() {
    const tbody = document.getElementById('lineItemsBody');
    const newRow = document.createElement('tr');
    newRow.className = 'line-item';
    newRow.innerHTML = `
        <td><input type="text" class="form-input" placeholder="Item description" required></td>
        <td><input type="number" class="form-input quantity" value="1" min="1" required></td>
        <td><input type="number" class="form-input rate" value="0" min="0" step="0.01" required></td>
        <td class="amount">$0.00</td>
        <td><button type="button" class="btn-remove" onclick="removeLineItem(this)">×</button></td>
    `;
    tbody.appendChild(newRow);
}

function removeLineItem(button) {
    const row = button.closest('tr');
    if (document.querySelectorAll('.line-item').length > 1) {
        row.remove();
        calculateTotals();
    } else {
        alert('At least one line item is required');
    }
}

function calculateTotals() {
    const rows = document.querySelectorAll('.line-item');
    let subtotal = 0;
    
    rows.forEach(row => {
        const quantity = parseFloat(row.querySelector('.quantity').value) || 0;
        const rate = parseFloat(row.querySelector('.rate').value) || 0;
        const amount = quantity * rate;
        
        row.querySelector('.amount').textContent = formatCurrency(amount);
        subtotal += amount;
    });
    
    const taxRate = appState.settings.taxRate / 100;
    const tax = subtotal * taxRate;
    const total = subtotal + tax;
    
    document.getElementById('subtotal').textContent = formatCurrency(subtotal);
    document.getElementById('taxAmount').textContent = formatCurrency(tax);
    document.getElementById('totalAmount').textContent = formatCurrency(total);
}

function calculateSubtotal(lineItems) {
    return lineItems.reduce((sum, item) => sum + item.amount, 0);
}

function calculateTax(subtotal) {
    return subtotal * (appState.settings.taxRate / 100);
}

function calculateTotal(lineItems) {
    const subtotal = calculateSubtotal(lineItems);
    return subtotal + calculateTax(subtotal);
}

// Modal Functions
function showNewInvoiceModal() {
    document.getElementById('newInvoiceModal').classList.add('active');
    generateInvoiceNumber();
    updateClientSelect();
}

function closeNewInvoiceModal() {
    document.getElementById('newInvoiceModal').classList.remove('active');
}

function showNewClientModal() {
    document.getElementById('newClientModal').classList.add('active');
}

function closeNewClientModal() {
    document.getElementById('newClientModal').classList.remove('active');
}

// Utility Functions
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function formatCurrency(amount) {
    const symbol = currencySymbols[appState.settings.currency] || '$';
    return symbol + amount.toFixed(2);
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

// Search functionality
document.querySelector('.search-input')?.addEventListener('input', (e) => {
    const searchTerm = e.target.value.toLowerCase();
    const rows = document.querySelectorAll('#invoicesTable tr');
    
    rows.forEach(row => {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(searchTerm) ? '' : 'none';
    });
});

// Export functionality (basic)
window.exportToPDF = function(invoiceId) {
    const invoice = appState.invoices.find(inv => inv.id === invoiceId);
    if (invoice) {
        window.print();
    }
};