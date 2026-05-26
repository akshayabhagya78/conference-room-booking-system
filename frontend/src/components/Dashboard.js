import React from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from './Navbar';
import './Dashboard.css';

const Dashboard = () => {
    const navigate = useNavigate();
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const token = localStorage.getItem('token');

    React.useEffect(() => {
        if (!token) {
            navigate('/login');
        }
    }, [token, navigate]);

    const isAdmin = user.role === 'admin';

    return (
        <>
            <Navbar />
            <div className="dashboard-container">
                <div className="dashboard-header">
                    <h2>👋 Welcome, {user.name}!</h2>
                    <p>Conference Room Booking System Dashboard</p>
                    {isAdmin && <span className="admin-badge">👑 Administrator</span>}
                </div>

                <div className="dashboard-grid">
                    {/* Admin-only cards */}
                    {isAdmin && (
                        <>
                            <div className="dashboard-card admin-card">
                                <h3>⚙️ Manage Rooms</h3>
                                <p>Add, edit, and delete conference rooms</p>
                                <button 
                                    className="card-btn admin-card-btn"
                                    onClick={() => navigate('/admin/rooms')}
                                >
                                    Manage Now →
                                </button>
                            </div>
                            
                            <div className="dashboard-card admin-card">
                                <h3>📊 Utilization Reports</h3>
                                <p>View daily, weekly, and monthly analytics</p>
                                <button 
                                    className="card-btn admin-card-btn"
                                    onClick={() => navigate('/reports')}
                                >
                                    View Reports →
                                </button>
                            </div>
                            
                            <div className="dashboard-card admin-card">
                                <h3>📈 Monthly Statistics</h3>
                                <p>Comprehensive booking trends and insights</p>
                                <button 
                                    className="card-btn admin-card-btn"
                                    onClick={() => navigate('/monthly-statistics')}
                                >
                                    View Statistics →
                                </button>
                            </div>
                        </>
                    )}

                    <div className="dashboard-card">
                        <h3>📅 Book a Room</h3>
                        <p>Reserve a conference room for your meeting</p>
                        <button 
                            className="card-btn"
                            onClick={() => navigate('/book-room')}
                        >
                            Book Now →
                        </button>
                    </div>

                    <div className="dashboard-card">
                        <h3>📋 My Bookings</h3>
                        <p>View your current and past room bookings</p>
                        <button 
                            className="card-btn"
                            onClick={() => navigate('/bookings')}
                        >
                            View Bookings →
                        </button>
                    </div>

                    <div className="dashboard-card">
                        <h3>🔍 Browse Rooms</h3>
                        <p>View all rooms with location & capacity filters</p>
                        <button 
                            className="card-btn"
                            onClick={() => navigate('/search-rooms')}
                        >
                            Browse Rooms →
                        </button>
                    </div>

                    {!isAdmin && (
                        <div className="dashboard-card">
                            <h3>⚙️ Settings</h3>
                            <p>Manage your account and preferences</p>
                            <button className="card-btn">Settings</button>
                        </div>
                    )}
                </div>

                <div className="dashboard-section">
                    <h3>📊 Quick Stats</h3>
                    <div className="stats-grid">
                        <div className="stat-card">
                            <div className="stat-number">0</div>
                            <div className="stat-label">Active Bookings</div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-number">0</div>
                            <div className="stat-label">Total Bookings</div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-number">{isAdmin ? 'ADMIN' : 'USER'}</div>
                            <div className="stat-label">Role</div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
};

export default Dashboard;