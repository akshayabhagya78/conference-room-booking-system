import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import Navbar from './Navbar';
import './RoomList.css';

const RoomList = () => {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Filters
  const [capacity, setCapacity] = useState('');
  const [location, setLocation] = useState('');
  const [searchLocation, setSearchLocation] = useState(''); // For search input
  const [showLocationDropdown, setShowLocationDropdown] = useState(false);
  const [amenities, setAmenities] = useState([]);
  const [sortBy, setSortBy] = useState('capacity');
  
  // View mode
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'list'
  const [allLocations, setAllLocations] = useState([]); // All available locations
  
  // Cancelled bookings
  const [showCancelledBookings, setShowCancelledBookings] = useState(false);
  const [cancelledBookings, setCancelledBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);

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

      // Build query parameters
      const params = new URLSearchParams();
      if (capacity) params.append('capacity', capacity);
      if (location) params.append('location', location);
      if (amenities.length > 0) {
        amenities.forEach(amenity => params.append('amenities', amenity));
      }
      params.append('sortBy', sortBy);

      const response = await axios.get(`${API_URL}/api/rooms?${params.toString()}`);
      setRooms(response.data.data.rooms);
      
      // Extract unique locations from all rooms for dropdown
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
  }, [capacity, location, amenities, sortBy, API_URL]);

  // Fetch rooms on component mount and when filters change
  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  // Fetch cancelled bookings
  const fetchCancelledBookings = useCallback(async () => {
    try {
      setBookingsLoading(true);
      const token = localStorage.getItem('token');
      
      const response = await axios.get(`${API_URL}/api/bookings/my-bookings`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Filter only cancelled bookings
      const allBookings = response.data.data.bookings || [];
      const cancelled = allBookings.filter(booking => 
        booking.status === 'Cancelled' || booking.status === 'cancelled'
      );
      setCancelledBookings(cancelled);
    } catch (err) {
      console.error('Error fetching cancelled bookings:', err);
    } finally {
      setBookingsLoading(false);
    }
  }, [API_URL]);

  // Fetch cancelled bookings when toggle is turned on
  useEffect(() => {
    if (showCancelledBookings) {
      fetchCancelledBookings();
    }
  }, [showCancelledBookings, fetchCancelledBookings]);

  // Handle amenity filter toggle
  const handleAmenityToggle = (amenity) => {
    setAmenities(prev =>
      prev.includes(amenity)
        ? prev.filter(a => a !== amenity)
        : [...prev, amenity]
    );
  };

  // Clear all filters
  const clearFilters = () => {
    setCapacity('');
    setLocation('');
    setSearchLocation('');
    setAmenities([]);
    setSortBy('capacity');
  };

  // Format price display
  const formatPrice = (price) => {
    // Ensure price is a number
    const numPrice = typeof price === 'string' ? parseFloat(price) : price;
    
    // Handle invalid numbers
    if (isNaN(numPrice)) {
      return '₹0.00';
    }
    
    return `₹${numPrice.toFixed(2)}`;
  };

  // Get price per person
  const getPricePerPerson = (price, capacity) => {
    const numPrice = typeof price === 'string' ? parseFloat(price) : price;
    const numCapacity = typeof capacity === 'string' ? parseInt(capacity) : capacity;
    
    if (isNaN(numPrice) || isNaN(numCapacity) || numCapacity === 0) {
      return '0.00';
    }
    
    return (numPrice / numCapacity).toFixed(2);
  };

  return (
    <>
      <Navbar />
      <div className="room-list-container">
        <div className="room-list-header">
          <div>
            <h1>🏢 Conference Rooms</h1>
            <p>Browse and book available conference rooms</p>
          </div>
          <button 
            className={`btn-toggle-cancelled ${showCancelledBookings ? 'active' : ''}`}
            onClick={() => setShowCancelledBookings(!showCancelledBookings)}
          >
            {showCancelledBookings ? '🏢 Show Rooms' : '❌ Show Cancelled Bookings'}
          </button>
        </div>

        <div className="room-list-content">
          {/* Filters Sidebar */}
          <aside className="filters-sidebar">
            <div className="filters-header">
              <h3>🔍 Filters</h3>
              {(capacity || location || amenities.length > 0) && (
                <button className="clear-filters-btn" onClick={clearFilters}>
                  Clear All
                </button>
              )}
            </div>

            {/* Capacity Filter */}
            <div className="filter-group">
              <label htmlFor="capacity-filter">Min Capacity</label>
              <div className="capacity-input-group">
                <input
                  id="capacity-filter"
                  type="number"
                  min="1"
                  max="1000"
                  value={capacity}
                  onChange={(e) => setCapacity(e.target.value)}
                  placeholder="e.g., 10"
                  aria-label="Filter by minimum capacity"
                />
                {capacity && <span className="capacity-badge">{capacity}+ people</span>}
              </div>
            </div>

            {/* Location Filter */}
            <div className="filter-group">
              <label htmlFor="location-filter">Location</label>
              <div className="location-search-wrapper">
                <input
                  id="location-filter"
                  type="text"
                  value={searchLocation}
                  onChange={(e) => {
                    setSearchLocation(e.target.value);
                    setShowLocationDropdown(true);
                  }}
                  onFocus={() => setShowLocationDropdown(true)}
                  onBlur={() => setTimeout(() => setShowLocationDropdown(false), 200)}
                  placeholder="Search or select location..."
                  aria-label="Filter by location"
                  autoComplete="off"
                />
                
                {/* Location Dropdown */}
                {showLocationDropdown && allLocations.length > 0 && (
                  <div className="location-dropdown">
                    {allLocations
                      .filter(loc => 
                        loc.toLowerCase().includes(searchLocation.toLowerCase())
                      )
                      .map(loc => (
                        <div
                          key={loc}
                          className={`location-option ${location === loc ? 'selected' : ''}`}
                          onClick={() => {
                            setLocation(loc);
                            setSearchLocation(loc);
                            setShowLocationDropdown(false);
                          }}
                        >
                          📍 {loc}
                        </div>
                      ))}
                    
                    {/* Show all locations if search is empty */}
                    {searchLocation === '' && (
                      <div className="location-option all-locations">
                        <strong>All Locations</strong>
                      </div>
                    )}
                  </div>
                )}
              </div>
              
              {location && (
                <div className="location-selected">
                  <span>📍 Selected: {location}</span>
                  <button 
                    className="clear-location-btn"
                    onClick={() => {
                      setLocation('');
                      setSearchLocation('');
                    }}
                    aria-label="Clear location filter"
                  >
                    ✕
                  </button>
                </div>
              )}
            </div>

            {/* Amenities Filter */}
            <div className="filter-group">
              <label>Amenities</label>
              <div className="amenities-filter">
                {amenitiesOptions.map(amenity => (
                  <label key={amenity} className="amenity-checkbox">
                    <input
                      type="checkbox"
                      checked={amenities.includes(amenity)}
                      onChange={() => handleAmenityToggle(amenity)}
                      aria-label={`Filter by ${amenity}`}
                    />
                    <span>{amenity}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Sort Filter */}
            <div className="filter-group">
              <label htmlFor="sort-filter">Sort By</label>
              <select
                id="sort-filter"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort rooms by"
              >
                <option value="capacity">Capacity (Low to High)</option>
                <option value="capacity-desc">Capacity (High to Low)</option>
                <option value="price">Price (Low to High)</option>
                <option value="price-desc">Price (High to Low)</option>
                <option value="name">Name (A-Z)</option>
                <option value="newest">Newest</option>
              </select>
            </div>
          </aside>

          {/* Main Content */}
          <main className="rooms-main">
            {/* Show Cancelled Bookings Section */}
            {showCancelledBookings ? (
              <div className="cancelled-bookings-section">
                <h2>❌ Cancelled Bookings</h2>
                {bookingsLoading ? (
                  <p className="loading-text">Loading cancelled bookings...</p>
                ) : cancelledBookings.length === 0 ? (
                  <p className="empty-state">No cancelled bookings found.</p>
                ) : (
                  <div className="cancelled-bookings-list">
                    {cancelledBookings.map(booking => (
                      <div key={booking._id} className="cancelled-booking-card">
                        <div className="cancelled-booking-header">
                          <h3>{booking.roomId?.name || 'Room'}</h3>
                          <span className="cancelled-badge">❌ Cancelled</span>
                        </div>
                        <div className="cancelled-booking-details">
                          <p><strong>Purpose:</strong> {booking.purpose}</p>
                          <p><strong>Date:</strong> {new Date(booking.startTime).toLocaleDateString()}</p>
                          <p><strong>Time:</strong> {new Date(booking.startTime).toLocaleTimeString()} - {new Date(booking.endTime).toLocaleTimeString()}</p>
                          <p><strong>People:</strong> {booking.attendees}</p>
                          {booking.cancelledAt && (
                            <p><strong>Cancelled On:</strong> {new Date(booking.cancelledAt).toLocaleString()}</p>
                          )}
                          {booking.cancellationReason && (
                            <p><strong>Reason:</strong> {booking.cancellationReason}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <>
                {/* View Mode Toggle & Results Count */}
                <div className="rooms-toolbar">
                  <div className="results-count">
                    {rooms.length > 0 && (
                      <p>Showing <strong>{rooms.length}</strong> room{rooms.length !== 1 ? 's' : ''}</p>
                    )}
                  </div>

                  <div className="view-mode-toggle">
                    <button
                      className={`view-btn ${viewMode === 'grid' ? 'active' : ''}`}
                      onClick={() => setViewMode('grid')}
                      aria-label="Grid view"
                      title="Grid view"
                    >
                      ⊞ Grid
                    </button>
                    <button
                      className={`view-btn ${viewMode === 'list' ? 'active' : ''}`}
                      onClick={() => setViewMode('list')}
                      aria-label="List view"
                      title="List view"
                    >
                      ☰ List
                    </button>
                  </div>
                </div>

                {/* Error Message */}
                {error && (
                  <div className="error-message" role="alert">
                    {error}
                  </div>
                )}

                {/* Loading State */}
                {loading ? (
                  <div className="loading-spinner">
                    <div className="spinner"></div>
                    <p>Loading rooms...</p>
                  </div>
                ) : rooms.length === 0 ? (
                  <div className="empty-state">
                    <h2>😔 No Rooms Found</h2>
                    <p>Try adjusting your filters or check back later</p>
                    <button className="btn-reset-filters" onClick={clearFilters}>
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Grid View */}
                    {viewMode === 'grid' && (
                  <div className="rooms-grid">
                    {rooms.map(room => (
                      <div key={room._id} className="room-card">
                        {/* Room Header */}
                        <div className="room-card-header">
                          <h3 className="room-name">{room.name}</h3>
                          <span className="room-status">✓ Available</span>
                        </div>

                        {/* Room Image */}
                        <div className="room-image">
                          {room.imageUrl ? (
                            <img src={room.imageUrl} alt={room.name} />
                          ) : (
                            <div className="room-image-placeholder">🏢</div>
                          )}
                        </div>

                        {/* Room Details */}
                        <div className="room-details">
                          <div className="detail-row">
                            <span className="detail-icon">👥</span>
                            <span className="detail-text">
                              <strong>Capacity:</strong> {room.capacity} people
                            </span>
                          </div>

                          <div className="detail-row">
                            <span className="detail-icon">📍</span>
                            <span className="detail-text">
                              <strong>Location:</strong> {room.location}
                            </span>
                          </div>

                          <div className="detail-row">
                            <span className="detail-icon">💰</span>
                            <span className="detail-text">
                              <strong>Price:</strong> {formatPrice(room.pricePerHour)}/hour
                              <span className="price-per-person">
                                ({formatPrice(getPricePerPerson(room.pricePerHour, room.capacity))}/person)
                              </span>
                            </span>
                          </div>

                          {room.description && (
                            <div className="detail-row">
                              <span className="detail-icon">📝</span>
                              <span className="detail-text">{room.description}</span>
                            </div>
                          )}
                        </div>

                        {/* Amenities */}
                        {room.amenities && room.amenities.length > 0 && (
                          <div className="room-amenities">
                            <div className="amenities-label">Amenities:</div>
                            <div className="amenities-tags">
                              {room.amenities.map((amenity, idx) => (
                                <span key={idx} className="amenity-tag">
                                  {amenity}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Action Button */}
                        <button className="btn-book-room" onClick={() => alert(`Booking functionality coming soon for ${room.name}`)}>
                          Book Room →
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* List View */}
                {viewMode === 'list' && (
                  <div className="rooms-list">
                    {rooms.map(room => (
                      <div key={room._id} className="room-list-item">
                        <div className="list-item-image">
                          {room.imageUrl ? (
                            <img src={room.imageUrl} alt={room.name} />
                          ) : (
                            <div className="list-item-image-placeholder">🏢</div>
                          )}
                        </div>

                        <div className="list-item-details">
                          <div className="list-item-header">
                            <h3>{room.name}</h3>
                            <span className="list-item-status">✓ Available</span>
                          </div>

                          <div className="list-item-info">
                            <span className="info-badge">👥 {room.capacity} people</span>
                            <span className="info-badge">📍 {room.location}</span>
                            <span className="info-badge">💰 {formatPrice(room.pricePerHour)}/hr</span>
                          </div>

                          {room.description && (
                            <p className="list-item-description">{room.description}</p>
                          )}

                          {room.amenities && room.amenities.length > 0 && (
                            <div className="list-item-amenities">
                              {room.amenities.map((amenity, idx) => (
                                <span key={idx} className="amenity-tag-small">
                                  {amenity}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        <button className="btn-book-list" onClick={() => alert(`Booking functionality coming soon for ${room.name}`)}>
                          Book
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                  </>
                )}
              </>
            )}
          </main>
        </div>
      </div>
    </>
  );
};

export default RoomList;
