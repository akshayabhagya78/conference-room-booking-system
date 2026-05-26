import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import QuickBookingRequest from './QuickBookingRequest';
import CreateRoom from './CreateRoom';
import RescheduleModal from './RescheduleModal';
import './RoomBooking.css';

const RoomBooking = () => {
  const [rooms, setRooms] = useState([]);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [bookingForm, setBookingForm] = useState({
    startDate: '',
    startTime: '',
    endDate: '',
    endTime: '',
    purpose: '',
    attendees: 1,
    notes: ''
  });
  const [myBookings, setMyBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState('browse'); // browse, create, myBookings
  const [searchFilters, setSearchFilters] = useState({
    capacity: '',
    amenities: ''
  });
  const [showQuickBooking, setShowQuickBooking] = useState(false);
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [bookingToReschedule, setBookingToReschedule] = useState(null);

  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  // Fetch available rooms
  const fetchRooms = useCallback(async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/rooms/search/available', {
        headers: { Authorization: `Bearer ${token}` },
        params: searchFilters.capacity ? { capacity: searchFilters.capacity } : {}
      });
      setRooms(response.data.data.rooms || []);
    } catch (err) {
      console.error('Error fetching rooms:', err);
      setError('Failed to load rooms');
    }
  }, [token, searchFilters.capacity]);

  // Fetch user's bookings
  const fetchMyBookings = useCallback(async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/bookings/my-bookings', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMyBookings(response.data.data.bookings || []);
    } catch (err) {
      console.error('Error fetching bookings:', err);
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      fetchRooms();
      fetchMyBookings();
    }
  }, [token, fetchRooms, fetchMyBookings]);

  // Handle room selection
  const handleRoomSelect = (room) => {
    setSelectedRoom(room);
    setBookingForm({
      ...bookingForm,
      attendees: 1
    });
    setActiveTab('create');
    setError('');
    setSuccess('');
  };

  // Handle form input change
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setBookingForm({
      ...bookingForm,
      [name]: value
    });
    setError('');
  };

  // Check room availability
  const checkAvailability = async () => {
    if (!selectedRoom || !bookingForm.startDate || !bookingForm.startTime || !bookingForm.endDate || !bookingForm.endTime) {
      setError('Please fill in all date and time fields to check availability');
      return;
    }

    const startDateTime = new Date(`${bookingForm.startDate}T${bookingForm.startTime}`);
    const endDateTime = new Date(`${bookingForm.endDate}T${bookingForm.endTime}`);

    if (startDateTime >= endDateTime) {
      setError('End time must be after start time');
      return;
    }

    if (startDateTime < new Date()) {
      setError('Cannot check availability for past dates');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await axios.post(
        'http://localhost:5000/api/rooms/check-availability',
        {
          roomId: selectedRoom._id,
          startTime: startDateTime.toISOString(),
          endTime: endDateTime.toISOString()
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.available) {
        setSuccess('✅ Room is available for this time slot! You can proceed with booking.');
      } else {
        setError(`❌ ${response.data.message}`);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to check availability');
    } finally {
      setLoading(false);
    }
  };

  // Create booking
  const handleCreateBooking = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Validate form
    if (!selectedRoom) {
      setError('Please select a room first');
      return;
    }

    if (!bookingForm.startDate || !bookingForm.startTime || !bookingForm.endDate || !bookingForm.endTime) {
      setError('Please fill in all date and time fields');
      return;
    }

    if (!bookingForm.purpose) {
      setError('Please provide a booking purpose');
      return;
    }

    if (bookingForm.attendees < 1 || bookingForm.attendees > selectedRoom.capacity) {
      setError(`Attendees must be between 1 and ${selectedRoom.capacity}`);
      return;
    }

    // Combine date and time
    const startDateTime = new Date(`${bookingForm.startDate}T${bookingForm.startTime}`);
    const endDateTime = new Date(`${bookingForm.endDate}T${bookingForm.endTime}`);

    // Validate times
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
      // First check availability
      const availabilityResponse = await axios.post(
        'http://localhost:5000/api/rooms/check-availability',
        {
          roomId: selectedRoom._id,
          startTime: startDateTime.toISOString(),
          endTime: endDateTime.toISOString()
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (!availabilityResponse.data.available) {
        setError(availabilityResponse.data.message);
        setLoading(false);
        return;
      }

      // If available, proceed with booking
      const response = await axios.post(
        'http://localhost:5000/api/bookings',
        {
          roomId: selectedRoom._id,
          startTime: startDateTime.toISOString(),
          endTime: endDateTime.toISOString(),
          purpose: bookingForm.purpose,
          attendees: parseInt(bookingForm.attendees),
          notes: bookingForm.notes
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      setSuccess(`✅ Booking created successfully! Total cost: ₹${response.data.data.booking.totalPrice}`);
      
      // Reset form
      setBookingForm({
        startDate: '',
        startTime: '',
        endDate: '',
        endTime: '',
        purpose: '',
        attendees: 1,
        notes: ''
      });
      setSelectedRoom(null);
      
      // Refresh bookings
      fetchMyBookings();
      
      // Switch to my bookings tab after 2 seconds
      setTimeout(() => {
        setActiveTab('myBookings');
        setSuccess('');
      }, 2000);
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Failed to create booking';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  // Cancel booking
  const handleCancelBooking = async (bookingId) => {
    const reason = prompt('Please provide a reason for cancellation:');
    if (!reason) return;

    try {
      await axios.patch(
        `http://localhost:5000/api/bookings/${bookingId}/cancel`,
        { reason },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      setSuccess('Booking cancelled successfully');
      fetchMyBookings();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel booking');
    }
  };

  // Open reschedule modal
  const handleRescheduleBooking = (booking) => {
    setBookingToReschedule(booking);
    setShowRescheduleModal(true);
    setError('');
    setSuccess('');
  };

  // Handle actual rescheduling
  const handleRescheduleSubmit = async (rescheduleData) => {
    try {
      setLoading(true);
      console.log('Rescheduling booking:', bookingToReschedule._id);
      console.log('Reschedule data:', rescheduleData);
      
      const response = await axios.post(
        `http://localhost:5000/api/bookings/${bookingToReschedule._id}/reschedule`,
        rescheduleData,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      
      console.log('Reschedule response:', response.data);
      setSuccess(`✅ Booking rescheduled successfully! New booking created.`);
      setShowRescheduleModal(false);
      setBookingToReschedule(null);
      fetchMyBookings();
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      console.error('Reschedule error:', err.response?.data || err.message);
      const errorMessage = err.response?.data?.message || 'Failed to reschedule booking. Please try again.';
      setError(`❌ ${errorMessage}`);
      // Don't close modal on error so user can fix and retry
    } finally {
      setLoading(false);
    }
  };

  // Format date for display
  const formatDateTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Get minimum date (today)
  const getMinDate = () => {
    return new Date().toISOString().split('T')[0];
  };

  // Get minimum time (if today)
  const getMinTime = () => {
    if (bookingForm.startDate === getMinDate()) {
      const now = new Date();
      return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    }
    return '00:00';
  };

  return (
    <div className="room-booking-container">
      {showQuickBooking && (
        <QuickBookingRequest
          onClose={() => setShowQuickBooking(false)}
          onSuccess={(booking) => {
            setSuccess('Room booked successfully!');
            fetchMyBookings();
            setShowQuickBooking(false);
          }}
        />
      )}

      {showCreateRoom && (
        <CreateRoom
          onClose={() => setShowCreateRoom(false)}
          onSuccess={(room) => {
            setSuccess(`Room "${room.name}" created successfully!`);
            fetchRooms();
            setShowCreateRoom(false);
          }}
        />
      )}

      <div className="booking-header">
        <div>
          <h1>🏢 Room Booking System</h1>
          <p>Welcome, {user.name}!</p>
        </div>
        <div className="header-actions">
          {user.role === 'admin' && (
            <button
              onClick={() => setShowCreateRoom(true)}
              className="btn-create-room"
            >
              ➕ Add New Room
            </button>
          )}
          <button
            onClick={() => setShowQuickBooking(true)}
            className="btn-quick-book"
          >
            ⚡ Quick Book
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="booking-tabs">
        <button
          className={`tab-button ${activeTab === 'browse' ? 'active' : ''}`}
          onClick={() => setActiveTab('browse')}
        >
          🔍 Browse Rooms
        </button>
        <button
          className={`tab-button ${activeTab === 'create' ? 'active' : ''}`}
          onClick={() => setActiveTab('create')}
          disabled={!selectedRoom}
        >
          📅 Create Booking
        </button>
        <button
          className={`tab-button ${activeTab === 'myBookings' ? 'active' : ''}`}
          onClick={() => setActiveTab('myBookings')}
        >
          📋 My Bookings ({myBookings.length})
        </button>
      </div>

      {/* Messages */}
      {error && <div className="alert alert-error">⚠️ {error}</div>}
      {success && <div className="alert alert-success">✓ {success}</div>}

      {/* Browse Rooms Tab */}
      {activeTab === 'browse' && (
        <div className="browse-rooms-section">
          <div className="search-filters">
            <input
              type="number"
              placeholder="Minimum capacity"
              value={searchFilters.capacity}
              onChange={(e) => setSearchFilters({ ...searchFilters, capacity: e.target.value })}
            />
            <button onClick={fetchRooms} className="btn-search">Search</button>
          </div>

          <div className="rooms-grid">
            {rooms.length === 0 ? (
              <div className="no-rooms">No rooms available</div>
            ) : (
              rooms.map((room) => (
                <div key={room._id} className="room-card">
                  <div className="room-header">
                    <h3>{room.name}</h3>
                    <span className={`room-status ${room.isAvailable ? 'available' : 'unavailable'}`}>
                      {room.isAvailable ? '✓ Available' : '✗ Unavailable'}
                    </span>
                  </div>
                  <div className="room-details">
                    <p><strong>📍 Location:</strong> {room.location}</p>
                    <p><strong>👥 Capacity:</strong> {room.capacity} people</p>
                    <p><strong>💰 Price:</strong> ₹{room.pricePerHour}/hour</p>
                    {room.amenities && room.amenities.length > 0 && (
                      <div className="room-amenities">
                        <strong>✨ Amenities:</strong>
                        <div className="amenities-list">
                          {room.amenities.map((amenity, idx) => (
                            <span key={idx} className="amenity-tag">{amenity}</span>
                          ))}
                        </div>
                      </div>
                    )}
                    {room.description && <p className="room-description">{room.description}</p>}
                  </div>
                  <button
                    onClick={() => handleRoomSelect(room)}
                    className="btn-book"
                    disabled={!room.isAvailable}
                  >
                    Book This Room
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Create Booking Tab */}
      {activeTab === 'create' && (
        <div className="create-booking-section">
          {selectedRoom ? (
            <>
              <div className="selected-room-info">
                <h3>Selected Room: {selectedRoom.name}</h3>
                <p>📍 {selectedRoom.location} | 👥 Capacity: {selectedRoom.capacity} | 💰 ₹{selectedRoom.pricePerHour}/hour</p>
              </div>

              <form onSubmit={handleCreateBooking} className="booking-form">
                <div className="form-row">
                  <div className="form-group">
                    <label>Start Date *</label>
                    <input
                      type="date"
                      name="startDate"
                      value={bookingForm.startDate}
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
                      value={bookingForm.startTime}
                      onChange={handleInputChange}
                      min={getMinTime()}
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
                      value={bookingForm.endDate}
                      onChange={handleInputChange}
                      min={bookingForm.startDate || getMinDate()}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>End Time *</label>
                    <input
                      type="time"
                      name="endTime"
                      value={bookingForm.endTime}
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
                    value={bookingForm.purpose}
                    onChange={handleInputChange}
                    placeholder="e.g., Team Meeting, Client Presentation"
                    maxLength="200"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Number of Attendees * (Max: {selectedRoom.capacity})</label>
                  <input
                    type="number"
                    name="attendees"
                    value={bookingForm.attendees}
                    onChange={handleInputChange}
                    min="1"
                    max={selectedRoom.capacity}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Additional Notes</label>
                  <textarea
                    name="notes"
                    value={bookingForm.notes}
                    onChange={handleInputChange}
                    placeholder="Any special requirements or notes"
                    maxLength="1000"
                    rows="3"
                  />
                </div>

                <div className="form-actions">
                  <button
                    type="button"
                    onClick={checkAvailability}
                    className="btn-secondary"
                    disabled={loading}
                  >
                    {loading ? '⏳ Checking...' : '🔍 Check Availability'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRoom(null);
                      setActiveTab('browse');
                    }}
                    className="btn-secondary"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary" disabled={loading}>
                    {loading ? 'Creating...' : 'Confirm Booking'}
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="no-selection">
              <p>Please select a room from the Browse Rooms tab first</p>
              <button onClick={() => setActiveTab('browse')} className="btn-primary">
                Browse Rooms
              </button>
            </div>
          )}
        </div>
      )}

      {/* My Bookings Tab */}
      {activeTab === 'myBookings' && (
        <div className="my-bookings-section">
          <h2>My Bookings</h2>
          {myBookings.length === 0 ? (
            <div className="no-bookings">
              <p>You don't have any bookings yet</p>
              <button onClick={() => setActiveTab('browse')} className="btn-primary">
                Book a Room
              </button>
            </div>
          ) : (
            <div className="bookings-list">
              {myBookings.map((booking) => (
                <div key={booking._id} className={`booking-card booking-${booking.status}`}>
                  <div className="booking-header">
                    <h3>{booking.room?.name}</h3>
                    <span className={`status-badge status-${booking.status}`}>
                      {booking.status.toUpperCase()}
                    </span>
                  </div>
                  <div className="booking-details">
                    <p><strong>📍 Location:</strong> {booking.room?.location}</p>
                    <p><strong>📅 Start:</strong> {formatDateTime(booking.startTime)}</p>
                    <p><strong>🕐 End:</strong> {formatDateTime(booking.endTime)}</p>
                    <p><strong>🎯 Purpose:</strong> {booking.purpose}</p>
                    <p><strong>👥 Attendees:</strong> {booking.attendees}</p>
                    <p><strong>💰 Total Cost:</strong> ₹{booking.totalPrice}</p>
                    {booking.notes && <p><strong>📝 Notes:</strong> {booking.notes}</p>}
                    {booking.cancellationReason && (
                      <p className="cancellation-reason">
                        <strong>❌ Cancellation Reason:</strong> {booking.cancellationReason}
                      </p>
                    )}
                  </div>
                  {booking.status === 'confirmed' && (
                    <div className="booking-actions">
                      <button
                        onClick={() => handleRescheduleBooking(booking)}
                        className="btn-secondary"
                      >
                        🔄 Reschedule
                      </button>
                      <button
                        onClick={() => handleCancelBooking(booking._id)}
                        className="btn-danger"
                      >
                        ❌ Cancel
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Reschedule Modal */}
      {showRescheduleModal && bookingToReschedule && (
        <RescheduleModal
          booking={bookingToReschedule}
          onClose={() => {
            setShowRescheduleModal(false);
            setBookingToReschedule(null);
          }}
          onReschedule={handleRescheduleSubmit}
        />
      )}
    </div>
  );
};

export default RoomBooking;
