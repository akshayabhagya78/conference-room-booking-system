const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const app = require('../server');
const User = require('../models/user.model');
const Room = require('../models/room.model');
const Booking = require('../models/booking.model');

describe('Monthly Statistics API Tests', () => {
    let adminToken, userToken, testRoom, testAdmin, testUser;

    beforeAll(async () => {
        // Connect to test database
        if (mongoose.connection.readyState === 0) {
            await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/conference-test', {
                useNewUrlParser: true,
                useUnifiedTopology: true
            });
        }

        // Clean up existing test data
        await User.deleteMany({ email: /statistics-test/ });
        await Room.deleteMany({ name: /Statistics Test Room/ });
        await Booking.deleteMany({});

        // Create test admin user
        testAdmin = await User.create({
            name: 'Statistics Admin',
            email: 'statistics-admin@test.com',
            password: '$2a$10$abcdefghijklmnopqrstuv',
            role: 'admin'
        });

        // Create test regular user
        testUser = await User.create({
            name: 'Statistics User',
            email: 'statistics-user@test.com',
            password: '$2a$10$abcdefghijklmnopqrstuv',
            role: 'user'
        });

        // Generate tokens
        adminToken = jwt.sign(
            { id: testAdmin._id, email: testAdmin.email, role: testAdmin.role },
            process.env.JWT_SECRET || 'test-secret',
            { expiresIn: '1h' }
        );

        userToken = jwt.sign(
            { id: testUser._id, email: testUser.email, role: testUser.role },
            process.env.JWT_SECRET || 'test-secret',
            { expiresIn: '1h' }
        );

        // Create test room
        testRoom = await Room.create({
            name: 'Statistics Test Room A',
            capacity: 20,
            location: 'Building 1, Floor 2',
            pricePerHour: 1000,
            amenities: ['Projector', 'Whiteboard', 'WiFi'],
            createdBy: testAdmin._id
        });

        // Create test bookings for current month
        const now = new Date();
        const currentYear = now.getFullYear();
        const currentMonth = now.getMonth();

        // Create 10 bookings across different days
        const bookingPromises = [];
        for (let day = 1; day <= 10; day++) {
            const startTime = new Date(currentYear, currentMonth, day, 10, 0, 0);
            const endTime = new Date(currentYear, currentMonth, day, 12, 0, 0);
            
            bookingPromises.push(
                Booking.create({
                    userId: testUser._id,
                    roomId: testRoom._id,
                    startTime,
                    endTime,
                    purpose: `Meeting ${day}`,
                    attendees: 5 + day,
                    status: day % 3 === 0 ? 'Confirmed' : (day % 3 === 1 ? 'Confirmed' : 'Completed'),
                    totalPrice: 2000
                })
            );
        }

        await Promise.all(bookingPromises);
    });

    afterAll(async () => {
        // Clean up test data
        await User.deleteMany({ email: /statistics-test/ });
        await Room.deleteMany({ name: /Statistics Test Room/ });
        await Booking.deleteMany({ roomId: testRoom?._id });

        // Close database connection
        await mongoose.connection.close();
    });

    describe('GET /api/reports/monthly-statistics', () => {
        test('Should return monthly statistics for admin with valid month/year', async () => {
            const now = new Date();
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const year = String(now.getFullYear());

            const response = await request(app)
                .get('/api/reports/monthly-statistics')
                .query({ month, year })
                .set('Authorization', `Bearer ${adminToken}`);

            expect(response.status).toBe(200);
            expect(response.body.status).toBe('success');
            expect(response.body.data).toHaveProperty('overview');
            expect(response.body.data).toHaveProperty('statusBreakdown');
            expect(response.body.data).toHaveProperty('topRooms');
            expect(response.body.data).toHaveProperty('dailyTrend');
            expect(response.body.data).toHaveProperty('peakHours');
            expect(response.body.data).toHaveProperty('userEngagement');
        });

        test('Should include correct overview metrics', async () => {
            const now = new Date();
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const year = String(now.getFullYear());

            const response = await request(app)
                .get('/api/reports/monthly-statistics')
                .query({ month, year })
                .set('Authorization', `Bearer ${adminToken}`);

            expect(response.status).toBe(200);
            const { overview } = response.body.data;
            
            expect(overview).toHaveProperty('totalBookings');
            expect(overview).toHaveProperty('totalRevenue');
            expect(overview).toHaveProperty('totalRooms');
            expect(overview).toHaveProperty('totalHours');
            expect(overview).toHaveProperty('totalAttendees');
            expect(overview).toHaveProperty('averageDailyBookings');
            expect(parseInt(overview.totalBookings)).toBeGreaterThanOrEqual(10);
        });

        test('Should return status breakdown with booking counts', async () => {
            const now = new Date();
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const year = String(now.getFullYear());

            const response = await request(app)
                .get('/api/reports/monthly-statistics')
                .query({ month, year })
                .set('Authorization', `Bearer ${adminToken}`);

            expect(response.status).toBe(200);
            const { statusBreakdown } = response.body.data;
            
            expect(statusBreakdown).toBeDefined();
            expect(typeof statusBreakdown).toBe('object');
            
            // Check if status counts exist
            const totalStatuses = Object.values(statusBreakdown).reduce((sum, count) => sum + count, 0);
            expect(totalStatuses).toBeGreaterThan(0);
        });

        test('Should return top rooms with utilization metrics', async () => {
            const now = new Date();
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const year = String(now.getFullYear());

            const response = await request(app)
                .get('/api/reports/monthly-statistics')
                .query({ month, year })
                .set('Authorization', `Bearer ${adminToken}`);

            expect(response.status).toBe(200);
            const { topRooms } = response.body.data;
            
            expect(Array.isArray(topRooms)).toBe(true);
            expect(topRooms.length).toBeGreaterThan(0);
            
            const firstRoom = topRooms[0];
            expect(firstRoom).toHaveProperty('roomName');
            expect(firstRoom).toHaveProperty('capacity');
            expect(firstRoom).toHaveProperty('totalBookings');
            expect(firstRoom).toHaveProperty('totalRevenue');
            expect(firstRoom).toHaveProperty('totalHours');
            expect(firstRoom).toHaveProperty('utilizationRate');
        });

        test('Should return daily trend data', async () => {
            const now = new Date();
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const year = String(now.getFullYear());

            const response = await request(app)
                .get('/api/reports/monthly-statistics')
                .query({ month, year })
                .set('Authorization', `Bearer ${adminToken}`);

            expect(response.status).toBe(200);
            const { dailyTrend } = response.body.data;
            
            expect(Array.isArray(dailyTrend)).toBe(true);
            expect(dailyTrend.length).toBeGreaterThan(0);
            
            const firstDay = dailyTrend[0];
            expect(firstDay).toHaveProperty('date');
            expect(firstDay).toHaveProperty('bookings');
            expect(firstDay).toHaveProperty('revenue');
        });

        test('Should return peak hours analysis', async () => {
            const now = new Date();
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const year = String(now.getFullYear());

            const response = await request(app)
                .get('/api/reports/monthly-statistics')
                .query({ month, year })
                .set('Authorization', `Bearer ${adminToken}`);

            expect(response.status).toBe(200);
            const { peakHours } = response.body.data;
            
            expect(Array.isArray(peakHours)).toBe(true);
            
            if (peakHours.length > 0) {
                const firstHour = peakHours[0];
                expect(firstHour).toHaveProperty('hour');
                expect(firstHour).toHaveProperty('bookings');
            }
        });

        test('Should return user engagement metrics', async () => {
            const now = new Date();
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const year = String(now.getFullYear());

            const response = await request(app)
                .get('/api/reports/monthly-statistics')
                .query({ month, year })
                .set('Authorization', `Bearer ${adminToken}`);

            expect(response.status).toBe(200);
            const { userEngagement } = response.body.data;
            
            expect(userEngagement).toHaveProperty('totalUsers');
            expect(userEngagement).toHaveProperty('averageBookingsPerUser');
            expect(userEngagement).toHaveProperty('topUserBookings');
            expect(userEngagement).toHaveProperty('topUsers');
            expect(Array.isArray(userEngagement.topUsers)).toBe(true);
        });

        test('Should return 400 when month is missing', async () => {
            const response = await request(app)
                .get('/api/reports/monthly-statistics')
                .query({ year: '2025' })
                .set('Authorization', `Bearer ${adminToken}`);

            expect(response.status).toBe(400);
            expect(response.body.status).toBe('fail');
            expect(response.body.message).toContain('Month and year are required');
        });

        test('Should return 400 when year is missing', async () => {
            const response = await request(app)
                .get('/api/reports/monthly-statistics')
                .query({ month: '11' })
                .set('Authorization', `Bearer ${adminToken}`);

            expect(response.status).toBe(400);
            expect(response.body.status).toBe('fail');
        });

        test('Should deny access for non-admin users', async () => {
            const now = new Date();
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const year = String(now.getFullYear());

            const response = await request(app)
                .get('/api/reports/monthly-statistics')
                .query({ month, year })
                .set('Authorization', `Bearer ${userToken}`);

            expect(response.status).toBe(403);
        });

        test('Should deny access without authentication', async () => {
            const now = new Date();
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const year = String(now.getFullYear());

            const response = await request(app)
                .get('/api/reports/monthly-statistics')
                .query({ month, year });

            expect(response.status).toBe(401);
        });

        test('Should handle past months correctly', async () => {
            const now = new Date();
            const lastMonth = now.getMonth() === 0 ? 12 : now.getMonth();
            const year = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();

            const response = await request(app)
                .get('/api/reports/monthly-statistics')
                .query({ 
                    month: String(lastMonth).padStart(2, '0'),
                    year: String(year)
                })
                .set('Authorization', `Bearer ${adminToken}`);

            expect(response.status).toBe(200);
            expect(response.body.status).toBe('success');
        });
    });
});
