const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const User = require('../models/user.model');
const Room = require('../models/room.model');
const bcrypt = require('bcryptjs');

describe('Room CRUD Routes', () => {
  let adminToken;
  let userToken;
  let adminUserId;
  let userId;
  let roomId;

  beforeAll(async () => {
    // Connect to test database
    await mongoose.connect('mongodb://localhost:27017/confo-champs-test', {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
  });
  
  beforeEach(async () => {
    // Clear existing data before each test
    await User.deleteMany({});
    await Room.deleteMany({});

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
      name: 'Regular User',
      email: 'user@test.com',
      password: hashedUserPassword,
      role: 'user',
      isActive: true
    });
    userId = regularUser._id;

    // Get tokens (sign with test secret)
    const jwt = require('jsonwebtoken');
    const secret = process.env.JWT_SECRET || 'test-secret-key';
    // Sign tokens with `id` claim so authenticate middleware can read decoded.id
    adminToken = jwt.sign({ id: adminUserId, role: 'admin', email: 'admin@test.com' }, secret, { expiresIn: '24h' });
    userToken = jwt.sign({ id: userId, role: 'user', email: 'user@test.com' }, secret, { expiresIn: '24h' });

    // Create a test room for GET/UPDATE/DELETE tests (unavailable to not interfere with public list tests)
    const testRoom = await Room.create({
      name: 'Test Room for Operations',
      capacity: 20,
      location: 'Building A, Floor 1',
      pricePerHour: 500,
      isAvailable: false,
      createdBy: adminUserId
    });
    roomId = testRoom._id;
  });

  afterAll(async () => {
    await User.deleteMany({});
    await Room.deleteMany({});
    await mongoose.connection.close();
  });

  describe('POST /api/admin/rooms - Create Room', () => {
    it('should create a new room as admin', async () => {
      const roomData = {
        name: 'Conference Room A',
        capacity: 20,
        location: 'Building A, Floor 1',
        pricePerHour: 500,
        amenities: ['Whiteboard', 'Projector'],
        description: 'Well-equipped conference room',
        isAvailable: true
      };

      const response = await request(app)
        .post('/api/admin/rooms')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(roomData);

      expect(response.statusCode).toBe(201);
      expect(response.body.status).toBe('success');
      expect(response.body.data.room.name).toBe('Conference Room A');
      expect(response.body.data.room.capacity).toBe(20);
      
      roomId = response.body.data.room._id;
    });

    it('should fail to create room with missing required fields', async () => {
      const incompleteData = {
        name: 'Incomplete Room',
        capacity: 10
        // missing location and pricePerHour
      };

      const response = await request(app)
        .post('/api/admin/rooms')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(incompleteData);

      expect(response.statusCode).toBe(400);
      expect(response.body.status).toBe('fail');
    });

    it('should fail to create room with duplicate name', async () => {
      const roomData = {
        name: 'Duplicate Test Room',
        capacity: 25,
        location: 'Building B, Floor 2',
        pricePerHour: 600
      };

      // First, create the room
      await request(app)
        .post('/api/admin/rooms')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(roomData);

      // Now try to create it again with same name - should fail
      const response = await request(app)
        .post('/api/admin/rooms')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(roomData);

      expect(response.statusCode).toBe(400);
      expect(response.body.status).toBe('fail');
      expect(response.body.message).toContain('already exists');
    });

    it('should fail to create room as non-admin user', async () => {
      const roomData = {
        name: 'Another Room',
        capacity: 15,
        location: 'Building C',
        pricePerHour: 400
      };

      const response = await request(app)
        .post('/api/admin/rooms')
        .set('Authorization', `Bearer ${userToken}`)
        .send(roomData);

      expect(response.statusCode).toBe(403);
    });

    it('should fail to create room without authentication', async () => {
      const roomData = {
        name: 'Unauthorized Room',
        capacity: 10,
        location: 'Unknown',
        pricePerHour: 300
      };

      const response = await request(app)
        .post('/api/admin/rooms')
        .send(roomData);

      expect(response.statusCode).toBe(401);
    });
  });

  describe('GET /api/admin/rooms - List Rooms', () => {
    it('should get all rooms as admin', async () => {
      const response = await request(app)
        .get('/api/admin/rooms')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.status).toBe('success');
      expect(Array.isArray(response.body.data.rooms)).toBe(true);
      expect(response.body.data.rooms.length).toBeGreaterThan(0);
    });

    it('should filter rooms by capacity', async () => {
      const response = await request(app)
        .get('/api/admin/rooms?capacity=20')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.statusCode).toBe(200);
      response.body.data.rooms.forEach(room => {
        expect(room.capacity).toBeGreaterThanOrEqual(20);
      });
    });

    it('should fail to list rooms without authentication', async () => {
      const response = await request(app)
        .get('/api/admin/rooms');

      expect(response.statusCode).toBe(401);
    });

    it('should fail to list rooms as non-admin user', async () => {
      const response = await request(app)
        .get('/api/admin/rooms')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.statusCode).toBe(403);
    });
  });

  describe('GET /api/admin/rooms/:roomId - Get Single Room', () => {
    it('should get a specific room as admin', async () => {
      const response = await request(app)
        .get(`/api/admin/rooms/${roomId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data.room._id.toString()).toBe(roomId.toString());
    });

    it('should return 404 for non-existent room', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const response = await request(app)
        .get(`/api/admin/rooms/${fakeId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.statusCode).toBe(404);
      expect(response.body.status).toBe('fail');
    });

    it('should return 404 for invalid room ID format', async () => {
      const response = await request(app)
        .get('/api/admin/rooms/invalid-id')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.statusCode).toBe(404);
    });
  });

  describe('PUT /api/admin/rooms/:roomId - Update Room', () => {
    it('should update room as admin', async () => {
      const updateData = {
        name: 'Updated Conference Room A',
        capacity: 30,
        pricePerHour: 750
      };

      const response = await request(app)
        .put(`/api/admin/rooms/${roomId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData);

      expect(response.statusCode).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data.room.name).toBe('Updated Conference Room A');
      expect(response.body.data.room.capacity).toBe(30);
    });

    it('should fail to update room with invalid data', async () => {
      const invalidData = {
        capacity: -5 // Invalid: negative capacity
      };

      const response = await request(app)
        .put(`/api/admin/rooms/${roomId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(invalidData);

      expect(response.statusCode).toBe(400);
    });

    it('should fail to update room as non-admin', async () => {
      const updateData = {
        capacity: 25
      };

      const response = await request(app)
        .put(`/api/admin/rooms/${roomId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send(updateData);

      expect(response.statusCode).toBe(403);
    });

    it('should return 404 for non-existent room', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const response = await request(app)
        .put(`/api/admin/rooms/${fakeId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ capacity: 20 });

      expect(response.statusCode).toBe(404);
    });
  });

  describe('DELETE /api/admin/rooms/:roomId - Delete Room', () => {
    let tempRoomId;

    beforeEach(async () => {
      // Create a temporary room to delete
      const room = await Room.create({
        name: `Temp Room ${Date.now()}`,
        capacity: 10,
        location: 'Temp Location',
        pricePerHour: 200,
        createdBy: adminUserId
      });
      tempRoomId = room._id;
    });

    it('should delete room as admin', async () => {
      const response = await request(app)
        .delete(`/api/admin/rooms/${tempRoomId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.status).toBe('success');

      // Verify room is deleted
      const deletedRoom = await Room.findById(tempRoomId);
      expect(deletedRoom).toBeNull();
    });

    it('should fail to delete room as non-admin', async () => {
      const response = await request(app)
        .delete(`/api/admin/rooms/${tempRoomId}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.statusCode).toBe(403);
    });

    it('should return 404 for non-existent room', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const response = await request(app)
        .delete(`/api/admin/rooms/${fakeId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.statusCode).toBe(404);
    });
  });

  describe('GET /api/rooms/search/available - Search Available Rooms', () => {
    it('should search available rooms as authenticated user', async () => {
      const response = await request(app)
        .get('/api/rooms/search/available')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.status).toBe('success');
      expect(Array.isArray(response.body.data.rooms)).toBe(true);
    });

    it('should filter rooms by capacity', async () => {
      const response = await request(app)
        .get('/api/rooms/search/available?capacity=20')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.statusCode).toBe(200);
      response.body.data.rooms.forEach(room => {
        expect(room.capacity).toBeGreaterThanOrEqual(20);
      });
    });

    it('should fail without authentication', async () => {
      const response = await request(app)
        .get('/api/rooms/search/available');

      expect(response.statusCode).toBe(401);
    });
  });

  describe('GET /api/rooms - Public Room List', () => {
    beforeEach(async () => {
      // Create test rooms
      await Room.create({
        name: 'Conference Room A',
        capacity: 15,
        location: 'Building A, Floor 1',
        amenities: ['Whiteboard', 'Projector', 'WiFi'],
        pricePerHour: 500,
        isAvailable: true,
        createdBy: adminUserId
      });

      await Room.create({
        name: 'Conference Room B',
        capacity: 20,
        location: 'Building B, Floor 2',
        amenities: ['Video Conference', 'WiFi', 'Air Conditioning'],
        pricePerHour: 750,
        isAvailable: true,
        createdBy: adminUserId
      });

      await Room.create({
        name: 'Meeting Room C',
        capacity: 5,
        location: 'Building A, Floor 3',
        amenities: ['WiFi'],
        pricePerHour: 250,
        isAvailable: true,
        createdBy: adminUserId
      });

      await Room.create({
        name: 'Unavailable Room D',
        capacity: 30,
        location: 'Building C, Floor 1',
        amenities: ['Projector', 'Sound System'],
        pricePerHour: 1000,
        isAvailable: false,
        createdBy: adminUserId
      });
    });

    it('should fetch all available rooms without authentication', async () => {
      const response = await request(app)
        .get('/api/rooms');

      expect(response.statusCode).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data.rooms).toBeDefined();
      expect(response.body.data.rooms.length).toBe(3); // Only available rooms
      expect(response.body.count).toBe(3);
    });

    it('should return room with required fields', async () => {
      const response = await request(app)
        .get('/api/rooms');

      expect(response.statusCode).toBe(200);
      const room = response.body.data.rooms[0];
      expect(room._id).toBeDefined();
      expect(room.name).toBeDefined();
      expect(room.capacity).toBeDefined();
      expect(room.location).toBeDefined();
      expect(room.amenities).toBeDefined();
      expect(room.pricePerHour).toBeDefined();
      expect(room.description).toBeDefined();
      expect(room.imageUrl).toBeDefined();
    });

    it('should filter rooms by capacity', async () => {
      const response = await request(app)
        .get('/api/rooms?capacity=15');

      expect(response.statusCode).toBe(200);
      response.body.data.rooms.forEach(room => {
        expect(room.capacity).toBeGreaterThanOrEqual(15);
      });
      expect(response.body.data.rooms.length).toBe(2); // Rooms B and above
    });

    it('should filter rooms by location', async () => {
      const response = await request(app)
        .get('/api/rooms?location=Building A');

      expect(response.statusCode).toBe(200);
      response.body.data.rooms.forEach(room => {
        expect(room.location).toMatch(/Building A/i);
      });
    });

    it('should filter rooms by amenities', async () => {
      const response = await request(app)
        .get('/api/rooms?amenities=WiFi');

      expect(response.statusCode).toBe(200);
      expect(response.body.data.rooms.length).toBeGreaterThan(0);
      response.body.data.rooms.forEach(room => {
        expect(room.amenities).toContain('WiFi');
      });
    });

    it('should sort rooms by capacity', async () => {
      const response = await request(app)
        .get('/api/rooms?sortBy=capacity');

      expect(response.statusCode).toBe(200);
      const capacities = response.body.data.rooms.map(r => r.capacity);
      expect(capacities).toEqual([...capacities].sort((a, b) => a - b));
    });

    it('should sort rooms by capacity descending', async () => {
      const response = await request(app)
        .get('/api/rooms?sortBy=capacity-desc');

      expect(response.statusCode).toBe(200);
      const capacities = response.body.data.rooms.map(r => r.capacity);
      expect(capacities).toEqual([...capacities].sort((a, b) => b - a));
    });

    it('should sort rooms by price', async () => {
      const response = await request(app)
        .get('/api/rooms?sortBy=price');

      expect(response.statusCode).toBe(200);
      const prices = response.body.data.rooms.map(r => r.pricePerHour);
      expect(prices).toEqual([...prices].sort((a, b) => a - b));
    });

    it('should sort rooms by name', async () => {
      const response = await request(app)
        .get('/api/rooms?sortBy=name');

      expect(response.statusCode).toBe(200);
      const names = response.body.data.rooms.map(r => r.name);
      expect(names).toEqual([...names].sort());
    });

    it('should combine multiple filters', async () => {
      const response = await request(app)
        .get('/api/rooms?capacity=10&location=Building A&amenities=WiFi');

      expect(response.statusCode).toBe(200);
      response.body.data.rooms.forEach(room => {
        expect(room.capacity).toBeGreaterThanOrEqual(10);
        expect(room.location).toMatch(/Building A/i);
        expect(room.amenities).toContain('WiFi');
      });
    });

    it('should not include unavailable rooms', async () => {
      const response = await request(app)
        .get('/api/rooms');

      expect(response.statusCode).toBe(200);
      response.body.data.rooms.forEach(room => {
        expect(room.name).not.toBe('Unavailable Room D');
      });
    });

    it('should return empty array when no rooms match filters', async () => {
      const response = await request(app)
        .get('/api/rooms?capacity=1000');

      expect(response.statusCode).toBe(200);
      expect(response.body.data.rooms.length).toBe(0);
    });
  });
});
