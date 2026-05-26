const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const User = require('../models/user.model');
const Room = require('../models/room.model');
const Booking = require('../models/booking.model');

let authToken;
let userId;
let roomId;
let bookingId;

beforeAll(async () => {
  // Ensure test database connection
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/confo-champs-test');
  }
});

afterAll(async () => {
  // Cleanup
  await User.deleteMany({});
  await Room.deleteMany({});
  await Booking.deleteMany({});
  await mongoose.connection.close();
});

describe('Booking Cancellation & Rescheduling Feature Tests', () => {
  
  // Setup: Create user, room, and booking before each test
  beforeEach(async () => {
    // Clear previous test data
    await User.deleteMany({ email: /^cancel-test/ });
    await Room.deleteMany({ name: /^Cancel Test Room/ });
    await Booking.deleteMany({});

    // Create test user with unique email
    const timestamp = Date.now();
    const userRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Cancel Test User',
        email: `cancel-test-${timestamp}@example.com`,
        password: 'Test@123',
        confirmPassword: 'Test@123',
        role: 'user'
      });
    
    userId = userRes.body.data.user._id;
    authToken = userRes.body.token;

    // Create test room with unique name
    const roomRes = await request(app)
      .post('/api/rooms/user-create')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        name: `Cancel Test Room ${timestamp}`,
        capacity: 10,
        location: 'Building 1, Floor 2',
        pricePerHour: 500,
        amenities: ['WiFi', 'Projector'],
        description: 'Test room for cancellation tests'
      });
    
    // Check if room was created successfully
    if (roomRes.status !== 201 || !roomRes.body.data || !roomRes.body.data.room) {
      console.error('Failed to create room:', roomRes.body);
      throw new Error('Failed to create room for test');
    }
    
    roomId = roomRes.body.data.room._id;

    // Create test booking
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 2);
    const startTime = new Date(futureDate);
    startTime.setHours(10, 0, 0, 0);
    const endTime = new Date(futureDate);
    endTime.setHours(12, 0, 0, 0);

    const bookingRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        roomId: roomId,
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString(),
        purpose: 'Test Meeting',
        attendees: 5
      });
    
    bookingId = bookingRes.body.data.booking._id;
  });

  describe('TC-CANCEL-01: Cancel booking with reason', () => {
    it('should successfully cancel a confirmed booking', async () => {
      const response = await request(app)
        .patch(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          reason: 'Meeting postponed'
        });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data.booking.status).toBe('Cancelled');
      expect(response.body.data.booking.cancellationReason).toBe('Meeting postponed');
      expect(response.body.data.booking.cancelledAt).toBeDefined();
    });
  });

  describe('TC-CANCEL-02: Prevent double cancellation', () => {
    it('should not allow cancelling already cancelled booking', async () => {
      // First, cancel the booking
      const firstCancel = await request(app)
        .patch(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          reason: 'First cancellation'
        });
      
      expect(firstCancel.status).toBe(200);

      // Try to cancel again with same token
      const response = await request(app)
        .patch(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          reason: 'Trying again'
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toContain('already cancelled');
    });
  });

  describe('TC-CANCEL-03: Unauthorized cancellation', () => {
    it('should prevent cancelling another user\'s booking', async () => {
      // Use the existing booking created in beforeEach for first user
      const existingBookingId = bookingId;
      
      // Create another user
      const otherUserRes = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Other User',
          email: `otheruser${Date.now()}@example.com`,
          password: 'Test@123',
          confirmPassword: 'Test@123',
          role: 'user'
        });

      const otherToken = otherUserRes.body.token;

      // Try to cancel the existing booking with other user's token
      const response = await request(app)
        .patch(`/api/bookings/${existingBookingId}/cancel`)
        .set('Authorization', `Bearer ${otherToken}`)
        .send({
          reason: 'Unauthorized attempt'
        });

      expect(response.status).toBe(403);
      expect(response.body.message).toContain('permission');
    });
  });

  describe('TC-RESCHEDULE-01: Reschedule booking to new time', () => {
    it('should successfully reschedule a booking', async () => {
      // Create fresh booking for rescheduling
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 4);
      const startTime = new Date(futureDate);
      startTime.setHours(9, 0, 0, 0);
      const endTime = new Date(futureDate);
      endTime.setHours(11, 0, 0, 0);

      const bookingRes = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          roomId: roomId,
          startTime: startTime.toISOString(),
          endTime: endTime.toISOString(),
          purpose: 'Reschedule Test Meeting',
          attendees: 5
        });

      const rescheduleBookingId = bookingRes.body.data.booking._id;
      const newDate = new Date();
      newDate.setDate(newDate.getDate() + 5);
      const newStartTime = new Date(newDate);
      newStartTime.setHours(14, 0, 0, 0);
      const newEndTime = new Date(newDate);
      newEndTime.setHours(16, 0, 0, 0);

      const response = await request(app)
        .post(`/api/bookings/${rescheduleBookingId}/reschedule`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          startTime: newStartTime.toISOString(),
          endTime: newEndTime.toISOString(),
          reason: 'Conflicting schedule'
        });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data.booking).toBeDefined();
      expect(response.body.data.booking.status).toBe('Confirmed');
      expect(response.body.data.originalBooking.status).toBe('Cancelled');
      expect(response.body.data.originalBooking.rescheduledTo).toBe(response.body.data.booking._id);
    });
  });

  describe('TC-RESCHEDULE-02: Prevent rescheduling cancelled booking', () => {
    it('should not allow rescheduling a cancelled booking', async () => {
      // First, cancel the booking
      await request(app)
        .patch(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          reason: 'Cancelled for test'
        });

      // Try to reschedule the cancelled booking
      const newDate = new Date();
      newDate.setDate(newDate.getDate() + 6);
      const newStartTime = new Date(newDate);
      newStartTime.setHours(10, 0, 0, 0);
      const newEndTime = new Date(newDate);
      newEndTime.setHours(12, 0, 0, 0);

      const response = await request(app)
        .post(`/api/bookings/${bookingId}/reschedule`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          startTime: newStartTime.toISOString(),
          endTime: newEndTime.toISOString(),
          reason: 'Trying to reschedule cancelled'
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toContain('Cannot reschedule a cancelled booking');
    });
  });

  describe('TC-RESCHEDULE-03: Validate new time slot availability', () => {
    it('should prevent rescheduling to conflicting time slot', async () => {
      // Create a booking to create conflict
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 7);
      const startTime = new Date(futureDate);
      startTime.setHours(10, 0, 0, 0);
      const endTime = new Date(futureDate);
      endTime.setHours(12, 0, 0, 0);

      const bookingRes = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          roomId: roomId,
          startTime: startTime.toISOString(),
          endTime: endTime.toISOString(),
          purpose: 'Existing Meeting',
          attendees: 5
        });
      
      // Create another booking to reschedule
      const futureDate2 = new Date();
      futureDate2.setDate(futureDate2.getDate() + 8);
      const startTime2 = new Date(futureDate2);
      startTime2.setHours(14, 0, 0, 0);
      const endTime2 = new Date(futureDate2);
      endTime2.setHours(16, 0, 0, 0);

      const bookingRes2 = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          roomId: roomId,
          startTime: startTime2.toISOString(),
          endTime: endTime2.toISOString(),
          purpose: 'To Be Rescheduled',
          attendees: 5
        });

      const toRescheduleId = bookingRes2.body.data.booking._id;

      // Try to reschedule to conflicting time
      const conflictDate = new Date();
      conflictDate.setDate(conflictDate.getDate() + 7);
      const conflictStart = new Date(conflictDate);
      conflictStart.setHours(11, 0, 0, 0);
      const conflictEnd = new Date(conflictDate);
      conflictEnd.setHours(13, 0, 0, 0);

      const response = await request(app)
        .post(`/api/bookings/${toRescheduleId}/reschedule`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          startTime: conflictStart.toISOString(),
          endTime: conflictEnd.toISOString(),
          reason: 'Attempting conflict'
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toContain('already booked');
    });
  });

  describe('TC-BOOKING-FLOW-01: Complete booking lifecycle', () => {
    it('should complete full booking lifecycle: create -> view -> reschedule -> cancel', async () => {
      // 1. Create booking
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 10);
      const startTime = new Date(futureDate);
      startTime.setHours(9, 0, 0, 0);
      const endTime = new Date(futureDate);
      endTime.setHours(11, 0, 0, 0);

      const createRes = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          roomId: roomId,
          startTime: startTime.toISOString(),
          endTime: endTime.toISOString(),
          purpose: 'Lifecycle Test',
          attendees: 5
        });

      expect(createRes.status).toBe(201);
      const lifecycleBookingId = createRes.body.data.booking._id;

      // 2. View booking
      const viewRes = await request(app)
        .get(`/api/bookings/${lifecycleBookingId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(viewRes.status).toBe(200);
      expect(viewRes.body.data.booking._id).toBe(lifecycleBookingId);

      // 3. Reschedule
      const newDate = new Date();
      newDate.setDate(newDate.getDate() + 11);
      const newStartTime = new Date(newDate);
      newStartTime.setHours(14, 0, 0, 0);
      const newEndTime = new Date(newDate);
      newEndTime.setHours(16, 0, 0, 0);

      const rescheduleRes = await request(app)
        .post(`/api/bookings/${lifecycleBookingId}/reschedule`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          startTime: newStartTime.toISOString(),
          endTime: newEndTime.toISOString(),
          reason: 'Schedule change'
        });

      expect(rescheduleRes.status).toBe(200);
      const newBookingId = rescheduleRes.body.data.booking._id;

      // 4. Cancel the rescheduled booking
      const cancelRes = await request(app)
        .patch(`/api/bookings/${newBookingId}/cancel`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          reason: 'No longer needed'
        });

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.data.booking.status).toBe('Cancelled');
    });
  });

  describe('TC-MYBOOKS-01: View my bookings with filters', () => {
    it('should retrieve user bookings with status filter', async () => {
      const response = await request(app)
        .get('/api/bookings/my-bookings?status=Cancelled')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(Array.isArray(response.body.data.bookings)).toBe(true);
      
      // Check all returned bookings are cancelled
      response.body.data.bookings.forEach(booking => {
        expect(booking.status).toBe('Cancelled');
      });
    });
  });

  // Cleanup after each test
  afterEach(async () => {
    await User.deleteMany({ email: /^cancel-test/ });
    await Room.deleteMany({ name: /^Cancel Test Room/ });
    await Booking.deleteMany({});
  });
});
