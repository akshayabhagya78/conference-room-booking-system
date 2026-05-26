const express = require('express');
const router = express.Router();
const { authenticate, adminOnly } = require('../middleware/auth.middleware');
const Room = require('../models/room.model');

/**
 * Middleware to validate room ID format
 */
const validateRoomId = (req, res, next) => {
    const roomId = req.params.roomId;
    if (roomId && (roomId.length !== 24 || !/^[0-9a-fA-F]{24}$/.test(roomId))) {
        return res.status(404).json({
            status: 'fail',
            message: 'Room not found'
        });
    }
    next();
};

/**
 * Admin Routes for Conference Room Management
 * CRBS-F-050: Add/edit/remove conference rooms
 * CRBS-SR-003: Enforce RBAC for all roles
 */

/**
 * CRBS-F-050: Get all rooms (Admin only)
 */
router.get('/rooms', authenticate, adminOnly, async (req, res) => {
    try {
        const rooms = await Room.find().populate('createdBy', 'name email').populate('updatedBy', 'name email');
        
        res.status(200).json({
            status: 'success',
            data: {
                rooms
            }
        });
    } catch (err) {
        res.status(500).json({
            status: 'fail',
            message: err.message
        });
    }
});

/**
 * CRBS-F-050: Create new room (Admin only)
 */
router.post('/rooms', authenticate, adminOnly, async (req, res) => {
    try {
        const { name, capacity, amenities, location, pricePerHour, description, isAvailable } = req.body;

        // Validate required fields
        if (!name || !capacity || !location || pricePerHour === undefined) {
            return res.status(400).json({
                status: 'fail',
                message: 'Please provide name, capacity, location, and pricePerHour'
            });
        }

        // Check for duplicate room name
        const existingRoom = await Room.findOne({ name: { $regex: new RegExp(`^${name}$`, 'i') } });
        if (existingRoom) {
            return res.status(400).json({
                status: 'fail',
                message: 'Room with this name already exists'
            });
        }

        const newRoom = await Room.create({
            name,
            capacity: parseInt(capacity),
            amenities: amenities || [],
            location,
            pricePerHour: parseFloat(pricePerHour),
            description: description || '',
            isAvailable: isAvailable !== false,
            createdBy: req.user._id
        });

        await newRoom.populate('createdBy', 'name email');

        res.status(201).json({
            status: 'success',
            message: 'Room created successfully',
            data: {
                room: newRoom
            }
        });
    } catch (err) {
        res.status(400).json({
            status: 'fail',
            message: err.message
        });
    }
});

/**
 * CRBS-F-050: Update room (Admin only)
 */
router.put('/rooms/:roomId', validateRoomId, authenticate, adminOnly, async (req, res) => {
    try {
        const { roomId } = req.params;
        const { name, capacity, amenities, location, pricePerHour, description, isAvailable } = req.body;

        // Find room
        const room = await Room.findById(roomId);
        if (!room) {
            return res.status(404).json({
                status: 'fail',
                message: 'Room not found'
            });
        }

        // Check for duplicate name (excluding current room)
        if (name && name !== room.name) {
            const existingRoom = await Room.findOne({ 
                name: { $regex: new RegExp(`^${name}$`, 'i') },
                _id: { $ne: roomId }
            });
            if (existingRoom) {
                return res.status(400).json({
                    status: 'fail',
                    message: 'Another room with this name already exists'
                });
            }
        }

        // Update fields
        if (name) room.name = name;
        if (capacity) room.capacity = parseInt(capacity);
        if (amenities) room.amenities = amenities;
        if (location) room.location = location;
        if (pricePerHour !== undefined) room.pricePerHour = parseFloat(pricePerHour);
        if (description !== undefined) room.description = description;
        if (isAvailable !== undefined) room.isAvailable = isAvailable;
        
        room.updatedBy = req.user._id;
        room.updatedAt = new Date();

        await room.save();
        await room.populate('updatedBy', 'name email');

        res.status(200).json({
            status: 'success',
            message: 'Room updated successfully',
            data: {
                room
            }
        });
    } catch (err) {
        res.status(400).json({
            status: 'fail',
            message: err.message
        });
    }
});

/**
 * CRBS-F-050: Delete room (Admin only)
 */
router.delete('/rooms/:roomId', validateRoomId, authenticate, adminOnly, async (req, res) => {
    try {
        const { roomId } = req.params;

        const room = await Room.findByIdAndDelete(roomId);
        if (!room) {
            return res.status(404).json({
                status: 'fail',
                message: 'Room not found'
            });
        }

        res.status(200).json({
            status: 'success',
            message: 'Room deleted successfully',
            data: {
                room
            }
        });
    } catch (err) {
        res.status(400).json({
            status: 'fail',
            message: err.message
        });
    }
});

/**
 * CRBS-F-051: Get room details (Admin can view any room)
 */
router.get('/rooms/:roomId', validateRoomId, authenticate, adminOnly, async (req, res) => {
    try {
        const { roomId } = req.params;

        const room = await Room.findById(roomId).populate('createdBy', 'name email').populate('updatedBy', 'name email');
        if (!room) {
            return res.status(404).json({
                status: 'fail',
                message: 'Room not found'
            });
        }

        res.status(200).json({
            status: 'success',
            data: {
                room
            }
        });
    } catch (err) {
        res.status(400).json({
            status: 'fail',
            message: err.message
        });
    }
});

module.exports = router;
