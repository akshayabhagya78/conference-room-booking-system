/**
 * Utility script to standardize all booking statuses to proper capitalization
 * This ensures consistency across the database
 */

const mongoose = require('mongoose');
const Booking = require('../models/booking.model');
require('dotenv').config();

const standardizeStatuses = async () => {
    try {
        // Connect to MongoDB
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/confo-champs', {
            useNewUrlParser: true,
            useUnifiedTopology: true
        });

        console.log('✅ Connected to MongoDB');

        // Standardize to capitalized format
        const updates = [
            { from: 'pending', to: 'Confirmed' },
            { from: 'confirmed', to: 'Confirmed' },
            { from: 'cancelled', to: 'Cancelled' },
            { from: 'completed', to: 'Completed' },
            { from: 'no-show', to: 'No-show' }
        ];

        let totalUpdated = 0;

        for (const update of updates) {
            const result = await Booking.updateMany(
                { status: update.from },
                { $set: { status: update.to } }
            );
            
            if (result.modifiedCount > 0) {
                console.log(`✅ Updated ${result.modifiedCount} bookings: "${update.from}" → "${update.to}"`);
                totalUpdated += result.modifiedCount;
            }
        }

        console.log(`\n📊 Total bookings standardized: ${totalUpdated}`);

        // Show final summary
        const statusSummary = await Booking.aggregate([
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 }
                }
            },
            {
                $sort: { _id: 1 }
            }
        ]);

        console.log('\n📊 Final Booking Status Summary (Standardized):');
        statusSummary.forEach(item => {
            console.log(`   ${item._id}: ${item.count}`);
        });

        await mongoose.connection.close();
        console.log('\n✅ Database connection closed');
        console.log('✨ All booking statuses are now standardized!');
        process.exit(0);

    } catch (error) {
        console.error('❌ Error standardizing statuses:', error);
        await mongoose.connection.close();
        process.exit(1);
    }
};

// Run the script
standardizeStatuses();
