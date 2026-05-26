import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Navbar from './Navbar';
import './Reports.css';

const Reports = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [reportType, setReportType] = useState('daily');
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const [reportData, setReportData] = useState(null);
    const [error, setError] = useState('');
    const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

    // Check if user is admin
    useEffect(() => {
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        const token = localStorage.getItem('token');

        if (!token) {
            navigate('/login');
            return;
        }

        if (user.role !== 'admin') {
            alert('⛔ Access Denied: Admin privileges required');
            navigate('/dashboard');
        }
    }, [navigate]);

    const fetchReport = async () => {
        setLoading(true);
        setError('');
        setReportData(null);

        try {
            const token = localStorage.getItem('token');
            let endpoint = '';
            
            switch(reportType) {
                case 'daily':
                    endpoint = `/api/reports/daily-utilization?date=${selectedDate}`;
                    break;
                case 'weekly':
                    endpoint = `/api/reports/weekly-utilization`;
                    break;
                case 'monthly':
                    endpoint = `/api/reports/monthly-utilization`;
                    break;
                default:
                    endpoint = `/api/reports/daily-utilization?date=${selectedDate}`;
            }

            const response = await axios.get(`${API_URL}${endpoint}`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            if (response.data.status === 'success') {
                setReportData(response.data.data);
            }
        } catch (err) {
            console.error('Error fetching report:', err);
            setError(err.response?.data?.message || 'Failed to fetch report');
            
            if (err.response?.status === 401) {
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                navigate('/login');
            }
        } finally {
            setLoading(false);
        }
    };

    const downloadCSV = async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await axios.get(
                `${API_URL}/api/reports/export/daily-csv?date=${selectedDate}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    },
                    responseType: 'blob'
                }
            );

            // Create download link
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `room-utilization-${selectedDate}.csv`);
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (err) {
            console.error('Error downloading CSV:', err);
            alert('Failed to download CSV report');
        }
    };

    const renderDailyReport = () => {
        if (!reportData) return null;

        return (
            <div className="report-content">
                <div className="report-header">
                    <h2>📊 Daily Room Utilization Report</h2>
                    <p className="report-date">Date: {reportData.reportDate}</p>
                    <button className="btn-download-csv" onClick={downloadCSV}>
                        📥 Download CSV
                    </button>
                </div>

                <div className="summary-cards">
                    <div className="summary-card">
                        <div className="summary-icon">🏢</div>
                        <div className="summary-content">
                            <h3>{reportData.summary.totalRooms}</h3>
                            <p>Total Rooms</p>
                        </div>
                    </div>
                    <div className="summary-card">
                        <div className="summary-icon">📅</div>
                        <div className="summary-content">
                            <h3>{reportData.summary.totalBookings}</h3>
                            <p>Total Bookings</p>
                        </div>
                    </div>
                    <div className="summary-card">
                        <div className="summary-icon">📈</div>
                        <div className="summary-content">
                            <h3>{reportData.summary.averageUtilization}</h3>
                            <p>Avg Utilization</p>
                        </div>
                    </div>
                    <div className="summary-card">
                        <div className="summary-icon">💰</div>
                        <div className="summary-content">
                            <h3>₹{reportData.summary.totalRevenue}</h3>
                            <p>Total Revenue</p>
                        </div>
                    </div>
                </div>

                <div className="insights-section">
                    <h3>🎯 Key Insights</h3>
                    <div className="insights-grid">
                        <div className="insight-item">
                            <span className="insight-label">Most Booked:</span>
                            <span className="insight-value">{reportData.summary.mostBookedRoom}</span>
                        </div>
                        <div className="insight-item">
                            <span className="insight-label">Least Booked:</span>
                            <span className="insight-value">{reportData.summary.leastBookedRoom}</span>
                        </div>
                    </div>
                </div>

                <div className="rooms-section">
                    <h3>🏢 Room-wise Details</h3>
                    {reportData.rooms.map((room) => (
                        <div key={room.roomId} className="room-report-card">
                            <div className="room-report-header">
                                <div>
                                    <h4>{room.roomName}</h4>
                                    <p className="room-meta">
                                        Capacity: {room.capacity} | Location: {room.location}
                                    </p>
                                </div>
                                <div className="utilization-badge" 
                                     style={{
                                         backgroundColor: parseFloat(room.utilizationRate) > 70 ? '#10b981' : 
                                                         parseFloat(room.utilizationRate) > 40 ? '#f59e0b' : '#ef4444'
                                     }}>
                                    {room.utilizationRate}%
                                </div>
                            </div>

                            <div className="room-stats">
                                <div className="stat-item">
                                    <span className="stat-label">Bookings:</span>
                                    <span className="stat-value">{room.totalBookings}</span>
                                </div>
                                <div className="stat-item">
                                    <span className="stat-label">Hours:</span>
                                    <span className="stat-value">{room.totalHours}h</span>
                                </div>
                                <div className="stat-item">
                                    <span className="stat-label">Confirmed:</span>
                                    <span className="stat-value">{room.statusBreakdown.confirmed}</span>
                                </div>
                                <div className="stat-item">
                                    <span className="stat-label">Cancelled:</span>
                                    <span className="stat-value">{room.statusBreakdown.cancelled}</span>
                                </div>
                            </div>

                            {room.bookings.length > 0 && (
                                <div className="bookings-list">
                                    <h5>📋 Bookings</h5>
                                    <div className="bookings-table">
                                        {room.bookings.map((booking) => (
                                            <div key={booking.id} className="booking-row">
                                                <div className="booking-info">
                                                    <strong>{booking.userName}</strong>
                                                    <span className="booking-purpose">{booking.purpose}</span>
                                                </div>
                                                <div className="booking-time">
                                                    {new Date(booking.startTime).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })} - 
                                                    {new Date(booking.endTime).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                                                </div>
                                                <span className={`status-badge status-${booking.status.toLowerCase()}`}>
                                                    {booking.status}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        );
    };

    const renderWeeklyReport = () => {
        if (!reportData) return null;

        return (
            <div className="report-content">
                <div className="report-header">
                    <h2>📅 Weekly Utilization Report</h2>
                    <p className="report-date">
                        Period: {reportData.period.start} to {reportData.period.end}
                    </p>
                </div>

                <div className="summary-cards">
                    <div className="summary-card">
                        <div className="summary-icon">📅</div>
                        <div className="summary-content">
                            <h3>{reportData.totalBookings}</h3>
                            <p>Total Bookings</p>
                        </div>
                    </div>
                    <div className="summary-card">
                        <div className="summary-icon">💰</div>
                        <div className="summary-content">
                            <h3>₹{reportData.totalRevenue}</h3>
                            <p>Total Revenue</p>
                        </div>
                    </div>
                </div>

                <div className="daily-breakdown">
                    <h3>📊 Daily Breakdown</h3>
                    <div className="breakdown-table">
                        {reportData.dailyBreakdown.map((day) => (
                            <div key={day.date} className="breakdown-row">
                                <span className="breakdown-date">{day.date}</span>
                                <span className="breakdown-bookings">{day.bookings} bookings</span>
                                <span className="breakdown-revenue">₹{day.revenue.toFixed(2)}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        );
    };

    const renderMonthlyReport = () => {
        if (!reportData) return null;

        return (
            <div className="report-content">
                <div className="report-header">
                    <h2>📆 Monthly Utilization Report</h2>
                    <p className="report-date">{reportData.month}</p>
                </div>

                <div className="summary-cards">
                    <div className="summary-card">
                        <div className="summary-icon">🏢</div>
                        <div className="summary-content">
                            <h3>{reportData.summary.totalRooms}</h3>
                            <p>Total Rooms</p>
                        </div>
                    </div>
                    <div className="summary-card">
                        <div className="summary-icon">📅</div>
                        <div className="summary-content">
                            <h3>{reportData.summary.totalBookings}</h3>
                            <p>Total Bookings</p>
                        </div>
                    </div>
                    <div className="summary-card">
                        <div className="summary-icon">💰</div>
                        <div className="summary-content">
                            <h3>₹{reportData.summary.totalRevenue}</h3>
                            <p>Total Revenue</p>
                        </div>
                    </div>
                </div>

                <div className="room-statistics">
                    <h3>🏢 Room Statistics</h3>
                    <div className="statistics-table">
                        {reportData.roomStatistics.map((room, index) => (
                            <div key={index} className="stat-row">
                                <span className="stat-rank">#{index + 1}</span>
                                <span className="stat-room">{room.roomName}</span>
                                <span className="stat-capacity">Cap: {room.capacity}</span>
                                <span className="stat-bookings">{room.totalBookings} bookings</span>
                                <span className="stat-revenue">₹{room.totalRevenue}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        );
    };

    return (
        <>
            <Navbar />
            <div className="reports-container">
                <div className="reports-wrapper">
                    <h1>📊 Room Utilization Reports</h1>
                    <p className="reports-subtitle">Admin Analytics Dashboard</p>

                    <div className="report-controls">
                        <div className="control-group">
                            <label>Report Type:</label>
                            <select 
                                value={reportType} 
                                onChange={(e) => setReportType(e.target.value)}
                                className="report-select"
                            >
                                <option value="daily">Daily Report</option>
                                <option value="weekly">Weekly Report</option>
                                <option value="monthly">Monthly Report</option>
                            </select>
                        </div>

                        {reportType === 'daily' && (
                            <div className="control-group">
                                <label>Select Date:</label>
                                <input 
                                    type="date" 
                                    value={selectedDate}
                                    onChange={(e) => setSelectedDate(e.target.value)}
                                    max={new Date().toISOString().split('T')[0]}
                                    className="date-input"
                                />
                            </div>
                        )}

                        <button 
                            onClick={fetchReport}
                            disabled={loading}
                            className="btn-generate-report"
                        >
                            {loading ? '⏳ Generating...' : '📊 Generate Report'}
                        </button>

                        <button 
                            onClick={() => navigate('/dashboard')}
                            className="btn-back"
                        >
                            ← Back to Dashboard
                        </button>
                    </div>

                    {error && (
                        <div className="error-message">
                            ⚠️ {error}
                        </div>
                    )}

                    {loading && (
                        <div className="loading-container">
                            <div className="spinner"></div>
                            <p>Generating report...</p>
                        </div>
                    )}

                    {!loading && reportData && (
                        <>
                            {reportType === 'daily' && renderDailyReport()}
                            {reportType === 'weekly' && renderWeeklyReport()}
                            {reportType === 'monthly' && renderMonthlyReport()}
                        </>
                    )}

                    {!loading && !reportData && !error && (
                        <div className="empty-state">
                            <h3>📋 No Report Generated</h3>
                            <p>Click "Generate Report" to view utilization data</p>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
};

export default Reports;
