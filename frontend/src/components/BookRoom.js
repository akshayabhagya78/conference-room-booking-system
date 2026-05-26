import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useLocation, useNavigate } from 'react-router-dom';
import Navbar from './Navbar';
import './BookRoom.css';

const BookRoom = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [activeTab, setActiveTab] = useState('create');

  // Pre-selected room from search page
  const selectedRoomId = location.state?.selectedRoomId || null;

  const [formData, setFormData] = useState({
    roomId: selectedRoomId || '',
    title: '',
    startTime: '',
    endTime: '',
    purpose: 'Meeting',
    attendees: 1,
    notes: '',
    requirements: {
      projector: false,
      whiteboard: false,
      videoConference: false,
      wifi: false,
      parking: false
    }
  });

  const [availability, setAvailability] = useState(null);
  const [checkingAvailability, setCheckingAvailability] = useState(false);

  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

  // Fetch rooms
  const fetchRooms = useCallback(async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/api/rooms`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRooms(response.data.data.rooms || []);
    } catch (err) {
      console.error('Error fetching rooms:', err);
    } finally {
      setLoading(false);
    }
  }, [API_URL]);

  // Fetch user's bookings
  const fetchBookings = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/api/bookings/my-bookings`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setBookings(response.data.data.bookings || []);
    } catch (err) {
      console.error('Error fetching bookings:', err);
    }
  }, [API_URL]);

  useEffect(() => {
    fetchRooms();
    fetchBookings();
  }, [fetchRooms, fetchBookings]);

  // Check availability
  const checkAvailability = async () => {
    if (!formData.roomId || !formData.startTime || !formData.endTime) {
      setError('Please select room and time');
      return;
    }

    try {
      setCheckingAvailability(true);
      setError('');
      const token = localStorage.getItem('token');
      const response = await axios.post(
        `${API_URL}/api/bookings/search-availability`,
        {
          roomId: formData.roomId,
          startTime: new Date(formData.startTime).toISOString(),
          endTime: new Date(formData.endTime).toISOString()
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setAvailability(response.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to check availability');
    } finally {
      setCheckingAvailability(false);
    }
  };

  // Handle form changes
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    if (name.startsWith('requirements.')) {
      const reqKey = name.split('.')[1];
      setFormData(prev => ({
        ...prev,
        requirements: {
          ...prev.requirements,
          [reqKey]: checked
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: type === 'number' ? parseInt(value) : value
      }));
    }
    setError('');
  };

  // Handle form submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!formData.roomId || !formData.title || !formData.startTime || !formData.endTime) {
      setError('Please fill in all required fields');
      return;
    }

    const startDate = new Date(formData.startTime);
    const endDate = new Date(formData.endTime);

    if (endDate <= startDate) {
      setError('End time must be after start time');
      return;
    }

    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      const bookingData = {
        roomId: formData.roomId,
        title: formData.title.trim(),
        startTime: startDate.toISOString(),
        endTime: endDate.toISOString(),
        purpose: formData.purpose,
        attendees: formData.attendees,
        notes: formData.notes.trim(),
        requirements: formData.requirements
      };

      const response = await axios.post(
        `${API_URL}/api/bookings/create`,
        bookingData,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setSuccess('✓ Booking request created successfully! Awaiting admin approval.');
      
      // Reset form
      setFormData({
        roomId: '',
        title: '',
        startTime: '',
        endTime: '',
        purpose: 'Meeting',
        attendees: 1,
        notes: '',
        requirements: {
          projector: false,
          whiteboard: false,
          videoConference: false,
          wifi: false,
          parking: false
        }
      });
      setShowForm(false);
      setAvailability(null);

      // Refresh bookings
      setTimeout(() => {
        fetchBookings();
        setActiveTab('history');
      }, 1500);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create booking');
    } finally {
      setLoading(false);
    }
  };

  // Cancel booking
  const handleCancelBooking = async (bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;

    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API_URL}/api/bookings/${bookingId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSuccess('✓ Booking cancelled successfully');
      fetchBookings();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel booking');
    }
  };

  const selectedRoom = rooms.find(r => r._id === formData.roomId);

  return (
    <>
      <Navbar />
      <div className="book-room-container">
        <div className="book-header">
          <h1>📅 Book a Room</h1>
          <p>Create and manage your room booking requests</p>
        </div>

        {error && <div className="error-message">⚠️ {error}</div>}
        {success && <div className="success-message">✓ {success}</div>}

        {/* Tabs */}
        <div className="booking-tabs">
          <button 
            className={`tab-btn ${activeTab === 'create' ? 'active' : ''}`}
            onClick={() => setActiveTab('create')}
          >
            ✓ Create Booking
          </button>
          <button 
            className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`}
            onClick={() => setActiveTab('history')}
          >
            📋 My Bookings ({bookings.length})
          </button>
        </div>

        {/* Create Booking Tab */}
        {activeTab === 'create' && (
          <div className="booking-content">
            {!showForm ? (
              <div className="booking-intro">
                <div className="intro-card">
                  <h2>📝 Ready to Book a Room?</h2>
                  <p>Create a new booking request for your meeting or event. Your request will be reviewed by an administrator.</p>
                  <button 
                    className="btn-primary"
                    onClick={() => setShowForm(true)}
                  >
                    Create Booking
                  </button>
                  <p className="info-note">💡 Tip: You can also search rooms first and book directly from the search results!</p>
                </div>
              </div>
            ) : (
              <div className="booking-form-wrapper">
                <div className="form-header">
                  <h2>Create Booking Request</h2>
                  <button 
                    className="btn-close"
                    onClick={() => {
                      setShowForm(false);
                      setError('');
                      setAvailability(null);
                    }}
                  >
                    ✕
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="booking-form">
                  {/* Room Selection */}
                  <div className="form-section">
                    <h3>Select Room</h3>
                    <div className="form-group">
                      <label htmlFor="roomId">Room *</label>
                      <select
                        id="roomId"
                        name="roomId"
                        value={formData.roomId}
                        onChange={handleChange}
                        required
                        disabled={loading}
                      >
                        <option value="">-- Select a room --</option>
                        {rooms.map(room => (
                          <option key={room._id} value={room._id}>
                            {room.name} ({room.capacity} people) - ₹{room.pricePerHour}/hr
                          </option>
                        ))}
                      </select>
                    </div>

                    {selectedRoom && (
                      <div className="room-info-box">
                        <h4>{selectedRoom.name}</h4>
                        <p>📍 {selectedRoom.location}</p>
                        <p>👥 Capacity: {selectedRoom.capacity} people</p>
                        <p>💰 Price: ₹{selectedRoom.pricePerHour}/hour</p>
                        {selectedRoom.amenities && selectedRoom.amenities.length > 0 && (
                          <p>✨ Amenities: {selectedRoom.amenities.join(', ')}</p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Booking Details */}
                  <div className="form-section">
                    <h3>Booking Details</h3>
                    
                    <div className="form-group">
                      <label htmlFor="title">Meeting Title *</label>
                      <input
                        id="title"
                        type="text"
                        name="title"
                        value={formData.title}
                        onChange={handleChange}
                        placeholder="Enter meeting title"
                        required
                        disabled={loading}
                        maxLength="100"
                      />
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label htmlFor="startTime">Start Time *</label>
                        <input
                          id="startTime"
                          type="datetime-local"
                          name="startTime"
                          value={formData.startTime}
                          onChange={handleChange}
                          required
                          disabled={loading}
                        />
                      </div>
                      <div className="form-group">
                        <label htmlFor="endTime">End Time *</label>
                        <input
                          id="endTime"
                          type="datetime-local"
                          name="endTime"
                          value={formData.endTime}
                          onChange={handleChange}
                          required
                          disabled={loading}
                        />
                      </div>
                    </div>

                    <button 
                      type="button"
                      className="btn-check-availability"
                      onClick={checkAvailability}
                      disabled={checkingAvailability || loading || !formData.roomId || !formData.startTime || !formData.endTime}
                    >
                      {checkingAvailability ? '⏳ Checking...' : '🔍 Check Availability'}
                    </button>

                    {availability && (
                      <div className={`availability-result ${availability.available ? 'available' : 'not-available'}`}>
                        {availability.available ? (
                          <>
                            <p>✓ <strong>Room is available for your selected time!</strong></p>
                            <p>Estimated cost: ₹{availability.estimatedCost?.toFixed(2) || 'TBD'}</p>
                          </>
                        ) : (
                          <>
                            <p>✗ <strong>Room is not available for the selected time.</strong></p>
                            {availability.conflicts && availability.conflicts.length > 0 && (
                              <div className="conflicts-list">
                                <p><strong>Conflicting bookings:</strong></p>
                                <ul>
                                  {availability.conflicts.map((conflict, idx) => (
                                    <li key={idx}>{conflict.title} ({new Date(conflict.startTime).toLocaleString()})</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Additional Details */}
                  <div className="form-section">
                    <h3>Additional Information</h3>

                    <div className="form-row">
                      <div className="form-group">
                        <label htmlFor="purpose">Purpose</label>
                        <select
                          id="purpose"
                          name="purpose"
                          value={formData.purpose}
                          onChange={handleChange}
                          disabled={loading}
                        >
                          <option value="Meeting">Meeting</option>
                          <option value="Training">Training</option>
                          <option value="Conference">Conference</option>
                          <option value="Workshop">Workshop</option>
                          <option value="Interview">Interview</option>
                          <option value="Presentation">Presentation</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                      <div className="form-group">
                        <label htmlFor="attendees">Number of Attendees *</label>
                        <input
                          id="attendees"
                          type="number"
                          name="attendees"
                          value={formData.attendees}
                          onChange={handleChange}
                          min="1"
                          max={selectedRoom?.capacity || 100}
                          required
                          disabled={loading}
                        />
                        {selectedRoom && formData.attendees > selectedRoom.capacity && (
                          <p className="warning-text">⚠️ Exceeds room capacity!</p>
                        )}
                      </div>
                    </div>

                    <div className="form-group">
                      <label htmlFor="notes">Notes</label>
                      <textarea
                        id="notes"
                        name="notes"
                        value={formData.notes}
                        onChange={handleChange}
                        placeholder="Any special requirements or notes..."
                        disabled={loading}
                        rows="3"
                        maxLength="500"
                      />
                    </div>
                  </div>

                  {/* Requirements Checklist */}
                  <div className="form-section">
                    <h3>Special Requirements</h3>
                    <div className="requirements-grid">
                      {Object.entries(formData.requirements).map(([key, value]) => (
                        <label key={key} className="requirement-checkbox">
                          <input
                            type="checkbox"
                            name={`requirements.${key}`}
                            checked={value}
                            onChange={handleChange}
                            disabled={loading}
                          />
                          <span className="requirement-label">
                            {key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, ' $1')}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Form Actions */}
                  <div className="form-actions">
                    <button 
                      type="submit"
                      className="btn-submit"
                      disabled={loading || !availability?.available}
                    >
                      {loading ? '⏳ Creating...' : '✓ Create Booking Request'}
                    </button>
                    <button 
                      type="button"
                      className="btn-cancel"
                      onClick={() => {
                        setShowForm(false);
                        setError('');
                        setAvailability(null);
                      }}
                      disabled={loading}
                    >
                      Cancel
                    </button>
                  </div>

                  {!availability?.available && (
                    <p className="info-text">💡 Please check availability before creating the booking.</p>
                  )}
                </form>
              </div>
            )}
          </div>
        )}

        {/* Booking History Tab */}
        {activeTab === 'history' && (
          <div className="booking-history">
            {loading ? (
              <div className="loading-state">
                <div className="spinner"></div>
                <p>Loading bookings...</p>
              </div>
            ) : bookings.length === 0 ? (
              <div className="empty-state">
                <h2>📭 No Bookings Yet</h2>
                <p>Create your first booking to get started!</p>
                <button 
                  className="btn-primary"
                  onClick={() => {
                    setActiveTab('create');
                    setShowForm(true);
                  }}
                >
                  Create Booking
                </button>
              </div>
            ) : (
              <div className="bookings-list">
                {bookings.map(booking => (
                  <div key={booking._id} className={`booking-card status-${booking.status?.toLowerCase()}`}>
                    <div className="booking-header">
                      <h3>{booking.title}</h3>
                      <span className={`status-badge status-${booking.status?.toLowerCase()}`}>
                        {booking.status}
                      </span>
                    </div>

                    <div className="booking-details">
                      <p><strong>Room:</strong> {booking.roomId?.name}</p>
                      <p><strong>Date:</strong> {new Date(booking.startTime).toLocaleDateString()}</p>
                      <p><strong>Time:</strong> {new Date(booking.startTime).toLocaleTimeString()} - {new Date(booking.endTime).toLocaleTimeString()}</p>
                      <p><strong>Purpose:</strong> {booking.purpose}</p>
                      <p><strong>Attendees:</strong> {booking.attendees}</p>
                      {booking.notes && <p><strong>Notes:</strong> {booking.notes}</p>}
                      {booking.approvalDate && (
                        <p><strong>Approved:</strong> {new Date(booking.approvalDate).toLocaleDateString()}</p>
                      )}
                    </div>

                    {booking.status === 'Pending' && (
                      <button 
                        className="btn-cancel-booking"
                        onClick={() => handleCancelBooking(booking._id)}
                      >
                        Cancel Request
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
};

export default BookRoom;
