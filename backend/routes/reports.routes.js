const express = require('express');
const router = express.Router();
const { authenticate, adminOnly } = require('../middleware/auth.middleware');
const Booking = require('../models/booking.model');
const Room = require('../models/room.model');

/**
 * Admin Reports Routes
 * Generate daily room utilization reports with booking metrics
 */

/**
 * Get Daily Room Utilization Report
 * Admin only - aggregates booking data for specified date
 */
router.get('/daily-utilization', authenticate, adminOnly, async (req, res) => {
    try {
        const { date } = req.query;
        
        // Default to today if no date provided
        const reportDate = date ? new Date(date) : new Date();
        reportDate.setHours(0, 0, 0, 0);
        
        const nextDay = new Date(reportDate);
        nextDay.setDate(nextDay.getDate() + 1);

        // Get all rooms
        const rooms = await Room.find();
        
        // Get all bookings for the specified date
        const bookings = await Booking.find({
            startTime: {
                $gte: reportDate,
                $lt: nextDay
            }
        }).populate('roomId', 'name capacity location')
          .populate('userId', 'name email');

        // Calculate metrics for each room
        const roomMetrics = await Promise.all(rooms.map(async (room) => {
            const roomBookings = bookings.filter(b => 
                b.roomId && b.roomId._id.toString() === room._id.toString()
            );

            // Calculate total booking hours
            const totalBookingMinutes = roomBookings.reduce((sum, booking) => {
                const duration = (new Date(booking.endTime) - new Date(booking.startTime)) / (1000 * 60);
                return sum + duration;
            }, 0);

            // Calculate utilization percentage (assuming 12-hour workday: 9 AM - 9 PM)
            const workdayMinutes = 12 * 60; // 720 minutes
            const utilizationRate = (totalBookingMinutes / workdayMinutes) * 100;

            // Count bookings by status
            const statusCounts = {
                confirmed: 0,
                pending: 0,
                cancelled: 0,
                completed: 0,
                'no-show': 0
            };

            roomBookings.forEach(booking => {
                const status = booking.status.toLowerCase();
                if (statusCounts.hasOwnProperty(status)) {
                    statusCounts[status]++;
                }
            });

            return {
                roomId: room._id,
                roomName: room.name,
                capacity: room.capacity,
                location: room.location,
                totalBookings: roomBookings.length,
                totalHours: (totalBookingMinutes / 60).toFixed(2),
                utilizationRate: utilizationRate.toFixed(2),
                statusBreakdown: statusCounts,
                bookings: roomBookings.map(b => ({
                    id: b._id,
                    userName: b.userId?.name || 'Unknown',
                    userEmail: b.userId?.email || 'N/A',
                    purpose: b.purpose,
                    startTime: b.startTime,
                    endTime: b.endTime,
                    duration: ((new Date(b.endTime) - new Date(b.startTime)) / (1000 * 60 * 60)).toFixed(2) + ' hours',
                    attendees: b.attendees,
                    status: b.status,
                    totalPrice: b.totalPrice
                }))
            };
        }));

        // Calculate overall statistics
        const totalBookings = bookings.length;
        const totalRooms = rooms.length;
        const averageUtilization = (roomMetrics.reduce((sum, r) => sum + parseFloat(r.utilizationRate), 0) / totalRooms).toFixed(2);
        const totalRevenue = bookings.reduce((sum, b) => sum + (b.totalPrice || 0), 0);

        res.status(200).json({
            status: 'success',
            data: {
                reportDate: reportDate.toISOString().split('T')[0],
                summary: {
                    totalRooms,
                    totalBookings,
                    averageUtilization: averageUtilization + '%',
                    totalRevenue: totalRevenue.toFixed(2),
                    mostBookedRoom: roomMetrics.sort((a, b) => b.totalBookings - a.totalBookings)[0]?.roomName || 'N/A',
                    leastBookedRoom: roomMetrics.sort((a, b) => a.totalBookings - b.totalBookings)[0]?.roomName || 'N/A'
                },
                rooms: roomMetrics.sort((a, b) => b.totalBookings - a.totalBookings)
            }
        });
    } catch (err) {
        console.error('Error generating daily utilization report:', err);
        res.status(500).json({
            status: 'fail',
            message: 'Error generating report: ' + err.message
        });
    }
});

/**
 * Get Weekly Room Utilization Report
 * Admin only - aggregates booking data for past 7 days
 */
router.get('/weekly-utilization', authenticate, adminOnly, async (req, res) => {
    try {
        const endDate = new Date();
        endDate.setHours(23, 59, 59, 999);
        
        const startDate = new Date(endDate);
        startDate.setDate(startDate.getDate() - 7);
        startDate.setHours(0, 0, 0, 0);

        const bookings = await Booking.find({
            startTime: {
                $gte: startDate,
                $lte: endDate
            }
        }).populate('roomId', 'name')
          .populate('userId', 'name');

        // Group bookings by date
        const dailyData = {};
        for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
            const dateKey = d.toISOString().split('T')[0];
            dailyData[dateKey] = {
                date: dateKey,
                bookings: 0,
                revenue: 0
            };
        }

        bookings.forEach(booking => {
            const dateKey = new Date(booking.startTime).toISOString().split('T')[0];
            if (dailyData[dateKey]) {
                dailyData[dateKey].bookings++;
                dailyData[dateKey].revenue += booking.totalPrice || 0;
            }
        });

        res.status(200).json({
            status: 'success',
            data: {
                period: {
                    start: startDate.toISOString().split('T')[0],
                    end: endDate.toISOString().split('T')[0]
                },
                totalBookings: bookings.length,
                totalRevenue: bookings.reduce((sum, b) => sum + (b.totalPrice || 0), 0).toFixed(2),
                dailyBreakdown: Object.values(dailyData)
            }
        });
    } catch (err) {
        console.error('Error generating weekly report:', err);
        res.status(500).json({
            status: 'fail',
            message: 'Error generating report: ' + err.message
        });
    }
});

/**
 * Get Monthly Room Utilization Report
 * Admin only - aggregates booking data for current month
 */
router.get('/monthly-utilization', authenticate, adminOnly, async (req, res) => {
    try {
        const now = new Date();
        const startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        const endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

        const bookings = await Booking.find({
            startTime: {
                $gte: startDate,
                $lte: endDate
            }
        }).populate('roomId', 'name capacity')
          .populate('userId', 'name');

        const rooms = await Room.find();

        // Calculate room-wise statistics
        const roomStats = rooms.map(room => {
            const roomBookings = bookings.filter(b => 
                b.roomId && b.roomId._id.toString() === room._id.toString()
            );

            return {
                roomName: room.name,
                capacity: room.capacity,
                totalBookings: roomBookings.length,
                totalRevenue: roomBookings.reduce((sum, b) => sum + (b.totalPrice || 0), 0).toFixed(2)
            };
        });

        res.status(200).json({
            status: 'success',
            data: {
                month: startDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
                summary: {
                    totalBookings: bookings.length,
                    totalRevenue: bookings.reduce((sum, b) => sum + (b.totalPrice || 0), 0).toFixed(2),
                    totalRooms: rooms.length
                },
                roomStatistics: roomStats.sort((a, b) => b.totalBookings - a.totalBookings)
            }
        });
    } catch (err) {
        console.error('Error generating monthly report:', err);
        res.status(500).json({
            status: 'fail',
            message: 'Error generating report: ' + err.message
        });
    }
});

/**
 * Export report as CSV
 * Admin only - generates CSV format for download
 */
router.get('/export/daily-csv', authenticate, adminOnly, async (req, res) => {
    try {
        const { date } = req.query;
        
        const reportDate = date ? new Date(date) : new Date();
        reportDate.setHours(0, 0, 0, 0);
        
        const nextDay = new Date(reportDate);
        nextDay.setDate(nextDay.getDate() + 1);

        const bookings = await Booking.find({
            startTime: {
                $gte: reportDate,
                $lt: nextDay
            }
        }).populate('roomId', 'name capacity location')
          .populate('userId', 'name email');

        // Generate CSV content
        let csv = 'Room Name,Capacity,Location,User Name,User Email,Purpose,Start Time,End Time,Duration (hours),Attendees,Status,Price\n';
        
        bookings.forEach(booking => {
            const duration = ((new Date(booking.endTime) - new Date(booking.startTime)) / (1000 * 60 * 60)).toFixed(2);
            csv += `"${booking.roomId?.name || 'N/A'}",`;
            csv += `${booking.roomId?.capacity || 0},`;
            csv += `"${booking.roomId?.location || 'N/A'}",`;
            csv += `"${booking.userId?.name || 'Unknown'}",`;
            csv += `"${booking.userId?.email || 'N/A'}",`;
            csv += `"${booking.purpose || 'N/A'}",`;
            csv += `"${booking.startTime.toLocaleString()}",`;
            csv += `"${booking.endTime.toLocaleString()}",`;
            csv += `${duration},`;
            csv += `${booking.attendees || 0},`;
            csv += `"${booking.status}",`;
            csv += `${booking.totalPrice || 0}\n`;
        });

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename=room-utilization-${reportDate.toISOString().split('T')[0]}.csv`);
        res.status(200).send(csv);
    } catch (err) {
        console.error('Error exporting CSV:', err);
        res.status(500).json({
            status: 'fail',
            message: 'Error exporting report: ' + err.message
        });
    }
});

/**
 * Get Comprehensive Monthly Statistics
 * Admin only - detailed analytics with trends, peak hours, user engagement
 */
router.get('/monthly-statistics', authenticate, adminOnly, async (req, res) => {
    try {
        const { month, year } = req.query;
        
        if (!month || !year) {
            return res.status(400).json({
                status: 'fail',
                message: 'Month and year are required'
            });
        }

        const startDate = new Date(parseInt(year), parseInt(month) - 1, 1);
        const endDate = new Date(parseInt(year), parseInt(month), 0, 23, 59, 59, 999);
        
        // Previous month for comparison
        const prevStartDate = new Date(parseInt(year), parseInt(month) - 2, 1);
        const prevEndDate = new Date(parseInt(year), parseInt(month) - 1, 0, 23, 59, 59, 999);

        // Get all bookings for current month
        const bookings = await Booking.find({
            startTime: { $gte: startDate, $lte: endDate }
        }).populate('roomId', 'name capacity location pricePerHour')
          .populate('userId', 'name email');

        // Get previous month bookings for comparison
        const prevBookings = await Booking.find({
            startTime: { $gte: prevStartDate, $lte: prevEndDate }
        });

        const rooms = await Room.find();

        // Calculate overview metrics
        const totalBookings = bookings.length;
        const totalRevenue = bookings.reduce((sum, b) => sum + (b.totalPrice || 0), 0);
        const totalHours = bookings.reduce((sum, booking) => {
            const duration = (new Date(booking.endTime) - new Date(booking.startTime)) / (1000 * 60 * 60);
            return sum + duration;
        }, 0);
        const totalAttendees = bookings.reduce((sum, b) => sum + (b.attendees || 0), 0);
        
        const daysInMonth = endDate.getDate();
        const averageDailyBookings = (totalBookings / daysInMonth).toFixed(1);

        const overview = {
            totalBookings,
            totalRevenue: totalRevenue.toFixed(2),
            totalRooms: rooms.length,
            totalHours: totalHours.toFixed(1),
            totalAttendees,
            averageDailyBookings,
            previousMonthBookings: prevBookings.length,
            previousMonthRevenue: prevBookings.reduce((sum, b) => sum + (b.totalPrice || 0), 0).toFixed(2)
        };

        // Status breakdown
        const statusBreakdown = bookings.reduce((acc, booking) => {
            const status = booking.status || 'pending';
            acc[status] = (acc[status] || 0) + 1;
            return acc;
        }, {});

        // Top performing rooms
        const roomStats = rooms.map(room => {
            const roomBookings = bookings.filter(b => 
                b.roomId && b.roomId._id.toString() === room._id.toString()
            );

            const totalBookingMinutes = roomBookings.reduce((sum, booking) => {
                const duration = (new Date(booking.endTime) - new Date(booking.startTime)) / (1000 * 60);
                return sum + duration;
            }, 0);

            const workdayMinutes = 12 * 60; // 12 hours per day
            const totalAvailableMinutes = workdayMinutes * daysInMonth;
            const utilizationRate = totalAvailableMinutes > 0 
                ? ((totalBookingMinutes / totalAvailableMinutes) * 100).toFixed(2)
                : '0.00';

            return {
                roomId: room._id,
                roomName: room.name,
                capacity: room.capacity,
                totalBookings: roomBookings.length,
                totalRevenue: roomBookings.reduce((sum, b) => sum + (b.totalPrice || 0), 0).toFixed(2),
                totalHours: (totalBookingMinutes / 60).toFixed(1),
                utilizationRate: parseFloat(utilizationRate)
            };
        }).sort((a, b) => b.totalBookings - a.totalBookings);

        // Daily trend - bookings per day
        const dailyTrend = [];
        for (let day = 1; day <= daysInMonth; day++) {
            const dayStart = new Date(parseInt(year), parseInt(month) - 1, day, 0, 0, 0);
            const dayEnd = new Date(parseInt(year), parseInt(month) - 1, day, 23, 59, 59);
            
            const dayBookings = bookings.filter(b => {
                const bookingDate = new Date(b.startTime);
                return bookingDate >= dayStart && bookingDate <= dayEnd;
            });

            dailyTrend.push({
                date: day,
                bookings: dayBookings.length,
                revenue: dayBookings.reduce((sum, b) => sum + (b.totalPrice || 0), 0).toFixed(2)
            });
        }

        // Peak hours analysis
        const hourCounts = {};
        bookings.forEach(booking => {
            const hour = new Date(booking.startTime).getHours();
            const hourLabel = `${hour.toString().padStart(2, '0')}:00`;
            hourCounts[hourLabel] = (hourCounts[hourLabel] || 0) + 1;
        });

        const peakHours = Object.entries(hourCounts)
            .map(([hour, bookings]) => ({ hour, bookings }))
            .sort((a, b) => b.bookings - a.bookings);

        // User engagement metrics
        const userBookings = {};
        bookings.forEach(booking => {
            if (booking.userId) {
                const userId = booking.userId._id.toString();
                if (!userBookings[userId]) {
                    userBookings[userId] = {
                        userName: booking.userId.name,
                        bookingCount: 0,
                        totalSpent: 0
                    };
                }
                userBookings[userId].bookingCount++;
                userBookings[userId].totalSpent += (booking.totalPrice || 0);
            }
        });

        const userEngagementArray = Object.values(userBookings);
        const topUsers = userEngagementArray
            .sort((a, b) => b.bookingCount - a.bookingCount)
            .slice(0, 5)
            .map(user => ({
                userName: user.userName,
                bookingCount: user.bookingCount,
                totalSpent: user.totalSpent.toFixed(2)
            }));

        const userEngagement = {
            totalUsers: userEngagementArray.length,
            averageBookingsPerUser: userEngagementArray.length > 0 
                ? (totalBookings / userEngagementArray.length).toFixed(1)
                : '0',
            topUserBookings: userEngagementArray.length > 0
                ? Math.max(...userEngagementArray.map(u => u.bookingCount))
                : 0,
            topUsers
        };

        res.status(200).json({
            status: 'success',
            data: {
                period: {
                    month: parseInt(month),
                    year: parseInt(year),
                    monthName: startDate.toLocaleDateString('en-US', { month: 'long' })
                },
                overview,
                statusBreakdown,
                topRooms: roomStats,
                dailyTrend,
                peakHours,
                userEngagement
            }
        });
    } catch (err) {
        console.error('Error generating monthly statistics:', err);
        res.status(500).json({
            status: 'fail',
            message: 'Error generating statistics: ' + err.message
        });
    }
});

module.exports = router;
