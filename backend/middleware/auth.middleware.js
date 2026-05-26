const jwt = require('jsonwebtoken');
const User = require('../models/user.model');

/**
 * Middleware to verify JWT token and attach user to request
 * CRBS-SR-003: Enforce RBAC for all roles
 */
const authenticate = async (req, res, next) => {
    try {
        // Get token from Authorization header
        const token = req.headers.authorization?.split(' ')[1];

        if (!token) {
            return res.status(401).json({
                status: 'fail',
                message: 'No token provided. Please log in.'
            });
        }

    // Verify token using current environment secret (allow tests to set it at runtime)
    const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
    const decoded = jwt.verify(token, JWT_SECRET);
        
        // Fetch user from database
        const user = await User.findById(decoded.id);
        
        if (!user || !user.isActive) {
            return res.status(401).json({
                status: 'fail',
                message: 'User not found or account is inactive'
            });
        }

        // Attach user to request object
        req.user = user;
        next();
    } catch (err) {
        return res.status(401).json({
            status: 'fail',
            message: 'Invalid or expired token'
        });
    }
};

/**
 * Middleware to check if user has specific role(s)
 * Usage: authorize('admin') or authorize('admin', 'manager')
 * CRBS-SR-003: Enforce RBAC for all roles
 */
const authorize = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                status: 'fail',
                message: 'Authentication required'
            });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                status: 'fail',
                message: `Access denied. Required role(s): ${allowedRoles.join(', ')}. Your role: ${req.user.role}`
            });
        }

        next();
    };
};

/**
 * Middleware for admin-only access
 * CRBS-SR-003: Enforce RBAC for all roles
 */
const adminOnly = authorize('admin');

/**
 * Middleware for user access (both admin and user)
 * CRBS-SR-003: Enforce RBAC for all roles
 */
const userAccess = authorize('user', 'admin');

module.exports = {
    authenticate,
    authorize,
    adminOnly,
    userAccess
};
