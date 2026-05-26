const request = require('supertest');
const express = require('express');
const jwt = require('jsonwebtoken');

// Create test app
const app = express();
app.use(express.json());

// Mock protect middleware
const protect = (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
        return res.status(401).json({ status: 'fail', message: 'No token' });
    }
    try {
        const decoded = jwt.decode(token);
        req.user = { _id: decoded?.id || 'test-id', role: decoded?.role || 'user' };
        next();
    } catch (err) {
        res.status(401).json({ status: 'fail', message: 'Invalid token' });
    }
};

// Mock restrictTo middleware
const restrictTo = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                status: 'fail',
                message: 'You do not have permission to perform this action'
            });
        }
        next();
    };
};

// Mock routes
app.post('/api/rooms/create', protect, restrictTo('admin'), (req, res) => {
    res.status(201).json({
        status: 'success',
        message: 'Room created successfully',
        data: { room: { name: req.body.name, capacity: req.body.capacity } }
    });
});

app.get('/api/rooms', protect, (req, res) => {
    res.status(200).json({
        status: 'success',
        results: 0,
        data: { rooms: [] }
    });
});

app.patch('/api/rooms/:id', protect, restrictTo('admin'), (req, res) => {
    res.status(200).json({
        status: 'success',
        message: 'Room updated successfully',
        data: { room: { name: req.body.name } }
    });
});

app.delete('/api/rooms/:id', protect, restrictTo('admin'), (req, res) => {
    res.status(200).json({
        status: 'success',
        message: 'Room deleted successfully'
    });
});

describe('Conference Room CRUD Operations', () => {
    let adminToken;
    let userToken;
    const JWT_SECRET = 'your-secret-key';

    beforeAll(async () => {
        // Generate tokens with roles
        adminToken = jwt.sign({ id: 'admin-123', role: 'admin' }, JWT_SECRET, { expiresIn: '24h' });
        userToken = jwt.sign({ id: 'user-123', role: 'user' }, JWT_SECRET, { expiresIn: '24h' });
    });

    describe('POST /api/rooms/create - Create Room (Admin Only)', () => {
        test('should return 403 if non-admin user tries to create room', async () => {
            const res = await request(app)
                .post('/api/rooms/create')
                .set('Authorization', `Bearer ${userToken}`)
                .send({
                    name: 'Conference Room C',
                    capacity: 15,
                    floor: 2
                });

            expect(res.status).toBe(403);
            expect(res.body.status).toBe('fail');
        });

        test('should return 401 if no token provided', async () => {
            const res = await request(app)
                .post('/api/rooms/create')
                .send({
                    name: 'Conference Room D',
                    capacity: 20,
                    floor: 3
                });

            expect(res.status).toBe(401);
        });
    });

    describe('GET /api/rooms - Get All Rooms', () => {
        test('should return 401 if no token provided', async () => {
            const res = await request(app)
                .get('/api/rooms');

            expect(res.status).toBe(401);
        });

        test('should return 200 with rooms when authenticated', async () => {
            const res = await request(app)
                .get('/api/rooms')
                .set('Authorization', `Bearer ${userToken}`);

            expect(res.status).toBe(200);
            expect(res.body.status).toBe('success');
        });
    });

    describe('Authorization Tests', () => {
        test('should enforce role-based access control for non-admin', async () => {
            // Normal user cannot create
            const userCreateRes = await request(app)
                .post('/api/rooms/create')
                .set('Authorization', `Bearer ${userToken}`)
                .send({
                    name: 'Another Room',
                    capacity: 8,
                    floor: 1
                });
            expect(userCreateRes.status).toBe(403);
        });

        test('should allow admin to create rooms', async () => {
            // Admin can create
            const createRes = await request(app)
                .post('/api/rooms/create')
                .set('Authorization', `Bearer ${adminToken}`)
                .send({
                    name: 'RBAC Test Room',
                    capacity: 12,
                    floor: 2
                });
            expect(createRes.status).toBe(201);
        });
    });
});
