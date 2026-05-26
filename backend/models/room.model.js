const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide a room name'],
      trim: true,
      maxlength: [100, 'Room name cannot exceed 100 characters'],
      minlength: [3, 'Room name must be at least 3 characters'],
      unique: true
    },
    capacity: {
      type: Number,
      required: [true, 'Please provide room capacity'],
      min: [1, 'Capacity must be at least 1'],
      max: [1000, 'Capacity cannot exceed 1000']
    },
    location: {
      type: String,
      required: [true, 'Please provide room location'],
      trim: true,
      maxlength: [100, 'Location cannot exceed 100 characters']
    },
    amenities: {
      type: [String],
      enum: [
        'Whiteboard',
        'Projector',
        'Video Conference',
        'WiFi',
        'Air Conditioning',
        'Parking',
        'Wheelchair Accessible',
        'Kitchen',
        'Sound System'
      ],
      default: []
    },
    pricePerHour: {
      type: Number,
      required: [true, 'Please provide hourly price'],
      min: [0, 'Price cannot be negative']
    },
    isAvailable: {
      type: Boolean,
      default: true
    },
    imageUrl: {
      type: String,
      default: null
    },
    description: {
      type: String,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: ''
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    createdAt: {
      type: Date,
      default: Date.now
    },
    updatedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true,
    collection: 'rooms'
  }
);

// Index for frequently queried fields
roomSchema.index({ isAvailable: 1, capacity: 1 });
roomSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Room', roomSchema);
