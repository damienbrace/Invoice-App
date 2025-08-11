const db = require('../database/init');

// Get all jobs for the authenticated user
const getJobs = async (req, res) => {
    try {
        const userId = req.userId;
        
        db.all(`
            SELECT j.*, c.name as client_name
            FROM jobs j
            LEFT JOIN clients c ON j.client_id = c.id
            WHERE j.user_id = ?
            ORDER BY j.created_at DESC
        `, [userId], (err, rows) => {
            if (err) {
                console.error('Error fetching jobs:', err);
                return res.status(500).json({ error: 'Failed to fetch jobs' });
            }
            
            res.json({ jobs: rows });
        });
    } catch (error) {
        console.error('Error in getJobs:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// Get a single job by ID
const getJob = async (req, res) => {
    try {
        const userId = req.userId;
        const jobId = req.params.id;
        
        db.get(`
            SELECT j.*, c.name as client_name
            FROM jobs j
            LEFT JOIN clients c ON j.client_id = c.id
            WHERE j.id = ? AND j.user_id = ?
        `, [jobId, userId], (err, row) => {
            if (err) {
                console.error('Error fetching job:', err);
                return res.status(500).json({ error: 'Failed to fetch job' });
            }
            
            if (!row) {
                return res.status(404).json({ error: 'Job not found' });
            }
            
            res.json({ job: row });
        });
    } catch (error) {
        console.error('Error in getJob:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// Create a new job
const createJob = async (req, res) => {
    try {
        const userId = req.userId;
        const {
            client_id,
            street_address,
            city,
            state,
            postal_code,
            country,
            reference,
            description,
            start_date
        } = req.body;

        // Validate required fields
        if (!client_id || !street_address) {
            return res.status(400).json({ error: 'Client ID and street address are required' });
        }

        // Verify the client belongs to the user
        db.get('SELECT id FROM clients WHERE id = ? AND user_id = ?', [client_id, userId], (err, client) => {
            if (err) {
                console.error('Error verifying client:', err);
                return res.status(500).json({ error: 'Database error' });
            }
            
            if (!client) {
                return res.status(400).json({ error: 'Invalid client ID' });
            }

            // Insert the new job - using positional parameters in EXACT column order
            const stmt = db.prepare(`
                INSERT INTO jobs (
                    user_id, client_id, street_address, city, state, 
                    postal_code, country, description, start_date, reference
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `);
            
            const insertParams = [
                userId,
                client_id,
                street_address,
                city,
                state,
                postal_code,
                country || 'Australia',
                description,
                start_date,
                reference
            ];
            
            stmt.run(insertParams, function(err) {
                if (err) {
                    console.error('Error creating job:', err);
                    return res.status(500).json({ error: 'Failed to create job' });
                }
                
                // Return the created job with client name
                db.get(`
                    SELECT j.*, c.name as client_name
                    FROM jobs j
                    LEFT JOIN clients c ON j.client_id = c.id
                    WHERE j.id = ?
                `, [this.lastID], (err, row) => {
                    if (err) {
                        console.error('Error fetching created job:', err);
                        return res.status(500).json({ error: 'Job created but failed to fetch' });
                    }
                    
                    res.status(201).json({ job: row });
                });
            });
            
            stmt.finalize();
        });
    } catch (error) {
        console.error('Error in createJob:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// Update a job
const updateJob = async (req, res) => {
    try {
        const userId = req.userId;
        const jobId = req.params.id;
        const {
            client_id,
            street_address,
            city,
            state,
            postal_code,
            country,
            reference,
            description,
            start_date
        } = req.body;

        // Validate required fields
        if (!client_id || !street_address) {
            return res.status(400).json({ error: 'Client ID and street address are required' });
        }

        // Verify the job belongs to the user
        db.get('SELECT id FROM jobs WHERE id = ? AND user_id = ?', [jobId, userId], (err, job) => {
            if (err) {
                console.error('Error verifying job:', err);
                return res.status(500).json({ error: 'Database error' });
            }
            
            if (!job) {
                return res.status(404).json({ error: 'Job not found' });
            }

            // Verify the client belongs to the user
            db.get('SELECT id FROM clients WHERE id = ? AND user_id = ?', [client_id, userId], (err, client) => {
                if (err) {
                    console.error('Error verifying client:', err);
                    return res.status(500).json({ error: 'Database error' });
                }
                
                if (!client) {
                    return res.status(400).json({ error: 'Invalid client ID' });
                }

                // Update the job
                const stmt = db.prepare(`
                    UPDATE jobs SET
                        client_id = ?,
                        street_address = ?,
                        city = ?,
                        state = ?,
                        postal_code = ?,
                        country = ?,
                        description = ?,
                        start_date = ?,
                        reference = ?,
                        updated_at = CURRENT_TIMESTAMP
                    WHERE id = ? AND user_id = ?
                `);
                
                stmt.run([
                    client_id,
                    street_address,
                    city,
                    state,
                    postal_code,
                    country || 'Australia',
                    description,
                    start_date,
                    reference,
                    jobId,
                    userId
                ], function(err) {
                    if (err) {
                        console.error('Error updating job:', err);
                        return res.status(500).json({ error: 'Failed to update job' });
                    }
                    
                    // Return the updated job with client name
                    db.get(`
                        SELECT j.*, c.name as client_name
                        FROM jobs j
                        LEFT JOIN clients c ON j.client_id = c.id
                        WHERE j.id = ?
                    `, [jobId], (err, row) => {
                        if (err) {
                            console.error('Error fetching updated job:', err);
                            return res.status(500).json({ error: 'Job updated but failed to fetch' });
                        }
                        
                        res.json({ job: row });
                    });
                });
                
                stmt.finalize();
            });
        });
    } catch (error) {
        console.error('Error in updateJob:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// Delete a job
const deleteJob = async (req, res) => {
    try {
        const userId = req.userId;
        const jobId = req.params.id;
        
        // Verify the job belongs to the user before deleting
        db.get('SELECT id FROM jobs WHERE id = ? AND user_id = ?', [jobId, userId], (err, job) => {
            if (err) {
                console.error('Error verifying job:', err);
                return res.status(500).json({ error: 'Database error' });
            }
            
            if (!job) {
                return res.status(404).json({ error: 'Job not found' });
            }
            
            // Delete the job
            db.run('DELETE FROM jobs WHERE id = ? AND user_id = ?', [jobId, userId], function(err) {
                if (err) {
                    console.error('Error deleting job:', err);
                    return res.status(500).json({ error: 'Failed to delete job' });
                }
                
                if (this.changes === 0) {
                    return res.status(404).json({ error: 'Job not found' });
                }
                
                res.json({ message: 'Job deleted successfully' });
            });
        });
    } catch (error) {
        console.error('Error in deleteJob:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

module.exports = {
    getJobs,
    getJob,
    createJob,
    updateJob,
    deleteJob
};