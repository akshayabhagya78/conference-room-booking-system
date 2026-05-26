const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    // User and Room references (supporting both naming conventions)
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true
    },
    room: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room'
    },
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      index: true
    },
    
    // Booking details
    title: {
      type: String,
      trim: true,
      maxlength: [100, 'Title cannot exceed 100 characters'],
      default: ''
    },
    description: {
      type: String,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: ''
    },
    startTime: {
      type: Date,
      required: [true, 'Please provide start time'],
      index: true
    },
    endTime: {
      type: Date,
      required: [true, 'Please provide end time'],
      validate: {
        validator: function(value) {
          return value > this.startTime;
        },
        message: 'End time must be after start time'
      }
    },
    purpose: {
      type: String,
      required: [true, 'Please provide booking purpose'],
      trim: true,
      default: 'Meeting',
      maxlength: [200, 'Purpose cannot exceed 200 characters']
    },
    attendees: {
      type: Number,
      required: [true, 'Please provide number of attendees'],
      min: [1, 'At least 1 attendee required'],
      max: [1000, 'Cannot exceed 1000 attendees'],
      default: 1
    },
    status: {
      type: String,
      enum: {
        values: ['pending', 'confirmed', 'cancelled', 'completed', 'Pending', 'Confirmed', 'Cancelled', 'Completed', 'No-show'],
        message: 'Status must be one of: Pending, Confirmed, Cancelled, Completed, No-show'
      },
      default: 'confirmed',
      index: true
    },
    totalPrice: {
      type: Number,
      min: [0, 'Price cannot be negative'],
      default: 0
    },
    
    // Cancellation fields
    cancelledAt: {
      type: Date,
      default: null
    },
    cancellationReason: {
      type: String,
      maxlength: [500, 'Cancellation reason cannot exceed 500 characters'],
      default: null
    },
    
    // Rescheduling fields (for cancel/reschedule feature)
    rescheduledFrom: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      default: null
    },
    rescheduledTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      default: null
    },
    
    // Admin approval fields (for booking request feature)
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    approvalDate: {
      type: Date,
      default: null
    },
    
    // Additional fields
    notes: {
      type: String,
      maxlength: [1000, 'Notes cannot exceed 1000 characters'],
      default: ''
    },
    requirements: {
      projector: { type: Boolean, default: false },
      whiteboard: { type: Boolean, default: false },
      videoConference: { type: Boolean, default: false },
      wifi: { type: Boolean, default: false },
      parking: { type: Boolean, default: false }
    },
    createdAt: {
      type: Date,
      default: Date.now,
      index: true
    },
    updatedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true,
    collection: 'bookings'
  }
);

// Indexes for frequently queried fields
bookingSchema.index({ room: 1, startTime: 1, endTime: 1 });
bookingSchema.index({ roomId: 1, startTime: 1, endTime: 1, status: 1 });
bookingSchema.index({ user: 1, status: 1 });
bookingSchema.index({ userId: 1, status: 1 });
bookingSchema.index({ status: 1, startTime: 1 });

// Sync user/userId and room/roomId fields before save
bookingSchema.pre('save', function(next) {
  // Validate that at least one user field is provided
  if (!this.user && !this.userId) {
    return next(new Error('Please provide a user or userId'));
  }
  
  // Validate that at least one room field is provided
  if (!this.room && !this.roomId) {
    return next(new Error('Please provide a room or roomId'));
  }
  
  // Sync user fields
  if (this.user && !this.userId) {
    this.userId = this.user;
  }
  if (this.userId && !this.user) {
    this.user = this.userId;
  }
  
  // Sync room fields
  if (this.room && !this.roomId) {
    this.roomId = this.room;
  }
  if (this.roomId && !this.room) {
    this.room = this.roomId;
  }
  
  // Set requestedBy if not provided
  if (!this.requestedBy && this.user) {
    this.requestedBy = this.user;
  }
  next();
});

// Prevent overlapping bookings for the same room
bookingSchema.pre('save', async function(next) {
  if (this.isNew || this.isModified('startTime') || this.isModified('endTime')) {
    const roomToCheck = this.roomId || this.room;
    
    // Build query to check for overlapping bookings
    const query = {
      status: { $in: ['confirmed', 'pending', 'Confirmed', 'Pending'] },
      _id: { $ne: this._id },
      startTime: { $lt: this.endTime },
      endTime: { $gt: this.startTime }
    };
    
    // Add room check for both field names
    query.$or = [
      { room: roomToCheck },
      { roomId: roomToCheck }
    ];
    
    const overlappingBooking = await mongoose.model('Booking').findOne(query);

    if (overlappingBooking) {
      const error = new Error('This time slot is already booked');
      error.statusCode = 400;
      return next(error);
    }
  }
  next();
});

// Populate user and room details on find
bookingSchema.pre(/^find/, function(next) {
  if (this.options._recursed) {
    return next();
  }
  this.populate({
    path: 'user userId',
    select: 'name email role'
  }).populate({
    path: 'room roomId',
    select: 'name capacity location amenities pricePerHour description'
  }).populate({
    path: 'requestedBy',
    select: 'name email role'
  }).populate({
    path: 'approvedBy',
    select: 'name email role'
  });
  next();
});

module.exports = mongoose.model('Booking', bookingSchema);
