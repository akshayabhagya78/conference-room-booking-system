const express = require('express');
const router = express.Router();
const { authenticate, adminOnly } = require('../middleware/auth.middleware');
const { validateBookingTimeMiddleware, validateBookingRequestBody, suggestAlternatives, validateBookingUpdate } = require('../middleware/bookingValidation.middleware');
const { validateBookingTime, findAlternativeSlots, findAlternativeRooms } = require('../utils/conflictDetection');
const Booking = require('../models/booking.model');
const Room = require('../models/room.model');

/**
 * CRBS-F-012: Book a room with details
 * CRBS-F-020: Prevent double-booking (enhanced validation layer)
 * CRBS-F-021: Suggest alternate rooms/times if conflict exists
 * CRBS-SR-003: Enforce RBAC for all roles
 */

// ==========================================
// GET ENDPOINTS
// ==========================================

/**
 * Get pending booking requests for approval (Admin only)
 * MUST come before /:bookingId route
 */
router.get('/admin/pending-requests', authenticate, adminOnly, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const pendingBookings = await Booking.find({ status: 'Pending' })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Booking.countDocuments({ status: 'Pending' });

    res.status(200).json({
      status: 'success',
      data: {
        total,
        page,
        pages: Math.ceil(total / limit),
        pendingBookings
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
 * CRBS-F-032: Get user's booking history
 */
router.get('/my-bookings', authenticate, async (req, res) => {
  try {
    const filters = { userId: req.user._id };
    
    // Add status filter if provided
    if (req.query.status) {
      filters.status = req.query.status;
    }
    
    const bookings = await Booking.find(filters)
      .sort({ startTime: -1 })
      .populate('roomId', 'name capacity location');

    res.status(200).json({
      status: 'success',
      data: {
        count: bookings.length,
        bookings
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
 * Get all bookings (Admin only)
 */
router.get('/', authenticate, adminOnly, async (req, res) => {
  try {
    const filters = {};
    if (req.query.status) filters.status = req.query.status;
    if (req.query.roomId) filters.roomId = req.query.roomId;
    
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const bookings = await Booking.find(filters)
      .sort({ startTime: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Booking.countDocuments(filters);

    res.status(200).json({
      status: 'success',
      data: {
        total,
        page,
        pages: Math.ceil(total / limit),
        bookings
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
 * Get booking by ID
 */
router.get('/:bookingId', authenticate, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.bookingId);

    if (!booking) {
      return res.status(404).json({
        status: 'fail',
        message: 'Booking not found'
      });
    }

    // Check authorization: user can view their own booking or admins can view any (support both field names)
    // Handle both ObjectId and populated object cases
    let bookingUserId;
    if (booking.userId) {
      bookingUserId = booking.userId._id ? booking.userId._id.toString() : booking.userId.toString();
    } else if (booking.user) {
      bookingUserId = booking.user._id ? booking.user._id.toString() : booking.user.toString();
    }
    
    const currentUserId = req.user._id.toString();
    if (bookingUserId !== currentUserId && req.user.role !== 'admin') {
      return res.status(403).json({
        status: 'fail',
        message: 'Not authorized to view this booking'
      });
    }

    res.status(200).json({
      status: 'success',
      data: { booking }
    });
  } catch (err) {
    res.status(500).json({
      status: 'fail',
      message: err.message
    });
  }
});

// ==========================================
// POST ENDPOINTS
// ==========================================

/**
 * Search available rooms for booking request
 * CRBS-F-010: Search rooms by date/time/capacity/amenities
 */
router.post('/search-availability', authenticate, async (req, res) => {
  try {
    const { startTime, endTime, capacity, amenities } = req.body;

    if (!startTime || !endTime) {
      return res.status(400).json({
        status: 'fail',
        message: 'Please provide startTime and endTime'
      });
    }

    const start = new Date(startTime);
    const end = new Date(endTime);

    if (end <= start) {
      return res.status(400).json({
        status: 'fail',
        message: 'End time must be after start time'
      });
    }

    // Find rooms with conflicts in given time slot
    const bookedRooms = await Booking.find({
      status: { $in: ['Pending', 'Confirmed'] },
      $or: [
        {
          startTime: { $lt: end },
          endTime: { $gt: start }
        }
      ]
    }).distinct('roomId');

    // Find available rooms
    const query = {
      isAvailable: true,
      _id: { $nin: bookedRooms }
    };

    if (capacity) {
      query.capacity = { $gte: capacity };
    }

    if (amenities && amenities.length > 0) {
      query.amenities = { $in: amenities };
    }

    const availableRooms = await Room.find(query).sort({ capacity: 1 });

    res.status(200).json({
      status: 'success',
      data: {
        count: availableRooms.length,
        availableRooms,
        timeSlot: {
          startTime: start,
          endTime: end,
          durationHours: (end - start) / (1000 * 60 * 60)
        }
      }
    });
  } catch (err) {
    res.status(400).json({
      status: 'fail',
      message: err.message
    });
  }
});

// ==========================================
// POST ENDPOINTS
// ==========================================

/**
 * Backward compatibility: Simple booking creation endpoint
 * Used by cancel/reschedule feature tests
 */
router.post('/', authenticate, async (req, res) => {
  try {
    const { roomId, startTime, endTime, purpose, attendees, notes } = req.body;

    // Validate required fields
    if (!roomId || !startTime || !endTime || !purpose || !attendees) {
      return res.status(400).json({
        status: 'fail',
        message: 'Please provide all required fields: roomId, startTime, endTime, purpose, attendees'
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

    // Parse and validate dates
    const start = new Date(startTime);
    const end = new Date(endTime);

    // Validate booking is not in the past (allow 5 second buffer for clock differences)
    const now = new Date();
    now.setSeconds(now.getSeconds() - 5);
    if (start < now) {
      return res.status(400).json({
        status: 'fail',
        message: 'Cannot create bookings in the past'
      });
    }

    // Validate end time is after start time
    if (end <= start) {
      return res.status(400).json({
        status: 'fail',
        message: 'End time must be after start time'
      });
    }

    // Validate attendees don't exceed room capacity
    if (attendees > room.capacity) {
      return res.status(400).json({
        status: 'fail',
        message: `Attendees (${attendees}) exceed room capacity (${room.capacity})`
      });
    }

    // Check for overlapping bookings
    const overlappingBooking = await Booking.findOne({
      roomId: roomId,
      status: { $in: ['Confirmed', 'confirmed', 'Pending', 'pending'] },
      $or: [
        { startTime: { $lt: end }, endTime: { $gt: start } }
      ]
    });

    if (overlappingBooking) {
      return res.status(400).json({
        status: 'fail',
        message: 'This time slot is already booked for this room'
      });
    }

    // Calculate total price
    const hours = Math.ceil((end - start) / (1000 * 60 * 60));
    const totalPrice = room.pricePerHour ? hours * room.pricePerHour : 0;

    // Create booking
    const booking = await Booking.create({
      room: roomId,
      roomId: roomId,
      user: req.user.id || req.user._id,
      userId: req.user._id || req.user.id,
      startTime: start,
      endTime: end,
      purpose,
      attendees,
      totalPrice,
      notes: notes || '',
      status: 'Confirmed'
    });

    res.status(201).json({
      status: 'success',
      data: {
        booking
      }
    });
  } catch (error) {
    console.error('Error creating booking:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || 'Error creating booking'
    });
  }
});

/**
 * CRBS-F-012: Create a new booking request
 * Enhanced version with full user/room relationship and validation
 * CRBS-F-020: Prevent double-booking with validation layer
 */
router.post('/create', authenticate, validateBookingRequestBody, validateBookingTimeMiddleware, async (req, res) => {
  try {
    const {
      roomId,
      title,
      description,
      startTime,
      endTime,
      purpose,
      attendees,
      notes,
      requirements
    } = req.body;

    // Validate required fields
    if (!roomId || !title || !startTime || !endTime) {
      return res.status(400).json({
        status: 'fail',
        message: 'Please provide roomId, title, startTime, and endTime'
      });
    }

    // Parse and validate dates
    const start = new Date(startTime);
    const end = new Date(endTime);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({
        status: 'fail',
        message: 'Invalid date format. Please provide valid ISO 8601 dates'
      });
    }

    // Validate booking is not in the past (allow 5 second buffer for clock differences)
    const now = new Date();
    now.setSeconds(now.getSeconds() - 5);
    if (start < now) {
      return res.status(400).json({
        status: 'fail',
        message: 'Cannot create bookings in the past'
      });
    }

    if (end <= start) {
      return res.status(400).json({
        status: 'fail',
        message: 'End time must be after start time'
      });
    }

    // Validate room exists and is available
    const room = await Room.findById(roomId);
    if (!room) {
      return res.status(404).json({
        status: 'fail',
        message: 'Room not found'
      });
    }

    if (!room.isAvailable) {
      return res.status(400).json({
        status: 'fail',
        message: 'Room is currently not available for booking'
      });
    }

    // Validate room capacity >= attendees
    const numAttendees = attendees || 1;
    if (numAttendees < 1 || numAttendees > room.capacity) {
      return res.status(400).json({
        status: 'fail',
        message: `Invalid attendee count. Room capacity is ${room.capacity}, but you requested ${numAttendees} attendees`
      });
    }

    // Check for time conflicts - enhanced conflict detection with suggestions
    const validation = await validateBookingTime(roomId, start, end);
    
    if (!validation.isValid) {
      // Get alternative suggestions
      const [alternativeSlots, alternativeRooms] = await Promise.all([
        findAlternativeSlots(roomId, start, end, 5),
        findAlternativeRooms(roomId, start, end, numAttendees)
      ]);

      return res.status(400).json({
        status: 'fail',
        message: validation.message,
        data: {
          conflicts: validation.conflicts.map(c => ({
            bookingId: c._id,
            title: c.title,
            startTime: c.startTime,
            endTime: c.endTime,
            status: c.status,
            duration: (c.endTime - c.startTime) / (1000 * 60),
            user: c.userId?.name
          })),
          suggestions: {
            availableTimeSlots: alternativeSlots.slice(0, 3),
            availableRooms: alternativeRooms.slice(0, 3),
            message: 'This time slot is not available. Check available alternatives above.'
          }
        }
      });
    }

    // Create booking request (automatically confirmed)
    const booking = await Booking.create({
      userId: req.user._id,
      roomId: roomId,
      title: title.trim(),
      description: (description || '').trim(),
      startTime: start,
      endTime: end,
      purpose: purpose || 'Meeting',
      attendees: numAttendees,
      notes: (notes || '').trim(),
      requirements: requirements || {},
      requestedBy: req.user._id,
      status: 'Confirmed',
      approvedBy: req.user._id,
      approvalDate: new Date()
    });

    // Populate full details with all references
    await booking.populate([
      {
        path: 'userId',
        select: 'name email role'
      },
      {
        path: 'roomId',
        select: 'name capacity location amenities pricePerHour description'
      },
      {
        path: 'requestedBy',
        select: 'name email role'
      }
    ]);

    res.status(201).json({
      status: 'success',
      message: 'Booking request created successfully',
      data: {
        booking,
        estimatedCost: room.pricePerHour * ((end - start) / (1000 * 60 * 60))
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
    res.status(400).json({
      status: 'fail',
      message: err.message
    });
  }
});

// ==========================================
// PUT ENDPOINTS
// ==========================================

/**
 * CRBS-F-030: Modify existing booking
 * Enhanced with conflict detection during updates
 */
router.put('/:bookingId', authenticate, validateBookingUpdate, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.bookingId);

    if (!booking) {
      return res.status(404).json({
        status: 'fail',
        message: 'Booking not found'
      });
    }

    // Only user who created booking or admin can modify
    // Handle both ObjectId and populated object cases
    let bookingUserId;
    if (booking.userId) {
      bookingUserId = booking.userId._id ? booking.userId._id.toString() : booking.userId.toString();
    } else if (booking.user) {
      bookingUserId = booking.user._id ? booking.user._id.toString() : booking.user.toString();
    }
    
    const currentUserId = req.user._id.toString();
    
    console.log('Update booking check:', {
      bookingUserId,
      currentUserId,
      userRole: req.user.role,
      match: bookingUserId === currentUserId
    });
    
    if (bookingUserId !== currentUserId && req.user.role !== 'admin') {
      return res.status(403).json({
        status: 'fail',
        message: 'Not authorized to modify this booking'
      });
    }

    // Cannot modify cancelled or completed bookings
    if (['Cancelled', 'Completed', 'No-show'].includes(booking.status)) {
      return res.status(400).json({
        status: 'fail',
        message: `Cannot modify ${booking.status} bookings`
      });
    }

    // If times are being updated, validate for conflicts
    if (req.body.startTime && req.body.endTime) {
      const newStart = new Date(req.body.startTime);
      const newEnd = new Date(req.body.endTime);
      
      // Validate time slot (exclude current booking)
      const timeValidation = await validateBookingTime(booking.roomId, newStart, newEnd, req.params.bookingId);
      
      if (!timeValidation.isValid) {
        // Get alternatives
        const [alternativeSlots, alternativeRooms] = await Promise.all([
          findAlternativeSlots(booking.roomId, newStart, newEnd, 3),
          findAlternativeRooms(booking.roomId, newStart, newEnd)
        ]);

        return res.status(409).json({
          status: 'fail',
          message: 'New time slot has conflicts',
          data: {
            conflicts: timeValidation.conflicts,
            suggestions: {
              availableTimeSlots: alternativeSlots.slice(0, 3),
              availableRooms: alternativeRooms.slice(0, 2)
            }
          }
        });
      }
    }

    // Update allowed fields
    const updateFields = ['title', 'description', 'startTime', 'endTime', 'purpose', 'attendees', 'notes', 'requirements'];
    updateFields.forEach(field => {
      if (req.body[field] !== undefined) {
        booking[field] = req.body[field];
      }
    });

    await booking.save();

    res.status(200).json({
      status: 'success',
      message: 'Booking updated successfully',
      data: { booking }
    });
  } catch (err) {
    res.status(400).json({
      status: 'fail',
      message: err.message
    });
  }
});

// ==========================================
// DELETE ENDPOINTS
// ==========================================

/**
 * CRBS-F-031: Cancel booking and free slot
 */
router.delete('/:bookingId', authenticate, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.bookingId);

    if (!booking) {
      return res.status(404).json({
        status: 'fail',
        message: 'Booking not found'
      });
    }

    // Only user who created booking or admin can cancel
    // Handle both ObjectId and populated object cases
    let bookingUserId;
    if (booking.userId) {
      bookingUserId = booking.userId._id ? booking.userId._id.toString() : booking.userId.toString();
    } else if (booking.user) {
      bookingUserId = booking.user._id ? booking.user._id.toString() : booking.user.toString();
    }
    
    const currentUserId = req.user._id.toString();
    
    console.log('Delete booking check:', {
      bookingUserId,
      currentUserId,
      userRole: req.user.role,
      match: bookingUserId === currentUserId
    });
    
    if (bookingUserId !== currentUserId && req.user.role !== 'admin') {
      return res.status(403).json({
        status: 'fail',
        message: 'Not authorized to cancel this booking'
      });
    }

    // Cannot cancel already cancelled/completed bookings
    if (['Cancelled', 'Completed', 'No-show'].includes(booking.status)) {
      return res.status(400).json({
        status: 'fail',
        message: 'This booking is already ' + booking.status.toLowerCase()
      });
    }

    // Mark as cancelled
    booking.status = 'Cancelled';
    booking.cancellationReason = req.body.reason || '';
    booking.cancelledAt = new Date();
    await booking.save();

    res.status(200).json({
      status: 'success',
      message: 'Booking cancelled successfully',
      data: { booking }
    });
  } catch (err) {
    res.status(400).json({
      status: 'fail',
      message: err.message
    });
  }
});

// ==========================================
// ADMIN ONLY ENDPOINTS
// ==========================================

/**
 * Admin: Approve booking request
 * CRBS-F-020: Prevent double-booking (final validation before approval)
 */
router.post('/:bookingId/approve', authenticate, adminOnly, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.bookingId);

    if (!booking) {
      return res.status(404).json({
        status: 'fail',
        message: 'Booking not found'
      });
    }

    if (booking.status !== 'Pending') {
      return res.status(400).json({
        status: 'fail',
        message: `Cannot approve a ${booking.status} booking`
      });
    }

    // Final conflict check before approval - only check against CONFIRMED bookings
    const conflicts = await Booking.find({
      roomId: booking.roomId,
      status: { $in: ['Confirmed'] },
      _id: { $ne: booking._id },
      $or: [
        {
          startTime: { $lt: booking.endTime },
          endTime: { $gt: booking.startTime }
        }
      ]
    });

    if (conflicts.length > 0) {
      return res.status(409).json({
        status: 'fail',
        message: 'Cannot approve: Room now has conflicting confirmed bookings',
        data: {
          conflicts: conflicts.map(c => ({
            bookingId: c._id,
            title: c.title,
            startTime: c.startTime,
            endTime: c.endTime,
            status: c.status
          }))
        }
      });
    }

    booking.status = 'Confirmed';
    booking.approvedBy = req.user._id;
    booking.approvalDate = new Date();
    await booking.save();

    // Populate all relationships
    await booking.populate([
      {
        path: 'userId',
        select: 'name email'
      },
      {
        path: 'roomId',
        select: 'name capacity location'
      },
      {
        path: 'approvedBy',
        select: 'name email'
      }
    ]);

    res.status(200).json({
      status: 'success',
      message: 'Booking approved successfully',
      data: { booking }
    });
  } catch (err) {
    res.status(400).json({
      status: 'fail',
      message: err.message
    });
  }
});

/**
 * Admin: Reject booking request
 */
router.post('/:bookingId/reject', authenticate, adminOnly, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.bookingId);

    if (!booking) {
      return res.status(404).json({
        status: 'fail',
        message: 'Booking not found'
      });
    }

    if (booking.status !== 'Pending') {
      return res.status(400).json({
        status: 'fail',
        message: `Cannot reject a ${booking.status} booking`
      });
    }

    booking.status = 'Cancelled';
    booking.cancellationReason = req.body.reason || 'Rejected by admin';
    booking.cancelledAt = new Date();
    await booking.save();

    res.status(200).json({
      status: 'success',
      message: 'Booking rejected successfully',
      data: { booking }
    });
  } catch (err) {
    res.status(400).json({
      status: 'fail',
      message: err.message
    });
  }
});

/**
 * Admin: Mark booking as completed
 */
router.post('/:bookingId/complete', authenticate, adminOnly, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.bookingId);

    if (!booking) {
      return res.status(404).json({
        status: 'fail',
        message: 'Booking not found'
      });
    }

    if (!['Pending', 'Confirmed'].includes(booking.status)) {
      return res.status(400).json({
        status: 'fail',
        message: `Cannot complete a ${booking.status} booking`
      });
    }

    booking.status = 'Completed';
    await booking.save();

    res.status(200).json({
      status: 'success',
      message: 'Booking marked as completed',
      data: { booking }
    });
  } catch (err) {
    res.status(400).json({
      status: 'fail',
      message: err.message
    });
  }
});

/**
 * Get booking statistics (Admin only)
 */
router.get('/admin/statistics', authenticate, adminOnly, async (req, res) => {
  try {
    const stats = await Booking.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const totalBookings = await Booking.countDocuments();
    const thisMonthBookings = await Booking.countDocuments({
      createdAt: {
        $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        $lt: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1)
      }
    });

    res.status(200).json({
      status: 'success',
      data: {
        totalBookings,
        thisMonthBookings,
        byStatus: stats
      }
    });
  } catch (err) {
    res.status(500).json({
      status: 'fail',
      message: err.message
    });
  }
});

// ==========================================
// CANCEL & RESCHEDULE ENDPOINTS (Feature Branch)
// ==========================================

/**
 * Cancel a booking
 * CRBS-F-031: Cancel booking with reason
 */
router.patch('/:bookingId/cancel', authenticate, async (req, res) => {
  try {
    const { reason } = req.body;

    const booking = await Booking.findById(req.params.bookingId);

    if (!booking) {
      return res.status(404).json({
        status: 'fail',
        message: 'Booking not found'
      });
    }

    // Check if user owns the booking or is admin (support both field names)
    // Handle both ObjectId and populated object cases
    let bookingUserId;
    if (booking.userId) {
      bookingUserId = booking.userId._id ? booking.userId._id.toString() : booking.userId.toString();
    } else if (booking.user) {
      bookingUserId = booking.user._id ? booking.user._id.toString() : booking.user.toString();
    }
    
    const currentUserId = req.user._id.toString();
    
    console.log('Cancel booking check:', {
      bookingUserId,
      currentUserId,
      userRole: req.user.role,
      match: bookingUserId === currentUserId
    });
    
    if (bookingUserId !== currentUserId && req.user.role !== 'admin') {
      return res.status(403).json({
        status: 'fail',
        message: 'You do not have permission to cancel this booking'
      });
    }

    // Check if booking is already cancelled (support both status formats)
    if (booking.status.toLowerCase() === 'cancelled') {
      return res.status(400).json({
        status: 'fail',
        message: 'Booking is already cancelled'
      });
    }

    // Check if booking is completed
    if (booking.status.toLowerCase() === 'completed') {
      return res.status(400).json({
        status: 'fail',
        message: 'Cannot cancel a completed booking'
      });
    }

    // Update booking status
    booking.status = 'Cancelled';
    booking.cancelledAt = new Date();
    booking.cancellationReason = reason || 'No reason provided';
    await booking.save();

    res.status(200).json({
      status: 'success',
      message: 'Booking cancelled successfully',
      data: {
        booking
      }
    });
  } catch (error) {
    console.error('Error cancelling booking:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error cancelling booking'
    });
  }
});

/**
 * Reschedule a booking
 * CRBS-F-032: Reschedule booking to new time slot
 */
router.post('/:bookingId/reschedule', authenticate, async (req, res) => {
  try {
    const { startTime, endTime, reason } = req.body;

    if (!startTime || !endTime) {
      return res.status(400).json({
        status: 'fail',
        message: 'Please provide new startTime and endTime'
      });
    }

    // Validate maximum booking duration (7 days = 168 hours)
    const start = new Date(startTime);
    const end = new Date(endTime);
    const durationHours = (end - start) / (1000 * 60 * 60);
    
    if (durationHours > 168) {
      return res.status(400).json({
        status: 'fail',
        message: 'Booking cannot exceed 7 days (168 hours)'
      });
    }

    const originalBooking = await Booking.findById(req.params.bookingId);

    if (!originalBooking) {
      return res.status(404).json({
        status: 'fail',
        message: 'Booking not found'
      });
    }

    // Check if user owns the booking or is admin (support both field names)
    // Handle both ObjectId and populated object cases
    let bookingUserId;
    if (originalBooking.userId) {
      bookingUserId = originalBooking.userId._id ? originalBooking.userId._id.toString() : originalBooking.userId.toString();
    } else if (originalBooking.user) {
      bookingUserId = originalBooking.user._id ? originalBooking.user._id.toString() : originalBooking.user.toString();
    }
    
    const currentUserId = req.user._id.toString();
    
    console.log('Reschedule booking check:', {
      bookingUserId,
      currentUserId,
      userRole: req.user.role,
      match: bookingUserId === currentUserId
    });
    
    if (bookingUserId !== currentUserId && req.user.role !== 'admin') {
      return res.status(403).json({
        status: 'fail',
        message: 'You do not have permission to reschedule this booking'
      });
    }

    // Check if booking is already cancelled
    if (originalBooking.status.toLowerCase() === 'cancelled') {
      return res.status(400).json({
        status: 'fail',
        message: 'Cannot reschedule a cancelled booking'
      });
    }

    // Check if booking is completed
    if (originalBooking.status.toLowerCase() === 'completed') {
      return res.status(400).json({
        status: 'fail',
        message: 'Cannot reschedule a completed booking'
      });
    }

    // Validate new times
    const newStart = new Date(startTime);
    const newEnd = new Date(endTime);

    if (newStart >= newEnd) {
      return res.status(400).json({
        status: 'fail',
        message: 'End time must be after start time'
      });
    }

    if (newStart < new Date()) {
      return res.status(400).json({
        status: 'fail',
        message: 'Cannot reschedule to a past time'
      });
    }

    // Check for overlapping bookings (excluding the current booking being rescheduled)
    const bookingRoomId = originalBooking.room || originalBooking.roomId;
    const overlappingBookings = await Booking.find({
      $or: [
        { room: bookingRoomId },
        { roomId: bookingRoomId }
      ],
      _id: { $ne: req.params.bookingId },
      status: { $in: ['pending', 'confirmed', 'Pending', 'Confirmed'] },
      $or: [
        { startTime: { $lt: newEnd }, endTime: { $gt: newStart } }
      ]
    });

    if (overlappingBookings.length > 0) {
      return res.status(400).json({
        status: 'fail',
        message: 'Room is already booked for the selected time slot. Please choose a different time.'
      });
    }

    // Get room details
    const room = await Room.findById(bookingRoomId);
    const hours = Math.ceil((newEnd - newStart) / (1000 * 60 * 60));
    const totalPrice = room.pricePerHour ? hours * room.pricePerHour : 0;

    // Create new booking with rescheduled details
    const newBookingData = {
      startTime: newStart,
      endTime: newEnd,
      purpose: originalBooking.purpose,
      attendees: originalBooking.attendees,
      totalPrice,
      notes: `Rescheduled from ${originalBooking.startTime.toISOString()}. ${reason || ''}`,
      status: 'Confirmed',
      rescheduledFrom: originalBooking._id
    };

    // Set both field names for compatibility
    if (originalBooking.room) newBookingData.room = originalBooking.room;
    if (originalBooking.roomId) newBookingData.roomId = originalBooking.roomId;
    if (originalBooking.user) newBookingData.user = originalBooking.user;
    if (originalBooking.userId) newBookingData.userId = originalBooking.userId;
    if (originalBooking.title) newBookingData.title = originalBooking.title;

    const newBooking = await Booking.create(newBookingData);

    // Update original booking
    originalBooking.status = 'Cancelled';
    originalBooking.cancelledAt = new Date();
    originalBooking.cancellationReason = `Rescheduled to new time slot. ${reason || ''}`;
    originalBooking.rescheduledTo = newBooking._id;
    await originalBooking.save();

    res.status(200).json({
      status: 'success',
      message: 'Booking rescheduled successfully',
      data: {
        booking: newBooking,
        originalBooking: {
          _id: originalBooking._id,
          status: originalBooking.status,
          rescheduledTo: originalBooking.rescheduledTo
        }
      }
    });
  } catch (error) {
    if (error.statusCode === 400) {
      return res.status(400).json({
        status: 'fail',
        message: error.message
      });
    }
    console.error('Error rescheduling booking:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error rescheduling booking'
    });
  }
});

module.exports = router;
