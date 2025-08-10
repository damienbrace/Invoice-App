const fetch = require('node-fetch');
const API_URL = 'http://localhost:5000/api';

// Test utilities
const colors = {
    reset: '\x1b[0m',
    green: '\x1b[32m',
    red: '\x1b[31m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    cyan: '\x1b[36m'
};

let testResults = {
    passed: 0,
    failed: 0,
    tests: []
};

function log(message, type = 'info') {
    const colorMap = {
        success: colors.green,
        error: colors.red,
        warning: colors.yellow,
        info: colors.blue,
        test: colors.cyan
    };
    console.log(`${colorMap[type]}${message}${colors.reset}`);
}

async function test(name, testFunc) {
    process.stdout.write(`${colors.cyan}Testing: ${name}...${colors.reset} `);
    try {
        await testFunc();
        log('✓ PASSED', 'success');
        testResults.passed++;
        testResults.tests.push({ name, status: 'passed' });
    } catch (error) {
        log(`✗ FAILED: ${error.message}`, 'error');
        testResults.failed++;
        testResults.tests.push({ name, status: 'failed', error: error.message });
    }
}

function assert(condition, message) {
    if (!condition) {
        throw new Error(message || 'Assertion failed');
    }
}

// Test data
const testUsers = [
    {
        username: 'john_doe',
        email: 'john@example.com',
        password: 'JohnTest123!@#',
        company_name: 'John\'s Company'
    },
    {
        username: 'jane_smith',
        email: 'jane@example.com',
        password: 'JaneTest123!@#',
        company_name: 'Jane\'s Business'
    }
];

let user1Token, user2Token;
let user1ClientId, user2ClientId;
let user1InvoiceId, user2InvoiceId;

// ====================
// AUTHENTICATION TESTS
// ====================
async function testAuthentication() {
    log('\n========== AUTHENTICATION TESTS ==========', 'test');
    
    // Test user registration
    await test('User 1 Registration', async () => {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(testUsers[0])
        });
        const data = await response.json();
        assert(response.ok, `Registration failed: ${data.error || 'Unknown error'}`);
        assert(data.token, 'No token received');
        assert(data.user, 'No user data received');
        user1Token = data.token;
    });
    
    await test('User 2 Registration', async () => {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(testUsers[1])
        });
        const data = await response.json();
        assert(response.ok, `Registration failed: ${data.error || 'Unknown error'}`);
        assert(data.token, 'No token received');
        user2Token = data.token;
    });
    
    // Test duplicate registration
    await test('Duplicate Email Registration (Should Fail)', async () => {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(testUsers[0])
        });
        assert(!response.ok, 'Duplicate registration should have failed');
    });
    
    // Test login
    await test('User 1 Login', async () => {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: testUsers[0].email,
                password: testUsers[0].password
            })
        });
        const data = await response.json();
        assert(response.ok, `Login failed: ${data.error || 'Unknown error'}`);
        assert(data.token, 'No token received');
        user1Token = data.token; // Update with fresh token
    });
    
    // Test invalid login
    await test('Invalid Password Login (Should Fail)', async () => {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: testUsers[0].email,
                password: 'WrongPassword123!'
            })
        });
        assert(!response.ok, 'Invalid login should have failed');
    });
    
    // Test profile access
    await test('User 1 Profile Access', async () => {
        const response = await fetch(`${API_URL}/auth/profile`, {
            headers: { 'Authorization': `Bearer ${user1Token}` }
        });
        const data = await response.json();
        assert(response.ok, 'Profile access failed');
        assert(data.user.email === testUsers[0].email, 'Wrong user data returned');
    });
    
    // Test unauthorized access
    await test('Unauthorized Profile Access (Should Fail)', async () => {
        const response = await fetch(`${API_URL}/auth/profile`, {
            headers: { 'Authorization': 'Bearer invalid_token' }
        });
        assert(!response.ok, 'Unauthorized access should have failed');
    });
}

// ====================
// CLIENT TESTS
// ====================
async function testClients() {
    log('\n========== CLIENT MANAGEMENT TESTS ==========', 'test');
    
    // Create clients
    await test('User 1 Creates Client', async () => {
        const response = await fetch(`${API_URL}/clients`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${user1Token}`
            },
            body: JSON.stringify({
                name: 'ABC Corporation',
                email: 'abc@example.com',
                phone: '555-1234',
                address: '123 Business St'
            })
        });
        const data = await response.json();
        assert(response.ok, `Client creation failed: ${data.error || 'Unknown error'}`);
        assert(data.clientId, 'No client ID returned');
        user1ClientId = data.clientId;
    });
    
    await test('User 2 Creates Client', async () => {
        const response = await fetch(`${API_URL}/clients`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${user2Token}`
            },
            body: JSON.stringify({
                name: 'XYZ Industries',
                email: 'xyz@example.com',
                phone: '555-5678',
                address: '456 Industry Ave'
            })
        });
        const data = await response.json();
        assert(response.ok, 'Client creation failed');
        user2ClientId = data.clientId;
    });
    
    // Test client isolation
    await test('User 1 Can Only See Own Clients', async () => {
        const response = await fetch(`${API_URL}/clients`, {
            headers: { 'Authorization': `Bearer ${user1Token}` }
        });
        const data = await response.json();
        assert(response.ok, 'Failed to fetch clients');
        assert(data.clients.length === 1, `Expected 1 client, got ${data.clients.length}`);
        assert(data.clients[0].name === 'ABC Corporation', 'Wrong client returned');
    });
    
    await test('User 2 Cannot Access User 1 Client', async () => {
        const response = await fetch(`${API_URL}/clients/${user1ClientId}`, {
            headers: { 'Authorization': `Bearer ${user2Token}` }
        });
        assert(!response.ok, 'User 2 should not be able to access User 1 client');
    });
}

// ====================
// INVOICE TESTS
// ====================
async function testInvoices() {
    log('\n========== INVOICE MANAGEMENT TESTS ==========', 'test');
    
    // Create invoices
    await test('User 1 Creates Invoice', async () => {
        const response = await fetch(`${API_URL}/invoices`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${user1Token}`
            },
            body: JSON.stringify({
                client_id: user1ClientId,
                invoice_number: 'INV-001',
                issue_date: '2025-08-10',
                due_date: '2025-09-10',
                tax_rate: 10,
                notes: 'Test invoice for User 1',
                payment_terms: 'Net 30',
                items: [
                    { description: 'Web Development', quantity: 10, rate: 100 },
                    { description: 'Design Services', quantity: 5, rate: 75 }
                ]
            })
        });
        const data = await response.json();
        assert(response.ok, `Invoice creation failed: ${data.error || 'Unknown error'}`);
        assert(data.invoiceId, 'No invoice ID returned');
        user1InvoiceId = data.invoiceId;
    });
    
    await test('User 2 Creates Invoice', async () => {
        const response = await fetch(`${API_URL}/invoices`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${user2Token}`
            },
            body: JSON.stringify({
                client_id: user2ClientId,
                invoice_number: 'INV-002',
                issue_date: '2025-08-10',
                due_date: '2025-09-10',
                tax_rate: 15,
                notes: 'Test invoice for User 2',
                items: [
                    { description: 'Consulting', quantity: 8, rate: 150 }
                ]
            })
        });
        const data = await response.json();
        assert(response.ok, 'Invoice creation failed');
        user2InvoiceId = data.invoiceId;
    });
    
    // Test invoice calculations
    await test('Invoice Calculations Are Correct', async () => {
        const response = await fetch(`${API_URL}/invoices/${user1InvoiceId}`, {
            headers: { 'Authorization': `Bearer ${user1Token}` }
        });
        const data = await response.json();
        assert(response.ok, 'Failed to fetch invoice');
        
        const invoice = data.invoice;
        const expectedSubtotal = (10 * 100) + (5 * 75); // 1375
        const expectedTax = expectedSubtotal * 0.1; // 137.5
        const expectedTotal = expectedSubtotal + expectedTax; // 1512.5
        
        assert(invoice.subtotal === expectedSubtotal, `Subtotal incorrect: ${invoice.subtotal} vs ${expectedSubtotal}`);
        assert(invoice.tax_amount === expectedTax, `Tax incorrect: ${invoice.tax_amount} vs ${expectedTax}`);
        assert(invoice.total === expectedTotal, `Total incorrect: ${invoice.total} vs ${expectedTotal}`);
    });
    
    // Test invoice isolation
    await test('User 1 Can Only See Own Invoices', async () => {
        const response = await fetch(`${API_URL}/invoices`, {
            headers: { 'Authorization': `Bearer ${user1Token}` }
        });
        const data = await response.json();
        assert(response.ok, 'Failed to fetch invoices');
        assert(data.invoices.length === 1, `Expected 1 invoice, got ${data.invoices.length}`);
        assert(data.invoices[0].invoice_number === 'INV-001', 'Wrong invoice returned');
    });
    
    await test('User 2 Cannot Access User 1 Invoice', async () => {
        const response = await fetch(`${API_URL}/invoices/${user1InvoiceId}`, {
            headers: { 'Authorization': `Bearer ${user2Token}` }
        });
        assert(!response.ok, 'User 2 should not be able to access User 1 invoice');
    });
    
    // Test invoice update
    await test('User 1 Can Update Own Invoice', async () => {
        const response = await fetch(`${API_URL}/invoices/${user1InvoiceId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${user1Token}`
            },
            body: JSON.stringify({
                status: 'paid',
                notes: 'Updated: Payment received'
            })
        });
        assert(response.ok, 'Failed to update invoice');
    });
    
    await test('User 2 Cannot Update User 1 Invoice', async () => {
        const response = await fetch(`${API_URL}/invoices/${user1InvoiceId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${user2Token}`
            },
            body: JSON.stringify({
                status: 'cancelled'
            })
        });
        assert(!response.ok, 'User 2 should not be able to update User 1 invoice');
    });
}

// ====================
// DASHBOARD TESTS
// ====================
async function testDashboard() {
    log('\n========== DASHBOARD STATISTICS TESTS ==========', 'test');
    
    await test('User 1 Dashboard Shows Correct Stats', async () => {
        const response = await fetch(`${API_URL}/invoices/stats`, {
            headers: { 'Authorization': `Bearer ${user1Token}` }
        });
        const data = await response.json();
        assert(response.ok, 'Failed to fetch dashboard stats');
        assert(data.stats.total_invoices === 1, 'Wrong total invoices count');
        assert(data.stats.paid_count === 1, 'Wrong paid invoices count');
        assert(data.stats.total_revenue === 1512.5, 'Wrong total revenue');
    });
    
    await test('User 2 Dashboard Shows Own Stats Only', async () => {
        const response = await fetch(`${API_URL}/invoices/stats`, {
            headers: { 'Authorization': `Bearer ${user2Token}` }
        });
        const data = await response.json();
        assert(response.ok, 'Failed to fetch dashboard stats');
        assert(data.stats.total_invoices === 1, 'Wrong total invoices count');
        assert(data.stats.pending_count === 1, 'Wrong pending invoices count');
    });
}

// ====================
// SECURITY TESTS
// ====================
async function testSecurity() {
    log('\n========== SECURITY TESTS ==========', 'test');
    
    await test('SQL Injection Prevention', async () => {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: "'; DROP TABLE users; --",
                password: 'test'
            })
        });
        // Should fail validation, not execute SQL
        assert(!response.ok, 'SQL injection attempt should fail');
    });
    
    await test('XSS Prevention in Client Name', async () => {
        const response = await fetch(`${API_URL}/clients`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${user1Token}`
            },
            body: JSON.stringify({
                name: '<script>alert("XSS")</script>',
                email: 'xss@test.com'
            })
        });
        if (response.ok) {
            // Verify the script tag is stored as text, not executable
            const getResponse = await fetch(`${API_URL}/clients`, {
                headers: { 'Authorization': `Bearer ${user1Token}` }
            });
            const data = await getResponse.json();
            const xssClient = data.clients.find(c => c.email === 'xss@test.com');
            assert(xssClient.name === '<script>alert("XSS")</script>', 'XSS should be stored as plain text');
        }
    });
    
    await test('Token Expiry Check', async () => {
        const expiredToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwiZXhwIjoxfQ.invalid';
        const response = await fetch(`${API_URL}/auth/profile`, {
            headers: { 'Authorization': `Bearer ${expiredToken}` }
        });
        assert(!response.ok, 'Expired token should be rejected');
    });
}

// ====================
// CLEANUP TESTS
// ====================
async function testCleanup() {
    log('\n========== CLEANUP TESTS ==========', 'test');
    
    await test('User 1 Can Delete Own Invoice', async () => {
        const response = await fetch(`${API_URL}/invoices/${user1InvoiceId}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${user1Token}` }
        });
        assert(response.ok, 'Failed to delete invoice');
    });
    
    await test('User 1 Can Delete Own Client', async () => {
        const response = await fetch(`${API_URL}/clients/${user1ClientId}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${user1Token}` }
        });
        assert(response.ok, 'Failed to delete client');
    });
}

// ====================
// RUN ALL TESTS
// ====================
async function runAllTests() {
    console.log(colors.cyan + '\n' + '='.repeat(50));
    console.log('   INVOICE APP COMPREHENSIVE TEST SUITE');
    console.log('='.repeat(50) + colors.reset);
    
    const startTime = Date.now();
    
    try {
        await testAuthentication();
        await testClients();
        await testInvoices();
        await testDashboard();
        await testSecurity();
        await testCleanup();
    } catch (error) {
        log(`\nFatal error: ${error.message}`, 'error');
    }
    
    const endTime = Date.now();
    const duration = ((endTime - startTime) / 1000).toFixed(2);
    
    // Print summary
    console.log(colors.cyan + '\n' + '='.repeat(50));
    console.log('   TEST RESULTS SUMMARY');
    console.log('='.repeat(50) + colors.reset);
    
    console.log(`\n${colors.green}✓ Passed: ${testResults.passed}${colors.reset}`);
    console.log(`${colors.red}✗ Failed: ${testResults.failed}${colors.reset}`);
    console.log(`${colors.blue}⏱ Duration: ${duration}s${colors.reset}`);
    
    const successRate = (testResults.passed / (testResults.passed + testResults.failed) * 100).toFixed(1);
    console.log(`${colors.yellow}📊 Success Rate: ${successRate}%${colors.reset}`);
    
    if (testResults.failed > 0) {
        console.log(colors.red + '\nFailed Tests:' + colors.reset);
        testResults.tests
            .filter(t => t.status === 'failed')
            .forEach(t => console.log(`  - ${t.name}: ${t.error}`));
    }
    
    if (testResults.failed === 0) {
        log('\n🎉 ALL TESTS PASSED! The application is working correctly.', 'success');
    } else {
        log(`\n⚠️  ${testResults.failed} test(s) failed. Please review and fix the issues.`, 'warning');
    }
}

// Check if server is running before starting tests
fetch(`${API_URL}/health`)
    .then(response => {
        if (!response.ok) throw new Error('Server not responding');
        return response.json();
    })
    .then(() => {
        log('✓ Server is running, starting tests...', 'success');
        runAllTests();
    })
    .catch(error => {
        log('✗ Server is not running! Please start the server first.', 'error');
        log('Run: cd server && npm start', 'info');
        process.exit(1);
    });