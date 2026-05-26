import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';

/**
 * Calculate password strength (0-5) based on length
 */
const calculateStrength = (password) => {
    if (!password) return 0;
    let strength = 1;
    
    if (password.length >= 8) strength = 2;
    if (password.length >= 12) strength = 3;
    if (password.length >= 16) strength = 4;
    if (password.length >= 20) strength = 5;
    return strength;
};

/**
 * Get password strength label and color
 */
const getStrengthLabel = (strength) => {
    const labels = ['', 'Weak', 'Fair', 'Good', 'Strong', 'Very Strong'];
    const colors = ['', '#ff4444', '#ffaa44', '#88dd44', '#44dd44', '#00bb00'];
    return {
        label: labels[strength] || '',
        color: colors[strength] || '#ccc'
    };
};

const Register = () => {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        confirmPassword: '',
        role: 'user' // Default role
    });
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [validationErrors, setValidationErrors] = useState([]);
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    // Calculate password strength
    const passwordStrength = calculateStrength(formData.password);
    const strengthInfo = getStrengthLabel(passwordStrength);

    // Get validation errors for password
    const getPasswordValidationErrors = () => {
        const errors = [];
        if (formData.password && formData.password.length <= 5) {
            errors.push('Password must be longer than 5 characters');
        }
        return errors;
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData({
            ...formData,
            [name]: value
        });
        setError('');

        // Update validation errors if typing password
        if (name === 'password' && value) {
            setValidationErrors(getPasswordValidationErrors());
        } else if (name === 'password') {
            setValidationErrors([]);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        // Client-side validation
        if (!formData.name || !formData.email || !formData.password || !formData.role) {
            setError('Please fill in all fields including role selection');
            return;
        }

        if (formData.password !== formData.confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        // Check password length
        const errors = getPasswordValidationErrors();
        if (errors.length > 0) {
            setError('Password ' + errors.join(', '));
            return;
        }

        setLoading(true);
        try {
            const response = await axios.post('http://localhost:5000/api/auth/register', {
                name: formData.name,
                email: formData.email,
                password: formData.password,
                confirmPassword: formData.confirmPassword,
                role: formData.role
            });
            
            // Store token if registration is successful
            if (response.data.token) {
                localStorage.setItem('token', response.data.token);
                localStorage.setItem('user', JSON.stringify(response.data.data.user));
            }
            
            setSuccess(`Registration successful as ${formData.role}! Redirecting to login...`);
            setTimeout(() => {
                navigate('/login');
            }, 1500);
        } catch (err) {
            console.error('Registration error:', err);
            
            // Check if backend is not running
            if (!err.response) {
                setError('Cannot connect to server. Please make sure the backend is running on port 5000.');
                return;
            }
            
            const errorMessage = err.response?.data?.message || 'An error occurred during registration';
            const errorDetails = err.response?.data?.errors || [];
            setError(errorMessage + (errorDetails.length > 0 ? '\n' + errorDetails.join('\n') : ''));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="register-container">
            <div className="auth-header">
                <h2>✨ Create Account</h2>
                <p>Join Conference Room Booking System</p>
            </div>

            {error && <div className="error-message">⚠️ {error}</div>}
            {success && <div className="success-message">✓ {success}</div>}
            
            <form onSubmit={handleSubmit}>
                <div className="form-group">
                    <label htmlFor="name">Full Name</label>
                    <input
                        id="name"
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        placeholder="Enter your full name"
                        required
                        disabled={loading}
                        autoComplete="name"
                    />
                </div>

                <div className="form-group">
                    <label htmlFor="email">Email Address</label>
                    <input
                        id="email"
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        placeholder="Enter your email"
                        required
                        disabled={loading}
                        autoComplete="email"
                    />
                </div>

                <div className="form-group">
                    <label htmlFor="role">User Role *</label>
                    <select
                        id="role"
                        name="role"
                        value={formData.role}
                        onChange={handleChange}
                        required
                        disabled={loading}
                        className="role-select"
                    >
                        <option value="">-- Select Role --</option>
                        <option value="user">👤 User (Book Rooms)</option>
                        <option value="admin">🔑 Admin (Manage System)</option>
                    </select>
                    <small className="role-hint">
                        {formData.role === 'admin' 
                            ? 'Admins can create, edit, and delete conference rooms' 
                            : formData.role === 'user'
                            ? 'Users can search and book available conference rooms'
                            : 'Select a role to continue'}
                    </small>
                </div>

                <div className="form-group">
                    <label htmlFor="password">Password</label>
                    <input
                        id="password"
                        type="password"
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        required
                        minLength="6"
                        disabled={loading}
                        placeholder="Minimum 6 characters"
                        autoComplete="new-password"
                    />
                    
                    {/* Password Strength Indicator */}
                    {formData.password && (
                        <div className="password-strength-meter">
                            <div className="strength-bar">
                                <div
                                    className="strength-bar-fill"
                                    style={{
                                        width: `${(passwordStrength / 5) * 100}%`,
                                        backgroundColor: strengthInfo.color
                                    }}
                                />
                            </div>
                            <span className="strength-label" style={{ color: strengthInfo.color }}>
                                {strengthInfo.label}
                            </span>
                        </div>
                    )}

                    {/* Show error if password too short */}
                    {validationErrors.length > 0 && (
                        <div className="password-validation invalid">
                            ✗ {validationErrors[0]}
                        </div>
                    )}

                    {/* Show valid if requirements met */}
                    {validationErrors.length === 0 && formData.password && (
                        <div className="password-validation valid">
                            ✓ Password is valid
                        </div>
                    )}
                </div>

                <div className="form-group">
                    <label htmlFor="confirmPassword">Confirm Password</label>
                    <input
                        id="confirmPassword"
                        type="password"
                        name="confirmPassword"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        required
                        minLength="8"
                        disabled={loading}
                        placeholder="Re-enter your password"
                        autoComplete="new-password"
                    />
                    {formData.password && formData.confirmPassword && (
                        <div className={`password-validation ${formData.password === formData.confirmPassword ? 'valid' : 'invalid'}`}>
                            {formData.password === formData.confirmPassword ? '✓ Passwords match' : '✗ Passwords do not match'}
                        </div>
                    )}
                </div>

                <button type="submit" disabled={loading}>
                    {loading ? '⏳ Creating Account...' : '🚀 Register'}
                </button>
            </form>

            <div style={{ marginTop: '20px', textAlign: 'center', color: '#666', fontSize: '14px' }}>
                <p>
                    Already have an account?{' '}
                    <Link to="/login" className="auth-link">
                        Login here
                    </Link>
                </p>
            </div>
        </div>
    );
};

export default Register;