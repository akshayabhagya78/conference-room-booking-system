import React, { useState } from 'react';
import axios from 'axios';
import './QuickBookingRequest.css';

const QuickBookingRequest = ({ onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    roomName: '',
    capacity: '',
    startDate: '',
    startTime: '',
    endDate: '',
    endTime: '',
    purpose: '',
    attendees: 1,
    notes: '',
    amenities: []
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [availableRooms, setAvailableRooms] = useState([]);
  const [step, setStep] = useState(1); // 1: Requirements, 2: Room Selection, 3: Confirmation

  const token = localStorage.getItem('token');

  const amenitiesList = [
    'Whiteboard',
    'Projector',
    'Video Conference',
    'WiFi',
    'Air Conditioning',
    'Parking',
    'Wheelchair Accessible',
    'Kitchen',
    'Sound System'
  ];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
    setError('');
  };

  const handleAmenityToggle = (amenity) => {
    const newAmenities = formData.amenities.includes(amenity)
      ? formData.amenities.filter(a => a !== amenity)
      : [...formData.amenities, amenity];
    
    setFormData({ ...formData, amenities: newAmenities });
  };

  const getMinDate = () => {
    return new Date().toISOString().split('T')[0];
  };

  const searchAvailableRooms = async () => {
    setError('');

    // Validate required fields
    if (!formData.startDate || !formData.startTime || !formData.endDate || !formData.endTime) {
      setError('Please fill in all date and time fields');
      return;
    }

    if (!formData.purpose) {
      setError('Please provide a booking purpose');
      return;
    }

    if (formData.attendees < 1) {
      setError('Number of attendees must be at least 1');
      return;
    }

    // Validate times
    const startDateTime = new Date(`${formData.startDate}T${formData.startTime}`);
    const endDateTime = new Date(`${formData.endDate}T${formData.endTime}`);

    if (startDateTime >= endDateTime) {
      setError('End time must be after start time');
      return;
    }

    if (startDateTime < new Date()) {
      setError('Cannot book in the past');
      return;
    }

    setLoading(true);
    try {
      // Fetch all available rooms
      const response = await axios.get('http://localhost:5000/api/rooms/search/available', {
        headers: { Authorization: `Bearer ${token}` },
        params: {
          capacity: formData.attendees
        }
      });

      const rooms = response.data.data.rooms || [];

      // Check availability for each room
      const roomsWithAvailability = await Promise.all(
        rooms.map(async (room) => {
          try {
            const availResponse = await axios.post(
              'http://localhost:5000/api/rooms/check-availability',
              {
                roomId: room._id,
                startTime: startDateTime.toISOString(),
                endTime: endDateTime.toISOString()
              },
              {
                headers: { Authorization: `Bearer ${token}` }
              }
            );
            return {
              ...room,
              isAvailableForSlot: availResponse.data.available,
              matchScore: calculateMatchScore(room)
            };
          } catch (err) {
            return {
              ...room,
              isAvailableForSlot: false,
              matchScore: 0
            };
          }
        })
      );

      // Filter and sort by availability and match score
      const sortedRooms = roomsWithAvailability
        .filter(r => r.isAvailableForSlot)
        .sort((a, b) => b.matchScore - a.matchScore);

      if (sortedRooms.length === 0) {
        setError('No rooms available for the selected time slot. Please try different dates/times.');
      } else {
        setAvailableRooms(sortedRooms);
        setStep(2);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to search for rooms');
    } finally {
      setLoading(false);
    }
  };

  const calculateMatchScore = (room) => {
    let score = 0;
    
    // Capacity match (prefer rooms that match attendee count closely)
    if (room.capacity >= formData.attendees) {
      score += 10;
      const capacityDiff = room.capacity - formData.attendees;
      if (capacityDiff <= 5) score += 20; // Perfect size
      else if (capacityDiff <= 10) score += 10; // Good size
    }

    // Amenities match
    if (formData.amenities.length > 0 && room.amenities) {
      const matchingAmenities = formData.amenities.filter(a => 
        room.amenities.includes(a)
      ).length;
      score += matchingAmenities * 5;
    }

    // Room name match (if provided)
    if (formData.roomName && room.name.toLowerCase().includes(formData.roomName.toLowerCase())) {
      score += 30;
    }

    return score;
  };

  const bookRoom = async (room) => {
    setLoading(true);
    setError('');

    const startDateTime = new Date(`${formData.startDate}T${formData.startTime}`);
    const endDateTime = new Date(`${formData.endDate}T${formData.endTime}`);

    try {
      const response = await axios.post(
        'http://localhost:5000/api/bookings',
        {
          roomId: room._id,
          startTime: startDateTime.toISOString(),
          endTime: endDateTime.toISOString(),
          purpose: formData.purpose,
          attendees: parseInt(formData.attendees),
          notes: formData.notes
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      setStep(3);
      setTimeout(() => {
        if (onSuccess) onSuccess(response.data.data.booking);
        if (onClose) onClose();
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create booking');
    } finally {
      setLoading(false);
    }
  };

  const calculateCost = (room) => {
    const startDateTime = new Date(`${formData.startDate}T${formData.startTime}`);
    const endDateTime = new Date(`${formData.endDate}T${formData.endTime}`);
    const hours = Math.ceil((endDateTime - startDateTime) / (1000 * 60 * 60));
    return hours * room.pricePerHour;
  };

  return (
    <div className="quick-booking-overlay">
      <div className="quick-booking-modal">
        <div className="modal-header">
          <h2>🚀 Quick Room Booking Request</h2>
          <button onClick={onClose} className="close-btn">✕</button>
        </div>

        <div className="modal-body">
          {error && <div className="alert alert-error">⚠️ {error}</div>}

          {/* Step 1: Requirements */}
          {step === 1 && (
            <div className="step-content">
              <h3>Step 1: Tell us your requirements</h3>

              <div className="form-group">
                <label>Room Name (Optional)</label>
                <input
                  type="text"
                  name="roomName"
                  value={formData.roomName}
                  onChange={handleInputChange}
                  placeholder="e.g., Conference Room A"
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Start Date *</label>
                  <input
                    type="date"
                    name="startDate"
                    value={formData.startDate}
                    onChange={handleInputChange}
                    min={getMinDate()}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Start Time *</label>
                  <input
                    type="time"
                    name="startTime"
                    value={formData.startTime}
                    onChange={handleInputChange}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>End Date *</label>
                  <input
                    type="date"
                    name="endDate"
                    value={formData.endDate}
                    onChange={handleInputChange}
                    min={formData.startDate || getMinDate()}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>End Time *</label>
                  <input
                    type="time"
                    name="endTime"
                    value={formData.endTime}
                    onChange={handleInputChange}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Purpose *</label>
                <input
                  type="text"
                  name="purpose"
                  value={formData.purpose}
                  onChange={handleInputChange}
                  placeholder="e.g., Team Meeting, Client Presentation"
                  required
                />
              </div>

              <div className="form-group">
                <label>Number of Attendees *</label>
                <input
                  type="number"
                  name="attendees"
                  value={formData.attendees}
                  onChange={handleInputChange}
                  min="1"
                  required
                />
              </div>

              <div className="form-group">
                <label>Required Amenities (Optional)</label>
                <div className="amenities-grid">
                  {amenitiesList.map(amenity => (
                    <button
                      key={amenity}
                      type="button"
                      className={`amenity-btn ${formData.amenities.includes(amenity) ? 'selected' : ''}`}
                      onClick={() => handleAmenityToggle(amenity)}
                    >
                      {formData.amenities.includes(amenity) ? '✓ ' : ''}{amenity}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label>Additional Notes</label>
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleInputChange}
                  placeholder="Any special requirements"
                  rows="3"
                />
              </div>

              <button
                onClick={searchAvailableRooms}
                className="btn-primary btn-block"
                disabled={loading}
              >
                {loading ? '⏳ Searching...' : '🔍 Find Available Rooms'}
              </button>
            </div>
          )}

          {/* Step 2: Room Selection */}
          {step === 2 && (
            <div className="step-content">
              <h3>Step 2: Select a room</h3>
              <p className="subtitle">Found {availableRooms.length} available room(s) for your requirements</p>

              <div className="rooms-list">
                {availableRooms.map(room => (
                  <div key={room._id} className="room-option">
                    <div className="room-info">
                      <h4>{room.name}</h4>
                      <div className="room-meta">
                        <span>📍 {room.location}</span>
                        <span>👥 Capacity: {room.capacity}</span>
                        <span>💰 ₹{room.pricePerHour}/hr</span>
                      </div>
                      {room.amenities && room.amenities.length > 0 && (
                        <div className="room-amenities-small">
                          {room.amenities.map((amenity, idx) => (
                            <span key={idx} className="amenity-badge">{amenity}</span>
                          ))}
                        </div>
                      )}
                      <div className="cost-estimate">
                        <strong>Estimated Cost: ₹{calculateCost(room)}</strong>
                      </div>
                    </div>
                    <button
                      onClick={() => bookRoom(room)}
                      className="btn-book-now"
                      disabled={loading}
                    >
                      {loading ? '⏳ Booking...' : '✓ Book Now'}
                    </button>
                  </div>
                ))}
              </div>

              <button
                onClick={() => setStep(1)}
                className="btn-secondary btn-block"
              >
                ← Back to Requirements
              </button>
            </div>
          )}

          {/* Step 3: Confirmation */}
          {step === 3 && (
            <div className="step-content success-message">
              <div className="success-icon">✅</div>
              <h3>Booking Successful!</h3>
              <p>Your room has been booked successfully. Redirecting...</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default QuickBookingRequest;
