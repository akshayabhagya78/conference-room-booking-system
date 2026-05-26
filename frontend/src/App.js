import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './components/Login';
import Register from './components/Register';
import Dashboard from './components/Dashboard';
import SearchRoom from './components/SearchRoom';
import RoomList from './components/RoomList';
import BookingRequest from './components/BookingRequest';
import AdminRoomManagement from './components/AdminRoomManagement';
import RoomBooking from './components/RoomBooking';
import BookingVerification from './components/BookingVerification';
import Reports from './components/Reports';
import MonthlyStatistics from './components/MonthlyStatistics';
import './App.css';

// Protected Route Component for Admin-only pages
const ProtectedAdminRoute = ({ element }) => {
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  // Check if user is authenticated and is admin
  if (!token) {
    return <Navigate to="/login" />;
  }

  if (user.role !== 'admin') {
    return <Navigate to="/dashboard" />;
  }

  return element;
};

// Protected Route Component for authenticated users
const ProtectedRoute = ({ element }) => {
  const token = localStorage.getItem('token');

  if (!token) {
    return <Navigate to="/login" />;
  }

  return element;
};

function App() {
  return (
    <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <div className="App">
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected User Routes */}
          <Route path="/dashboard" element={<ProtectedRoute element={<Dashboard />} />} />
          <Route path="/rooms" element={<ProtectedRoute element={<RoomList />} />} />
          <Route path="/search-rooms" element={<ProtectedRoute element={<SearchRoom />} />} />
          <Route path="/book-room" element={<ProtectedRoute element={<BookingRequest />} />} />
          <Route path="/my-bookings" element={<ProtectedRoute element={<BookingRequest />} />} />
          <Route path="/bookings" element={<ProtectedRoute element={<RoomBooking />} />} />

          {/* Protected Admin Routes */}
          <Route path="/admin/dashboard" element={<ProtectedAdminRoute element={<Dashboard />} />} />
          <Route path="/admin/rooms" element={<ProtectedAdminRoute element={<AdminRoomManagement />} />} />
          <Route path="/admin/verify-bookings" element={<ProtectedAdminRoute element={<BookingVerification />} />} />
          <Route path="/reports" element={<ProtectedAdminRoute element={<Reports />} />} />
          <Route path="/monthly-statistics" element={<ProtectedAdminRoute element={<MonthlyStatistics />} />} />

          {/* Default Route */}
          <Route path="/" element={<Navigate to="/dashboard" />} />

          {/* Catch all - redirect to dashboard */}
          <Route path="*" element={<Navigate to="/dashboard" />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;