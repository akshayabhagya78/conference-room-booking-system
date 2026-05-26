import React from 'react';
import { useNavigate } from 'react-router-dom';
import './Navbar.css';

const Navbar = () => {
    const navigate = useNavigate();
    const user = JSON.parse(localStorage.getItem('user') || '{}');

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/login');
    };

    return (
        <nav className="navbar">
            <div className="navbar-brand">
                <h1>🏢 CRBS</h1>
            </div>
            <div className="navbar-links">
                {user.name && <span className="user-welcome">Welcome, {user.name}! 👋</span>}
                
                {/* Admin Menu */}
                {user.role === 'admin' && (
                    <button 
                        className="navbar-btn admin-btn"
                        onClick={() => navigate('/admin/rooms')}
                        title="Manage conference rooms"
                    >
                        ⚙️ Manage Rooms
                    </button>
                )}

                {/* Browse Rooms Link */}
                <button 
                    className="navbar-btn"
                    onClick={() => navigate('/search-rooms')}
                    title="Browse available rooms"
                >
                    🔍 Browse Rooms
                </button>

                {/* Dashboard Link */}
                <button 
                    className="navbar-btn"
                    onClick={() => navigate('/dashboard')}
                    title="Go to dashboard"
                >
                    📊 Dashboard
                </button>

                {/* Logout Button */}
                <button 
                    className="navbar-btn logout-btn"
                    onClick={handleLogout}
                    title="Logout from the application"
                >
                    🚪 Logout
                </button>
            </div>
        </nav>
    );
};

export default Navbar;