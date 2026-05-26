const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const User = require('../models/user.model');
const Room = require('../models/room.model');
const Booking = require('../models/booking.model');

describe('Booking Management - Cancel and Reschedule', () => {
  let userToken;
  let adminToken;
  let userId;
  let adminId;
  let roomId;
  let bookingId;

  beforeAll(async () => {
    // Connect to test database
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect('mongodb://localhost:27017/confo-champs-test', {
        useNewUrlParser: true,
        useUnifiedTopology: true
      });
    }
  });

  beforeEach(async () => {
    // Clear existing data
    await User.deleteMany({});
    await Room.deleteMany({});
    await Booking.deleteMany({});

    // Create regular user
    const userRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test User',
        email: `user-${Date.now()}@test.com`,
        password: 'UserPass123',
        confirmPassword: 'UserPass123',
        role: 'user'
      });

    userToken = userRes.body.token;
    userId = userRes.body.data.user._id;

    // Create admin user
    const adminRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Admin User',
        email: `admin-${Date.now()}@test.com`,
        password: 'AdminPass123',
        confirmPassword: 'AdminPass123',
        role: 'admin'
      });

    adminToken = adminRes.body.token;
    adminId = adminRes.body.data.user._id;

    // Create a test room
    const room = await Room.create({
      name: `Test Room ${Date.now()}`,
      capacity: 20,
      location: 'Building A, Floor 1',
      pricePerHour: 100,
      amenities: ['Whiteboard', 'Projector'],
      isAvailable: true,
      createdBy: adminId
    });
    roomId = room._id;
  });

  afterAll(async () => {
    await User.deleteMany({});
    await Room.deleteMany({});
    await Booking.deleteMany({});
    await mongoose.connection.close();
  });

  describe('POST /api/bookings - Create Booking', () => {
    it('TC-BOOK-01: Should create a new booking successfully', async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(10, 0, 0, 0);

      const endTime = new Date(tomorrow);
      endTime.setHours(12, 0, 0, 0);

      const response = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          roomId: roomId.toString(),
          startTime: tomorrow.toISOString(),
          endTime: endTime.toISOString(),
          purpose: 'Team Meeting',
          attendees: 10,
          notes: 'Important meeting'
        });

      expect(response.status).toBe(201);
      expect(response.body.status).toBe('success');
      expect(response.body.data.booking).toBeDefined();
      expect(response.body.data.booking.status).toBe('Confirmed');
      expect(response.body.data.booking.totalPrice).toBe(200);

      bookingId = response.body.data.booking._id;
    });

    it('TC-BOOK-02: Should reject booking with missing required fields', async () => {
      const response = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          roomId: roomId.toString(),
          startTime: new Date().toISOString()
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toContain('required fields');
    });

    it('TC-BOOK-03: Should reject booking in the past', async () => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      yesterday.setHours(10, 0, 0, 0);

      const pastEnd = new Date(yesterday);
      pastEnd.setHours(11, 0, 0, 0);

      const response = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          roomId: roomId.toString(),
          startTime: yesterday.toISOString(),
          endTime: pastEnd.toISOString(),
          purpose: 'Past Meeting',
          attendees: 5
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toContain('past');
    });

    it('TC-BOOK-04: Should reject booking with end time before start time', async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(12, 0, 0, 0);

      const endTime = new Date(tomorrow);
      endTime.setHours(10, 0, 0, 0);

      const response = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          roomId: roomId.toString(),
          startTime: tomorrow.toISOString(),
          endTime: endTime.toISOString(),
          purpose: 'Invalid Time',
          attendees: 5
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toContain('after start time');
    });

    it('TC-BOOK-05: Should reject booking exceeding room capacity', async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(10, 0, 0, 0);

      const endTime = new Date(tomorrow);
      endTime.setHours(12, 0, 0, 0);

      const response = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          roomId: roomId.toString(),
          startTime: tomorrow.toISOString(),
          endTime: endTime.toISOString(),
          purpose: 'Large Meeting',
          attendees: 50  // Exceeds room capacity of 20
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toContain('capacity');
    });

    it('TC-BOOK-06: Should reject booking without authentication', async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);

      const response = await request(app)
        .post('/api/bookings')
        .send({
          roomId: roomId.toString(),
          startTime: tomorrow.toISOString(),
          endTime: new Date(tomorrow.getTime() + 2 * 60 * 60 * 1000).toISOString(),
          purpose: 'Meeting',
          attendees: 5
        });

      expect(response.status).toBe(401);
    });

    it('TC-BOOK-07: Should reject overlapping bookings', async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(10, 0, 0, 0);

      const endTime = new Date(tomorrow);
      endTime.setHours(12, 0, 0, 0);

      // Create first booking
      await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          roomId: roomId.toString(),
          startTime: tomorrow.toISOString(),
          endTime: endTime.toISOString(),
          purpose: 'First Meeting',
          attendees: 10
        });

      // Try to create overlapping booking
      const overlapStart = new Date(tomorrow);
      overlapStart.setHours(11, 0, 0, 0);
      const overlapEnd = new Date(tomorrow);
      overlapEnd.setHours(13, 0, 0, 0);

      const response = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          roomId: roomId.toString(),
          startTime: overlapStart.toISOString(),
          endTime: overlapEnd.toISOString(),
          purpose: 'Overlapping Meeting',
          attendees: 5
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toContain('already booked');
    });
  });

  describe('GET /api/bookings/my-bookings - Get User Bookings', () => {
    beforeEach(async () => {
      // Create a booking for the test
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(10, 0, 0, 0);

      const endTime = new Date(tomorrow);
      endTime.setHours(12, 0, 0, 0);

      const booking = await Booking.create({
        room: roomId,
        user: userId,
        startTime: tomorrow,
        endTime: endTime,
        purpose: 'Test Meeting',
        attendees: 10,
        totalPrice: 200,
        status: 'Confirmed'
      });
      bookingId = booking._id;
    });

    it('TC-BOOK-08: Should get all bookings for logged-in user', async () => {
      const response = await request(app)
        .get('/api/bookings/my-bookings')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(Array.isArray(response.body.data.bookings)).toBe(true);
      expect(response.body.data.bookings.length).toBeGreaterThan(0);
    });

    it('TC-BOOK-09: Should filter bookings by status', async () => {
      const response = await request(app)
        .get('/api/bookings/my-bookings?status=Confirmed')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      response.body.data.bookings.forEach(booking => {
        expect(booking.status).toBe('Confirmed');
      });
    });

    it('TC-BOOK-10: Should fail without authentication', async () => {
      const response = await request(app)
        .get('/api/bookings/my-bookings');

      expect(response.status).toBe(401);
    });
  });

  describe('PATCH /api/bookings/:bookingId/cancel - Cancel Booking', () => {
    beforeEach(async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(10, 0, 0, 0);

      const endTime = new Date(tomorrow);
      endTime.setHours(12, 0, 0, 0);

      const booking = await Booking.create({
        room: roomId,
        user: userId,
        startTime: tomorrow,
        endTime: endTime,
        purpose: 'Test Meeting',
        attendees: 10,
        totalPrice: 200,
        status: 'Confirmed'
      });
      bookingId = booking._id;
    });

    it('TC-BOOK-11: Should cancel booking successfully', async () => {
      const response = await request(app)
        .patch(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          reason: 'Change of plans'
        });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data.booking.status).toBe('Cancelled');
      expect(response.body.data.booking.cancellationReason).toBe('Change of plans');
    });

    it('TC-BOOK-12: Should reject cancelling already cancelled booking', async () => {
      // Cancel first time
      await request(app)
        .patch(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ reason: 'First cancel' });

      // Try to cancel again
      const response = await request(app)
        .patch(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ reason: 'Second cancel' });

      expect(response.status).toBe(400);
      expect(response.body.message).toContain('already cancelled');
    });

    it('TC-BOOK-13: Should reject cancelling non-existent booking', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const response = await request(app)
        .patch(`/api/bookings/${fakeId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ reason: 'Test' });

      expect(response.status).toBe(404);
      expect(response.body.message).toContain('not found');
    });

    it('TC-BOOK-14: Should reject cancelling booking owned by another user', async () => {
      // Create another user
      const anotherUserRes = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Another User',
          email: `another-${Date.now()}@test.com`,
          password: 'Pass123456',
          confirmPassword: 'Pass123456',
          role: 'user'
        });

      const anotherUserToken = anotherUserRes.body.token;

      const response = await request(app)
        .patch(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${anotherUserToken}`)
        .send({ reason: 'Test' });

      expect(response.status).toBe(403);
      expect(response.body.message).toContain('permission');
    });

    it('TC-BOOK-15: Admin should be able to cancel any booking', async () => {
      const response = await request(app)
        .patch(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ reason: 'Admin cancellation' });

      expect(response.status).toBe(200);
      expect(response.body.data.booking.status).toBe('Cancelled');
    });
  });

  describe('POST /api/bookings/:bookingId/reschedule - Reschedule Booking', () => {
    beforeEach(async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(10, 0, 0, 0);

      const endTime = new Date(tomorrow);
      endTime.setHours(12, 0, 0, 0);

      const booking = await Booking.create({
        room: roomId,
        user: userId,
        startTime: tomorrow,
        endTime: endTime,
        purpose: 'Test Meeting',
        attendees: 10,
        totalPrice: 200,
        status: 'Confirmed'
      });
      bookingId = booking._id;
    });

    it('TC-BOOK-16: Should reschedule booking successfully', async () => {
      const newStart = new Date();
      newStart.setDate(newStart.getDate() + 2);
      newStart.setHours(14, 0, 0, 0);

      const newEnd = new Date(newStart);
      newEnd.setHours(16, 0, 0, 0);

      const response = await request(app)
        .post(`/api/bookings/${bookingId}/reschedule`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          startTime: newStart.toISOString(),
          endTime: newEnd.toISOString(),
          reason: 'Schedule conflict'
        });

      expect(response.body.status).toBe('success');
      expect(response.body.data.booking.status).toBe('Confirmed');
      expect(response.body.data.booking.rescheduledFrom).toBeDefined();
      expect(response.body.data.originalBooking.status).toBe('Cancelled');
    });

    it('TC-BOOK-17: Should reject rescheduling without required fields', async () => {
      const response = await request(app)
        .post(`/api/bookings/${bookingId}/reschedule`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          startTime: new Date().toISOString()
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toContain('startTime and endTime');
    });

    it('TC-BOOK-18: Should reject rescheduling to past time', async () => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);

      const response = await request(app)
        .post(`/api/bookings/${bookingId}/reschedule`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          startTime: yesterday.toISOString(),
          endTime: new Date().toISOString(),
          reason: 'Test'
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toContain('past');
    });

    it('TC-BOOK-19: Should reject rescheduling cancelled booking', async () => {
      // Cancel the booking first
      await request(app)
        .patch(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ reason: 'Test' });

      const newStart = new Date();
      newStart.setDate(newStart.getDate() + 2);
      newStart.setHours(14, 0, 0, 0);

      const newEnd = new Date(newStart);
      newEnd.setHours(16, 0, 0, 0);

      const response = await request(app)
        .post(`/api/bookings/${bookingId}/reschedule`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          startTime: newStart.toISOString(),
          endTime: newEnd.toISOString(),
          reason: 'Test'
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toContain('cancelled');
    });

    it('TC-BOOK-20: Should reject rescheduling booking owned by another user', async () => {
      const anotherUserRes = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Another User',
          email: `another2-${Date.now()}@test.com`,
          password: 'Pass123456',
          confirmPassword: 'Pass123456',
          role: 'user'
        });

      const anotherUserToken = anotherUserRes.body.token;

      const newStart = new Date();
      newStart.setDate(newStart.getDate() + 2);
      newStart.setHours(14, 0, 0, 0);

      const newEnd = new Date(newStart);
      newEnd.setHours(16, 0, 0, 0);

      const response = await request(app)
        .post(`/api/bookings/${bookingId}/reschedule`)
        .set('Authorization', `Bearer ${anotherUserToken}`)
        .send({
          startTime: newStart.toISOString(),
          endTime: newEnd.toISOString(),
          reason: 'Test'
        });

      expect(response.status).toBe(403);
      expect(response.body.message).toContain('permission');
    });
  });

  describe('GET /api/bookings/:bookingId - Get Single Booking', () => {
    beforeEach(async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(10, 0, 0, 0);

      const endTime = new Date(tomorrow);
      endTime.setHours(12, 0, 0, 0);

      const booking = await Booking.create({
        room: roomId,
        user: userId,
        startTime: tomorrow,
        endTime: endTime,
        purpose: 'Test Meeting',
        attendees: 10,
        totalPrice: 200,
        status: 'Confirmed'
      });
      bookingId = booking._id;
    });

    it('TC-BOOK-21: Should get booking details successfully', async () => {
      const response = await request(app)
        .get(`/api/bookings/${bookingId}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data.booking._id).toBe(bookingId.toString());
    });

    it('TC-BOOK-22: Should reject getting booking without authentication', async () => {
      const response = await request(app)
        .get(`/api/bookings/${bookingId}`);

      expect(response.status).toBe(401);
    });

    it('TC-BOOK-23: Should return 404 for non-existent booking', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const response = await request(app)
        .get(`/api/bookings/${fakeId}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(404);
    });
  });

  describe('GET /api/bookings - Admin Get All Bookings', () => {
    beforeEach(async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(10, 0, 0, 0);

      const endTime = new Date(tomorrow);
      endTime.setHours(12, 0, 0, 0);

      await Booking.create({
        room: roomId,
        user: userId,
        startTime: tomorrow,
        endTime: endTime,
        purpose: 'Test Meeting',
        attendees: 10,
        totalPrice: 200,
        status: 'Confirmed'
      });
    });

    it('TC-BOOK-24: Admin should get all bookings', async () => {
      const response = await request(app)
        .get('/api/bookings')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(Array.isArray(response.body.data.bookings)).toBe(true);
    });

    it('TC-BOOK-25: Regular user should not access all bookings', async () => {
      const response = await request(app)
        .get('/api/bookings')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(403);
      expect(response.body.message).toContain('admin');
    });
  });
});
