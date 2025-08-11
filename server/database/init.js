const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, 'invoice_app.db');

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database:', err);
    } else {
        console.log('Connected to SQLite database');
        initializeTables();
    }
});

function initializeTables() {
    db.serialize(() => {
        // Users table
        db.run(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            company_name TEXT,
            company_email TEXT,
            company_phone TEXT,
            company_address TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `, (err) => {
        if (err) console.error('Error creating users table:', err);
        else console.log('Users table ready');
    });

    // Clients table
    db.run(`
        CREATE TABLE IF NOT EXISTS clients (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            name TEXT NOT NULL,
            email TEXT,
            phone TEXT,
            address TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        )
    `, (err) => {
        if (err) console.error('Error creating clients table:', err);
        else console.log('Clients table ready');
    });

    // Invoices table
    db.run(`
        CREATE TABLE IF NOT EXISTS invoices (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            client_id INTEGER,
            invoice_number TEXT NOT NULL,
            issue_date DATE NOT NULL,
            due_date DATE NOT NULL,
            status TEXT DEFAULT 'pending',
            subtotal REAL DEFAULT 0,
            tax_rate REAL DEFAULT 0,
            tax_amount REAL DEFAULT 0,
            total REAL DEFAULT 0,
            notes TEXT,
            payment_terms TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
            FOREIGN KEY (client_id) REFERENCES clients (id) ON DELETE SET NULL
        )
    `, (err) => {
        if (err) console.error('Error creating invoices table:', err);
        else console.log('Invoices table ready');
    });

    // Invoice items table
    db.run(`
        CREATE TABLE IF NOT EXISTS invoice_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            invoice_id INTEGER NOT NULL,
            description TEXT NOT NULL,
            quantity REAL NOT NULL,
            rate REAL NOT NULL,
            amount REAL NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (invoice_id) REFERENCES invoices (id) ON DELETE CASCADE
        )
    `, (err) => {
        if (err) console.error('Error creating invoice_items table:', err);
        else console.log('Invoice items table ready');
    });

    // Jobs table
    db.run(`
        CREATE TABLE IF NOT EXISTS jobs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            client_id INTEGER NOT NULL,
            street_address TEXT NOT NULL,
            city TEXT,
            state TEXT,
            postal_code TEXT,
            country TEXT DEFAULT 'Australia',
            reference TEXT,
            description TEXT,
            start_date DATE,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
            FOREIGN KEY (client_id) REFERENCES clients (id) ON DELETE CASCADE
        )
    `, (err) => {
        if (err) console.error('Error creating jobs table:', err);
        else console.log('Jobs table ready');
    });

    // Add reference column to existing jobs table if it doesn't exist
    db.run(`ALTER TABLE jobs ADD COLUMN reference TEXT`, (err) => {
        if (err && !err.message.includes('duplicate column name')) {
            console.error('Error adding reference column to jobs table:', err);
        } else {
            console.log('Jobs table reference column ready');
        }
    });

    // Settings table
    db.run(`
        CREATE TABLE IF NOT EXISTS settings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            invoice_prefix TEXT DEFAULT 'INV-',
            tax_rate REAL DEFAULT 10,
            currency TEXT DEFAULT 'USD',
            payment_terms TEXT DEFAULT 'Payment is due within 30 days',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        )
    `, (err) => {
        if (err) console.error('Error creating settings table:', err);
        else console.log('Settings table ready');
    });

    // Create indexes for better performance
    db.run('CREATE INDEX IF NOT EXISTS idx_invoices_user_id ON invoices(user_id)');
    db.run('CREATE INDEX IF NOT EXISTS idx_clients_user_id ON clients(user_id)');
    db.run('CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice_id ON invoice_items(invoice_id)');
    db.run('CREATE INDEX IF NOT EXISTS idx_jobs_user_id ON jobs(user_id)');
    db.run('CREATE INDEX IF NOT EXISTS idx_jobs_client_id ON jobs(client_id)');
    });
}

module.exports = db;