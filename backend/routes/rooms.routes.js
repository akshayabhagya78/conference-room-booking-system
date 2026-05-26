const express = require('express');
const mongoose = require('mongoose');
const Room = require('../models/room.model');
const { authenticate, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

// Middleware to validate roomId parameter format
const validateRoomId = (req, res, next) => {
  const roomId = req.params.roomId;
  if (roomId && (roomId.length !== 24 || !/^[0-9a-fA-F]{24}$/.test(roomId))) {
    return res.status(404).json({
      status: 'fail',
      message: 'Invalid room ID format'
    });
  }
  next();
};

/**
 * @route   GET /api/rooms
 * @desc    Get all available rooms (public endpoint - visible to all users)
 * @access  Public
 */
router.get('/', async (req, res) => {
  try {
    const { capacity, location, amenities, sortBy = 'capacity' } = req.query;

    const filter = { isAvailable: true };

    if (capacity) {
      filter.capacity = { $gte: parseInt(capacity) };
    }

    if (location) {
      filter.location = { $regex: location, $options: 'i' };
    }

    if (amenities) {
      const amenitiesList = Array.isArray(amenities) ? amenities : [amenities];
      filter.amenities = { $all: amenitiesList };
    }

    // Define sort options
    const sortOptions = {
      'capacity': { capacity: 1 },
      'capacity-desc': { capacity: -1 },
      'price': { pricePerHour: 1 },
      'price-desc': { pricePerHour: -1 },
      'name': { name: 1 },
      'newest': { createdAt: -1 }
    };

    const sortObj = sortOptions[sortBy] || sortOptions['capacity'];

    const rooms = await Room.find(filter)
      .select('_id name capacity location amenities pricePerHour description imageUrl')
      .sort(sortObj)
      .limit(100);

    res.status(200).json({
      status: 'success',
      count: rooms.length,
      data: {
        rooms
      }
    });
  } catch (err) {
    res.status(500).json({
      status: 'fail',
      message: 'Error retrieving rooms',
      error: err.message
    });
  }
});

/**
 * @route   GET /api/admin/rooms
 * @desc    Get all conference rooms (admin only)
 * @access  Private (Admin)
 */
router.get('/admin', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { isAvailable, capacity } = req.query;
    
    // Build filter object
    const filter = {};
    if (isAvailable !== undefined) {
      filter.isAvailable = isAvailable === 'true';
    }
    if (capacity) {
      filter.capacity = { $gte: parseInt(capacity) };
    }

    const rooms = await Room.find(filter)
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({
      status: 'success',
      count: rooms.length,
      data: {
        rooms
      }
    });
  } catch (err) {
    res.status(500).json({
      status: 'fail',
      message: 'Error retrieving rooms',
      error: err.message
    });
  }
});

/**
 * @route   GET /api/admin/rooms/:roomId
 * @desc    Get a specific conference room by ID (admin only)
 * @access  Private (Admin)
 */
router.get('/admin/:roomId', validateRoomId, authenticate, authorize('admin'), async (req, res) => {
  try {
    const roomId = req.params.roomId;
    
    const room = await Room.findById(roomId)
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email');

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
    if (err.kind === 'ObjectId' || err.name === 'CastError') {
      return res.status(404).json({
        status: 'fail',
        message: 'Invalid room ID'
      });
    }
    res.status(500).json({
      status: 'fail',
      message: 'Error retrieving room',
      error: err.message
    });
  }
});

/**
 * @route   POST /api/admin/rooms
 * @desc    Create a new conference room (admin only)
 * @access  Private (Admin)
 */
router.post('/admin', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { name, capacity, location, amenities, pricePerHour, description, isAvailable, imageUrl } = req.body;

    // Validation
    if (!name || !capacity || !location || pricePerHour === undefined) {
      return res.status(400).json({
        status: 'fail',
        message: 'Please provide all required fields: name, capacity, location, pricePerHour'
      });
    }

    // Check if room with same name already exists
    const existingRoom = await Room.findOne({ name });
    if (existingRoom) {
      return res.status(400).json({
        status: 'fail',
        message: `Room with name "${name}" already exists`
      });
    }

    // Create new room
    const room = new Room({
      name,
      capacity: parseInt(capacity),
      location,
      amenities: amenities || [],
      pricePerHour: parseFloat(pricePerHour),
      description,
      isAvailable: isAvailable !== undefined ? isAvailable : true,
      imageUrl,
      createdBy: req.user._id,
      updatedBy: null
    });

    const savedRoom = await room.save();

    res.status(201).json({
      status: 'success',
      message: 'Room created successfully',
      data: {
        room: await savedRoom.populate('createdBy', 'name email')
      }
    });
  } catch (err) {
    // Handle Mongoose validation errors
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map(e => e.message);
      return res.status(400).json({
        status: 'fail',
        message: 'Validation error',
        errors: messages
      });
    }

    res.status(500).json({
      status: 'fail',
      message: 'Error creating room',
      error: err.message
    });
  }
});

/**
 * @route   PUT /api/admin/rooms/:roomId
 * @desc    Update a conference room (admin only)
 * @access  Private (Admin)
 */
router.put('/admin/:roomId', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { name, capacity, location, amenities, pricePerHour, description, isAvailable, imageUrl } = req.body;

    const room = await Room.findById(req.params.roomId);

    if (!room) {
      return res.status(404).json({
        status: 'fail',
        message: 'Room not found'
      });
    }

    // Check if new name is unique (if name is being changed)
    if (name && name !== room.name) {
      const existingRoom = await Room.findOne({ name });
      if (existingRoom) {
        return res.status(400).json({
          status: 'fail',
          message: `Room with name "${name}" already exists`
        });
      }
    }

    // Update fields
    if (name) room.name = name;
    if (capacity) room.capacity = parseInt(capacity);
    if (location) room.location = location;
    if (amenities) room.amenities = amenities;
    if (pricePerHour !== undefined) room.pricePerHour = parseFloat(pricePerHour);
    if (description) room.description = description;
    if (isAvailable !== undefined) room.isAvailable = isAvailable;
    if (imageUrl) room.imageUrl = imageUrl;
    
    room.updatedBy = req.user._id;
    room.updatedAt = new Date();

    const updatedRoom = await room.save();

    res.status(200).json({
      status: 'success',
      message: 'Room updated successfully',
      data: {
        room: await updatedRoom.populate([
          { path: 'createdBy', select: 'name email' },
          { path: 'updatedBy', select: 'name email' }
        ])
      }
    });
  } catch (err) {
    if (err.kind === 'ObjectId') {
      return res.status(404).json({
        status: 'fail',
        message: 'Invalid room ID'
      });
    }

    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map(e => e.message);
      return res.status(400).json({
        status: 'fail',
        message: 'Validation error',
        errors: messages
      });
    }

    res.status(500).json({
      status: 'fail',
      message: 'Error updating room',
      error: err.message
    });
  }
});

/**
 * @route   DELETE /api/admin/rooms/:roomId
 * @desc    Delete a conference room (admin only)
 * @access  Private (Admin)
 */
router.delete('/admin/:roomId', authenticate, authorize('admin'), async (req, res) => {
  try {
    const room = await Room.findByIdAndDelete(req.params.roomId);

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
    if (err.kind === 'ObjectId') {
      return res.status(404).json({
        status: 'fail',
        message: 'Invalid room ID'
      });
    }

    res.status(500).json({
      status: 'fail',
      message: 'Error deleting room',
      error: err.message
    });
  }
});

/**
 * @route   GET /api/rooms/search/available
 * @desc    Public endpoint for users to search available rooms with filters
 * @access  Private (User)
 */
router.get('/search/available', authenticate, async (req, res) => {
  try {
    const { capacity, amenities, date, startTime, endTime } = req.query;

    const filter = { isAvailable: true };

    if (capacity) {
      filter.capacity = { $gte: parseInt(capacity) };
    }

    if (amenities) {
      const amenitiesList = Array.isArray(amenities) ? amenities : [amenities];
      filter.amenities = { $in: amenitiesList };
    }

    const rooms = await Room.find(filter)
      .select('_id name capacity location amenities pricePerHour description imageUrl isAvailable')
      .sort({ capacity: 1 });

    res.status(200).json({
      status: 'success',
      count: rooms.length,
      data: {
        rooms
      }
    });
  } catch (err) {
    res.status(500).json({
      status: 'fail',
      message: 'Error searching rooms',
      error: err.message
    });
  }
});

/**
 * @route   POST /api/rooms/user-create
 * @desc    Allow users to create/request a new room
 * @access  Private (User)
 */
router.post('/user-create', authenticate, async (req, res) => {
  try {
    const { name, capacity, location, amenities, pricePerHour, description, imageUrl } = req.body;

    // Validation
    if (!name || !capacity || !location || pricePerHour === undefined) {
      return res.status(400).json({
        status: 'fail',
        message: 'Please provide all required fields: name, capacity, location, pricePerHour'
      });
    }

    // Check if room name already exists
    const existingRoom = await Room.findOne({ name });
    if (existingRoom) {
      return res.status(400).json({
        status: 'fail',
        message: 'A room with this name already exists'
      });
    }

    // Create room (available by default for user-created rooms)
    const room = await Room.create({
      name,
      capacity,
      location,
      amenities: amenities || [],
      pricePerHour,
      description: description || '',
      imageUrl: imageUrl || null,
      isAvailable: true,
      createdBy: req.user.id,
      updatedBy: req.user.id
    });

    await room.populate('createdBy', 'name email');

    res.status(201).json({
      status: 'success',
      message: 'Room created successfully',
      data: {
        room
      }
    });
  } catch (err) {
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map(e => e.message);
      return res.status(400).json({
        status: 'fail',
        message: 'Validation error',
        errors: messages
      });
    }

    res.status(500).json({
      status: 'fail',
      message: 'Error creating room',
      error: err.message
    });
  }
});

/**
 * @route   POST /api/rooms/check-availability
 * @desc    Check if a room is available for a specific time slot
 * @access  Private (User)
 */
router.post('/check-availability', authenticate, async (req, res) => {
  try {
    const { roomId, startTime, endTime } = req.body;

    if (!roomId || !startTime || !endTime) {
      return res.status(400).json({
        status: 'fail',
        message: 'Please provide roomId, startTime, and endTime'
      });
    }

    // Check if room exists
    const room = await Room.findById(roomId);
    if (!room) {
      return res.status(404).json({
        status: 'fail',
        message: 'Room not found'
      });
    }

    if (!room.isAvailable) {
      return res.status(200).json({
        status: 'success',
        available: false,
        message: 'Room is currently disabled',
        data: { room: { name: room.name, id: room._id } }
      });
    }

    // Import Booking model to check for conflicts
    const Booking = require('../models/booking.model');
    
    const start = new Date(startTime);
    const end = new Date(endTime);

    // Check for overlapping bookings
    const conflictingBookings = await Booking.find({
      room: roomId,
      status: { $in: ['confirmed', 'pending'] },
      $or: [
        { startTime: { $lt: end }, endTime: { $gt: start } }
      ]
    }).populate('user', 'name email');

    if (conflictingBookings.length > 0) {
      return res.status(200).json({
        status: 'success',
        available: false,
        message: 'Room is already booked for this time slot',
        data: {
          room: { name: room.name, id: room._id },
          conflicts: conflictingBookings.map(b => ({
            startTime: b.startTime,
            endTime: b.endTime,
            bookedBy: b.user.name
          }))
        }
      });
    }

    res.status(200).json({
      status: 'success',
      available: true,
      message: 'Room is available for booking',
      data: {
        room: {
          id: room._id,
          name: room.name,
          capacity: room.capacity,
          pricePerHour: room.pricePerHour,
          location: room.location,
          amenities: room.amenities
        }
      }
    });
  } catch (err) {
    console.error('Error checking availability:', err);
    res.status(500).json({
      status: 'fail',
      message: 'Error checking room availability',
      error: err.message
    });
  }
});

module.exports = router;
