import React, { useState, useEffect } from 'react';

const RoomForm = ({ room, onSubmit, onCancel, isLoading }) => {
    const [formData, setFormData] = useState({
        name: '',
        capacity: '',
        floor: '',
        amenities: [],
        availability: true,
        description: ''
    });
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const amenitiesList = ['Projector', 'Whiteboard', 'Video Conference', 'Audio System', 'WiFi', 'Parking'];

    useEffect(() => {
        if (room) {
            setFormData({
                name: room.name || '',
                capacity: room.capacity || '',
                floor: room.floor || '',
                amenities: room.amenities || [],
                availability: room.availability !== undefined ? room.availability : true,
                description: room.description || ''
            });
        }
    }, [room]);

    const handleChange = (e) => {
        const { name, value, checked, type } = e.target;
        
        if (type === 'checkbox' && name === 'availability') {
            setFormData(prev => ({
                ...prev,
                [name]: checked
            }));
        } else if (name === 'amenities') {
            const amenity = value;
            setFormData(prev => ({
                ...prev,
                amenities: prev.amenities.includes(amenity)
                    ? prev.amenities.filter(a => a !== amenity)
                    : [...prev.amenities, amenity]
            }));
        } else {
            setFormData(prev => ({
                ...prev,
                [name]: value
            }));
        }
        setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSubmitting(true);

        try {
            // Validate required fields
            if (!formData.name || !formData.capacity || formData.floor === '') {
                setError('Please fill in all required fields');
                setSubmitting(false);
                return;
            }

            // Call parent onSubmit handler
            await onSubmit(formData);
            
            // Reset form
            setFormData({
                name: '',
                capacity: '',
                floor: '',
                amenities: [],
                availability: true,
                description: ''
            });
        } catch (err) {
            setError(err.response?.data?.message || 'An error occurred');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="room-form-container">
            <form onSubmit={handleSubmit} className="room-form">
                <h2>{room ? '✏️ Edit Room' : '➕ Add New Room'}</h2>

                {error && (
                    <div className="form-error">
                        <span>⚠️ {error}</span>
                    </div>
                )}

                <div className="form-group">
                    <label htmlFor="name">Room Name *</label>
                    <input
                        type="text"
                        id="name"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        placeholder="e.g., Conference Room A"
                        disabled={isLoading || submitting}
                    />
                </div>

                <div className="form-row">
                    <div className="form-group">
                        <label htmlFor="capacity">Capacity *</label>
                        <input
                            type="number"
                            id="capacity"
                            name="capacity"
                            value={formData.capacity}
                            onChange={handleChange}
                            placeholder="e.g., 20"
                            min="1"
                            disabled={isLoading || submitting}
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="floor">Floor *</label>
                        <input
                            type="number"
                            id="floor"
                            name="floor"
                            value={formData.floor}
                            onChange={handleChange}
                            placeholder="e.g., 1"
                            min="0"
                            disabled={isLoading || submitting}
                        />
                    </div>
                </div>

                <div className="form-group">
                    <label>Amenities</label>
                    <div className="amenities-grid">
                        {amenitiesList.map(amenity => (
                            <div key={amenity} className="amenity-item">
                                <input
                                    type="checkbox"
                                    id={amenity}
                                    name="amenities"
                                    value={amenity}
                                    checked={formData.amenities.includes(amenity)}
                                    onChange={handleChange}
                                    disabled={isLoading || submitting}
                                />
                                <label htmlFor={amenity}>{amenity}</label>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="form-group">
                    <label className="checkbox-label">
                        <input
                            type="checkbox"
                            name="availability"
                            checked={formData.availability}
                            onChange={handleChange}
                            disabled={isLoading || submitting}
                        />
                        <span>Available for booking</span>
                    </label>
                </div>

                <div className="form-group">
                    <label htmlFor="description">Description</label>
                    <textarea
                        id="description"
                        name="description"
                        value={formData.description}
                        onChange={handleChange}
                        placeholder="Add room details..."
                        rows="3"
                        disabled={isLoading || submitting}
                    />
                </div>

                <div className="form-buttons">
                    <button
                        type="submit"
                        className="btn-primary"
                        disabled={isLoading || submitting}
                    >
                        {submitting ? '⏳ Saving...' : room ? '💾 Update Room' : '✅ Create Room'}
                    </button>
                    <button
                        type="button"
                        className="btn-secondary"
                        onClick={onCancel}
                        disabled={isLoading || submitting}
                    >
                        ❌ Cancel
                    </button>
                </div>
            </form>
        </div>
    );
};

export default RoomForm;
