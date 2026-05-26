/**
 * Booking Validation Middleware
 * CRBS-F-020: Prevent double-booking validation layer
 * 
 * Middleware functions for validating booking requests at the API layer
 * to prevent double bookings and enforce business rules.
 */

const { validateBookingTime, findAlternativeSlots, findAlternativeRooms } = require('../utils/conflictDetection');

/**
 * Middleware: Validate booking time and detect conflicts
 * Applied to POST /bookings/create and PUT /:bookingId endpoints
 * 
 * @param {Request} req - Express request object
 * @param {Response} res - Express response object
 * @param {Function} next - Express next middleware function
 */
const validateBookingTimeMiddleware = async (req, res, next) => {
  try {
    const { roomId, startTime, endTime } = req.body;
    const bookingId = req.params.bookingId || null;

    // Skip if no time data provided (will be caught by other validators)
    if (!roomId || !startTime || !endTime) {
      return next();
    }

    const start = new Date(startTime);
    const end = new Date(endTime);

    // Validate date format
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({
        status: 'fail',
        message: 'Invalid date format. Please provide valid ISO 8601 dates'
      });
    }

    // Use the conflict detection utility
    const validation = await validateBookingTime(roomId, start, end, bookingId);

    if (!validation.isValid) {
      // Provide conflict details and suggestions
      return res.status(409).json({
        status: 'fail',
        message: validation.message,
        data: {
          conflicts: validation.conflicts,
          suggestions: {
            alternateTimesAvailable: true,
            alternateRoomsAvailable: true
          }
        }
      });
    }

    // Store validation result in request for later use
    req.bookingValidation = validation;
    next();
  } catch (error) {
    return res.status(500).json({
      status: 'fail',
      message: 'Validation error: ' + error.message
    });
  }
};

/**
 * Middleware: Validate request body for booking creation
 * 
 * @param {Request} req - Express request object
 * @param {Response} res - Express response object
 * @param {Function} next - Express next middleware function
 */
const validateBookingRequestBody = async (req, res, next) => {
  try {
    const { roomId, title, startTime, endTime, purpose, attendees } = req.body;

    // Check required fields
    const requiredFields = ['roomId', 'title', 'startTime', 'endTime'];
    const missingFields = requiredFields.filter(field => !req.body[field]);

    if (missingFields.length > 0) {
      return res.status(400).json({
        status: 'fail',
        message: 'Validation error',
        errors: {
          missingFields: missingFields,
          message: `Please provide: ${missingFields.join(', ')}`
        }
      });
    }

    // Validate title length
    if (title && (title.length < 3 || title.length > 100)) {
      return res.status(400).json({
        status: 'fail',
        message: 'Title must be between 3 and 100 characters'
      });
    }

    // Validate date format
    const start = new Date(startTime);
    const end = new Date(endTime);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({
        status: 'fail',
        message: 'Invalid date format. Use ISO 8601 format (e.g., 2024-01-15T09:00:00)'
      });
    }

    // Validate time relationship
    if (end <= start) {
      return res.status(400).json({
        status: 'fail',
        message: 'End time must be after start time'
      });
    }

    // Validate minimum booking duration (30 minutes)
    const durationMs = end - start;
    const minDurationMs = 30 * 60 * 1000; // 30 minutes
    if (durationMs < minDurationMs) {
      return res.status(400).json({
        status: 'fail',
        message: 'Booking duration must be at least 30 minutes'
      });
    }

    // Validate maximum booking duration (8 hours)
    const maxDurationMs = 8 * 60 * 60 * 1000;
    if (durationMs > maxDurationMs) {
      return res.status(400).json({
        status: 'fail',
        message: 'Booking duration cannot exceed 8 hours'
      });
    }

    // Validate purpose if provided
    const validPurposes = ['Meeting', 'Conference', 'Training', 'Interview', 'Presentation', 'Discussion', 'Other'];
    if (purpose && !validPurposes.includes(purpose)) {
      return res.status(400).json({
        status: 'fail',
        message: `Purpose must be one of: ${validPurposes.join(', ')}`
      });
    }

    // Validate attendees if provided
    if (attendees !== undefined) {
      if (!Number.isInteger(attendees) || attendees < 1 || attendees > 1000) {
        return res.status(400).json({
          status: 'fail',
          message: 'Attendees must be between 1 and 1000'
        });
      }
    }

    next();
  } catch (error) {
    return res.status(500).json({
      status: 'fail',
      message: 'Request validation error: ' + error.message
    });
  }
};

/**
 * Middleware: Suggest alternatives when conflict is detected
 * This middleware is called when a conflict is found
 * 
 * @param {Request} req - Express request object
 * @param {Response} res - Express response object
 */
const suggestAlternatives = async (req, res, conflicts) => {
  try {
    const { roomId, startTime, endTime } = req.body;
    const start = new Date(startTime);
    const end = new Date(endTime);

    // Find alternative time slots
    const alternativeSlots = await findAlternativeSlots(roomId, start, end, 5);

    // Find alternative rooms
    const alternativeRooms = await findAlternativeRooms(roomId, start, end);

    return {
      conflicts,
      suggestions: {
        alternativeTimeSlots: alternativeSlots.slice(0, 3),
        alternativeRooms: alternativeRooms.slice(0, 3),
        message: 'This time slot is not available. Consider these alternatives:'
      }
    };
  } catch (error) {
    console.error('Error suggesting alternatives:', error);
    return {
      conflicts,
      suggestions: {
        message: 'Time slot not available. Please choose a different time.'
      }
    };
  }
};

/**
 * Middleware: Validate booking update (modify booking)
 * Ensures updates don't cause conflicts
 * 
 * @param {Request} req - Express request object
 * @param {Response} res - Express response object
 * @param {Function} next - Express next middleware function
 */
const validateBookingUpdate = async (req, res, next) => {
  try {
    const { startTime, endTime } = req.body;
    const bookingId = req.params.bookingId;

    // Only validate if time fields are being updated
    if (!startTime && !endTime) {
      return next();
    }

    if (!startTime || !endTime) {
      return res.status(400).json({
        status: 'fail',
        message: 'When updating time, both startTime and endTime must be provided'
      });
    }

    const start = new Date(startTime);
    const end = new Date(endTime);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({
        status: 'fail',
        message: 'Invalid date format'
      });
    }

    if (end <= start) {
      return res.status(400).json({
        status: 'fail',
        message: 'End time must be after start time'
      });
    }

    // Validate duration constraints
    const durationMs = end - start;
    if (durationMs < 30 * 60 * 1000) {
      return res.status(400).json({
        status: 'fail',
        message: 'Booking duration must be at least 30 minutes'
      });
    }

    if (durationMs > 8 * 60 * 60 * 1000) {
      return res.status(400).json({
        status: 'fail',
        message: 'Booking duration cannot exceed 8 hours'
      });
    }

    next();
  } catch (error) {
    return res.status(500).json({
      status: 'fail',
      message: 'Update validation error: ' + error.message
    });
  }
};

module.exports = {
  validateBookingTimeMiddleware,
  validateBookingRequestBody,
  suggestAlternatives,
  validateBookingUpdate
};
