const db = require('../database/init');

// Get all invoices for authenticated user
exports.getInvoices = (req, res) => {
    db.all(
        `SELECT i.*, c.name as client_name, c.email as client_email 
         FROM invoices i 
         LEFT JOIN clients c ON i.client_id = c.id 
         WHERE i.user_id = ? 
         ORDER BY i.created_at DESC`,
        [req.userId],
        (err, invoices) => {
            if (err) {
                return res.status(500).json({ error: 'Failed to fetch invoices' });
            }
            res.json({ invoices });
        }
    );
};

// Get single invoice
exports.getInvoice = (req, res) => {
    const { id } = req.params;
    
    db.get(
        `SELECT i.*, c.name as client_name, c.email as client_email, c.phone as client_phone, c.address as client_address
         FROM invoices i 
         LEFT JOIN clients c ON i.client_id = c.id 
         WHERE i.id = ? AND i.user_id = ?`,
        [id, req.userId],
        (err, invoice) => {
            if (err) {
                return res.status(500).json({ error: 'Failed to fetch invoice' });
            }
            
            if (!invoice) {
                return res.status(404).json({ error: 'Invoice not found' });
            }

            // Get invoice items
            db.all(
                'SELECT * FROM invoice_items WHERE invoice_id = ?',
                [id],
                (err, items) => {
                    if (err) {
                        return res.status(500).json({ error: 'Failed to fetch invoice items' });
                    }
                    
                    invoice.items = items;
                    res.json({ invoice });
                }
            );
        }
    );
};

// Create new invoice
exports.createInvoice = (req, res) => {
    const {
        client_id,
        invoice_number,
        issue_date,
        due_date,
        status,
        notes,
        payment_terms,
        items
    } = req.body;

    // Calculate totals
    const subtotal = items.reduce((sum, item) => sum + (item.quantity * item.rate), 0);
    const tax_rate = req.body.tax_rate || 10;
    const tax_amount = subtotal * (tax_rate / 100);
    const total = subtotal + tax_amount;

    db.run(
        `INSERT INTO invoices (
            user_id, client_id, invoice_number, issue_date, due_date, 
            status, subtotal, tax_rate, tax_amount, total, notes, payment_terms
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            req.userId, client_id, invoice_number, issue_date, due_date,
            status || 'pending', subtotal, tax_rate, tax_amount, total, notes, payment_terms
        ],
        function(err) {
            if (err) {
                return res.status(500).json({ error: 'Failed to create invoice' });
            }

            const invoiceId = this.lastID;

            // Insert invoice items
            const itemPromises = items.map(item => {
                return new Promise((resolve, reject) => {
                    db.run(
                        'INSERT INTO invoice_items (invoice_id, description, quantity, rate, amount) VALUES (?, ?, ?, ?, ?)',
                        [invoiceId, item.description, item.quantity, item.rate, item.quantity * item.rate],
                        (err) => {
                            if (err) reject(err);
                            else resolve();
                        }
                    );
                });
            });

            Promise.all(itemPromises)
                .then(() => {
                    res.status(201).json({
                        message: 'Invoice created successfully',
                        invoiceId
                    });
                })
                .catch(err => {
                    res.status(500).json({ error: 'Failed to create invoice items' });
                });
        }
    );
};

// Update invoice
exports.updateInvoice = (req, res) => {
    const { id } = req.params;
    const { status, notes, payment_terms } = req.body;

    db.run(
        `UPDATE invoices 
         SET status = ?, notes = ?, payment_terms = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ? AND user_id = ?`,
        [status, notes, payment_terms, id, req.userId],
        function(err) {
            if (err) {
                return res.status(500).json({ error: 'Failed to update invoice' });
            }

            if (this.changes === 0) {
                return res.status(404).json({ error: 'Invoice not found' });
            }

            res.json({ message: 'Invoice updated successfully' });
        }
    );
};

// Delete invoice
exports.deleteInvoice = (req, res) => {
    const { id } = req.params;

    db.run(
        'DELETE FROM invoices WHERE id = ? AND user_id = ?',
        [id, req.userId],
        function(err) {
            if (err) {
                return res.status(500).json({ error: 'Failed to delete invoice' });
            }

            if (this.changes === 0) {
                return res.status(404).json({ error: 'Invoice not found' });
            }

            res.json({ message: 'Invoice deleted successfully' });
        }
    );
};

// Get dashboard statistics
exports.getDashboardStats = (req, res) => {
    db.get(
        `SELECT 
            COUNT(*) as total_invoices,
            SUM(CASE WHEN status = 'paid' THEN total ELSE 0 END) as total_revenue,
            SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_count,
            SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END) as paid_count,
            SUM(CASE WHEN status = 'overdue' THEN 1 ELSE 0 END) as overdue_count
         FROM invoices 
         WHERE user_id = ?`,
        [req.userId],
        (err, stats) => {
            if (err) {
                return res.status(500).json({ error: 'Failed to fetch statistics' });
            }
            res.json({ stats });
        }
    );
};