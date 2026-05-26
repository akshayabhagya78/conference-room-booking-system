import React, { useState, useEffect } from 'react';
import axios from 'axios';
import RoomForm from './RoomForm';
import RoomList from './RoomList';
import './RoomManagement.css';

const RoomManagement = () => {
    const [rooms, setRooms] = useState([]);
    const [selectedRoom, setSelectedRoom] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || '{}');

    const fetchRooms = async () => {
        try {
            setLoading(true);
            const response = await axios.get('http://localhost:5000/api/rooms', {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });
            setRooms(response.data.data.rooms || []);
            setError('');
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to load rooms');
            setRooms([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRooms();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleCreateRoom = async (formData) => {
        try {
            setLoading(true);
            const response = await axios.post(
                'http://localhost:5000/api/rooms/create',
                formData,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            setRooms([...rooms, response.data.data.room]);
            setSuccess('✅ Room created successfully!');
            setShowForm(false);
            setTimeout(() => setSuccess(''), 3000);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to create room');
        } finally {
            setLoading(false);
        }
    };

    const handleUpdateRoom = async (formData) => {
        try {
            setLoading(true);
            const response = await axios.patch(
                `http://localhost:5000/api/rooms/${selectedRoom._id}`,
                formData,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            setRooms(rooms.map(room => room._id === selectedRoom._id ? response.data.data.room : room));
            setSuccess('✅ Room updated successfully!');
            setShowForm(false);
            setSelectedRoom(null);
            setTimeout(() => setSuccess(''), 3000);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to update room');
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteRoom = async (roomId) => {
        try {
            setLoading(true);
            await axios.delete(
                `http://localhost:5000/api/rooms/${roomId}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            setRooms(rooms.filter(room => room._id !== roomId));
            setSuccess('✅ Room deleted successfully!');
            setTimeout(() => setSuccess(''), 3000);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to delete room');
        } finally {
            setLoading(false);
        }
    };

    const handleEditClick = (room) => {
        setSelectedRoom(room);
        setShowForm(true);
    };

    const handleCancelForm = () => {
        setShowForm(false);
        setSelectedRoom(null);
        setError('');
    };

    if (user.role !== 'admin') {
        return (
            <div className="room-management-container">
                <div className="access-denied">
                    <h2>🚫 Access Denied</h2>
                    <p>Only administrators can manage conference rooms.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="room-management-container">
            <div className="room-management-header">
                <h1>🏢 Conference Room Management</h1>
                <p>Manage your conference rooms - Add, Edit, and Delete</p>
            </div>

            {error && (
                <div className="alert alert-error">
                    <span>⚠️ {error}</span>
                    <button onClick={() => setError('')}>✕</button>
                </div>
            )}

            {success && (
                <div className="alert alert-success">
                    <span>{success}</span>
                </div>
            )}

            <div className="room-management-content">
                {showForm ? (
                    <div className="form-section">
                        <RoomForm
                            room={selectedRoom}
                            onSubmit={selectedRoom ? handleUpdateRoom : handleCreateRoom}
                            onCancel={handleCancelForm}
                            isLoading={loading}
                        />
                    </div>
                ) : (
                    <div className="list-section">
                        {!showForm && (
                            <button
                                className="btn-add-room"
                                onClick={() => {
                                    setShowForm(true);
                                    setSelectedRoom(null);
                                }}
                            >
                                ➕ Add New Room
                            </button>
                        )}
                        <RoomList
                            rooms={rooms}
                            onEdit={handleEditClick}
                            onDelete={handleDeleteRoom}
                            isLoading={loading}
                        />
                    </div>
                )}
            </div>
        </div>
    );
};

export default RoomManagement;
