const express = require('express');
const router = express.Router();
const Room = require('../models/room.model');
const { protect, restrictTo } = require('../middleware/admin');

/**
 * Create a new conference room (Admin only)
 */
router.post('/create', protect, restrictTo('admin'), async (req, res) => {
    try {
        const { name, capacity, floor, amenities, availability, description } = req.body;

        // Validate required fields
        if (!name || !capacity || floor === undefined) {
            return res.status(400).json({
                status: 'fail',
                message: 'Please provide name, capacity, and floor'
            });
        }

        // Check if room already exists
        const existingRoom = await Room.findOne({ name });
        if (existingRoom) {
            return res.status(400).json({
                status: 'fail',
                message: 'Room with this name already exists'
            });
        }

        // Create room
        const room = await Room.create({
            name,
            capacity,
            floor,
            amenities: amenities || [],
            availability: availability !== undefined ? availability : true,
            description,
            createdBy: req.user._id
        });

        res.status(201).json({
            status: 'success',
            message: 'Room created successfully',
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
 * Get all conference rooms
 */
router.get('/', protect, async (req, res) => {
    try {
        const rooms = await Room.find()
            .populate('createdBy', 'name email role');

        res.status(200).json({
            status: 'success',
            results: rooms.length,
            data: {
                rooms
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
 * Get a specific conference room
 */
router.get('/:id', protect, async (req, res) => {
    try {
        const room = await Room.findById(req.params.id)
            .populate('createdBy', 'name email role');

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

/**
 * Update a conference room (Admin only)
 */
router.patch('/:id', protect, restrictTo('admin'), async (req, res) => {
    try {
        const { name, capacity, floor, amenities, availability, description } = req.body;

        // Check if room exists
        const room = await Room.findById(req.params.id);
        if (!room) {
            return res.status(404).json({
                status: 'fail',
                message: 'Room not found'
            });
        }

        // Check if another room has the same name
        if (name && name !== room.name) {
            const existingRoom = await Room.findOne({ name });
            if (existingRoom) {
                return res.status(400).json({
                    status: 'fail',
                    message: 'Another room with this name already exists'
                });
            }
        }

        // Update room
        const updatedRoom = await Room.findByIdAndUpdate(
            req.params.id,
            {
                name: name || room.name,
                capacity: capacity || room.capacity,
                floor: floor !== undefined ? floor : room.floor,
                amenities: amenities !== undefined ? amenities : room.amenities,
                availability: availability !== undefined ? availability : room.availability,
                description: description || room.description
            },
            { new: true, runValidators: true }
        );

        res.status(200).json({
            status: 'success',
            message: 'Room updated successfully',
            data: {
                room: updatedRoom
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
 * Delete a conference room (Admin only)
 */
router.delete('/:id', protect, restrictTo('admin'), async (req, res) => {
    try {
        const room = await Room.findByIdAndDelete(req.params.id);

        if (!room) {
            return res.status(404).json({
                status: 'fail',
                message: 'Room not found'
            });
        }

        res.status(200).json({
            status: 'success',
            message: 'Room deleted successfully'
        });
    } catch (err) {
        res.status(400).json({
            status: 'fail',
            message: err.message
        });
    }
});

module.exports = router;
