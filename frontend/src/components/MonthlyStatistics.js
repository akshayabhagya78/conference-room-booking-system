import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './MonthlyStatistics.css';

const MonthlyStatistics = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [statistics, setStatistics] = useState(null);
    const [selectedMonth, setSelectedMonth] = useState('');
    const [selectedYear, setSelectedYear] = useState('');
    const user = JSON.parse(localStorage.getItem('user') || '{}');

    // Check if user is admin
    useEffect(() => {
        if (user.role !== 'admin') {
            alert('Access Denied: Admin privileges required');
            navigate('/dashboard');
        }
    }, [user.role, navigate]);

    // Initialize current month and year
    useEffect(() => {
        const now = new Date();
        setSelectedMonth(String(now.getMonth() + 1).padStart(2, '0'));
        setSelectedYear(String(now.getFullYear()));
    }, []);

    const fetchStatistics = async () => {
        if (!selectedMonth || !selectedYear) {
            setError('Please select both month and year');
            return;
        }

        setLoading(true);
        setError('');

        try {
            const token = localStorage.getItem('token');
            const response = await axios.get(
                `http://localhost:5000/api/reports/monthly-statistics`,
                {
                    params: {
                        month: selectedMonth,
                        year: selectedYear
                    },
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            if (response.data.status === 'success') {
                setStatistics(response.data.data);
            }
        } catch (err) {
            if (err.response?.status === 401) {
                localStorage.clear();
                navigate('/login');
            } else {
                setError(err.response?.data?.message || 'Failed to fetch statistics');
            }
        } finally {
            setLoading(false);
        }
    };

    const getMonthName = (monthNum) => {
        const months = ['January', 'February', 'March', 'April', 'May', 'June',
                       'July', 'August', 'September', 'October', 'November', 'December'];
        return months[parseInt(monthNum) - 1];
    };

    const getStatusColor = (status) => {
        const colors = {
            confirmed: '#10b981',
            pending: '#f59e0b',
            cancelled: '#ef4444',
            completed: '#3b82f6',
            'no-show': '#6b7280'
        };
        return colors[status] || '#6b7280';
    };

    const renderTrendIndicator = (current, previous) => {
        if (!previous || previous === 0) return null;
        const change = ((current - previous) / previous * 100).toFixed(1);
        const isPositive = change > 0;
        
        return (
            <span className={`trend-indicator ${isPositive ? 'trend-up' : 'trend-down'}`}>
                {isPositive ? '↑' : '↓'} {Math.abs(change)}%
            </span>
        );
    };

    const renderOverview = () => {
        if (!statistics) return null;

        const { overview } = statistics;

        return (
            <div className="stats-overview">
                <h3>📊 Monthly Overview</h3>
                <div className="overview-cards">
                    <div className="overview-card">
                        <div className="card-icon">📅</div>
                        <div className="card-content">
                            <h4>Total Bookings</h4>
                            <p className="card-value">{overview.totalBookings}</p>
                            {overview.previousMonthBookings && 
                                renderTrendIndicator(overview.totalBookings, overview.previousMonthBookings)
                            }
                        </div>
                    </div>

                    <div className="overview-card">
                        <div className="card-icon">💰</div>
                        <div className="card-content">
                            <h4>Total Revenue</h4>
                            <p className="card-value">₹{parseFloat(overview.totalRevenue).toLocaleString()}</p>
                            {overview.previousMonthRevenue && 
                                renderTrendIndicator(overview.totalRevenue, overview.previousMonthRevenue)
                            }
                        </div>
                    </div>

                    <div className="overview-card">
                        <div className="card-icon">🏢</div>
                        <div className="card-content">
                            <h4>Active Rooms</h4>
                            <p className="card-value">{overview.totalRooms}</p>
                            <span className="card-subtext">Rooms used this month</span>
                        </div>
                    </div>

                    <div className="overview-card">
                        <div className="card-icon">📈</div>
                        <div className="card-content">
                            <h4>Avg. Daily Bookings</h4>
                            <p className="card-value">{overview.averageDailyBookings}</p>
                            <span className="card-subtext">Per day average</span>
                        </div>
                    </div>

                    <div className="overview-card">
                        <div className="card-icon">⏱️</div>
                        <div className="card-content">
                            <h4>Total Hours</h4>
                            <p className="card-value">{overview.totalHours}</p>
                            <span className="card-subtext">Hours booked</span>
                        </div>
                    </div>

                    <div className="overview-card">
                        <div className="card-icon">👥</div>
                        <div className="card-content">
                            <h4>Total Attendees</h4>
                            <p className="card-value">{overview.totalAttendees}</p>
                            <span className="card-subtext">People served</span>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    const renderStatusBreakdown = () => {
        if (!statistics || !statistics.statusBreakdown) return null;

        const { statusBreakdown } = statistics;
        const total = Object.values(statusBreakdown).reduce((sum, val) => sum + val, 0);

        return (
            <div className="status-breakdown">
                <h3>📋 Booking Status Distribution</h3>
                <div className="status-chart">
                    <div className="status-bars">
                        {Object.entries(statusBreakdown).map(([status, count]) => {
                            const percentage = total > 0 ? (count / total * 100).toFixed(1) : 0;
                            return (
                                <div key={status} className="status-bar-row">
                                    <div className="status-label">
                                        <span 
                                            className="status-dot" 
                                            style={{ backgroundColor: getStatusColor(status) }}
                                        ></span>
                                        <span className="status-name">
                                            {status.charAt(0).toUpperCase() + status.slice(1)}
                                        </span>
                                    </div>
                                    <div className="status-bar-container">
                                        <div 
                                            className="status-bar-fill"
                                            style={{ 
                                                width: `${percentage}%`,
                                                backgroundColor: getStatusColor(status)
                                            }}
                                        ></div>
                                    </div>
                                    <div className="status-stats">
                                        <span className="status-count">{count}</span>
                                        <span className="status-percentage">({percentage}%)</span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        );
    };

    const renderTopRooms = () => {
        if (!statistics || !statistics.topRooms || statistics.topRooms.length === 0) return null;

        return (
            <div className="top-rooms">
                <h3>🏆 Top Performing Rooms</h3>
                <div className="rooms-grid">
                    {statistics.topRooms.slice(0, 5).map((room, index) => (
                        <div key={room.roomId} className="room-card">
                            <div className="room-rank">#{index + 1}</div>
                            <div className="room-info">
                                <h4>{room.roomName}</h4>
                                <p className="room-capacity">Capacity: {room.capacity} people</p>
                            </div>
                            <div className="room-stats">
                                <div className="stat-item">
                                    <span className="stat-label">Bookings</span>
                                    <span className="stat-value">{room.totalBookings}</span>
                                </div>
                                <div className="stat-item">
                                    <span className="stat-label">Revenue</span>
                                    <span className="stat-value">₹{parseFloat(room.totalRevenue).toLocaleString()}</span>
                                </div>
                                <div className="stat-item">
                                    <span className="stat-label">Hours</span>
                                    <span className="stat-value">{room.totalHours}</span>
                                </div>
                                <div className="stat-item">
                                    <span className="stat-label">Utilization</span>
                                    <span className={`stat-value utilization-${
                                        room.utilizationRate > 70 ? 'high' : 
                                        room.utilizationRate > 40 ? 'medium' : 'low'
                                    }`}>
                                        {room.utilizationRate}%
                                    </span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    };

    const renderDailyTrend = () => {
        if (!statistics || !statistics.dailyTrend || statistics.dailyTrend.length === 0) return null;

        const maxBookings = Math.max(...statistics.dailyTrend.map(d => d.bookings));
        const maxRevenue = Math.max(...statistics.dailyTrend.map(d => parseFloat(d.revenue)));

        return (
            <div className="daily-trend">
                <h3>📈 Daily Booking Trend</h3>
                <div className="trend-chart">
                    <div className="chart-container">
                        {statistics.dailyTrend.map((day, index) => {
                            const bookingHeight = maxBookings > 0 ? (day.bookings / maxBookings * 100) : 0;
                            const revenueHeight = maxRevenue > 0 ? (parseFloat(day.revenue) / maxRevenue * 100) : 0;
                            
                            return (
                                <div key={index} className="chart-day">
                                    <div className="chart-bars">
                                        <div 
                                            className="chart-bar bookings-bar"
                                            style={{ height: `${bookingHeight}%` }}
                                            title={`${day.bookings} bookings`}
                                        >
                                            {day.bookings > 0 && <span className="bar-value">{day.bookings}</span>}
                                        </div>
                                        <div 
                                            className="chart-bar revenue-bar"
                                            style={{ height: `${revenueHeight}%` }}
                                            title={`₹${parseFloat(day.revenue).toLocaleString()}`}
                                        ></div>
                                    </div>
                                    <div className="chart-label">{day.date}</div>
                                </div>
                            );
                        })}
                    </div>
                    <div className="chart-legend">
                        <div className="legend-item">
                            <span className="legend-color bookings-color"></span>
                            <span>Bookings</span>
                        </div>
                        <div className="legend-item">
                            <span className="legend-color revenue-color"></span>
                            <span>Revenue</span>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    const renderPeakHours = () => {
        if (!statistics || !statistics.peakHours || statistics.peakHours.length === 0) return null;

        return (
            <div className="peak-hours">
                <h3>⏰ Peak Booking Hours</h3>
                <div className="hours-grid">
                    {statistics.peakHours.slice(0, 6).map((hour, index) => (
                        <div key={index} className="hour-card">
                            <div className="hour-time">{hour.hour}</div>
                            <div className="hour-bookings">{hour.bookings} bookings</div>
                            <div className="hour-bar">
                                <div 
                                    className="hour-bar-fill"
                                    style={{ 
                                        width: `${(hour.bookings / statistics.peakHours[0].bookings * 100)}%` 
                                    }}
                                ></div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    };

    const renderUserEngagement = () => {
        if (!statistics || !statistics.userEngagement) return null;

        const { userEngagement } = statistics;

        return (
            <div className="user-engagement">
                <h3>👥 User Engagement</h3>
                <div className="engagement-cards">
                    <div className="engagement-card">
                        <h4>Total Active Users</h4>
                        <p className="engagement-value">{userEngagement.totalUsers}</p>
                        <span className="engagement-subtext">Made bookings this month</span>
                    </div>
                    <div className="engagement-card">
                        <h4>Avg. Bookings per User</h4>
                        <p className="engagement-value">{userEngagement.averageBookingsPerUser}</p>
                        <span className="engagement-subtext">Bookings per active user</span>
                    </div>
                    <div className="engagement-card">
                        <h4>Top User Bookings</h4>
                        <p className="engagement-value">{userEngagement.topUserBookings}</p>
                        <span className="engagement-subtext">Most bookings by single user</span>
                    </div>
                </div>
                {userEngagement.topUsers && userEngagement.topUsers.length > 0 && (
                    <div className="top-users-list">
                        <h4>🌟 Top Active Users</h4>
                        <table className="users-table">
                            <thead>
                                <tr>
                                    <th>Rank</th>
                                    <th>User</th>
                                    <th>Bookings</th>
                                    <th>Total Spent</th>
                                </tr>
                            </thead>
                            <tbody>
                                {userEngagement.topUsers.map((user, index) => (
                                    <tr key={index}>
                                        <td className="rank-cell">#{index + 1}</td>
                                        <td>{user.userName}</td>
                                        <td>{user.bookingCount}</td>
                                        <td>₹{parseFloat(user.totalSpent).toLocaleString()}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="monthly-statistics-container">
            <div className="statistics-header">
                <div className="header-content">
                    <h1>📊 Monthly Booking Statistics</h1>
                    <p>Comprehensive analytics and trends visualization</p>
                </div>
                <button className="btn-back" onClick={() => navigate('/dashboard')}>
                    ← Back to Dashboard
                </button>
            </div>

            <div className="statistics-controls">
                <div className="control-group">
                    <label htmlFor="month-select">Month:</label>
                    <select 
                        id="month-select"
                        value={selectedMonth}
                        onChange={(e) => setSelectedMonth(e.target.value)}
                    >
                        <option value="">Select Month</option>
                        {Array.from({ length: 12 }, (_, i) => i + 1).map(month => (
                            <option key={month} value={String(month).padStart(2, '0')}>
                                {getMonthName(String(month).padStart(2, '0'))}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="control-group">
                    <label htmlFor="year-select">Year:</label>
                    <select 
                        id="year-select"
                        value={selectedYear}
                        onChange={(e) => setSelectedYear(e.target.value)}
                    >
                        <option value="">Select Year</option>
                        {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i).map(year => (
                            <option key={year} value={year}>{year}</option>
                        ))}
                    </select>
                </div>

                <button 
                    className="btn-generate"
                    onClick={fetchStatistics}
                    disabled={loading}
                >
                    {loading ? 'Loading...' : 'Generate Statistics'}
                </button>
            </div>

            {error && (
                <div className="error-message">
                    ⚠️ {error}
                </div>
            )}

            {loading && (
                <div className="loading-spinner">
                    <div className="spinner"></div>
                    <p>Loading statistics...</p>
                </div>
            )}

            {!loading && statistics && (
                <div className="statistics-content">
                    <div className="stats-period">
                        <h2>{getMonthName(selectedMonth)} {selectedYear}</h2>
                    </div>

                    {renderOverview()}
                    {renderStatusBreakdown()}
                    {renderDailyTrend()}
                    {renderTopRooms()}
                    {renderPeakHours()}
                    {renderUserEngagement()}
                </div>
            )}

            {!loading && !statistics && !error && (
                <div className="empty-state">
                    <div className="empty-icon">📊</div>
                    <h3>No Statistics Available</h3>
                    <p>Select a month and year, then click "Generate Statistics" to view data</p>
                </div>
            )}
        </div>
    );
};

export default MonthlyStatistics;
