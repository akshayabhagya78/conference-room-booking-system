import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import Navbar from './Navbar';
import './SearchRoom.css';

const SearchRoom = () => {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Search Filters - ONLY Location and Amenities
  const [location, setLocation] = useState('');
  const [searchLocation, setSearchLocation] = useState('');
  const [showLocationDropdown, setShowLocationDropdown] = useState(false);
  const [amenities, setAmenities] = useState([]);
  const [allLocations, setAllLocations] = useState([]);
  const [viewMode, setViewMode] = useState('grid');
  
  const navigate = useNavigate();

  const amenitiesOptions = [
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

  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

  // Fetch rooms with filters
  const fetchRooms = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const params = new URLSearchParams();
      if (location) params.append('location', location);
      if (amenities.length > 0) {
        amenities.forEach(amenity => params.append('amenities', amenity));
      }
      params.append('sortBy', 'capacity');

      const response = await axios.get(`${API_URL}/api/rooms?${params.toString()}`);
      setRooms(response.data.data.rooms || []);
      
      if (response.data.data.rooms && response.data.data.rooms.length > 0) {
        const locations = [...new Set(response.data.data.rooms.map(room => room.location).filter(Boolean))];
        setAllLocations(locations.sort());
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch rooms');
      console.error('Error fetching rooms:', err);
    } finally {
      setLoading(false);
    }
  }, [location, amenities, API_URL]);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  // Handle amenity filter toggle
  const handleAmenityToggle = (amenity) => {
    setAmenities(prev =>
      prev.includes(amenity)
        ? prev.filter(a => a !== amenity)
        : [...prev, amenity]
    );
  };

  // Handle location selection
  const handleLocationSelect = (loc) => {
    setLocation(loc);
    setSearchLocation(loc);
    setShowLocationDropdown(false);
  };

  // Clear location filter
  const clearLocation = () => {
    setLocation('');
    setSearchLocation('');
  };

  // Clear all filters
  const clearFilters = () => {
    setLocation('');
    setSearchLocation('');
    setAmenities([]);
  };

  // Navigate to booking page with selected room
  const handleBookRoom = (roomId) => {
    navigate('/bookings', { state: { selectedRoomId: roomId } });
  };

  return (
    <>
      <Navbar />
      <div className="search-room-container">
        <div className="search-header">
          <div className="search-header-content">
            <h1>🔍 Discover Your Perfect Room</h1>
            <p>Find the ideal conference space with our smart search and filtering</p>
          </div>
          <div className="search-stats">
            <div className="stat-badge">
              <span className="stat-number">{rooms.length}</span>
              <span className="stat-label">Rooms Available</span>
            </div>
            {(location || amenities.length > 0) && (
              <div className="stat-badge active-filters-badge">
                <span className="stat-number">{(location ? 1 : 0) + amenities.length}</span>
                <span className="stat-label">Active Filters</span>
              </div>
            )}
          </div>
        </div>

        {error && <div className="error-message">⚠️ {error}</div>}

        <div className="search-content">
          {/* Filters Sidebar */}
          <div className="search-filters-sidebar">
            <div className="filters-header">
              <h3>Filters</h3>
              {(location || amenities.length > 0) && (
                <button className="clear-filters-btn" onClick={clearFilters}>
                  Clear All
                </button>
              )}
            </div>

            {/* Location Filter */}
            <div className="filter-group">
              <label>📍 Location</label>
              <div className="location-search-wrapper">
                <input
                  type="text"
                  value={searchLocation}
                  onChange={(e) => {
                    setSearchLocation(e.target.value);
                    setShowLocationDropdown(true);
                  }}
                  onFocus={() => setShowLocationDropdown(true)}
                  placeholder="Search location..."
                />
                
                {showLocationDropdown && (
                  <div className="location-dropdown">
                    {allLocations.length > 0 ? (
                      allLocations.map(loc => (
                        <div
                          key={loc}
                          className={`location-option ${location === loc ? 'selected' : ''}`}
                          onClick={() => handleLocationSelect(loc)}
                        >
                          {loc}
                        </div>
                      ))
                    ) : (
                      <div className="location-option all-locations">No locations available</div>
                    )}
                  </div>
                )}
              </div>
              
              {location && (
                <div className="location-selected">
                  <span>✓ {location}</span>
                  <button className="clear-location-btn" onClick={clearLocation}>×</button>
                </div>
              )}
            </div>

            {/* Amenities Filter */}
            <div className="filter-group">
              <label>✨ Amenities</label>
              <div className="amenities-filter">
                {amenitiesOptions.map(amenity => (
                  <label key={amenity} className="amenity-checkbox">
                    <input
                      type="checkbox"
                      checked={amenities.includes(amenity)}
                      onChange={() => handleAmenityToggle(amenity)}
                    />
                    <span>{amenity}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Results Summary */}
            <div className="filter-summary">
              <p><strong>Results:</strong> {loading ? 'Loading...' : `${rooms.length} room${rooms.length !== 1 ? 's' : ''} found`}</p>
              {(location || amenities.length > 0) && (
                <p className="active-filters">
                  <strong>Active:</strong> {location ? `Location: ${location}` : ''} 
                  {amenities.length > 0 ? ` • ${amenities.length} amenities` : ''}
                </p>
              )}
            </div>
          </div>

          {/* Search Results Main Content */}
          <div className="search-results-main">
            {/* View Mode Toggle */}
            <div className="search-toolbar">
              <div className="view-mode-toggle">
                <button 
                  className={`view-btn ${viewMode === 'grid' ? 'active' : ''}`}
                  onClick={() => setViewMode('grid')}
                >
                  📱 Grid
                </button>
                <button 
                  className={`view-btn ${viewMode === 'list' ? 'active' : ''}`}
                  onClick={() => setViewMode('list')}
                >
                  📋 List
                </button>
              </div>
            </div>

            {/* Loading State */}
            {loading && (
              <div className="loading-spinner">
                <div className="spinner"></div>
                <p>Searching rooms...</p>
              </div>
            )}

            {/* Empty State */}
            {!loading && rooms.length === 0 && (
              <div className="empty-state">
                <h2>🚫 No Rooms Found</h2>
                <p>Try adjusting your filters or clearing them to see all available rooms</p>
                <button className="btn-reset-filters" onClick={clearFilters}>
                  Clear All Filters
                </button>
              </div>
            )}

            {/* Grid View */}
            {!loading && rooms.length > 0 && viewMode === 'grid' && (
              <div className="rooms-grid">
                {rooms.map(room => (
                  <div key={room._id} className="room-card">
                    <div className="room-image">
                      <div className="room-image-placeholder">🏢</div>
                    </div>
                    
                    <div className="room-details">
                      <h3 className="room-name">{room.name}</h3>
                      
                      <div className="detail-row">
                        <span className="detail-icon">👥</span>
                        <div className="detail-text">
                          <strong>Capacity:</strong> {room.capacity} people
                        </div>
                      </div>

                      <div className="detail-row">
                        <span className="detail-icon">📍</span>
                        <div className="detail-text">
                          <strong>Location:</strong> {room.location || 'Not specified'}
                        </div>
                      </div>

                      <div className="detail-row">
                        <span className="detail-icon">💰</span>
                        <div className="detail-text">
                          <strong>Price:</strong> ₹{room.pricePerHour}/hour
                        </div>
                      </div>
                    </div>

                    {room.amenities && room.amenities.length > 0 && (
                      <div className="room-amenities">
                        <div className="amenities-label">✨ Amenities</div>
                        <div className="amenities-tags">
                          {room.amenities.map(amenity => (
                            <span key={amenity} className="amenity-tag">{amenity}</span>
                          ))}
                        </div>
                      </div>
                    )}

                    <button 
                      className="btn-book-room"
                      onClick={() => handleBookRoom(room._id)}
                    >
                      Book This Room →
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* List View */}
            {!loading && rooms.length > 0 && viewMode === 'list' && (
              <div className="rooms-list">
                {rooms.map(room => (
                  <div key={room._id} className="room-list-item">
                    <div className="list-item-image">
                      <div className="list-item-image-placeholder">🏢</div>
                    </div>
                    
                    <div className="list-item-details">
                      <div className="list-item-header">
                        <h3>{room.name}</h3>
                      </div>

                      <div className="list-item-info">
                        <div className="info-badge">👥 {room.capacity} people</div>
                        <div className="info-badge">📍 {room.location || 'Not specified'}</div>
                        <div className="info-badge">💰 ₹{room.pricePerHour}/hour</div>
                      </div>

                      {room.amenities && room.amenities.length > 0 && (
                        <div className="list-item-amenities">
                          {room.amenities.map(amenity => (
                            <span key={amenity} className="amenity-tag-small">{amenity}</span>
                          ))}
                        </div>
                      )}

                      <button 
                        className="btn-book-list"
                        onClick={() => handleBookRoom(room._id)}
                      >
                        Book →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default SearchRoom;
