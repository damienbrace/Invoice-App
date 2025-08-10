const fetch = require('node-fetch');
const API_URL = 'http://localhost:5000/api';

async function runSimpleTest() {
    console.log('🧪 Running Simple Manual Tests\n');
    console.log('='.repeat(40));
    
    try {
        // Test 1: Register a user
        console.log('\n1. Testing User Registration...');
        const regResponse = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username: 'testuser123',
                email: 'testuser123@example.com',
                password: 'TestPass123!@#',
                company_name: 'Test Company Inc'
            })
        });
        
        if (regResponse.ok) {
            const regData = await regResponse.json();
            console.log('✅ Registration successful!');
            console.log('   Token received:', regData.token.substring(0, 20) + '...');
            
            const token = regData.token;
            
            // Wait a bit to avoid rate limiting
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            // Test 2: Create a client
            console.log('\n2. Testing Client Creation...');
            const clientResponse = await fetch(`${API_URL}/clients`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    name: 'Acme Corp',
                    email: 'contact@acme.com',
                    phone: '555-0100',
                    address: '123 Business St, City, State 12345'
                })
            });
            
            if (clientResponse.ok) {
                const clientData = await clientResponse.json();
                console.log('✅ Client created successfully!');
                console.log('   Client ID:', clientData.clientId);
                
                const clientId = clientData.clientId;
                
                // Test 3: Create an invoice
                console.log('\n3. Testing Invoice Creation...');
                const invoiceResponse = await fetch(`${API_URL}/invoices`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        client_id: clientId,
                        invoice_number: 'TEST-001',
                        issue_date: '2025-08-10',
                        due_date: '2025-09-10',
                        tax_rate: 10,
                        notes: 'Test invoice',
                        payment_terms: 'Net 30',
                        items: [
                            { description: 'Consulting Service', quantity: 5, rate: 100 },
                            { description: 'Development Work', quantity: 10, rate: 150 }
                        ]
                    })
                });
                
                if (invoiceResponse.ok) {
                    const invoiceData = await invoiceResponse.json();
                    console.log('✅ Invoice created successfully!');
                    console.log('   Invoice ID:', invoiceData.invoiceId);
                    
                    // Test 4: Fetch the invoice to verify calculations
                    console.log('\n4. Testing Invoice Calculations...');
                    const getInvoiceResponse = await fetch(`${API_URL}/invoices/${invoiceData.invoiceId}`, {
                        headers: { 'Authorization': `Bearer ${token}` }
                    });
                    
                    if (getInvoiceResponse.ok) {
                        const invoice = await getInvoiceResponse.json();
                        const inv = invoice.invoice;
                        console.log('✅ Invoice retrieved successfully!');
                        console.log('   Subtotal: $' + inv.subtotal);
                        console.log('   Tax (10%): $' + inv.tax_amount);
                        console.log('   Total: $' + inv.total);
                        
                        // Verify calculations
                        const expectedSubtotal = (5 * 100) + (10 * 150); // 2000
                        const expectedTax = expectedSubtotal * 0.1; // 200
                        const expectedTotal = expectedSubtotal + expectedTax; // 2200
                        
                        if (inv.subtotal === expectedSubtotal && inv.total === expectedTotal) {
                            console.log('✅ Calculations are correct!');
                        } else {
                            console.log('❌ Calculation error detected!');
                        }
                    } else {
                        console.log('❌ Failed to retrieve invoice');
                    }
                    
                    // Test 5: Dashboard stats
                    console.log('\n5. Testing Dashboard Statistics...');
                    const statsResponse = await fetch(`${API_URL}/invoices/stats`, {
                        headers: { 'Authorization': `Bearer ${token}` }
                    });
                    
                    if (statsResponse.ok) {
                        const statsData = await statsResponse.json();
                        console.log('✅ Dashboard stats retrieved!');
                        console.log('   Total invoices:', statsData.stats.total_invoices);
                        console.log('   Pending invoices:', statsData.stats.pending_count);
                    } else {
                        console.log('❌ Failed to get dashboard stats');
                    }
                    
                } else {
                    const error = await invoiceResponse.json();
                    console.log('❌ Invoice creation failed:', error.error);
                }
            } else {
                const error = await clientResponse.json();
                console.log('❌ Client creation failed:', error.error);
            }
        } else {
            const error = await regResponse.json();
            console.log('❌ Registration failed:', error.error || error.message);
        }
        
        // Test 6: Test user isolation
        console.log('\n6. Testing User Data Isolation...');
        console.log('   Creating second user...');
        
        const reg2Response = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username: 'otheruser456',
                email: 'other@example.com',
                password: 'OtherPass456!@#',
                company_name: 'Other Company LLC'
            })
        });
        
        if (reg2Response.ok) {
            const reg2Data = await reg2Response.json();
            const token2 = reg2Data.token;
            
            // Check if user 2 can see user 1's data
            const invoicesResponse = await fetch(`${API_URL}/invoices`, {
                headers: { 'Authorization': `Bearer ${token2}` }
            });
            
            if (invoicesResponse.ok) {
                const invoicesData = await invoicesResponse.json();
                if (invoicesData.invoices.length === 0) {
                    console.log('✅ User isolation working! User 2 sees 0 invoices.');
                } else {
                    console.log('❌ SECURITY ISSUE! User 2 can see User 1 invoices!');
                }
            }
        }
        
        console.log('\n' + '='.repeat(40));
        console.log('✨ Manual testing complete!');
        
    } catch (error) {
        console.error('\n❌ Test error:', error.message);
    }
}

// Check server health first
fetch(`${API_URL}/health`)
    .then(response => {
        if (!response.ok) throw new Error('Server not responding');
        console.log('✅ Server is running\n');
        return runSimpleTest();
    })
    .catch(error => {
        console.error('❌ Server is not running! Start it with: cd server && npm start');
    });