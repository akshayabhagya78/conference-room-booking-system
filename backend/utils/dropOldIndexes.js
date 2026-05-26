const mongoose = require('mongoose');

/**
 * Drop old indexes from MongoDB that are no longer needed
 * This helps fix E11000 duplicate key errors from old schema versions
 */
async function dropOldIndexes() {
    try {
        const User = require('../models/user.model');
        const collection = User.collection;
        
        // Get current indexes
        const indexes = await collection.getIndexes();
        
        // Drop employeeId index if it exists
        if (indexes.employeeId_1) {
            console.log('Dropping old employeeId index...');
            await collection.dropIndex('employeeId_1');
            console.log('✓ employeeId index dropped successfully');
        }
        
        // Add any other old indexes to drop here
        
    } catch (err) {
        console.error('Error dropping indexes:', err.message);
    }
}

module.exports = dropOldIndexes;
