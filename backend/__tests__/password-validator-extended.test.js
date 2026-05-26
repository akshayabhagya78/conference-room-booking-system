const { validatePassword, getPasswordStrength } = require('../utils/passwordValidator');

describe('Password Validation Utility - Extended Coverage', () => {
  describe('validatePassword - comprehensive validation', () => {
    describe('length requirements', () => {
      it('should accept 6 character passwords', () => {
        const result = validatePassword('passwd');
        expect(result.isValid).toBe(true);
      });

      it('should accept 10 character passwords', () => {
        const result = validatePassword('longpasswd');
        expect(result.isValid).toBe(true);
      });

      it('should accept 20+ character passwords', () => {
        const result = validatePassword('verylongpasswordstring');
        expect(result.isValid).toBe(true);
      });

      it('should reject exactly 5 character passwords', () => {
        const result = validatePassword('12345');
        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Password must be longer than 5 characters');
      });

      it('should reject 4 character passwords', () => {
        const result = validatePassword('pass');
        expect(result.isValid).toBe(false);
      });
    });

    describe('special characters', () => {
      it('should accept passwords with !@#$%', () => {
        const result = validatePassword('pass!@#$%');
        expect(result.isValid).toBe(true);
      });

      it('should accept passwords with hyphens', () => {
        const result = validatePassword('pass-word-123');
        expect(result.isValid).toBe(true);
      });

      it('should accept passwords with underscores', () => {
        const result = validatePassword('pass_word_123');
        expect(result.isValid).toBe(true);
      });

      it('should accept passwords with dots', () => {
        const result = validatePassword('pass.word.123');
        expect(result.isValid).toBe(true);
      });
    });

    describe('mixed character types', () => {
      it('should accept passwords with numbers and letters', () => {
        const result = validatePassword('password123');
        expect(result.isValid).toBe(true);
      });

      it('should accept passwords with uppercase letters', () => {
        const result = validatePassword('PassWord123');
        expect(result.isValid).toBe(true);
      });

      it('should accept passwords with lowercase letters only', () => {
        const result = validatePassword('password');
        expect(result.isValid).toBe(true);
      });

      it('should accept passwords with uppercase only', () => {
        const result = validatePassword('PASSWORD');
        expect(result.isValid).toBe(true);
      });

      it('should accept passwords with numbers only (if long enough)', () => {
        const result = validatePassword('123456789');
        expect(result.isValid).toBe(true);
      });
    });

    describe('edge cases for null/undefined', () => {
      it('should reject null passwords', () => {
        const result = validatePassword(null);
        expect(result.isValid).toBe(false);
      });

      it('should reject undefined passwords', () => {
        const result = validatePassword(undefined);
        expect(result.isValid).toBe(false);
      });

      it('should reject empty strings', () => {
        const result = validatePassword('');
        expect(result.isValid).toBe(false);
      });

      it('should reject whitespace only', () => {
        const result = validatePassword('      ');
        expect(result.isValid).toBe(false);
      });
    });

    describe('complex passwords', () => {
      it('should accept complex secure password', () => {
        const result = validatePassword('MyP@ssw0rd!Secure123');
        expect(result.isValid).toBe(true);
      });

      it('should accept password with multiple special characters', () => {
        const result = validatePassword('p@$$w0rd!@#');
        expect(result.isValid).toBe(true);
      });

      it('should accept password with unicode characters', () => {
        const result = validatePassword('pässwörd123');
        expect(result.isValid).toBe(true);
      });
    });
  });

  describe('getPasswordStrength - comprehensive evaluation', () => {
    describe('strength levels', () => {
      it('should return 0 for empty password', () => {
        expect(getPasswordStrength('')).toBe(0);
      });

      it('should return 0 for null password', () => {
        expect(getPasswordStrength(null)).toBe(0);
      });

      it('should return 0 for undefined password', () => {
        expect(getPasswordStrength(undefined)).toBe(0);
      });

      it('should return 1 for 6-7 character password', () => {
        expect(getPasswordStrength('passwd')).toBe(1);
        expect(getPasswordStrength('passw0')).toBe(1);
      });

      it('should return 2 for 8-11 character password', () => {
        expect(getPasswordStrength('password')).toBe(2);
        expect(getPasswordStrength('password1')).toBe(2);
        expect(getPasswordStrength('passw0rds')).toBe(2);
      });

      it('should return 3 for 12-15 character password', () => {
        expect(getPasswordStrength('mypassword123')).toBe(3);
        expect(getPasswordStrength('MyPassword123')).toBe(3);
      });

      it('should return 4 for 16-19 character password', () => {
        expect(getPasswordStrength('MyPassword123456')).toBe(4); // 16 chars
        expect(getPasswordStrength('MyP@ssw0rd123456')).toBe(4); // 16 chars (was 15, fixed)
      });

      it('should return 5 for 20+ character password', () => {
        expect(getPasswordStrength('MySecurePassword123456')).toBe(5);
        expect(getPasswordStrength('VerySecureP@ssw0rd123456')).toBe(5);
      });

      it('should cap strength at 5', () => {
        const veryLongPassword = 'a'.repeat(100);
        const strength = getPasswordStrength(veryLongPassword);
        expect(strength).toBeLessThanOrEqual(5);
        expect(strength).toBe(5);
      });
    });

    describe('boundary conditions', () => {
      it('should return 1 for password at exactly 6 characters', () => {
        expect(getPasswordStrength('passwd')).toBe(1);
      });

      it('should return 2 for password at exactly 8 characters', () => {
        expect(getPasswordStrength('password')).toBe(2);
      });

      it('should return 3 for password at exactly 12 characters', () => {
        expect(getPasswordStrength('mypassword11')).toBe(3);
      });

      it('should return 4 for password at exactly 16 characters', () => {
        expect(getPasswordStrength('mypassword111111')).toBe(4);
      });

      it('should return 5 for password at exactly 20 characters', () => {
        expect(getPasswordStrength('mypassword1111111111')).toBe(5);
      });
    });

    describe('return type and range', () => {
      it('should always return an integer', () => {
        const strength = getPasswordStrength('password');
        expect(Number.isInteger(strength)).toBe(true);
      });

      it('should return values within 0-5 range', () => {
        const passwords = ['', 'pass', 'passwd', 'password', 'mypassword123', 'MyPassword123456', 'VeryLongSecurePassword123456'];
        passwords.forEach(pwd => {
          const strength = getPasswordStrength(pwd);
          expect(strength).toBeGreaterThanOrEqual(0);
          expect(strength).toBeLessThanOrEqual(5);
        });
      });
    });
  });

  describe('validatePassword error messages', () => {
    it('should provide specific error message for short password', () => {
      const result = validatePassword('pass');
      expect(result.errors).toContain('Password must be longer than 5 characters');
    });

    it('should have no errors for valid password', () => {
      const result = validatePassword('validpassword');
      expect(result.errors).toHaveLength(0);
      expect(result.isValid).toBe(true);
    });

    it('should return errors as array', () => {
      const result = validatePassword('');
      expect(Array.isArray(result.errors)).toBe(true);
    });
  });
});
