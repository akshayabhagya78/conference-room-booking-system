import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import Navbar from './Navbar';
import './BookingRequest.css';

const BookingRequest = () => {
  const navigate = useNavigate();
  
  const [rooms, setRooms] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingBooking, setEditingBooking] = useState(null); // For rescheduling
  const [activeTab, setActiveTab] = useState('create'); // 'create' or 'history'
  // eslint-disable-next-line no-unused-vars
  const [availabilityStatus, setAvailabilityStatus] = useState(null); // For real-time availability

  const [formData, setFormData] = useState({
    roomId: '',
    startTime: '',
    endTime: '',
    purpose: 'Meeting',
    attendees: 1
  });

  // eslint-disable-next-line no-unused-vars
  const [suggestions, setSuggestions] = useState(null); // Alternative slots and rooms

  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

  // Token validation helper
  const getValidToken = useCallback(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setError('Session expired. Please login again.');
      setTimeout(() => {
        localStorage.clear();
        navigate('/login');
      }, 2000);
      return null;
    }
    return token;
  }, [navigate]);

  // Handle authentication errors
  const handleAuthError = useCallback((error) => {
    if (error.response?.status === 401) {
      setError('Session expired. Please login again.');
      setTimeout(() => {
        localStorage.clear();
        navigate('/login');
      }, 2000);
      return true;
    }
    return false;
  }, [navigate]);

  // Fetch rooms
  const fetchRooms = useCallback(async () => {
    try {
      setLoading(true);
      const token = getValidToken();
      if (!token) return;
      
      const response = await axios.get(`${API_URL}/api/rooms`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const fetchedRooms = response.data.data.rooms || [];
      setRooms(fetchedRooms);
      console.log('✅ Rooms fetched:', fetchedRooms.length);
    } catch (err) {
      console.error('❌ Error fetching rooms:', err);
      if (!handleAuthError(err)) {
        setError('Failed to load rooms');
      }
    } finally {
      setLoading(false);
    }
  }, [API_URL, getValidToken, handleAuthError]);

  // Fetch user's bookings
  const fetchBookings = useCallback(async () => {
    try {
      const token = getValidToken();
      if (!token) return;
      
      const response = await axios.get(`${API_URL}/api/bookings/my-bookings`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Filter out cancelled bookings to show only active ones
      const allBookings = response.data.data.bookings || [];
      const activeBookings = allBookings.filter(booking => 
        booking.status !== 'Cancelled' && booking.status !== 'cancelled'
      );
      setBookings(activeBookings);
    } catch (err) {
      console.error('Error fetching bookings:', err);
      if (!handleAuthError(err)) {
        setError('Failed to load bookings');
      }
    }
  }, [API_URL, getValidToken, handleAuthError]);

  useEffect(() => {
    fetchRooms();
    fetchBookings();
  }, [fetchRooms, fetchBookings]);

  // Refetch rooms when tab changes to create
  useEffect(() => {
    if (activeTab === 'create') {
      fetchRooms();
    }
  }, [activeTab, fetchRooms]);

  // Handle input change
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    setError('');
  };

  // Check real-time availability when time or room changes
  const checkAvailability = useCallback(async () => {
    if (!formData.roomId || !formData.startTime || !formData.endTime) {
      setAvailabilityStatus(null);
      setSuggestions(null);
      return;
    }

    try {
      const token = getValidToken();
      if (!token) return;
      
      const response = await axios.post(
        `${API_URL}/api/bookings/check-availability`,
        {
          roomId: formData.roomId,
          startTime: formData.startTime,
          endTime: formData.endTime,
          capacity: formData.attendees
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.data.availableRooms && response.data.data.availableRooms.length > 0) {
        setAvailabilityStatus({ available: true, message: '✅ Time slot is available' });
        setSuggestions(null);
      }
    } catch (err) {
      if (handleAuthError(err)) return;
      if (err.response?.status === 409) {
        // Conflict detected - show suggestions
        const conflicts = err.response?.data?.data?.conflicts || [];
        const suggestions = err.response?.data?.data?.suggestions || {};
        
        setAvailabilityStatus({ 
          available: false, 
          message: '❌ Room is not available for this time',
          conflictCount: conflicts.length 
        });
        setSuggestions(suggestions);
      } else {
        setAvailabilityStatus(null);
      }
    }
  }, [formData.roomId, formData.startTime, formData.endTime, formData.attendees, API_URL, getValidToken, handleAuthError]);

  // Debounced availability check
  useEffect(() => {
    const timer = setTimeout(() => {
      checkAvailability();
    }, 500);

    return () => clearTimeout(timer);
  }, [checkAvailability]);

  // Submit booking
  const handleSubmit = async (e) => {
    e.preventDefault();

    // If editing, call reschedule instead
    if (editingBooking) {
      return handleSaveReschedule(e);
    }

    if (!formData.roomId || !formData.purpose || !formData.startTime || !formData.endTime) {
      setError('Please fill in all required fields');
      return;
    }

    if (formData.attendees < 1) {
      setError('Number of people must be at least 1');
      return;
    }

    if (new Date(formData.startTime) >= new Date(formData.endTime)) {
      setError('End time must be after start time');
      return;
    }

    try {
      setLoading(true);
      const token = getValidToken();
      if (!token) return;
      
      // Create booking with minimal fields
      const bookingData = {
        roomId: formData.roomId,
        startTime: formData.startTime,
        endTime: formData.endTime,
        purpose: formData.purpose,
        attendees: parseInt(formData.attendees),
        title: `${formData.purpose} - ${new Date(formData.startTime).toLocaleDateString()}`,
        description: `${formData.attendees} people`
      };

      await axios.post(
        `${API_URL}/api/bookings/create`,
        bookingData,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setSuccess('✅ Room booked successfully!');
      setFormData({
        roomId: '',
        startTime: '',
        endTime: '',
        purpose: 'Meeting',
        attendees: 1
      });
      setShowForm(false);

      // Refresh bookings
      await fetchBookings();
      
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      if (!handleAuthError(err)) {
        setError(err.response?.data?.message || 'Failed to book room');
      }
    } finally {
      setLoading(false);
    }
  };

  // Cancel booking
  const handleCancelBooking = async (bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;

    try {
      const token = getValidToken();
      if (!token) return;
      
      await axios.delete(
        `${API_URL}/api/bookings/${bookingId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setSuccess('✅ Booking cancelled successfully');
      await fetchBookings();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      if (!handleAuthError(err)) {
        setError(err.response?.data?.message || 'Failed to cancel booking');
      }
    }
  };

  // Reschedule booking - open form with existing booking data
  const handleRescheduleBooking = (booking) => {
    setEditingBooking(booking);
    setFormData({
      roomId: booking.roomId?._id || booking.roomId,
      startTime: booking.startTime ? new Date(booking.startTime).toISOString().slice(0, 16) : '',
      endTime: booking.endTime ? new Date(booking.endTime).toISOString().slice(0, 16) : '',
      purpose: booking.purpose || 'Meeting',
      attendees: booking.attendees || 1
    });
    setShowForm(true);
    setActiveTab('create');
    setError('');
  };

  // Save rescheduled booking
  const handleSaveReschedule = async (e) => {
    e.preventDefault();

    if (!formData.roomId || !formData.startTime || !formData.endTime) {
      setError('Please fill in all required fields');
      return;
    }

    if (new Date(formData.startTime) >= new Date(formData.endTime)) {
      setError('End time must be after start time');
      return;
    }

    try {
      setLoading(true);
      const token = getValidToken();
      if (!token) return;

      const rescheduleData = {
        startTime: formData.startTime,
        endTime: formData.endTime,
        purpose: formData.purpose,
        attendees: parseInt(formData.attendees)
      };

      await axios.post(
        `${API_URL}/api/bookings/${editingBooking._id}/reschedule`,
        rescheduleData,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setSuccess('✅ Booking rescheduled successfully! Old booking has been cancelled.');
      setFormData({
        roomId: '',
        startTime: '',
        endTime: '',
        purpose: 'Meeting',
        attendees: 1
      });
      setEditingBooking(null);
      setShowForm(false);

      // Refresh bookings to show the new one (old one will be filtered out as cancelled)
      await fetchBookings();
      
      // Switch to bookings tab to show the result
      setActiveTab('history');
      
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      if (!handleAuthError(err)) {
        setError(err.response?.data?.message || 'Failed to reschedule booking');
      }
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadgeClass = (status) => {
    const statusMap = {
      'Pending': 'status-pending',
      'Confirmed': 'status-confirmed',
      'Cancelled': 'status-cancelled',
      'Completed': 'status-completed'
    };
    return statusMap[status] || 'status-pending';
  };

  return (
    <>
      <Navbar />
      <div className="booking-request-container">
        <div className="booking-header">
          <h1>📅 Room Booking</h1>
          <p>Quick and simple conference room booking</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <div className="booking-tabs">
          <button
            className={`tab-btn ${activeTab === 'create' ? 'active' : ''}`}
            onClick={() => setActiveTab('create')}
          >
            ➕ Create Booking
          </button>
          <button
            className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`}
            onClick={() => setActiveTab('history')}
          >
            📋 My Bookings ({bookings.length})
          </button>
        </div>

        {/* CREATE TAB */}
        {activeTab === 'create' && (
          <div className="booking-content">
            {!showForm ? (
              <button
                className="btn-create-booking"
                onClick={() => {
                  console.log('📝 Opening booking form...');
                  setShowForm(true);
                  setError('');
                }}
                disabled={loading}
              >
                ➕ Create New Booking
              </button>
            ) : (
              <div className="booking-form-container">
                <h3>{editingBooking ? '📝 Reschedule Booking' : '📅 Quick Room Booking'}</h3>
                {editingBooking && (
                  <div className="editing-notice">
                    <p>✏️ Editing booking for {editingBooking.roomId?.name || 'Room'}</p>
                  </div>
                )}
                
                {/* Availability Status */}
                {availabilityStatus && (
                  <div className={`availability-status ${availabilityStatus.available ? 'available' : 'unavailable'}`}>
                    <p>{availabilityStatus.message}</p>
                    {!availabilityStatus.available && availabilityStatus.conflictCount && (
                      <small>Conflicts found: {availabilityStatus.conflictCount}</small>
                    )}
                  </div>
                )}

                {/* Suggestions when conflict exists */}
                {suggestions && suggestions.availableTimeSlots && (
                  <div className="suggestions-container">
                    <h4>💡 Available Alternatives</h4>
                    
                    {suggestions.availableTimeSlots && suggestions.availableTimeSlots.length > 0 && (
                      <div className="alternative-slots">
                        <p className="suggestion-label">Available Time Slots:</p>
                        {suggestions.availableTimeSlots.slice(0, 3).map((slot, idx) => (
                          <button
                            key={idx}
                            className="btn-suggestion"
                            onClick={() => {
                              setFormData(prev => ({
                                ...prev,
                                startTime: new Date(slot.startTime).toISOString().slice(0, 16),
                                endTime: new Date(slot.endTime).toISOString().slice(0, 16)
                              }));
                            }}
                            type="button"
                          >
                            {new Date(slot.startTime).toLocaleString()} 
                            <br />
                            <small>({slot.durationMinutes} mins)</small>
                          </button>
                        ))}
                      </div>
                    )}

                    {suggestions.availableRooms && suggestions.availableRooms.length > 0 && (
                      <div className="alternative-rooms">
                        <p className="suggestion-label">Available Rooms (Same Time):</p>
                        {suggestions.availableRooms.slice(0, 3).map((room) => (
                          <button
                            key={room.roomId}
                            className="btn-suggestion"
                            onClick={() => {
                              setFormData(prev => ({
                                ...prev,
                                roomId: room.roomId
                              }));
                            }}
                            type="button"
                          >
                            {room.name} (Capacity: {room.capacity})
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                
                <form onSubmit={handleSubmit} className="booking-form">
                  {/* Room Selection */}
                  <div className="form-group">
                    <label htmlFor="roomId">Select Room *</label>
                    <select
                      id="roomId"
                      name="roomId"
                      value={formData.roomId}
                      onChange={handleInputChange}
                      required
                      disabled={loading || rooms.length === 0}
                    >
                      <option value="">-- Choose a room --</option>
                      {rooms && rooms.length > 0 ? (
                        rooms.map(room => (
                          <option key={room._id} value={room._id}>
                            {room.name} (Capacity: {room.capacity} people)
                          </option>
                        ))
                      ) : (
                        <option disabled>No rooms available</option>
                      )}
                    </select>
                    {rooms.length === 0 && (
                      <small style={{ color: '#999' }}>Rooms not loaded. Please wait...</small>
                    )}
                  </div>

                  {/* Number of People */}
                  <div className="form-group">
                    <label htmlFor="attendees">Number of People *</label>
                    <input
                      id="attendees"
                      type="number"
                      name="attendees"
                      value={formData.attendees}
                      onChange={handleInputChange}
                      min="1"
                      max="1000"
                      required
                      disabled={loading}
                    />
                  </div>

                  {/* Purpose */}
                  <div className="form-group">
                    <label htmlFor="purpose">Purpose *</label>
                    <select
                      id="purpose"
                      name="purpose"
                      value={formData.purpose}
                      onChange={handleInputChange}
                      required
                      disabled={loading}
                    >
                      <option value="">-- Select purpose --</option>
                      <option value="Meeting">Meeting</option>
                      <option value="Conference">Conference</option>
                      <option value="Training">Training</option>
                      <option value="Interview">Interview</option>
                      <option value="Presentation">Presentation</option>
                      <option value="Discussion">Discussion</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  {/* Start Time */}
                  <div className="form-group">
                    <label htmlFor="startTime">Start Time *</label>
                    <input
                      id="startTime"
                      type="datetime-local"
                      name="startTime"
                      value={formData.startTime}
                      onChange={handleInputChange}
                      required
                      disabled={loading}
                    />
                  </div>

                  {/* End Time */}
                  <div className="form-group">
                    <label htmlFor="endTime">End Time *</label>
                    <input
                      id="endTime"
                      type="datetime-local"
                      name="endTime"
                      value={formData.endTime}
                      onChange={handleInputChange}
                      required
                      disabled={loading}
                    />
                  </div>

                  {/* Submit Buttons */}
                  <div className="form-actions">
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={loading}
                    >
                      {loading 
                        ? (editingBooking ? '⏳ Rescheduling...' : '⏳ Booking...') 
                        : (editingBooking ? '✅ Save Changes' : '✅ Book Room')
                      }
                    </button>
                    {editingBooking && (
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => {
                          setEditingBooking(null);
                          setFormData({
                            roomId: '',
                            startTime: '',
                            endTime: '',
                            purpose: 'Meeting',
                            attendees: 1
                          });
                          setShowForm(false);
                        }}
                        disabled={loading}
                      >
                        ✕ Cancel Edit
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => {
                        setShowForm(false);
                        setError('');
                      }}
                      disabled={loading}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}

        {/* HISTORY TAB */}
        {activeTab === 'history' && (
          <div className="booking-content">
            {loading ? (
              <p className="loading">Loading bookings...</p>
            ) : bookings.length === 0 ? (
              <p className="empty-state">No bookings yet. Create your first booking!</p>
            ) : (
              <div className="bookings-list">
                {bookings.map(booking => (
                  <div key={booking._id} className="booking-card">
                    <div className="booking-card-header">
                      <div>
                        <h4>{booking.purpose}</h4>
                        <p className="booking-room">📍 {booking.roomId?.name || 'Room'}</p>
                      </div>
                      <span className={`status-badge ${getStatusBadgeClass(booking.status)}`}>
                        {booking.status}
                      </span>
                    </div>

                    <div className="booking-card-details">
                      <div className="detail-row">
                        <span className="label">📅 Date & Time:</span>
                        <span className="value">
                          {new Date(booking.startTime).toLocaleString()} - {new Date(booking.endTime).toLocaleTimeString()}
                        </span>
                      </div>
                      
                      <div className="detail-row">
                        <span className="label">👥 People:</span>
                        <span className="value">{booking.attendees}</span>
                      </div>

                    </div>

                    {/* Action buttons for booking management */}
                    <div className="booking-card-actions">
                      {booking.status !== 'Cancelled' && booking.status !== 'Completed' && (
                        <>
                          <button
                            className="btn-reschedule-booking"
                            onClick={() => handleRescheduleBooking(booking)}
                            disabled={loading}
                            title="Reschedule this booking"
                          >
                            📝 Reschedule
                          </button>
                          <button
                            className="btn-cancel-booking"
                            onClick={() => handleCancelBooking(booking._id)}
                            disabled={loading}
                            title="Cancel this booking"
                          >
                            ✕ Cancel
                          </button>
                        </>
                      )}
                    </div>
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

export default BookingRequest;
