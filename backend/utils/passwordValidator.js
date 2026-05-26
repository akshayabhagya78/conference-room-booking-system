/**
 * Password Validation Utility
 * Ensures basic password requirements for credential safety and data protection
 */

/**
 * Validates password strength against security requirements
 * Requirements:
 * - Minimum 6 characters (length > 5)
 * 
 * @param {string} password - The password to validate
 * @returns {object} - { isValid: boolean, errors: string[] }
 */
function validatePassword(password) {
  const errors = [];

  // Check for null/undefined/whitespace
  if (!password || password.trim().length === 0) {
    errors.push('Password must be longer than 5 characters');
    return {
      isValid: false,
      errors
    };
  }

  // Check length - must be > 5 (i.e., minimum 6 characters)
  if (password.length <= 5) {
    errors.push('Password must be longer than 5 characters');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Returns password strength level (1-5) for UI feedback
 * @param {string} password - The password to check
 * @returns {number} - Strength level 1-5 (1=weak, 5=very strong)
 */
function getPasswordStrength(password) {
  if (!password) return 0;

  let strength = 0;

  // Length-based cumulative scoring (1-5)
  if (password.length >= 6) strength++;
  if (password.length >= 8) strength++;
  if (password.length >= 12) strength++;
  if (password.length >= 16) strength++;
  if (password.length >= 20) strength++;

  return strength;
}

module.exports = {
  validatePassword,
  getPasswordStrength
};
