const { body } = require('express-validator');

exports.validateRegister = [
    body('username')
        .trim()
        .isLength({ min: 3, max: 30 })
        .withMessage('Username must be between 3 and 30 characters')
        .isAlphanumeric()
        .withMessage('Username must contain only letters and numbers'),
    body('email')
        .trim()
        .isEmail()
        .withMessage('Please provide a valid email')
        .normalizeEmail(),
    body('password')
        .isLength({ min: 8 })
        .withMessage('Password must be at least 8 characters long')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
        .withMessage('Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'),
    body('company_name')
        .optional()
        .trim()
        .isLength({ max: 100 })
        .withMessage('Company name must not exceed 100 characters')
];

exports.validateLogin = [
    body('email')
        .trim()
        .isEmail()
        .withMessage('Please provide a valid email')
        .normalizeEmail(),
    body('password')
        .notEmpty()
        .withMessage('Password is required')
];

exports.validateChangePassword = [
    body('currentPassword')
        .notEmpty()
        .withMessage('Current password is required'),
    body('newPassword')
        .isLength({ min: 8 })
        .withMessage('New password must be at least 8 characters long')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
        .withMessage('Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character')
        .custom((value, { req }) => value !== req.body.currentPassword)
        .withMessage('New password must be different from current password')
];

exports.validateJob = [
    body('client_id')
        .notEmpty()
        .withMessage('Client ID is required')
        .isInt({ min: 1 })
        .withMessage('Client ID must be a positive integer'),
    body('street_address')
        .notEmpty()
        .withMessage('Street address is required')
        .trim()
        .isLength({ min: 1, max: 200 })
        .withMessage('Street address must be between 1 and 200 characters'),
    body('city')
        .optional()
        .trim()
        .isLength({ max: 100 })
        .withMessage('City must not exceed 100 characters'),
    body('state')
        .optional()
        .trim()
        .isLength({ max: 100 })
        .withMessage('State must not exceed 100 characters'),
    body('postal_code')
        .optional()
        .trim()
        .isLength({ max: 20 })
        .withMessage('Postal code must not exceed 20 characters'),
    body('country')
        .optional()
        .trim()
        .isLength({ max: 100 })
        .withMessage('Country must not exceed 100 characters'),
    body('description')
        .optional()
        .trim()
        .isLength({ max: 1000 })
        .withMessage('Description must not exceed 1000 characters'),
    body('start_date')
        .optional()
        .isISO8601()
        .withMessage('Start date must be a valid date')
];