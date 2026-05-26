/**
 * Utility script to update all Pending bookings to Confirmed
 * Run this once to fix existing bookings in the database
 */

const mongoose = require('mongoose');
const Booking = require('../models/booking.model');
require('dotenv').config();

const updatePendingBookings = async () => {
    try {
        // Connect to MongoDB
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/confo-champs', {
            useNewUrlParser: true,
            useUnifiedTopology: true
        });

        console.log('✅ Connected to MongoDB');

        // Find all Pending bookings (both 'Pending' and 'pending')
        const result = await Booking.updateMany(
            { status: { $in: ['Pending', 'pending'] } },
            { 
                $set: { 
                    status: 'Confirmed',
                    approvalDate: new Date()
                } 
            }
        );

        console.log(`✅ Updated ${result.modifiedCount} bookings from Pending to Confirmed`);
        console.log(`📊 Total bookings matched: ${result.matchedCount}`);

        // Verify the update
        const remainingPending = await Booking.countDocuments({ 
            status: { $in: ['Pending', 'pending'] } 
        });
        console.log(`📋 Remaining Pending bookings: ${remainingPending}`);

        // Show summary of current statuses
        const statusSummary = await Booking.aggregate([
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 }
                }
            },
            {
                $sort: { count: -1 }
            }
        ]);

        console.log('\n📊 Current Booking Status Summary:');
        statusSummary.forEach(item => {
            console.log(`   ${item._id}: ${item.count}`);
        });

        await mongoose.connection.close();
        console.log('\n✅ Database connection closed');
        process.exit(0);

    } catch (error) {
        console.error('❌ Error updating bookings:', error);
        await mongoose.connection.close();
        process.exit(1);
    }
};

// Run the script
updatePendingBookings();
