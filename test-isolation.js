const fetch = require('node-fetch');
const API_URL = 'http://localhost:5000/api';

async function testUserIsolation() {
    console.log('Testing user isolation...\n');
    
    // Create User 1
    console.log('1. Creating User 1...');
    const user1Reg = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            username: 'user1test',
            email: 'user1@test.com',
            password: 'Test123!@#',
            company_name: 'Company 1'
        })
    });
    const user1Data = await user1Reg.json();
    const user1Token = user1Data.token;
    console.log('User 1 created:', user1Data.user.email);
    
    // Create User 2
    console.log('\n2. Creating User 2...');
    const user2Reg = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            username: 'user2test',
            email: 'user2@test.com',
            password: 'Test123!@#',
            company_name: 'Company 2'
        })
    });
    const user2Data = await user2Reg.json();
    const user2Token = user2Data.token;
    console.log('User 2 created:', user2Data.user.email);
    
    // User 1 creates a client
    console.log('\n3. User 1 creating a client...');
    const client1 = await fetch(`${API_URL}/clients`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${user1Token}`
        },
        body: JSON.stringify({
            name: 'Client for User 1',
            email: 'client1@test.com'
        })
    });
    const client1Data = await client1.json();
    console.log('Client created:', client1Data);
    
    // User 1 creates an invoice
    console.log('\n4. User 1 creating an invoice...');
    const invoice1 = await fetch(`${API_URL}/invoices`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${user1Token}`
        },
        body: JSON.stringify({
            client_id: client1Data.clientId,
            invoice_number: 'INV-001',
            issue_date: '2025-08-10',
            due_date: '2025-09-10',
            items: [
                { description: 'Service 1', quantity: 1, rate: 100 }
            ]
        })
    });
    const invoice1Data = await invoice1.json();
    console.log('Invoice created by User 1:', invoice1Data);
    
    // User 2 tries to get User 1's invoices
    console.log('\n5. User 2 attempting to get invoices...');
    const user2Invoices = await fetch(`${API_URL}/invoices`, {
        headers: {
            'Authorization': `Bearer ${user2Token}`
        }
    });
    const user2InvoicesData = await user2Invoices.json();
    console.log('Invoices visible to User 2:', user2InvoicesData.invoices.length);
    
    // User 2 tries to get User 1's clients
    console.log('\n6. User 2 attempting to get clients...');
    const user2Clients = await fetch(`${API_URL}/clients`, {
        headers: {
            'Authorization': `Bearer ${user2Token}`
        }
    });
    const user2ClientsData = await user2Clients.json();
    console.log('Clients visible to User 2:', user2ClientsData.clients.length);
    
    // User 1 gets their own invoices
    console.log('\n7. User 1 getting their own invoices...');
    const user1Invoices = await fetch(`${API_URL}/invoices`, {
        headers: {
            'Authorization': `Bearer ${user1Token}`
        }
    });
    const user1InvoicesData = await user1Invoices.json();
    console.log('Invoices visible to User 1:', user1InvoicesData.invoices.length);
    
    console.log('\n--- Test Results ---');
    if (user2InvoicesData.invoices.length === 0 && user2ClientsData.clients.length === 0) {
        console.log('✅ SUCCESS: User isolation is working correctly!');
        console.log('User 2 cannot see User 1\'s data.');
    } else {
        console.log('❌ FAILURE: User isolation is NOT working!');
        console.log(`User 2 can see ${user2InvoicesData.invoices.length} invoices and ${user2ClientsData.clients.length} clients from User 1.`);
    }
}

testUserIsolation().catch(console.error);