const db = require('../database/init');

// Get all clients for authenticated user
exports.getClients = (req, res) => {
    db.all(
        'SELECT * FROM clients WHERE user_id = ? ORDER BY name ASC',
        [req.userId],
        (err, clients) => {
            if (err) {
                return res.status(500).json({ error: 'Failed to fetch clients' });
            }
            res.json({ clients });
        }
    );
};

// Get single client
exports.getClient = (req, res) => {
    const { id } = req.params;
    
    db.get(
        'SELECT * FROM clients WHERE id = ? AND user_id = ?',
        [id, req.userId],
        (err, client) => {
            if (err) {
                return res.status(500).json({ error: 'Failed to fetch client' });
            }
            
            if (!client) {
                return res.status(404).json({ error: 'Client not found' });
            }
            
            res.json({ client });
        }
    );
};

// Create new client
exports.createClient = (req, res) => {
    const { name, email, phone, address } = req.body;

    if (!name) {
        return res.status(400).json({ error: 'Client name is required' });
    }

    db.run(
        'INSERT INTO clients (user_id, name, email, phone, address) VALUES (?, ?, ?, ?, ?)',
        [req.userId, name, email, phone, address],
        function(err) {
            if (err) {
                return res.status(500).json({ error: 'Failed to create client' });
            }

            res.status(201).json({
                message: 'Client created successfully',
                clientId: this.lastID
            });
        }
    );
};

// Update client
exports.updateClient = (req, res) => {
    const { id } = req.params;
    const { name, email, phone, address } = req.body;

    if (!name) {
        return res.status(400).json({ error: 'Client name is required' });
    }

    db.run(
        `UPDATE clients 
         SET name = ?, email = ?, phone = ?, address = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ? AND user_id = ?`,
        [name, email, phone, address, id, req.userId],
        function(err) {
            if (err) {
                return res.status(500).json({ error: 'Failed to update client' });
            }

            if (this.changes === 0) {
                return res.status(404).json({ error: 'Client not found' });
            }

            res.json({ message: 'Client updated successfully' });
        }
    );
};

// Delete client
exports.deleteClient = (req, res) => {
    const { id } = req.params;

    db.run(
        'DELETE FROM clients WHERE id = ? AND user_id = ?',
        [id, req.userId],
        function(err) {
            if (err) {
                return res.status(500).json({ error: 'Failed to delete client' });
            }

            if (this.changes === 0) {
                return res.status(404).json({ error: 'Client not found' });
            }

            res.json({ message: 'Client deleted successfully' });
        }
    );
};