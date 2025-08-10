const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const db = require('../database/init');

// Generate JWT token
const generateToken = (userId) => {
    return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRE || '7d'
    });
};

// Register new user
exports.register = async (req, res) => {
    try {
        // Check validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { username, email, password, company_name } = req.body;

        // Check if user already exists
        db.get('SELECT id FROM users WHERE email = ? OR username = ?', [email, username], async (err, existingUser) => {
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }
            
            if (existingUser) {
                return res.status(400).json({ error: 'User already exists with this email or username' });
            }

            // Hash password with salt rounds of 12 for security
            const hashedPassword = await bcrypt.hash(password, 12);

            // Insert new user
            db.run(
                `INSERT INTO users (username, email, password, company_name) VALUES (?, ?, ?, ?)`,
                [username, email, hashedPassword, company_name || null],
                function(err) {
                    if (err) {
                        return res.status(500).json({ error: 'Failed to create user' });
                    }

                    const userId = this.lastID;

                    // Create default settings for the user
                    db.run(
                        `INSERT INTO settings (user_id) VALUES (?)`,
                        [userId],
                        (err) => {
                            if (err) {
                                console.error('Error creating default settings:', err);
                            }
                        }
                    );

                    // Generate token
                    const token = generateToken(userId);

                    res.status(201).json({
                        message: 'User created successfully',
                        token,
                        user: {
                            id: userId,
                            username,
                            email,
                            company_name
                        }
                    });
                }
            );
        });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Server error' });
    }
};

// Login user
exports.login = async (req, res) => {
    try {
        // Check validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { email, password } = req.body;

        // Find user by email
        db.get('SELECT * FROM users WHERE email = ?', [email], async (err, user) => {
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }

            if (!user) {
                return res.status(401).json({ error: 'Invalid credentials' });
            }

            // Check password
            const isPasswordValid = await bcrypt.compare(password, user.password);
            if (!isPasswordValid) {
                return res.status(401).json({ error: 'Invalid credentials' });
            }

            // Generate token
            const token = generateToken(user.id);

            res.json({
                message: 'Login successful',
                token,
                user: {
                    id: user.id,
                    username: user.username,
                    email: user.email,
                    company_name: user.company_name,
                    company_email: user.company_email,
                    company_phone: user.company_phone,
                    company_address: user.company_address
                }
            });
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Server error' });
    }
};

// Get current user profile
exports.getProfile = async (req, res) => {
    try {
        db.get(
            'SELECT id, username, email, company_name, company_email, company_phone, company_address, created_at FROM users WHERE id = ?',
            [req.userId],
            (err, user) => {
                if (err) {
                    return res.status(500).json({ error: 'Database error' });
                }

                if (!user) {
                    return res.status(404).json({ error: 'User not found' });
                }

                res.json({ user });
            }
        );
    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({ error: 'Server error' });
    }
};

// Update user profile
exports.updateProfile = async (req, res) => {
    try {
        const { company_name, company_email, company_phone, company_address } = req.body;

        db.run(
            `UPDATE users SET 
                company_name = ?, 
                company_email = ?, 
                company_phone = ?, 
                company_address = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?`,
            [company_name, company_email, company_phone, company_address, req.userId],
            function(err) {
                if (err) {
                    return res.status(500).json({ error: 'Failed to update profile' });
                }

                if (this.changes === 0) {
                    return res.status(404).json({ error: 'User not found' });
                }

                res.json({ message: 'Profile updated successfully' });
            }
        );
    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({ error: 'Server error' });
    }
};

// Change password
exports.changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        // Get current user
        db.get('SELECT password FROM users WHERE id = ?', [req.userId], async (err, user) => {
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }

            if (!user) {
                return res.status(404).json({ error: 'User not found' });
            }

            // Verify current password
            const isPasswordValid = await bcrypt.compare(currentPassword, user.password);
            if (!isPasswordValid) {
                return res.status(401).json({ error: 'Current password is incorrect' });
            }

            // Hash new password
            const hashedPassword = await bcrypt.hash(newPassword, 12);

            // Update password
            db.run(
                'UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
                [hashedPassword, req.userId],
                function(err) {
                    if (err) {
                        return res.status(500).json({ error: 'Failed to update password' });
                    }

                    res.json({ message: 'Password changed successfully' });
                }
            );
        });
    } catch (error) {
        console.error('Change password error:', error);
        res.status(500).json({ error: 'Server error' });
    }
};