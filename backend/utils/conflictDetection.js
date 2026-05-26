/**
 * Conflict Detection Utility Module
 * CRBS-F-020: Prevent double-booking (conflict detection)
 * CRBS-F-021: Suggest alternate rooms/times if conflict exists
 * 
 * Provides utility functions for detecting booking conflicts and managing
 * overlapping time slots in the conference room booking system.
 */

const Booking = require('../models/booking.model');
const Room = require('../models/room.model');

/**
 * Check if two time ranges overlap
 * @param {Date} start1 - Start time of first range
 * @param {Date} end1 - End time of first range
 * @param {Date} start2 - Start time of second range
 * @param {Date} end2 - End time of second range
 * @returns {boolean} - True if ranges overlap
 */
function timeRangesOverlap(start1, end1, start2, end2) {
  return start1 < end2 && end1 > start2;
}

/**
 * Find all booking conflicts for a specific room and time slot
 * CRBS-F-020: Detect conflicts for prevention
 * 
 * @param {string} roomId - MongoDB ObjectId of the room
 * @param {Date} startTime - Requested start time
 * @param {Date} endTime - Requested end time
 * @param {string} excludeBookingId - Booking ID to exclude (for updates)
 * @returns {Promise<Array>} - Array of conflicting bookings
 */
async function findConflicts(roomId, startTime, endTime, excludeBookingId = null) {
  try {
    const query = {
      roomId: roomId,
      status: { $in: ['Pending', 'Confirmed'] },
      $or: [
        {
          startTime: { $lt: endTime },
          endTime: { $gt: startTime }
        }
      ]
    };

    // Exclude current booking if updating
    if (excludeBookingId) {
      query._id = { $ne: excludeBookingId };
    }

    const conflicts = await Booking.find(query)
      .populate('userId', 'name email')
      .populate('roomId', 'name capacity location')
      .sort({ startTime: 1 });

    return conflicts;
  } catch (error) {
    throw new Error(`Error checking conflicts: ${error.message}`);
  }
}

/**
 * Validate booking time against all existing bookings
 * CRBS-F-020: Comprehensive conflict validation
 * 
 * @param {string} roomId - MongoDB ObjectId of the room
 * @param {Date} startTime - Requested start time
 * @param {Date} endTime - Requested end time
 * @param {string} excludeBookingId - Booking ID to exclude (optional)
 * @returns {Promise<Object>} - Validation result with conflicts array
 */
async function validateBookingTime(roomId, startTime, endTime, excludeBookingId = null) {
  try {
    // Basic time validation
    if (endTime <= startTime) {
      return {
        isValid: false,
        message: 'End time must be after start time',
        conflicts: []
      };
    }

    // Check for conflicts with existing bookings
    const conflicts = await findConflicts(roomId, startTime, endTime, excludeBookingId);

    if (conflicts.length > 0) {
      return {
        isValid: false,
        message: 'Room is not available for the selected time slot',
        conflicts: conflicts.map(c => ({
          bookingId: c._id,
          title: c.title,
          startTime: c.startTime,
          endTime: c.endTime,
          status: c.status,
          user: c.userId?.name || 'Unknown',
          durationMinutes: (c.endTime - c.startTime) / (1000 * 60)
        }))
      };
    }

    return {
      isValid: true,
      message: 'Time slot is available',
      conflicts: []
    };
  } catch (error) {
    throw new Error(`Validation error: ${error.message}`);
  }
}

/**
 * Find available alternative time slots for a room
 * CRBS-F-021: Suggest alternate times if conflict exists
 * 
 * @param {string} roomId - MongoDB ObjectId of the room
 * @param {Date} requestedStart - Originally requested start time
 * @param {Date} requestedEnd - Originally requested end time
 * @param {number} daysAhead - Number of days to search (default: 3)
 * @returns {Promise<Array>} - Array of available time slots
 */
async function findAlternativeSlots(roomId, requestedStart, requestedEnd, daysAhead = 3) {
  try {
    const durationMs = requestedEnd - requestedStart;
    const alternatives = [];
    const businessHours = { start: 9, end: 18 }; // 9 AM to 6 PM

    // Search for alternative slots
    for (let day = 0; day <= daysAhead; day++) {
      const searchDate = new Date(requestedStart);
      searchDate.setDate(searchDate.getDate() + day);
      searchDate.setHours(businessHours.start, 0, 0, 0);

      const dayEnd = new Date(searchDate);
      dayEnd.setHours(businessHours.end, 0, 0, 0);

      // Check hour-by-hour slots
      let currentStart = new Date(searchDate);
      while (currentStart < dayEnd) {
        const currentEnd = new Date(currentStart.getTime() + durationMs);

        if (currentEnd <= dayEnd) {
          // Check if this slot is available
          const conflicts = await findConflicts(roomId, currentStart, currentEnd);
          if (conflicts.length === 0) {
            alternatives.push({
              startTime: new Date(currentStart),
              endTime: new Date(currentEnd),
              durationMinutes: (currentEnd - currentStart) / (1000 * 60)
            });

            // Return top 5 alternatives
            if (alternatives.length >= 5) {
              return alternatives;
            }
          }
        }

        // Move to next hour
        currentStart.setHours(currentStart.getHours() + 1);
      }
    }

    return alternatives;
  } catch (error) {
    throw new Error(`Error finding alternatives: ${error.message}`);
  }
}

/**
 * Find available alternative rooms for a specific time slot
 * CRBS-F-021: Suggest alternate rooms if conflict exists
 * 
 * @param {string} currentRoomId - ID of the conflicted room
 * @param {Date} startTime - Required start time
 * @param {Date} endTime - Required end time
 * @param {number} minCapacity - Minimum room capacity (optional)
 * @returns {Promise<Array>} - Array of available alternative rooms
 */
async function findAlternativeRooms(currentRoomId, startTime, endTime, minCapacity = 2) {
  try {
    // Get current room to match capacity if not specified
    const currentRoom = await Room.findById(currentRoomId);
    const requiredCapacity = Math.max(minCapacity, currentRoom?.capacity || minCapacity);

    // Find rooms with no conflicts in the given time slot
    const bookedRooms = await Booking.find({
      status: { $in: ['Pending', 'Confirmed'] },
      $or: [
        {
          startTime: { $lt: endTime },
          endTime: { $gt: startTime }
        }
      ]
    }).distinct('roomId');

    // Find available rooms with sufficient capacity
    const availableRooms = await Room.find({
      isAvailable: true,
      capacity: { $gte: requiredCapacity },
      _id: { $nin: bookedRooms, $ne: currentRoomId }
    })
      .sort({ capacity: 1 })
      .limit(5);

    return availableRooms.map(room => ({
      roomId: room._id,
      name: room.name,
      capacity: room.capacity,
      location: room.location,
      amenities: room.amenities,
      pricePerHour: room.pricePerHour
    }));
  } catch (error) {
    throw new Error(`Error finding alternative rooms: ${error.message}`);
  }
}

/**
 * Generate conflict report for a time period
 * CRBS-F-060: Log all booking activity (for audit/analytics)
 * 
 * @param {Date} startDate - Report start date
 * @param {Date} endDate - Report end date
 * @param {string} roomId - Optional: Filter by specific room
 * @returns {Promise<Object>} - Conflict statistics and details
 */
async function generateConflictReport(startDate, endDate, roomId = null) {
  try {
    const query = {
      status: { $in: ['Pending', 'Confirmed'] },
      startTime: { $gte: startDate, $lte: endDate }
    };

    if (roomId) {
      query.roomId = roomId;
    }

    const bookings = await Booking.find(query)
      .populate('roomId', 'name')
      .sort({ startTime: 1 });

    // Identify conflicts
    let conflictCount = 0;
    const conflicts = [];

    for (let i = 0; i < bookings.length; i++) {
      for (let j = i + 1; j < bookings.length; j++) {
        if (bookings[i].roomId._id.toString() === bookings[j].roomId._id.toString()) {
          if (timeRangesOverlap(
            bookings[i].startTime,
            bookings[i].endTime,
            bookings[j].startTime,
            bookings[j].endTime
          )) {
            conflictCount++;
            conflicts.push({
              booking1: {
                id: bookings[i]._id,
                title: bookings[i].title,
                timeSlot: `${bookings[i].startTime} to ${bookings[i].endTime}`
              },
              booking2: {
                id: bookings[j]._id,
                title: bookings[j].title,
                timeSlot: `${bookings[j].startTime} to ${bookings[j].endTime}`
              },
              room: bookings[i].roomId.name
            });
          }
        }
      }
    }

    return {
      reportPeriod: {
        startDate,
        endDate
      },
      totalBookings: bookings.length,
      conflictCount,
      conflictPercentage: bookings.length > 0 ? ((conflictCount / bookings.length) * 100).toFixed(2) : 0,
      conflicts
    };
  } catch (error) {
    throw new Error(`Error generating conflict report: ${error.message}`);
  }
}

/**
 * Check if a booking can be safely updated
 * Useful for modify booking endpoint
 * 
 * @param {string} bookingId - ID of the booking to update
 * @param {Date} newStartTime - New start time (optional)
 * @param {Date} newEndTime - New end time (optional)
 * @returns {Promise<Object>} - Update validation result
 */
async function validateBookingUpdate(bookingId, newStartTime, newEndTime) {
  try {
    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return {
        isValid: false,
        message: 'Booking not found'
      };
    }

    // If times not changed, it's valid
    if (!newStartTime && !newEndTime) {
      return {
        isValid: true,
        message: 'No time changes requested'
      };
    }

    // Use existing times if not provided
    const startTime = newStartTime || booking.startTime;
    const endTime = newEndTime || booking.endTime;

    // Validate the new time slot (excluding current booking)
    return await validateBookingTime(booking.roomId, startTime, endTime, bookingId);
  } catch (error) {
    throw new Error(`Update validation error: ${error.message}`);
  }
}

/**
 * Bulk check conflicts for multiple rooms
 * Useful for dashboard/reporting
 * 
 * @param {Array} roomIds - Array of room IDs
 * @param {Date} startTime - Time range start
 * @param {Date} endTime - Time range end
 * @returns {Promise<Object>} - Conflict status for each room
 */
async function bulkCheckConflicts(roomIds, startTime, endTime) {
  try {
    const results = {};

    for (const roomId of roomIds) {
      const conflicts = await findConflicts(roomId, startTime, endTime);
      results[roomId] = {
        hasConflicts: conflicts.length > 0,
        conflictCount: conflicts.length,
        conflicts: conflicts.map(c => ({
          title: c.title,
          startTime: c.startTime,
          endTime: c.endTime,
          status: c.status
        }))
      };
    }

    return results;
  } catch (error) {
    throw new Error(`Bulk check error: ${error.message}`);
  }
}

module.exports = {
  timeRangesOverlap,
  findConflicts,
  validateBookingTime,
  findAlternativeSlots,
  findAlternativeRooms,
  generateConflictReport,
  validateBookingUpdate,
  bulkCheckConflicts
};
