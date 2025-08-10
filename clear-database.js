const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'server', 'database', 'invoice_app.db');

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database:', err);
        process.exit(1);
    } else {
        console.log('Connected to SQLite database');
        clearDatabase();
    }
});

function clearDatabase() {
    console.log('Clearing all data from database...\n');
    
    db.serialize(() => {
        // Delete all data from tables (in correct order due to foreign keys)
        db.run('DELETE FROM invoice_items', function(err) {
            if (err) {
                console.error('Error clearing invoice_items:', err);
            } else {
                console.log(`✓ Cleared invoice_items table (${this.changes} rows deleted)`);
            }
        });
        
        db.run('DELETE FROM invoices', function(err) {
            if (err) {
                console.error('Error clearing invoices:', err);
            } else {
                console.log(`✓ Cleared invoices table (${this.changes} rows deleted)`);
            }
        });
        
        db.run('DELETE FROM clients', function(err) {
            if (err) {
                console.error('Error clearing clients:', err);
            } else {
                console.log(`✓ Cleared clients table (${this.changes} rows deleted)`);
            }
        });
        
        db.run('DELETE FROM settings', function(err) {
            if (err) {
                console.error('Error clearing settings:', err);
            } else {
                console.log(`✓ Cleared settings table (${this.changes} rows deleted)`);
            }
        });
        
        db.run('DELETE FROM users', function(err) {
            if (err) {
                console.error('Error clearing users:', err);
            } else {
                console.log(`✓ Cleared users table (${this.changes} rows deleted)`);
            }
            
            // Reset autoincrement counters
            db.run("DELETE FROM sqlite_sequence", function(err) {
                if (err) {
                    console.error('Error resetting autoincrement:', err);
                } else {
                    console.log('✓ Reset all autoincrement counters');
                }
                
                console.log('\n✅ Database cleared successfully!');
                db.close();
            });
        });
    });
}