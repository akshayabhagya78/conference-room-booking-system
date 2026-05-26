const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const User = require('../models/user.model');
const Room = require('../models/room.model');
const Booking = require('../models/booking.model');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

describe('Booking Request Feature - CRBS-F-012 User/Room Connection', () => {
  let adminToken;
  let userToken;
  let adminUserId;
  let userId;
  let roomId;
  let bookingId;

  const JWT_SECRET = 'test-secret-key';

  beforeAll(async () => {
    // Connect to test database
    await mongoose.connect('mongodb://localhost:27017/confo-champs-test', {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });

    // Clear existing data
    await User.deleteMany({});
    await Room.deleteMany({});
    await Booking.deleteMany({});

    // Create admin user
    const hashedAdminPassword = await bcrypt.hash('adminpassword', 12);
    const adminUser = await User.create({
      name: 'Admin User',
      email: 'admin@test.com',
      password: hashedAdminPassword,
      role: 'admin',
      isActive: true
    });
    adminUserId = adminUser._id;

    // Create regular user
    const hashedUserPassword = await bcrypt.hash('userpassword', 12);
    const regularUser = await User.create({
      name: 'Test User',
      email: 'user@test.com',
      password: hashedUserPassword,
      role: 'user',
      isActive: true
    });
    userId = regularUser._id;

    // Generate tokens
    adminToken = jwt.sign({ id: adminUserId, role: 'admin', email: 'admin@test.com' }, JWT_SECRET);
    userToken = jwt.sign({ id: userId, role: 'user', email: 'user@test.com' }, JWT_SECRET);

    // Create test room
    const room = await Room.create({
      name: 'Conference Room A',
      capacity: 20,
      location: 'Building A, Floor 1',
      pricePerHour: 500,
      amenities: ['Whiteboard', 'Projector'],
      description: 'Well-equipped conference room',
      isAvailable: true,
      createdBy: adminUserId
    });
    roomId = room._id;
  });

  afterAll(async () => {
    await User.deleteMany({});
    await Room.deleteMany({});
    await Booking.deleteMany({});
    await mongoose.connection.close();
  });

  describe('POST /api/bookings/create - Create Booking Request', () => {
    it('should create a new booking request successfully with user/room connection', async () => {
      const bookingData = {
        roomId: roomId.toString(),
        title: 'Team Meeting',
        description: 'Weekly sync-up',
        startTime: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        endTime: new Date(Date.now() + 25 * 60 * 60 * 1000).toISOString(),
        purpose: 'Meeting',
        attendees: 5,
        notes: 'Important discussion'
      };

      const response = await request(app)
        .post('/api/bookings/create')
        .set('Authorization', `Bearer ${userToken}`)
        .send(bookingData);

      expect(response.statusCode).toBe(201);
      expect(response.body.status).toBe('success');
      expect(response.body.data.booking).toBeDefined();
      expect(response.body.data.booking.userId._id).toBe(userId.toString());
      expect(response.body.data.booking.roomId._id).toBe(roomId.toString());
      expect(response.body.data.booking.status).toBe('Confirmed');
      expect(response.body.data.booking.requestedBy._id).toBe(userId.toString());
      expect(response.body.data.booking.title).toBe('Team Meeting');
      expect(response.body.data.booking.attendees).toBe(5);
      expect(response.body.data.estimatedCost).toBeDefined();

      bookingId = response.body.data.booking._id;
    });

    it('should validate required fields', async () => {
      const incompleteData = {
        roomId: roomId.toString(),
        title: 'Meeting without time'
        // missing startTime and endTime
      };

      const response = await request(app)
        .post('/api/bookings/create')
        .set('Authorization', `Bearer ${userToken}`)
        .send(incompleteData);

      expect(response.statusCode).toBe(400);
      expect(response.body.status).toBe('fail');
      expect(response.body.message).toMatch(/startTime|Validation error/);
    });

    it('should reject booking with invalid date format', async () => {
      const invalidDateData = {
        roomId: roomId.toString(),
        title: 'Invalid Date Meeting',
        startTime: 'invalid-date',
        endTime: new Date(Date.now() + 25 * 60 * 60 * 1000).toISOString()
      };

      const response = await request(app)
        .post('/api/bookings/create')
        .set('Authorization', `Bearer ${userToken}`)
        .send(invalidDateData);

      expect(response.statusCode).toBe(400);
      expect(response.body.status).toBe('fail');
    });

    it('should reject booking when endTime is before startTime', async () => {
      const invalidTimeData = {
        roomId: roomId.toString(),
        title: 'Invalid Time Meeting',
        startTime: new Date(Date.now() + 25 * 60 * 60 * 1000).toISOString(),
        endTime: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
      };

      const response = await request(app)
        .post('/api/bookings/create')
        .set('Authorization', `Bearer ${userToken}`)
        .send(invalidTimeData);

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toContain('End time must be after start time');
    });

    it('should reject booking when room does not exist', async () => {
      const fakeRoomId = new mongoose.Types.ObjectId();
      const bookingData = {
        roomId: fakeRoomId.toString(),
        title: 'Meeting in non-existent room',
        startTime: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        endTime: new Date(Date.now() + 25 * 60 * 60 * 1000).toISOString()
      };

      const response = await request(app)
        .post('/api/bookings/create')
        .set('Authorization', `Bearer ${userToken}`)
        .send(bookingData);

      expect(response.statusCode).toBe(404);
      expect(response.body.message).toContain('Room not found');
    });

    it('should reject booking when attendees exceed room capacity', async () => {
      const overCapacityData = {
        roomId: roomId.toString(),
        title: 'Too Many People',
        startTime: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
        endTime: new Date(Date.now() + 49 * 60 * 60 * 1000).toISOString(),
        attendees: 50 // Room capacity is 20
      };

      const response = await request(app)
        .post('/api/bookings/create')
        .set('Authorization', `Bearer ${userToken}`)
        .send(overCapacityData);

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toContain('capacity');
    });

    it('should prevent double-booking (conflict detection)', async () => {
      const conflictData = {
        roomId: roomId.toString(),
        title: 'Conflicting Meeting',
        startTime: new Date(Date.now() + 24.5 * 60 * 60 * 1000).toISOString(),
        endTime: new Date(Date.now() + 25.5 * 60 * 60 * 1000).toISOString()
      };

      const response = await request(app)
        .post('/api/bookings/create')
        .set('Authorization', `Bearer ${userToken}`)
        .send(conflictData);

      expect(response.statusCode).toBe(409);
      expect(response.body.status).toBe('fail');
      expect(response.body.message).toContain('not available');
      expect(response.body.data.conflicts).toBeDefined();
    });

    it('should fail without authentication', async () => {
      const bookingData = {
        roomId: roomId.toString(),
        title: 'Unauthorized Booking',
        startTime: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(),
        endTime: new Date(Date.now() + 73 * 60 * 60 * 1000).toISOString()
      };

      const response = await request(app)
        .post('/api/bookings/create')
        .send(bookingData);

      expect(response.statusCode).toBe(401);
    });
  });

  describe('POST /api/bookings/search-availability - Search Available Rooms', () => {
    it('should return available rooms for given time slot', async () => {
      const searchData = {
        startTime: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(),
        endTime: new Date(Date.now() + 73 * 60 * 60 * 1000).toISOString(),
        capacity: 5
      };

      const response = await request(app)
        .post('/api/bookings/search-availability')
        .set('Authorization', `Bearer ${userToken}`)
        .send(searchData);

      expect(response.statusCode).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data.availableRooms).toBeDefined();
      expect(Array.isArray(response.body.data.availableRooms)).toBe(true);
      expect(response.body.data.timeSlot).toBeDefined();
    });

    it('should filter rooms by amenities', async () => {
      const searchData = {
        startTime: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(),
        endTime: new Date(Date.now() + 73 * 60 * 60 * 1000).toISOString(),
        amenities: ['Projector']
      };

      const response = await request(app)
        .post('/api/bookings/search-availability')
        .set('Authorization', `Bearer ${userToken}`)
        .send(searchData);

      expect(response.statusCode).toBe(200);
      expect(response.body.status).toBe('success');
    });

    it('should validate time slot parameters', async () => {
      const invalidSearch = {
        startTime: new Date(Date.now() + 73 * 60 * 60 * 1000).toISOString(),
        endTime: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString()
      };

      const response = await request(app)
        .post('/api/bookings/search-availability')
        .set('Authorization', `Bearer ${userToken}`)
        .send(invalidSearch);

      expect(response.statusCode).toBe(400);
    });
  });

  describe('GET /api/bookings/my-bookings - View Personal Booking History', () => {
    it('should retrieve user booking history', async () => {
      const response = await request(app)
        .get('/api/bookings/my-bookings')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data.bookings).toBeDefined();
      expect(Array.isArray(response.body.data.bookings)).toBe(true);
    });

    it('should fail without authentication', async () => {
      const response = await request(app)
        .get('/api/bookings/my-bookings');

      expect(response.statusCode).toBe(401);
    });
  });

  describe('GET /api/bookings/:bookingId - Get Booking Details', () => {
    it('should fail to retrieve non-existent booking', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const response = await request(app)
        .get(`/api/bookings/${fakeId}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.statusCode).toBe(404);
    });

    it('should prevent unauthorized access to other users bookings', async () => {
      // Create another user
      const hashedPassword = await bcrypt.hash('password123', 12);
      const otherUser = await User.create({
        name: 'Other User',
        email: 'other@test.com',
        password: hashedPassword,
        role: 'user',
        isActive: true
      });

      const otherUserToken = jwt.sign({ id: otherUser._id, role: 'user', email: 'other@test.com' }, JWT_SECRET);

      // Create a booking for the first user
      const room2 = await Room.create({
        name: 'Test Room for Unauthorized',
        capacity: 10,
        location: 'Building C',
        pricePerHour: 300,
        isAvailable: true,
        createdBy: adminUserId
      });

      const testBooking = await Booking.create({
        userId: userId,
        roomId: room2._id,
        title: 'Unauthorized Test Meeting',
        startTime: new Date(Date.now() + 192 * 60 * 60 * 1000),
        endTime: new Date(Date.now() + 193 * 60 * 60 * 1000),
        requestedBy: userId,
        status: 'Confirmed'
      });

      const response = await request(app)
        .get(`/api/bookings/${testBooking._id}`)
        .set('Authorization', `Bearer ${otherUserToken}`);

      expect(response.statusCode).toBe(403);
      expect(response.body.message).toContain('Not authorized');
    });
  });

  describe('POST /api/bookings/:bookingId/approve - Admin Approve Booking Request', () => {
    let testBookingId;

    beforeAll(async () => {
      // Create a new booking to approve
      const room2 = await Room.create({
        name: 'Conference Room B',
        capacity: 15,
        location: 'Building B, Floor 2',
        pricePerHour: 400,
        amenities: ['WiFi'],
        isAvailable: true,
        createdBy: adminUserId
      });

      const booking = await Booking.create({
        userId: userId,
        roomId: room2._id,
        title: 'Approval Test Meeting',
        startTime: new Date(Date.now() + 96 * 60 * 60 * 1000),
        endTime: new Date(Date.now() + 97 * 60 * 60 * 1000),
        requestedBy: userId,
        status: 'Pending'
      });
      testBookingId = booking._id;
    });

    it('should approve pending booking as admin', async () => {
      const response = await request(app)
        .post(`/api/bookings/${testBookingId}/approve`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data.booking.status).toBe('Confirmed');
      expect(response.body.data.booking.approvedBy).toBeDefined();
      expect(response.body.data.booking.approvalDate).toBeDefined();
    });

    it('should fail to approve non-pending booking', async () => {
      const response = await request(app)
        .post(`/api/bookings/${testBookingId}/approve`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toContain('Cannot approve');
    });

    it('should fail when non-admin tries to approve', async () => {
      const response = await request(app)
        .post(`/api/bookings/${testBookingId}/approve`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.statusCode).toBe(403);
    });
  });

  describe('PUT /api/bookings/:bookingId - Modify Booking Request', () => {
    it('should fail to modify non-existent booking', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const updateData = {
        title: 'Updated Title'
      };

      const response = await request(app)
        .put(`/api/bookings/${fakeId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send(updateData);

      expect(response.statusCode).toBe(404);
    });
  });

  describe('DELETE /api/bookings/:bookingId - Cancel Booking Request', () => {
    it('should fail to cancel non-existent booking', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const response = await request(app)
        .delete(`/api/bookings/${fakeId}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.statusCode).toBe(404);
    });
  });

  describe('CRBS-F-020 & CRBS-F-021 - Conflict Detection & Alternative Suggestions', () => {
    it('should detect and return conflicts with alternatives', async () => {
      const conflictData = {
        roomId: roomId.toString(),
        title: 'Meeting with alternatives',
        startTime: new Date(Date.now() + 24.5 * 60 * 60 * 1000).toISOString(),
        endTime: new Date(Date.now() + 25.5 * 60 * 60 * 1000).toISOString(),
        attendees: 3
      };

      const response = await request(app)
        .post('/api/bookings/create')
        .set('Authorization', `Bearer ${userToken}`)
        .send(conflictData);

      expect(response.statusCode).toBe(409);
      expect(response.body.data.conflicts).toBeDefined();
      expect(response.body.data.conflicts.length).toBeGreaterThan(0);
    });
  });

  describe('CRBS-NF-001 - Performance: Response Time < 2s', () => {
    it('should create booking within acceptable time', async () => {
      const bookingData = {
        roomId: roomId.toString(),
        title: 'Performance Test',
        startTime: new Date(Date.now() + 168 * 60 * 60 * 1000).toISOString(),
        endTime: new Date(Date.now() + 169 * 60 * 60 * 1000).toISOString(),
        attendees: 2
      };

      const startTime = Date.now();
      const response = await request(app)
        .post('/api/bookings/create')
        .set('Authorization', `Bearer ${userToken}`)
        .send(bookingData);
      const duration = Date.now() - startTime;

      expect(response.statusCode).toBe(201);
      expect(duration).toBeLessThan(2000); // Should be less than 2 seconds
    });
  });

  describe('CRBS-SR-003 - Security: RBAC Enforcement', () => {
    it('should enforce RBAC for admin-only endpoints', async () => {
      const response = await request(app)
        .get('/api/bookings/')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.statusCode).toBe(403);
    });

    it('should allow admin to access all bookings', async () => {
      const response = await request(app)
        .get('/api/bookings/')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.statusCode).toBe(200);
    });
  });
});
