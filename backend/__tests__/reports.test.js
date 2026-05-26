const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const User = require('../models/user.model');
const Room = require('../models/room.model');
const Booking = require('../models/booking.model');
const jwt = require('jsonwebtoken');

describe('Reports API Tests', () => {
    let adminToken, userToken, adminUser, normalUser, testRoom, testBooking;

    beforeAll(async () => {
        // Connect to test database
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/confo-champs-test', {
            useNewUrlParser: true,
            useUnifiedTopology: true
        });

        // Clean up database
        await User.deleteMany({});
        await Room.deleteMany({});
        await Booking.deleteMany({});

        // Create admin user
        adminUser = await User.create({
            name: 'Admin User',
            email: 'admin@test.com',
            password: 'Admin@123',
            role: 'admin'
        });

        // Create normal user
        normalUser = await User.create({
            name: 'Normal User',
            email: 'user@test.com',
            password: 'User@123',
            role: 'user'
        });

        // Generate tokens
        adminToken = jwt.sign({ id: adminUser._id, email: adminUser.email, role: adminUser.role }, process.env.JWT_SECRET || 'test-secret', {
            expiresIn: '1h'
        });
        userToken = jwt.sign({ id: normalUser._id, email: normalUser.email, role: normalUser.role }, process.env.JWT_SECRET || 'test-secret', {
            expiresIn: '1h'
        });

        // Create test room
        testRoom = await Room.create({
            name: 'Conference Room A',
            capacity: 10,
            location: 'Building 1',
            pricePerHour: 100,
            createdBy: adminUser._id
        });

        // Create test booking for today
        const today = new Date();
        today.setHours(10, 0, 0, 0);
        const endTime = new Date(today);
        endTime.setHours(12, 0, 0, 0);

        testBooking = await Booking.create({
            userId: normalUser._id,
            roomId: testRoom._id,
            startTime: today,
            endTime: endTime,
            purpose: 'Team Meeting',
            attendees: 5,
            status: 'Confirmed',
            totalPrice: 200
        });
    });

    afterAll(async () => {
        // Clean up and close connection
        await User.deleteMany({});
        await Room.deleteMany({});
        await Booking.deleteMany({});
        await mongoose.connection.close();
    });

    describe('GET /api/reports/daily-utilization', () => {
        test('Should return daily utilization report for admin', async () => {
            const response = await request(app)
                .get('/api/reports/daily-utilization')
                .set('Authorization', `Bearer ${adminToken}`);

            expect(response.status).toBe(200);
            expect(response.body.status).toBe('success');
            expect(response.body.data).toHaveProperty('reportDate');
            expect(response.body.data).toHaveProperty('summary');
            expect(response.body.data).toHaveProperty('rooms');
            expect(response.body.data.summary).toHaveProperty('totalRooms');
            expect(response.body.data.summary).toHaveProperty('totalBookings');
            expect(response.body.data.summary).toHaveProperty('averageUtilization');
        });

        test('Should return report for specific date', async () => {
            const date = new Date().toISOString().split('T')[0];
            const response = await request(app)
                .get(`/api/reports/daily-utilization?date=${date}`)
                .set('Authorization', `Bearer ${adminToken}`);

            expect(response.status).toBe(200);
            // Allow for timezone differences (report date should be within 1 day of requested date)
            const reportDate = response.body.data.reportDate;
            const expectedDate = new Date(date);
            const actualDate = new Date(reportDate);
            const dayDiff = Math.abs((expectedDate - actualDate) / (1000 * 60 * 60 * 24));
            expect(dayDiff).toBeLessThanOrEqual(1);
        });

        test('Should deny access for non-admin users', async () => {
            const response = await request(app)
                .get('/api/reports/daily-utilization')
                .set('Authorization', `Bearer ${userToken}`);

            expect(response.status).toBe(403);
        });

        test('Should deny access without authentication', async () => {
            const response = await request(app)
                .get('/api/reports/daily-utilization');

            expect(response.status).toBe(401);
        });
    });

    describe('GET /api/reports/weekly-utilization', () => {
        test('Should return weekly utilization report for admin', async () => {
            const response = await request(app)
                .get('/api/reports/weekly-utilization')
                .set('Authorization', `Bearer ${adminToken}`);

            expect(response.status).toBe(200);
            expect(response.body.status).toBe('success');
            expect(response.body.data).toHaveProperty('period');
            expect(response.body.data).toHaveProperty('totalBookings');
            expect(response.body.data).toHaveProperty('totalRevenue');
            expect(response.body.data).toHaveProperty('dailyBreakdown');
            expect(Array.isArray(response.body.data.dailyBreakdown)).toBe(true);
        });

        test('Should deny access for non-admin users', async () => {
            const response = await request(app)
                .get('/api/reports/weekly-utilization')
                .set('Authorization', `Bearer ${userToken}`);

            expect(response.status).toBe(403);
        });
    });

    describe('GET /api/reports/monthly-utilization', () => {
        test('Should return monthly utilization report for admin', async () => {
            const response = await request(app)
                .get('/api/reports/monthly-utilization')
                .set('Authorization', `Bearer ${adminToken}`);

            expect(response.status).toBe(200);
            expect(response.body.status).toBe('success');
            expect(response.body.data).toHaveProperty('month');
            expect(response.body.data).toHaveProperty('summary');
            expect(response.body.data).toHaveProperty('roomStatistics');
            expect(Array.isArray(response.body.data.roomStatistics)).toBe(true);
        });

        test('Should deny access for non-admin users', async () => {
            const response = await request(app)
                .get('/api/reports/monthly-utilization')
                .set('Authorization', `Bearer ${userToken}`);

            expect(response.status).toBe(403);
        });
    });

    describe('GET /api/reports/export/daily-csv', () => {
        test('Should export CSV report for admin', async () => {
            const response = await request(app)
                .get('/api/reports/export/daily-csv')
                .set('Authorization', `Bearer ${adminToken}`);

            expect(response.status).toBe(200);
            expect(response.headers['content-type']).toContain('text/csv');
            expect(response.headers['content-disposition']).toContain('attachment');
            expect(response.text).toContain('Room Name');
        });

        test('Should deny CSV export for non-admin users', async () => {
            const response = await request(app)
                .get('/api/reports/export/daily-csv')
                .set('Authorization', `Bearer ${userToken}`);

            expect(response.status).toBe(403);
        });
    });
});
