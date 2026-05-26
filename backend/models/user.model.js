const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const validator = require('validator');
const { validatePassword } = require('../utils/passwordValidator');

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Please provide your name'],
        trim: true
    },
    email: {
        type: String,
        required: [true, 'Please provide your email'],
        unique: true,
        lowercase: true,
        validate: [validator.isEmail, 'Please provide a valid email']
    },
    password: {
        type: String,
        required: [true, 'Please provide a password'],
        minlength: 6,
        select: false // Don't send password in responses
    },
    role: {
        type: String,
        enum: {
            values: ['user', 'admin'],
            message: 'Role must be either "user" or "admin"'
        },
        required: [true, 'Please specify a role'],
        default: 'user'
    },
    isActive: {
        type: Boolean,
        default: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

// Drop old employeeId index if it exists to avoid duplicate key errors
userSchema.post('init', async function() {
    try {
        const collection = this.collection;
        const indexes = await collection.getIndexes();
        if (indexes.employeeId_1) {
            await collection.dropIndex('employeeId_1');
        }
    } catch (err) {
        // Index doesn't exist or already dropped
    }
});

// Validate password strength before saving
userSchema.pre('save', async function(next) {
    if (!this.isModified('password')) return next();
    
    // Validate password meets security requirements
    const validation = validatePassword(this.password);
    if (!validation.isValid) {
        const error = new Error('Password validation failed: ' + validation.errors.join('; '));
        return next(error);
    }
    
    // Hash password for storage
    this.password = await bcrypt.hash(this.password, 12);
    next();
});

// Method to check if password is correct
userSchema.methods.correctPassword = async function(candidatePassword, userPassword) {
    return await bcrypt.compare(candidatePassword, userPassword);
};

const User = mongoose.model('User', userSchema);
module.exports = User;