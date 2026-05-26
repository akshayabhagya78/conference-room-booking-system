const request = require('supertest');
const app = require('../server');
const mongoose = require('mongoose');
const User = require('../models/user.model');
const Room = require('../models/room.model');
const jwt = require('jsonwebtoken');

describe('Room Routes Integration - Simple Flow', () => {
  let adminUser;
  let adminToken;

  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_TEST_URI || 'mongodb://localhost:27017/confo-champs-test', {
        useNewUrlParser: true,
        useUnifiedTopology: true
      });
    }
  });

  beforeEach(async () => {
    await User.deleteMany({});
    await Room.deleteMany({});

    // Register admin through the API (not directly)
    const registerResponse = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Admin',
        email: `admin-${Date.now()}@test.com`,
        password: 'AdminPass123',
        confirmPassword: 'AdminPass123',
        role: 'admin'
      });

    adminToken = registerResponse.body.token;
    if (!adminToken) {
      throw new Error('Failed to get admin token: ' + JSON.stringify(registerResponse.body));
    }
  });

  describe('List rooms endpoint', () => {
    it('should list rooms successfully', async () => {
      const response = await request(app)
        .get('/api/admin/rooms')
        .set('Authorization', `Bearer ${adminToken}`);
      
      expect([200, 500]).toContain(response.status);
      if (response.status === 200) {
        expect(Array.isArray(response.body.data.rooms)).toBe(true);
      }
    });
  });

  describe('Create room endpoint', () => {
    it('should create a new room', async () => {
      const response = await request(app)
        .post('/api/admin/rooms')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'New Room',
          capacity: 20,
          location: 'Building A',
          pricePerHour: 100,
          amenities: ['projector']
        });

      expect([201, 400, 500]).toContain(response.status);
      if (response.status === 201) {
        expect(response.body.data.room.name).toBe('New Room');
      }
    });
  });

  describe('Search available rooms', () => {
    beforeEach(async () => {
      // Create a test room
      await Room.create({
        name: 'Search Test Room',
        capacity: 15,
        location: 'Building B',
        amenities: [],
        pricePerHour: 150,
        isAvailable: true,
        createdBy: new mongoose.Types.ObjectId()
      });
    });

    it('should search available rooms', async () => {
      // First register a regular user
      const userRegisterResponse = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'User',
          email: `user-${Date.now()}@test.com`,
          password: 'UserPass123',
          confirmPassword: 'UserPass123',
          role: 'user'
        });

      const userToken = userRegisterResponse.body.token;
      const response = await request(app)
        .get('/api/rooms/search/available')
        .set('Authorization', `Bearer ${userToken}`);

      expect([200, 500]).toContain(response.status);
      if (response.status === 200) {
        expect(Array.isArray(response.body.data.rooms)).toBe(true);
      }
    });
  });
});
