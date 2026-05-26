import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import Navbar from './Navbar';
import './BookingVerification.css';

const BookingVerification = () => {
  const [bookings, setBookings] = useState([]);
  const [filteredBookings, setFilteredBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [filter, setFilter] = useState('Pending');
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectForm, setShowRejectForm] = useState(null);

  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

  const fetchBookings = useCallback(async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await axios.get(
        `${API_URL}/api/bookings/admin/pending-requests`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setBookings(response.data.data.pendingBookings || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch bookings');
    } finally {
      setLoading(false);
    }
  }, [API_URL]);

  // Fetch pending bookings
  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  // Filter bookings
  useEffect(() => {
    if (filter === 'All') {
      setFilteredBookings(bookings);
    } else {
      setFilteredBookings(bookings.filter(b => b.status === filter));
    }
  }, [filter, bookings]);

  const handleApprove = async (bookingId) => {
    try {
      const token = localStorage.getItem('token');
      await axios.post(
        `${API_URL}/api/bookings/${bookingId}/approve`,
        { notes: 'Approved' },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSuccess('Booking approved successfully!');
      setSelectedBooking(null);
      fetchBookings();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to approve booking');
    }
  };

  const handleReject = async (bookingId) => {
    if (!rejectReason.trim()) {
      setError('Please provide a rejection reason');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await axios.post(
        `${API_URL}/api/bookings/${bookingId}/reject`,
        { reason: rejectReason },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSuccess('Booking rejected successfully!');
      setShowRejectForm(null);
      setRejectReason('');
      setSelectedBooking(null);
      fetchBookings();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reject booking');
    }
  };

  const getStatusBadge = (status) => {
    const statusClass = {
      'Pending': 'status-pending',
      'Confirmed': 'status-confirmed',
      'Cancelled': 'status-cancelled',
      'Completed': 'status-completed'
    };
    return statusClass[status] || 'status-pending';
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  return (
    <>
      <Navbar />
      <div className="verification-container">
        <div className="verification-header">
          <h1>📋 Booking Verification</h1>
          <p>Review and approve/reject booking requests</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        {/* Filter Buttons */}
        <div className="filter-section">
          <button
            className={`filter-btn ${filter === 'Pending' ? 'active' : ''}`}
            onClick={() => setFilter('Pending')}
          >
            ⏳ Pending ({bookings.filter(b => b.status === 'Pending').length})
          </button>
          <button
            className={`filter-btn ${filter === 'Confirmed' ? 'active' : ''}`}
            onClick={() => setFilter('Confirmed')}
          >
            ✅ Confirmed ({bookings.filter(b => b.status === 'Confirmed').length})
          </button>
          <button
            className={`filter-btn ${filter === 'Cancelled' ? 'active' : ''}`}
            onClick={() => setFilter('Cancelled')}
          >
            ❌ Cancelled ({bookings.filter(b => b.status === 'Cancelled').length})
          </button>
          <button
            className={`filter-btn ${filter === 'All' ? 'active' : ''}`}
            onClick={() => setFilter('All')}
          >
            📊 All ({bookings.length})
          </button>
        </div>

        {/* Main Content */}
        <div className="verification-content">
          {loading ? (
            <div className="loading">Loading bookings...</div>
          ) : filteredBookings.length === 0 ? (
            <div className="empty-state">
              <p>No {filter === 'All' ? 'bookings' : filter.toLowerCase() + ' bookings'} found</p>
            </div>
          ) : (
            <div className="bookings-grid">
              {filteredBookings.map(booking => (
                <div key={booking._id} className="booking-card">
                  <div className="card-header">
                    <div className="header-info">
                      <h3>{booking.title}</h3>
                      <span className={`status-badge ${getStatusBadge(booking.status)}`}>
                        {booking.status}
                      </span>
                    </div>
                    <button
                      className="expand-btn"
                      onClick={() => setSelectedBooking(
                        selectedBooking?._id === booking._id ? null : booking
                      )}
                    >
                      {selectedBooking?._id === booking._id ? '▼' : '▶'}
                    </button>
                  </div>

                  <div className="card-details">
                    <div className="detail-row">
                      <span className="label">Room:</span>
                      <span className="value">{booking.roomId?.name || 'N/A'}</span>
                    </div>
                    <div className="detail-row">
                      <span className="label">User:</span>
                      <span className="value">{booking.userId?.name || 'N/A'}</span>
                    </div>
                    <div className="detail-row">
                      <span className="label">📅 Date & Time:</span>
                      <span className="value">
                        {formatDate(booking.startTime)} - {new Date(booking.endTime).toLocaleTimeString()}
                      </span>
                    </div>
                    <div className="detail-row">
                      <span className="label">👥 Attendees:</span>
                      <span className="value">{booking.attendees}</span>
                    </div>
                    <div className="detail-row">
                      <span className="label">🎯 Purpose:</span>
                      <span className="value">{booking.purpose}</span>
                    </div>
                  </div>

                  {/* Expanded Details */}
                  {selectedBooking?._id === booking._id && (
                    <div className="expanded-details">
                      <div className="detail-section">
                        <h4>📝 Description</h4>
                        <p>{booking.description || 'No description provided'}</p>
                      </div>

                      {booking.requirements && (
                        <div className="detail-section">
                          <h4>⚙️ Requirements</h4>
                          <div className="requirements-list">
                            {booking.requirements.projector && <span className="req-tag">📽️ Projector</span>}
                            {booking.requirements.whiteboard && <span className="req-tag">📋 Whiteboard</span>}
                            {booking.requirements.videoConference && <span className="req-tag">📹 Video Conference</span>}
                            {booking.requirements.wifi && <span className="req-tag">📡 WiFi</span>}
                            {booking.requirements.parking && <span className="req-tag">🅿️ Parking</span>}
                          </div>
                        </div>
                      )}

                      {booking.notes && (
                        <div className="detail-section">
                          <h4>📌 Notes</h4>
                          <p>{booking.notes}</p>
                        </div>
                      )}

                      {/* Action Buttons */}
                      {booking.status === 'Pending' && (
                        <div className="action-buttons">
                          <button
                            className="btn btn-approve"
                            onClick={() => handleApprove(booking._id)}
                          >
                            ✅ Approve
                          </button>
                          <button
                            className="btn btn-reject"
                            onClick={() => setShowRejectForm(booking._id)}
                          >
                            ❌ Reject
                          </button>
                        </div>
                      )}

                      {/* Reject Form */}
                      {showRejectForm === booking._id && (
                        <div className="reject-form">
                          <h4>Reason for Rejection</h4>
                          <textarea
                            value={rejectReason}
                            onChange={(e) => setRejectReason(e.target.value)}
                            placeholder="Please provide a reason for rejecting this booking..."
                            rows="3"
                          />
                          <div className="form-actions">
                            <button
                              className="btn btn-submit"
                              onClick={() => handleReject(booking._id)}
                            >
                              Submit Rejection
                            </button>
                            <button
                              className="btn btn-cancel"
                              onClick={() => {
                                setShowRejectForm(null);
                                setRejectReason('');
                              }}
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default BookingVerification;
