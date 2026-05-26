import React, { useState } from 'react';
import axios from 'axios';
import './CreateRoom.css';

const CreateRoom = ({ onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    name: '',
    capacity: '',
    location: '',
    pricePerHour: '',
    description: '',
    imageUrl: '',
    amenities: []
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const token = localStorage.getItem('token');

  const availableAmenities = [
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Validation
    if (!formData.name || !formData.capacity || !formData.location || !formData.pricePerHour) {
      setError('Please fill in all required fields');
      return;
    }

    if (formData.capacity < 1) {
      setError('Capacity must be at least 1');
      return;
    }

    if (formData.pricePerHour < 0) {
      setError('Price cannot be negative');
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post(
        'http://localhost:5000/api/rooms/user-create',
        {
          name: formData.name,
          capacity: parseInt(formData.capacity),
          location: formData.location,
          pricePerHour: parseFloat(formData.pricePerHour),
          description: formData.description,
          imageUrl: formData.imageUrl || null,
          amenities: formData.amenities
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      setSuccess('✅ Room created successfully! Users can now book this room.');
      
      // Reset form
      setFormData({
        name: '',
        capacity: '',
        location: '',
        pricePerHour: '',
        description: '',
        imageUrl: '',
        amenities: []
      });

      // Call success callback and close after 2 seconds
      setTimeout(() => {
        if (onSuccess) onSuccess(response.data.data.room);
        if (onClose) onClose();
      }, 2000);
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Failed to create room';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="create-room-overlay">
      <div className="create-room-modal">
        <div className="modal-header">
          <h2>🏢 Create New Room</h2>
          <button onClick={onClose} className="close-btn">✕</button>
        </div>

        <div className="modal-body">
          {error && <div className="alert alert-error">⚠️ {error}</div>}
          {success && <div className="alert alert-success">✓ {success}</div>}

          <form onSubmit={handleSubmit} className="create-room-form">
            <div className="form-section">
              <h3>Basic Information</h3>
              
              <div className="form-group">
                <label>Room Name *</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="e.g., Conference Room 101"
                  maxLength="100"
                  required
                />
                <small>Must be unique</small>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Capacity (people) *</label>
                  <input
                    type="number"
                    name="capacity"
                    value={formData.capacity}
                    onChange={handleInputChange}
                    placeholder="e.g., 10"
                    min="1"
                    max="1000"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Price per Hour (₹) *</label>
                  <input
                    type="number"
                    name="pricePerHour"
                    value={formData.pricePerHour}
                    onChange={handleInputChange}
                    placeholder="e.g., 500"
                    min="0"
                    step="0.01"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Location *</label>
                <input
                  type="text"
                  name="location"
                  value={formData.location}
                  onChange={handleInputChange}
                  placeholder="e.g., Building 1, Floor 2, Room 201"
                  maxLength="100"
                  required
                />
              </div>

              <div className="form-group">
                <label>Description</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="Describe the room, its features, and ideal use cases..."
                  maxLength="500"
                  rows="4"
                />
                <small>{formData.description.length}/500 characters</small>
              </div>

              <div className="form-group">
                <label>Image URL (Optional)</label>
                <input
                  type="url"
                  name="imageUrl"
                  value={formData.imageUrl}
                  onChange={handleInputChange}
                  placeholder="https://example.com/room-image.jpg"
                />
                <small>Provide a URL to a room photo</small>
              </div>
            </div>

            <div className="form-section">
              <h3>Amenities</h3>
              <p className="section-subtitle">Select all amenities available in this room</p>
              
              <div className="amenities-grid">
                {availableAmenities.map(amenity => (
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
              <small>{formData.amenities.length} amenities selected</small>
            </div>

            <div className="form-actions">
              <button
                type="button"
                onClick={onClose}
                className="btn-secondary"
                disabled={loading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-primary"
                disabled={loading}
              >
                {loading ? '⏳ Creating Room...' : '✓ Create Room'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CreateRoom;
