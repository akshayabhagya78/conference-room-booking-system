import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import Navbar from './Navbar';
import './AdminRoomManagement.css';

const AdminRoomManagement = () => {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    capacity: '',
    location: '',
    pricePerHour: '',
    description: '',
    amenities: [],
    isAvailable: true,
    imageUrl: ''
  });

  const amenitiesOptions = [
    'Whiteboard',
    'Projector',
    'Video Conference',
    'WiFi',
    'AC',
    'Parking',
    'Accessible',
    'Kitchen',
    'Sound System'
  ];

  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

  // Fetch all rooms
  const fetchRooms = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/api/admin/rooms`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRooms(response.data.data.rooms);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch rooms');
      console.error('Error fetching rooms:', err);
    } finally {
      setLoading(false);
    }
  }, [API_URL]);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  // Handle form input change
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  // Handle amenities checkbox change
  const handleAmenitiesChange = (amenity) => {
    setFormData(prev => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter(a => a !== amenity)
        : [...prev.amenities, amenity]
    }));
  };

  // Handle form submission (Create or Update)
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name || !formData.capacity || !formData.location || !formData.pricePerHour) {
      setError('Please fill in all required fields');
      return;
    }

    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      if (editingRoom) {
        // Update room
        await axios.put(
          `${API_URL}/api/admin/rooms/${editingRoom._id}`,
          formData,
          { headers }
        );
        setError('');
      } else {
        // Create room
        await axios.post(
          `${API_URL}/api/admin/rooms`,
          formData,
          { headers }
        );
      }

      // Reset form and fetch updated rooms
      setShowForm(false);
      setEditingRoom(null);
      setFormData({
        name: '',
        capacity: '',
        location: '',
        pricePerHour: '',
        description: '',
        amenities: [],
        isAvailable: true,
        imageUrl: ''
      });
      await fetchRooms();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save room');
      console.error('Error saving room:', err);
    } finally {
      setLoading(false);
    }
  };

  // Handle edit room
  const handleEdit = (room) => {
    setEditingRoom(room);
    setFormData({
      name: room.name,
      capacity: room.capacity.toString(),
      location: room.location,
      pricePerHour: room.pricePerHour.toString(),
      description: room.description || '',
      amenities: room.amenities || [],
      isAvailable: room.isAvailable,
      imageUrl: room.imageUrl || ''
    });
    setShowForm(true);
  };

  // Handle delete room
  const handleDelete = async (roomId) => {
    if (window.confirm('Are you sure you want to delete this room?')) {
      try {
        setLoading(true);
        const token = localStorage.getItem('token');
        await axios.delete(`${API_URL}/api/admin/rooms/${roomId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        await fetchRooms();
        setError('');
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to delete room');
        console.error('Error deleting room:', err);
      } finally {
        setLoading(false);
      }
    }
  };

  // Handle cancel form
  const handleCancel = () => {
    setShowForm(false);
    setEditingRoom(null);
    setFormData({
      name: '',
      capacity: '',
      location: '',
      pricePerHour: '',
      description: '',
      amenities: [],
      isAvailable: true,
      imageUrl: ''
    });
    setError('');
  };

  return (
    <>
      <Navbar />
      <div className="admin-room-management">
        <h2>Conference Room Management</h2>

        {error && <div className="error-message">{error}</div>}

      {!showForm ? (
        <>
          <button 
            className="btn btn-primary"
            onClick={() => setShowForm(true)}
            disabled={loading}
          >
            + Add New Room
          </button>

          {loading ? (
            <p className="loading">Loading rooms...</p>
          ) : rooms.length === 0 ? (
            <p className="empty-message">No rooms found. Create one to get started!</p>
          ) : (
            <div className="rooms-table">
              <table>
                <thead>
                  <tr>
                    <th>Room Name</th>
                    <th>Capacity</th>
                    <th>Location</th>
                    <th>Price/Hour</th>
                    <th>Amenities</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rooms.map(room => (
                    <tr key={room._id}>
                      <td className="room-name">{room.name}</td>
                      <td>{room.capacity}</td>
                      <td>{room.location}</td>
                      <td>₹{room.pricePerHour}</td>
                      <td>
                        {room.amenities && room.amenities.length > 0 ? (
                          <div className="amenities-list">
                            {room.amenities.slice(0, 2).map((amenity, idx) => (
                              <span key={idx} className="amenity-tag">{amenity}</span>
                            ))}
                            {room.amenities.length > 2 && (
                              <span className="amenity-tag">+{room.amenities.length - 2}</span>
                            )}
                          </div>
                        ) : (
                          <span>-</span>
                        )}
                      </td>
                      <td>
                        <span className={`status-badge ${room.isAvailable ? 'available' : 'unavailable'}`}>
                          {room.isAvailable ? 'Available' : 'Unavailable'}
                        </span>
                      </td>
                      <td className="actions">
                        <button 
                          className="btn btn-sm btn-edit"
                          onClick={() => handleEdit(room)}
                          disabled={loading}
                        >
                          Edit
                        </button>
                        <button 
                          className="btn btn-sm btn-delete"
                          onClick={() => handleDelete(room._id)}
                          disabled={loading}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : (
        <div className="room-form-container">
          <h3>{editingRoom ? 'Edit Room' : 'Add New Room'}</h3>
          <form onSubmit={handleSubmit} className="room-form">
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="name">Room Name *</label>
                <input
                  id="name"
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="e.g., Conference Room A"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="capacity">Capacity (people) *</label>
                <input
                  id="capacity"
                  type="number"
                  name="capacity"
                  value={formData.capacity}
                  onChange={handleInputChange}
                  min="1"
                  max="1000"
                  placeholder="e.g., 20"
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="location">Location *</label>
                <input
                  id="location"
                  type="text"
                  name="location"
                  value={formData.location}
                  onChange={handleInputChange}
                  placeholder="e.g., Building A, Floor 3"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="pricePerHour">Price per Hour (₹) *</label>
                <input
                  id="pricePerHour"
                  type="number"
                  name="pricePerHour"
                  value={formData.pricePerHour}
                  onChange={handleInputChange}
                  min="0"
                  placeholder="e.g., 500"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="description">Description</label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Room details and special features..."
                maxLength="500"
                rows="3"
              />
            </div>

            <div className="form-group">
              <label htmlFor="imageUrl">Image URL</label>
              <input
                id="imageUrl"
                type="url"
                name="imageUrl"
                value={formData.imageUrl}
                onChange={handleInputChange}
                placeholder="https://example.com/room-image.jpg"
              />
            </div>

            <div className="form-group">
              <label>Amenities</label>
              <div className="amenities-checkboxes">
                {amenitiesOptions.map(amenity => (
                  <label key={amenity} className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={formData.amenities.includes(amenity)}
                      onChange={() => handleAmenitiesChange(amenity)}
                    />
                    <span>{amenity}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  name="isAvailable"
                  checked={formData.isAvailable}
                  onChange={handleInputChange}
                />
                <span>Room is available for booking</span>
              </label>
            </div>

            <div className="form-actions">
              <button 
                type="submit" 
                className="btn btn-primary"
                disabled={loading}
              >
                {loading ? 'Saving...' : (editingRoom ? 'Update Room' : 'Create Room')}
              </button>
              <button 
                type="button" 
                className="btn btn-secondary"
                onClick={handleCancel}
                disabled={loading}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
      </div>
    </>
  );
};

export default AdminRoomManagement;
