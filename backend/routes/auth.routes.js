const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/user.model');
const { validatePassword } = require('../utils/passwordValidator');
const { authenticate } = require('../middleware/auth.middleware');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key'; // Use environment variable in production
const JWT_EXPIRES_IN = '24h';

/**
 * CRBS-F-001: User registration with role selection
 * CRBS-SR-003: Enforce RBAC for all roles
 * NOTE: In production, role assignment should be controlled by admin only.
 * For now, users can select their role during registration.
 */
router.post('/register', async (req, res) => {
    try {
        const { name, email, password, confirmPassword, role } = req.body;

        // Validate required fields
        if (!name || !email || !password || !confirmPassword) {
            return res.status(400).json({
                status: 'fail',
                message: 'Please provide name, email, password, and confirmation'
            });
        }

        // Validate role selection - Allow both user and admin roles
        if (!role || !['user', 'admin'].includes(role)) {
            return res.status(400).json({
                status: 'fail',
                message: 'Please select a valid role (user or admin)'
            });
        }

        // Validate passwords match
        if (password !== confirmPassword) {
            return res.status(400).json({
                status: 'fail',
                message: 'Passwords do not match'
            });
        }

        // Validate password strength
        const passwordValidation = validatePassword(password);
        if (!passwordValidation.isValid) {
            return res.status(400).json({
                status: 'fail',
                message: 'Password does not meet security requirements',
                errors: passwordValidation.errors
            });
        }

        // Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({
                status: 'fail',
                message: 'Email already exists'
            });
        }

        // Create new user with selected role
        const user = await User.create({
            name,
            email,
            password,
            role: role || 'user' // Use selected role or default to 'user'
        });

        // Create JWT token with role included
        const token = jwt.sign(
            { id: user._id, role: user.role },
            JWT_SECRET,
            { expiresIn: JWT_EXPIRES_IN }
        );

        // Remove password from output
        user.password = undefined;

        res.status(201).json({
            status: 'success',
            message: `User registered successfully as ${user.role}`,
            token,
            data: {
                user
            }
        });
    } catch (err) {
        // Handle MongoDB duplicate key errors
        if (err.code === 11000) {
            const field = Object.keys(err.keyPattern)[0];
            return res.status(400).json({
                status: 'fail',
                message: `${field} already exists`
            });
        }
        
        res.status(400).json({
            status: 'fail',
            message: err.message
        });
    }
});

// Login user
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        // Check if email and password exist
        if (!email || !password) {
            return res.status(400).json({
                status: 'fail',
                message: 'Please provide email and password'
            });
        }

        // Check if user exists && password is correct
        const user = await User.findOne({ email }).select('+password');
        
        if (!user || !(await user.correctPassword(password, user.password))) {
            return res.status(401).json({
                status: 'fail',
                message: 'Incorrect email or password'
            });
        }

        // Check if user account is active
        if (!user.isActive) {
            return res.status(403).json({
                status: 'fail',
                message: 'Account is inactive'
            });
        }

        // Create token with role
        const token = jwt.sign(
            { id: user._id, role: user.role },
            JWT_SECRET,
            { expiresIn: JWT_EXPIRES_IN }
        );

        // Remove password from output
        user.password = undefined;

        res.status(200).json({
            status: 'success',
            token,
            data: {
                user
            }
        });
    } catch (err) {
        res.status(400).json({
            status: 'fail',
            message: err.message
        });
    }
});

/**
 * CRBS-F-002: Get current user profile
 * Requires authentication
 */
router.get('/profile', authenticate, async (req, res) => {
    try {
        res.status(200).json({
            status: 'success',
            data: {
                user: req.user
            }
        });
    } catch (err) {
        res.status(400).json({
            status: 'fail',
            message: err.message
        });
    }
});

module.exports = router;