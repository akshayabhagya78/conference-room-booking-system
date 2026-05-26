import React, { useState } from 'react';
import './RescheduleModal.css';

const RescheduleModal = ({ booking, onClose, onReschedule }) => {
  const [formData, setFormData] = useState({
    startDate: '',
    startTime: '',
    endDate: '',
    endTime: '',
    reason: ''
  });
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!formData.startDate || !formData.startTime || !formData.endDate || !formData.endTime) {
      setError('Please fill in all date and time fields');
      return;
    }

    if (!formData.reason || formData.reason.trim().length < 3) {
      setError('Please provide a reason for rescheduling (minimum 3 characters)');
      return;
    }

    // Create date objects
    const newStart = new Date(`${formData.startDate}T${formData.startTime}`);
    const newEnd = new Date(`${formData.endDate}T${formData.endTime}`);
    const now = new Date();

    // Validate dates
    if (isNaN(newStart.getTime()) || isNaN(newEnd.getTime())) {
      setError('Invalid date or time format');
      return;
    }

    if (newStart < now) {
      setError('Start time cannot be in the past');
      return;
    }

    if (newEnd <= newStart) {
      setError('End time must be after start time');
      return;
    }

    // Calculate duration
    const durationHours = (newEnd - newStart) / (1000 * 60 * 60);
    if (durationHours < 0.5) {
      setError('Booking must be at least 30 minutes');
      return;
    }

    // Allow bookings up to 7 days (168 hours)
    if (durationHours > 168) {
      setError('Booking cannot exceed 7 days (168 hours)');
      return;
    }

    // Call parent handler
    await onReschedule({
      startTime: newStart.toISOString(),
      endTime: newEnd.toISOString(),
      reason: formData.reason.trim()
    });
  };

  // Get today's date for min attribute
  const today = new Date().toISOString().split('T')[0];

  return (
    <div className="reschedule-modal-overlay" onClick={onClose}>
      <div className="reschedule-modal" onClick={(e) => e.stopPropagation()}>
        <div className="reschedule-modal-header">
          <h2>🔄 Reschedule Booking</h2>
          <button className="close-btn" onClick={onClose}>&times;</button>
        </div>

        <div className="reschedule-modal-body">
          <div className="original-booking-info">
            <h3>Original Booking Details:</h3>
            <p><strong>Room:</strong> {booking.room?.name || 'N/A'}</p>
            <p><strong>Current Start:</strong> {new Date(booking.startTime).toLocaleString()}</p>
            <p><strong>Current End:</strong> {new Date(booking.endTime).toLocaleString()}</p>
            <p><strong>Purpose:</strong> {booking.purpose}</p>
          </div>

          {error && (
            <div className="reschedule-error-message">
              ⚠️ {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-section">
              <h3>New Schedule:</h3>
              
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="startDate">
                    Start Date <span className="required">*</span>
                  </label>
                  <input
                    type="date"
                    id="startDate"
                    name="startDate"
                    value={formData.startDate}
                    onChange={handleChange}
                    min={today}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="startTime">
                    Start Time <span className="required">*</span>
                  </label>
                  <input
                    type="time"
                    id="startTime"
                    name="startTime"
                    value={formData.startTime}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="endDate">
                    End Date <span className="required">*</span>
                  </label>
                  <input
                    type="date"
                    id="endDate"
                    name="endDate"
                    value={formData.endDate}
                    onChange={handleChange}
                    min={formData.startDate || today}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="endTime">
                    End Time <span className="required">*</span>
                  </label>
                  <input
                    type="time"
                    id="endTime"
                    name="endTime"
                    value={formData.endTime}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="form-group full-width">
                <label htmlFor="reason">
                  Reason for Rescheduling <span className="required">*</span>
                </label>
                <textarea
                  id="reason"
                  name="reason"
                  value={formData.reason}
                  onChange={handleChange}
                  placeholder="Please explain why you need to reschedule this booking..."
                  rows="4"
                  maxLength="500"
                  required
                />
                <small className="char-count">
                  {formData.reason.length}/500 characters
                </small>
              </div>
            </div>

            <div className="reschedule-modal-footer">
              <button type="button" className="btn-cancel" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn-reschedule">
                Confirm Reschedule
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default RescheduleModal;
