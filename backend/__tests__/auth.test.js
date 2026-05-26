const request = require('supertest');
const express = require('express');
const { validatePassword, getPasswordStrength } = require('../utils/passwordValidator');

// Test password validation utility
describe('Password Validator Utility', () => {
  describe('validatePassword', () => {
    test('should accept passwords longer than 5 characters', () => {
      const result = validatePassword('password123');
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    test('should accept simple passwords', () => {
      const result = validatePassword('simple');
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    test('should accept single word passwords', () => {
      const result = validatePassword('password');
      expect(result.isValid).toBe(true);
    });

    test('should reject password of exactly 5 characters', () => {
      const result = validatePassword('12345');
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password must be longer than 5 characters');
    });

    test('should reject password shorter than 5 characters', () => {
      const result = validatePassword('pass');
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password must be longer than 5 characters');
    });

    test('should reject empty password', () => {
      const result = validatePassword('');
      expect(result.isValid).toBe(false);
    });

    test('should reject null password', () => {
      const result = validatePassword(null);
      expect(result.isValid).toBe(false);
    });

    test('should accept passwords with special characters', () => {
      const result = validatePassword('pass@123');
      expect(result.isValid).toBe(true);
    });

    test('should accept passwords with uppercase', () => {
      const result = validatePassword('PassWord');
      expect(result.isValid).toBe(true);
    });

    test('should accept passwords with numbers', () => {
      const result = validatePassword('password123');
      expect(result.isValid).toBe(true);
    });
  });

  describe('getPasswordStrength', () => {
    test('should return 0 for empty password', () => {
      expect(getPasswordStrength('')).toBe(0);
      expect(getPasswordStrength(null)).toBe(0);
    });

    test('should return 1 for 6 character password', () => {
      expect(getPasswordStrength('passwd')).toBe(1);
    });

    test('should return 2 for 8+ character password', () => {
      expect(getPasswordStrength('password')).toBe(2);
    });

    test('should return 3 for 12+ character password', () => {
      expect(getPasswordStrength('mypassword123')).toBe(3);
    });

    test('should return 4 for 16+ character password', () => {
      expect(getPasswordStrength('myverylongpassword')).toBe(4);
    });

    test('should return 5 for 20+ character password', () => {
      expect(getPasswordStrength('myverylongpasswordwithmanycharacters')).toBe(5);
    });

    test('should return values between 0 and 5', () => {
      const passwords = ['', 'pass', 'password', 'longpassword123', 'verylongpasswordwithmanycharacters'];
      passwords.forEach(pwd => {
        const strength = getPasswordStrength(pwd);
        expect(strength).toBeGreaterThanOrEqual(0);
        expect(strength).toBeLessThanOrEqual(5);
      });
    });
  });
});

// Test Auth Routes
describe('Auth Routes', () => {
  let app;

  beforeAll(() => {
    app = express();
    app.use(express.json());
    
    // Mock auth endpoint for testing
    app.post('/api/auth/test', (req, res) => {
      res.status(200).json({ message: 'Auth endpoint working' });
    });
  });

  test('should respond to auth test endpoint', async () => {
    const response = await request(app)
      .post('/api/auth/test')
      .send({});
    
    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Auth endpoint working');
  });

  test('should handle JSON requests', (done) => {
    app.post('/api/auth/echo', (req, res) => {
      res.status(200).json({ received: req.body });
    });

    request(app)
      .post('/api/auth/echo')
      .send({ test: 'data' })
      .expect(200)
      .expect({ received: { test: 'data' } }, done);
  });
});

// Test utility functions
describe('Utility Functions', () => {
  test('should validate email format', () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    expect(emailRegex.test('test@example.com')).toBe(true);
    expect(emailRegex.test('invalid-email')).toBe(false);
  });

  test('should validate password meets requirements', () => {
    const { validatePassword } = require('../utils/passwordValidator');
    
    // Valid password (length > 5)
    const validResult = validatePassword('password');
    expect(validResult.isValid).toBe(true);
    
    // Invalid password (length <= 5)
    const invalidResult = validatePassword('pass');
    expect(invalidResult.isValid).toBe(false);
  });
});


