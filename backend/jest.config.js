module.exports = {
  testEnvironment: 'node',
  testTimeout: 30000,
  maxWorkers: '50%',
  collectCoverageFrom: [
    'routes/**/*.js',
    'models/**/*.js',
    'middleware/**/*.js',
    'utils/**/*.js',
    '!**/__tests__/**',
    '!**/node_modules/**'
  ],
  coverageThreshold: {
    global: {
      branches: 50,
      functions: 60,
      lines: 57,
      statements: 56
    }
  },
  testMatch: ['**/__tests__/**/*.test.js'],
  setupFilesAfterEnv: ['<rootDir>/__tests__/setup.js'],
  forceExit: true,
  detectOpenHandles: false,
  bail: false,
  verbose: true
};
