// App State
let appState = {
    invoices: [],
    clients: [],
    jobs: [],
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

// Show notification (deprecated - use modern notification system)
function showNotification(message, type = 'success') {
    // Legacy function - redirecting to modern notification system
    if (type === 'error') {
        console.error(message);
        showError('Error', message);
    } else {
        console.log(message);
        showSuccess('Success', message);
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
    renderJobs();
    loadSettings();
    generateInvoiceNumber();
    updateClientSelect(); // Make sure client dropdowns are populated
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
        console.log('Loaded clients from API:', appState.clients.length);
        
        // Load jobs
        const jobsData = await apiClient.getJobs();
        appState.jobs = jobsData.jobs || [];
        console.log('Loaded jobs from API:', appState.jobs.length);
        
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
            
            // Refresh data when navigating to specific pages
            if (targetPage === 'clients') {
                refreshClientsPage();
            } else if (targetPage === 'invoices') {
                refreshInvoicesPage();
            } else if (targetPage === 'jobs') {
                renderJobs();
            } else if (targetPage === 'dashboard') {
                updateDashboard();
            }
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

    // New Job Form
    const newJobForm = document.getElementById('newJobForm');
    newJobForm.addEventListener('submit', handleNewJob);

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
    const invoiceDateElement = document.getElementById('invoiceDate');
    if (invoiceDateElement) {
        invoiceDateElement.value = today;
    }
    
    // Set due date to 30 days from today
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 30);
    const dueDateElement = document.getElementById('dueDate');
    if (dueDateElement) {
        dueDateElement.value = dueDate.toISOString().split('T')[0];
    }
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
        <tr id="invoice-row-${invoice.id}">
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
        showSuccess('Invoice Created', 'Invoice created successfully!');
    } catch (error) {
        console.error('Error creating invoice:', error);
        showError('Create Failed', 'Failed to create invoice. Please try again.');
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

async function markAsPaid(invoiceId) {
    const invoice = appState.invoices.find(inv => inv.id === invoiceId);
    if (invoice) {
        try {
            // Update invoice status via API
            await apiClient.updateInvoice(invoiceId, { status: 'paid' });
            
            // Update local state
            invoice.status = 'paid';
            updateDashboard();
            renderInvoices();
            
            // Show success notification
            showSuccess(
                'Invoice Updated',
                `Invoice ${invoice.number} has been marked as paid.`
            );
        } catch (error) {
            console.error('Error updating invoice:', error);
            showError(
                'Update Failed',
                'Failed to mark invoice as paid. Please try again.'
            );
        }
    }
}

async function deleteInvoice(invoiceId) {
    const invoice = appState.invoices.find(inv => inv.id == invoiceId);
    const invoiceNumber = invoice ? invoice.number : 'this invoice';
    
    try {
        await showConfirm(
            'Delete Invoice',
            `Are you sure you want to delete invoice "${invoiceNumber}"? This action cannot be undone.`,
            'Delete',
            'btn-danger'
        );
        
        // User confirmed, proceed with deletion
        try {
            // Find and animate the invoice row removal
            const invoiceRow = document.getElementById(`invoice-row-${invoiceId}`);
            if (invoiceRow) {
                invoiceRow.classList.add('removing');
            }
            
            // Call API to delete invoice
            await apiClient.deleteInvoice(invoiceId);
            
            // Wait for animation to complete, then update state and remove from DOM
            setTimeout(() => {
                // Remove from local state
                appState.invoices = appState.invoices.filter(inv => inv.id != invoiceId);
                
                // Remove the row from DOM directly instead of re-rendering
                const invoiceRow = document.getElementById(`invoice-row-${invoiceId}`);
                if (invoiceRow) {
                    invoiceRow.remove();
                }
                
                // Update dashboard stats
                updateDashboard();
                
                // Show success notification
                showSuccess(
                    'Invoice Deleted',
                    `Invoice ${invoiceNumber} has been successfully deleted.`
                );
            }, 400); // Match the CSS transition duration
            
        } catch (error) {
            console.error('Error deleting invoice:', error);
            
            // Remove animation class on error
            const invoiceRow = document.getElementById(`invoice-row-${invoiceId}`);
            if (invoiceRow) {
                invoiceRow.classList.remove('removing');
            }
            
            showError(
                'Delete Failed',
                'Failed to delete invoice. Please try again.'
            );
        }
    } catch (error) {
        // User cancelled, do nothing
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

// Page Refresh Functions
async function refreshClientsPage() {
    try {
        const clientsData = await apiClient.getClients();
        appState.clients = clientsData.clients || [];
        renderClients();
    } catch (error) {
        console.error('Error refreshing clients:', error);
        // If API fails, just render what we have in state
        renderClients();
    }
}

async function refreshInvoicesPage() {
    try {
        const invoicesData = await apiClient.getInvoices();
        appState.invoices = invoicesData.invoices || [];
        renderInvoices();
        updateDashboard();
    } catch (error) {
        console.error('Error refreshing invoices:', error);
        // If API fails, just render what we have in state
        renderInvoices();
    }
}

// Client Functions
function renderClients() {
    const grid = document.getElementById('clientsGrid');
    
    // Filter out clients that are being deleted
    const visibleClients = appState.clients.filter(c => !c._deleting);
    
    if (visibleClients.length === 0) {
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

    grid.innerHTML = visibleClients.map(client => `
        <div class="client-card" id="client-card-${client.id}">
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
    if (select) {
        console.log('Updating client select, clients available:', appState.clients.length);
        console.log('Clients data:', appState.clients);
        
        if (appState.clients && appState.clients.length > 0) {
            select.innerHTML = '<option value="">Choose a client...</option>' +
                appState.clients.map(client => 
                    `<option value="${client.id}">${client.name}</option>`
                ).join('');
        } else {
            select.innerHTML = '<option value="">No clients available - create one first</option>';
        }
        
        console.log('Client select updated with options:', select.options.length);
        console.log('Select element HTML:', select.innerHTML);
    } else {
        console.error('Could not find clientSelect element');
    }
}

// Function called when client is selected in invoice form
function loadClientJobs(clientId) {
    console.log('Loading jobs for client:', clientId);
    const jobSelect = document.getElementById('jobSelect');
    const addJobBtn = document.querySelector('.add-job-btn');
    
    if (jobSelect && clientId) {
        // Filter jobs for the selected client
        const clientJobs = appState.jobs.filter(job => job.client_id == clientId);
        
        jobSelect.innerHTML = '<option value="">Select job (optional)</option>' +
            clientJobs.map(job => 
                `<option value="${job.id}">${formatJobAddress(job)}</option>`
            ).join('');
        
        // Enable job selection and add job button
        jobSelect.disabled = false;
        if (addJobBtn) {
            addJobBtn.disabled = false;
        }
    } else {
        if (jobSelect) {
            // Clear and disable job selection if no client selected
            jobSelect.innerHTML = '<option value="">Select client first</option>';
            jobSelect.disabled = true;
        }
        if (addJobBtn) {
            addJobBtn.disabled = true;
        }
    }
}

function onJobSelected(jobId) {
    const referenceField = document.getElementById('reference');
    
    if (referenceField && jobId) {
        // Find the selected job
        const selectedJob = appState.jobs.find(job => job.id == jobId);
        
        if (selectedJob && selectedJob.reference) {
            // Auto-populate the reference field with the job's reference
            referenceField.value = selectedJob.reference;
        } else {
            // Clear the reference field if no job reference exists
            referenceField.value = '';
        }
    } else if (referenceField) {
        // Clear the reference field if no job is selected
        referenceField.value = '';
    }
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
        showSuccess('Client Added', 'Client added successfully!');
    } catch (error) {
        console.error('Error creating client:', error);
        showError('Create Failed', 'Failed to create client. Please try again.');
    }
}

async function deleteClient(clientId) {
    const client = appState.clients.find(c => c.id == clientId);
    const clientName = client ? client.name : 'this client';
    
    try {
        await showConfirm(
            'Delete Client',
            `Are you sure you want to delete "${clientName}"? This action cannot be undone.`,
            'Delete',
            'btn-danger'
        );
        
        // User confirmed, proceed with deletion
        try {
            // Mark client as deleting to prevent re-render issues
            if (client) {
                client._deleting = true;
            }
            
            // Find and animate the client card removal
            const clientCard = document.getElementById(`client-card-${clientId}`);
            if (clientCard) {
                clientCard.classList.add('removing');
            }
            
            // Call API to delete client
            await apiClient.deleteClient(clientId);
            
            // Immediately remove from local state
            appState.clients = appState.clients.filter(c => c.id != clientId);
            
            // Wait for animation to complete, then clean up DOM and update UI
            setTimeout(() => {
                // Remove the card from DOM directly
                const clientCard = document.getElementById(`client-card-${clientId}`);
                if (clientCard) {
                    clientCard.remove();
                }
                
                // Refresh clients page display
                renderClients();
                
                // Update client select dropdown
                updateClientSelect();
                
                // Show success notification
                showSuccess(
                    'Client Deleted',
                    `${clientName} has been successfully deleted.`
                );
            }, 400); // Match the CSS transition duration
            
        } catch (error) {
            console.error('Error deleting client:', error);
            
            // Remove deleting flag and animation class on error
            if (client) {
                delete client._deleting;
            }
            const clientCard = document.getElementById(`client-card-${clientId}`);
            if (clientCard) {
                clientCard.classList.remove('removing');
            }
            
            showError(
                'Delete Failed',
                'Failed to delete client. Please try again.'
            );
        }
    } catch (error) {
        // User cancelled, do nothing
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
        form.onsubmit = async (e) => {
            e.preventDefault();
            
            const updatedClient = {
                name: document.getElementById('clientName').value,
                email: document.getElementById('clientEmail').value,
                phone: document.getElementById('clientPhone').value,
                address: document.getElementById('clientAddress').value
            };
            
            try {
                await apiClient.updateClient(clientId, updatedClient);
                
                // Update local state
                Object.assign(client, updatedClient);
                
                closeNewClientModal();
                renderClients();
                
                // Reset form handler
                form.onsubmit = handleNewClient;
                form.reset();
            } catch (error) {
                console.error('Error updating client:', error);
                showError('Update Failed', 'Failed to update client. Please try again.');
            }
        };
    }
}

// Job Functions
function renderJobs() {
    const grid = document.getElementById('jobsGrid');
    
    // Filter out jobs that are being deleted
    const visibleJobs = appState.jobs.filter(j => !j._deleting);
    
    if (visibleJobs.length === 0) {
        grid.innerHTML = `
            <div class="empty-state">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="empty-icon">
                    <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
                    <line x1="8" y1="21" x2="16" y2="21"></line>
                    <line x1="12" y1="17" x2="12" y2="21"></line>
                </svg>
                <p>No jobs yet. Add your first job!</p>
            </div>
        `;
        return;
    }

    grid.innerHTML = visibleJobs.map(job => `
        <div class="job-card" id="job-card-${job.id}">
            <div class="job-header">
                <h3>${formatJobAddress(job)}</h3>
            </div>
            <p class="job-client">${getClientName(job.client_id)}</p>
            ${job.description ? `<p class="job-description">${job.description}</p>` : ''}
            ${job.start_date ? `<div class="job-details"><span class="job-date">Start: ${formatDate(job.start_date)}</span></div>` : ''}
            <div class="job-actions">
                <button class="btn btn-action" onclick="editJob('${job.id}')">Edit</button>
                <button class="btn btn-action" onclick="deleteJob('${job.id}')">Delete</button>
            </div>
        </div>
    `).join('');

    // Update job filter dropdown and client select for jobs
    updateJobClientFilter();
}

function getClientName(clientId) {
    const client = appState.clients.find(c => c.id == clientId);
    return client ? client.name : 'Unknown Client';
}

function formatJobAddress(job) {
    const parts = [job.street_address];
    if (job.city) parts.push(job.city);
    if (job.state) parts.push(job.state);
    if (job.postal_code) parts.push(job.postal_code);
    return parts.join(', ') || 'No Address';
}

function updateJobClientFilter() {
    const select = document.getElementById('clientFilter');
    if (select) {
        select.innerHTML = '<option value="">All clients</option>' +
            appState.clients.map(client => 
                `<option value="${client.id}">${client.name}</option>`
            ).join('');
    }
    
    // Also update job modal client select
    const jobClientSelect = document.getElementById('jobClient');
    if (jobClientSelect) {
        jobClientSelect.innerHTML = '<option value="">Select client</option>' +
            appState.clients.map(client => 
                `<option value="${client.id}">${client.name}</option>`
            ).join('');
    }
}

async function handleNewJob(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    
    const jobData = {
        client_id: parseInt(formData.get('jobClient')),
        street_address: formData.get('jobStreetAddress'),
        city: formData.get('jobCity') || null,
        state: formData.get('jobState') || null,
        postal_code: formData.get('jobPostalCode') || null,
        country: formData.get('jobCountry') || 'Australia',
        reference: formData.get('jobReference') || null,
        description: formData.get('jobDescription') || null,
        start_date: formData.get('jobStartDate') || null
    };
    
    console.log('🚀 FRONTEND: Job data being sent to API:', jobData);
    console.log('🚀 FRONTEND: Reference value specifically:', jobData.reference);
    

    try {
        let newJobId = null;
        
        // Check if we're editing an existing job
        if (window.isEditingJob && window.editingJobId) {
            // Update existing job
            await apiClient.updateJob(window.editingJobId, jobData);
            showSuccess('Job Updated', 'Job updated successfully!');
            
            // Clear edit mode flags
            window.isEditingJob = false;
            window.editingJobId = null;
            window.editingJobData = null;
        } else {
            // Create new job
            const response = await apiClient.createJob(jobData);
            newJobId = response.job ? response.job.id : null;
            showSuccess('Job Created', 'Job created successfully!');
        }
        
        // Store flags before closing modal (since closeNewJobModal clears them)
        const wasCreatingFromInvoice = window.isCreatingJobFromInvoice;
        const invoiceClientId = window.invoiceSelectedClientId;
        
        closeNewJobModal();
        
        // Reload jobs from API
        const jobsData = await apiClient.getJobs();
        appState.jobs = jobsData.jobs || [];
        renderJobs();
        
        // If this job was created from the invoice page, refresh the invoice job dropdown and select the new job
        if (wasCreatingFromInvoice && invoiceClientId && newJobId) {
            // Wait a moment to ensure appState.jobs is updated, then refresh dropdown
            setTimeout(() => {
                // Refresh the job dropdown for the selected client
                loadClientJobs(invoiceClientId);
                
                // Select the newly created job
                setTimeout(() => {
                    const jobSelect = document.getElementById('jobSelect');
                    if (jobSelect) {
                        jobSelect.value = newJobId;
                        
                        // Trigger change event in case anything is listening
                        jobSelect.dispatchEvent(new Event('change'));
                    }
                }, 100);
            }, 100);
        }
        
        e.target.reset();
    } catch (error) {
        console.error('Error handling job:', error);
        if (window.isEditingJob) {
            showError('Update Failed', 'Failed to update job. Please try again.');
        } else {
            showError('Create Failed', 'Failed to create job. Please try again.');
        }
    }
}

async function deleteJob(jobId) {
    const job = appState.jobs.find(j => j.id == jobId);
    const jobAddress = job ? formatJobAddress(job) : 'this job';
    
    try {
        await showConfirm(
            'Delete Job',
            `Are you sure you want to delete the job at "${jobAddress}"? This action cannot be undone.`,
            'Delete',
            'btn-danger'
        );
        
        // User confirmed, proceed with deletion
        try {
            // Mark job as deleting to prevent re-render issues
            if (job) {
                job._deleting = true;
            }
            
            // Find and animate the job card removal
            const jobCard = document.getElementById(`job-card-${jobId}`);
            if (jobCard) {
                jobCard.classList.add('removing');
            }
            
            // Call API to delete job
            await apiClient.deleteJob(jobId);
            
            // Immediately remove from local state
            appState.jobs = appState.jobs.filter(j => j.id != jobId);
            
            // Wait for animation to complete, then clean up DOM
            setTimeout(() => {
                // Remove the card from DOM directly
                const jobCard = document.getElementById(`job-card-${jobId}`);
                if (jobCard) {
                    jobCard.remove();
                }
                
                // Show success notification
                showSuccess(
                    'Job Deleted',
                    `Job at ${jobAddress} has been successfully deleted.`
                );
                
                // Refresh jobs page display
                renderJobs();
                
                // Refresh job dropdown if invoice form is open
                const clientSelect = document.getElementById('clientSelect');
                if (clientSelect && clientSelect.value) {
                    loadClientJobs(clientSelect.value);
                }
            }, 400);
            
        } catch (error) {
            console.error('Error deleting job:', error);
            
            // Remove deleting flag and animation class on error
            if (job) {
                delete job._deleting;
            }
            const jobCard = document.getElementById(`job-card-${jobId}`);
            if (jobCard) {
                jobCard.classList.remove('removing');
            }
            
            showError(
                'Delete Failed',
                'Failed to delete job. Please try again.'
            );
        }
    } catch (error) {
        // User cancelled, do nothing
    }
}

function editJob(jobId) {
    const job = appState.jobs.find(j => j.id === jobId);
    if (job) {
        // Populate form with job data
        document.getElementById('jobClient').value = job.client_id || '';
        document.getElementById('jobStreetAddress').value = job.street_address || '';
        document.getElementById('jobCity').value = job.city || '';
        document.getElementById('jobState').value = job.state || '';
        document.getElementById('jobPostalCode').value = job.postal_code || '';
        document.getElementById('jobCountry').value = job.country || 'Australia';
        document.getElementById('jobReference').value = job.reference || '';
        document.getElementById('jobDescription').value = job.description || '';
        document.getElementById('jobStartDate').value = job.start_date || '';
        
        // Show modal
        showNewJobModal();
        
        // Set edit mode flags
        window.isEditingJob = true;
        window.editingJobId = jobId;
        window.editingJobData = job;
    }
}

function filterJobsByClient(clientId) {
    const jobs = document.querySelectorAll('.job-card');
    jobs.forEach(card => {
        if (!clientId) {
            card.style.display = '';
        } else {
            const job = appState.jobs.find(j => j.id === card.id.replace('job-card-', ''));
            card.style.display = (job && job.client_id == clientId) ? '' : 'none';
        }
    });
}

function searchJobs(searchTerm) {
    const jobs = document.querySelectorAll('.job-card');
    const term = searchTerm.toLowerCase();
    
    jobs.forEach(card => {
        const text = card.textContent.toLowerCase();
        card.style.display = text.includes(term) ? '' : 'none';
    });
}

// Modal Functions for Jobs
function showNewJobModal() {
    document.getElementById('newJobModal').classList.add('active');
    updateJobClientFilter();
}

function closeNewJobModal() {
    document.getElementById('newJobModal').classList.remove('active');
    
    // Reset the form
    const form = document.getElementById('newJobForm');
    form.reset();
    
    // Reset all flags
    window.isCreatingJobFromInvoice = false;
    window.invoiceSelectedClientId = null;
    window.isEditingJob = false;
    window.editingJobId = null;
    window.editingJobData = null;
}

// Function to show job modal with selected client pre-filled (for invoice page)
function showNewJobForClient() {
    const selectedClientId = document.getElementById('clientSelect').value;
    
    if (selectedClientId) {
        // Open the job modal
        showNewJobModal();
        
        // Pre-fill the client selection
        const jobClientSelect = document.getElementById('jobClient');
        if (jobClientSelect) {
            jobClientSelect.value = selectedClientId;
        }
        
        // Mark this as being called from invoice page
        window.isCreatingJobFromInvoice = true;
        window.invoiceSelectedClientId = selectedClientId;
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
    const taxRateDisplay = document.getElementById('taxRateDisplay');
    if (taxRateDisplay) {
        taxRateDisplay.textContent = appState.settings.taxRate;
    }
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
    showSuccess('Settings Saved', 'Company settings saved successfully!');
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
    const taxRateDisplay = document.getElementById('taxRateDisplay');
    if (taxRateDisplay) {
        taxRateDisplay.textContent = appState.settings.taxRate;
    }
    
    // Recalculate totals with new tax rate
    calculateTotals();
    
    showSuccess('Settings Saved', 'Invoice settings saved successfully!');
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
        showWarning('Line Item Required', 'At least one line item is required');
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
    console.log('Opening invoice modal, clients available:', appState.clients.length);
    document.getElementById('newInvoiceModal').classList.add('active');
    generateInvoiceNumber();
    updateClientSelect();
    
    // Initialize job select as disabled until client is selected
    const jobSelect = document.getElementById('jobSelect');
    if (jobSelect) {
        jobSelect.innerHTML = '<option value="">Select client first</option>';
        jobSelect.disabled = true;
    }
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

// Modern Notification System
class NotificationSystem {
    constructor() {
        this.container = document.getElementById('notificationContainer');
        this.notifications = new Set();
    }

    show(type, title, message, duration = 5000) {
        const notification = this.createNotification(type, title, message);
        this.container.appendChild(notification);
        this.notifications.add(notification);

        // Auto-remove after duration
        if (duration > 0) {
            setTimeout(() => {
                this.remove(notification);
            }, duration);
        }

        return notification;
    }

    createNotification(type, title, message) {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;

        notification.innerHTML = `
            <div class="notification-icon ${type}">
                ${this.getIcon(type)}
            </div>
            <div class="notification-content">
                <div class="notification-title">${title}</div>
                <div class="notification-message">${message}</div>
            </div>
            <button class="notification-close">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
            </button>
        `;

        // Add close functionality
        const closeBtn = notification.querySelector('.notification-close');
        closeBtn.addEventListener('click', () => {
            this.remove(notification);
        });

        return notification;
    }

    remove(notification) {
        if (this.notifications.has(notification)) {
            notification.classList.add('removing');
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
                this.notifications.delete(notification);
            }, 300);
        }
    }

    getIcon(type) {
        const icons = {
            success: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M9 12l2 2 4-4"></path>
                        <circle cx="12" cy="12" r="10"></circle>
                      </svg>`,
            error: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <circle cx="12" cy="12" r="10"></circle>
                      <line x1="15" y1="9" x2="9" y2="15"></line>
                      <line x1="9" y1="9" x2="15" y2="15"></line>
                    </svg>`,
            warning: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                        <line x1="12" y1="9" x2="12" y2="13"></line>
                        <line x1="12" y1="17" x2="12.01" y2="17"></line>
                      </svg>`,
            info: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                     <circle cx="12" cy="12" r="10"></circle>
                     <path d="M12 16v-4"></path>
                     <path d="M12 8h.01"></path>
                   </svg>`
        };
        return icons[type] || icons.info;
    }
}

// Initialize notification system
const notifications = new NotificationSystem();

// Modern Confirmation Dialog
class ConfirmDialog {
    constructor() {
        this.overlay = document.getElementById('confirmDialog');
        this.titleElement = document.getElementById('confirmTitle');
        this.messageElement = document.getElementById('confirmMessage');
        this.cancelBtn = document.getElementById('confirmCancel');
        this.okBtn = document.getElementById('confirmOk');
        
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Close on cancel
        this.cancelBtn.addEventListener('click', () => {
            this.hide();
            if (this.rejectCallback) this.rejectCallback();
        });

        // Close on overlay click
        this.overlay.addEventListener('click', (e) => {
            if (e.target === this.overlay) {
                this.hide();
                if (this.rejectCallback) this.rejectCallback();
            }
        });
    }

    show(title, message, okText = 'Delete', okClass = 'btn-danger') {
        return new Promise((resolve, reject) => {
            this.titleElement.textContent = title;
            this.messageElement.textContent = message;
            this.okBtn.textContent = okText;
            this.okBtn.className = `btn ${okClass}`;
            
            this.resolveCallback = resolve;
            this.rejectCallback = reject;

            // Add OK button handler
            this.okBtn.onclick = () => {
                this.hide();
                if (this.resolveCallback) this.resolveCallback();
            };

            this.overlay.classList.add('active');
        });
    }

    hide() {
        this.overlay.classList.remove('active');
    }
}

// Initialize confirmation dialog
const confirmDialog = new ConfirmDialog();

// Convenience functions for global use

function showSuccess(title, message, duration = 4000) {
    return notifications.show('success', title, message, duration);
}

function showError(title, message, duration = 6000) {
    return notifications.show('error', title, message, duration);
}

function showWarning(title, message, duration = 5000) {
    return notifications.show('warning', title, message, duration);
}

function showInfo(title, message, duration = 5000) {
    return notifications.show('info', title, message, duration);
}

function showConfirm(title, message, okText = 'Delete', okClass = 'btn-danger') {
    return confirmDialog.show(title, message, okText, okClass);
}