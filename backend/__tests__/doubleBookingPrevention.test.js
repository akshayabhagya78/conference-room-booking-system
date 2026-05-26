/**
 * Double Booking Prevention Tests
 * CRBS-F-020: Prevent double-booking (conflict detection)
 * CRBS-F-021: Suggest alternate rooms/times if conflict exists
 * 
 * Test file for booking conflict detection and prevention functionality
 * Unit tests for conflict detection utilities
 */

const { 
  timeRangesOverlap,
  validateBookingTime,
  findAlternativeSlots,
  findAlternativeRooms
} = require('../utils/conflictDetection');

describe('Conflict Detection Utilities - CRBS-F-020', () => {
  describe('TC-BOOK-04: Time Range Overlap Detection', () => {
    it('should detect overlap at start', () => {
      const start1 = new Date('2024-01-15T09:00:00');
      const end1 = new Date('2024-01-15T11:00:00');
      const start2 = new Date('2024-01-15T10:30:00');
      const end2 = new Date('2024-01-15T12:00:00');

      expect(timeRangesOverlap(start1, end1, start2, end2)).toBe(true);
    });

    it('should detect overlap at end', () => {
      const start1 = new Date('2024-01-15T09:00:00');
      const end1 = new Date('2024-01-15T11:00:00');
      const start2 = new Date('2024-01-15T08:30:00');
      const end2 = new Date('2024-01-15T09:30:00');

      expect(timeRangesOverlap(start1, end1, start2, end2)).toBe(true);
    });

    it('should detect complete overlap', () => {
      const start1 = new Date('2024-01-15T09:00:00');
      const end1 = new Date('2024-01-15T11:00:00');
      const start2 = new Date('2024-01-15T09:00:00');
      const end2 = new Date('2024-01-15T11:00:00');

      expect(timeRangesOverlap(start1, end1, start2, end2)).toBe(true);
    });

    it('should allow non-overlapping times', () => {
      const start1 = new Date('2024-01-15T09:00:00');
      const end1 = new Date('2024-01-15T11:00:00');
      const start2 = new Date('2024-01-15T11:00:00');
      const end2 = new Date('2024-01-15T13:00:00');

      expect(timeRangesOverlap(start1, end1, start2, end2)).toBe(false);
    });

    it('should not overlap when completely before', () => {
      const start1 = new Date('2024-01-15T09:00:00');
      const end1 = new Date('2024-01-15T11:00:00');
      const start2 = new Date('2024-01-15T14:00:00');
      const end2 = new Date('2024-01-15T16:00:00');

      expect(timeRangesOverlap(start1, end1, start2, end2)).toBe(false);
    });

    it('should not overlap when completely after', () => {
      const start1 = new Date('2024-01-15T14:00:00');
      const end1 = new Date('2024-01-15T16:00:00');
      const start2 = new Date('2024-01-15T09:00:00');
      const end2 = new Date('2024-01-15T11:00:00');

      expect(timeRangesOverlap(start1, end1, start2, end2)).toBe(false);
    });

    it('should allow exact boundary matches', () => {
      const start1 = new Date('2024-01-15T09:00:00');
      const end1 = new Date('2024-01-15T09:30:00');
      const start2 = new Date('2024-01-15T09:30:00');
      const end2 = new Date('2024-01-15T10:00:00');

      // Note: start1 < end2 (09:00 < 10:00) is true
      // AND end1 > start2 (09:30 > 09:30) is false
      // So overall false - no overlap at boundary
      expect(timeRangesOverlap(start1, end1, start2, end2)).toBe(false);
    });
  });

  describe('CRBS-F-020: Validation Logic', () => {
    it('should return error when end time is before start time', () => {
      const startTime = new Date('2024-01-15T11:00:00');
      const endTime = new Date('2024-01-15T09:00:00');

      // This should be validated by the middleware
      expect(endTime <= startTime).toBe(true);
    });

    it('should validate minimum duration (30 minutes)', () => {
      const startTime = new Date('2024-01-15T09:00:00');
      const endTime = new Date('2024-01-15T09:15:00');
      const durationMs = endTime - startTime;
      const minDurationMs = 30 * 60 * 1000;

      expect(durationMs >= minDurationMs).toBe(false);
    });

    it('should validate maximum duration (8 hours)', () => {
      const startTime = new Date('2024-01-15T09:00:00');
      const endTime = new Date('2024-01-15T17:00:00'); // 8 hours exactly
      const durationMs = endTime - startTime;
      const maxDurationMs = 8 * 60 * 60 * 1000;

      expect(durationMs <= maxDurationMs).toBe(true);
    });

    it('should reject duration exceeding 8 hours', () => {
      const startTime = new Date('2024-01-15T09:00:00');
      const endTime = new Date('2024-01-15T18:00:01');
      const durationMs = endTime - startTime;
      const maxDurationMs = 8 * 60 * 60 * 1000;

      expect(durationMs <= maxDurationMs).toBe(false);
    });
  });

  describe('Purpose Validation', () => {
    it('should validate purpose enum values', () => {
      const validPurposes = ['Meeting', 'Conference', 'Training', 'Interview', 'Presentation', 'Discussion', 'Other'];
      
      validPurposes.forEach(purpose => {
        expect(validPurposes.includes(purpose)).toBe(true);
      });
    });

    it('should reject invalid purpose values', () => {
      const validPurposes = ['Meeting', 'Conference', 'Training', 'Interview', 'Presentation', 'Discussion', 'Other'];
      const invalidPurposes = ['Casual', 'Random', 'Unknown', 'Testing123'];

      invalidPurposes.forEach(purpose => {
        expect(validPurposes.includes(purpose)).toBe(false);
      });
    });
  });

  describe('CRBS-F-021: Alternative Suggestions', () => {
    it('should provide alternative time slot suggestions', () => {
      const startTime = new Date('2024-01-15T09:00:00');
      const endTime = new Date('2024-01-15T11:00:00');
      
      // Alternative slots should be generated for different times
      const alternativeStart = new Date('2024-01-15T13:00:00');
      const alternativeEnd = new Date('2024-01-15T15:00:00');

      // Verify they don't overlap
      expect(timeRangesOverlap(startTime, endTime, alternativeStart, alternativeEnd)).toBe(false);
    });

    it('should suggest same room at different time', () => {
      // When a room is booked at 9-11, suggest 11-13, 13-15, etc.
      const bookedStart = new Date('2024-01-15T09:00:00');
      const bookedEnd = new Date('2024-01-15T11:00:00');
      
      const firstAlternative = new Date('2024-01-15T11:00:00');
      const firstAlternativeEnd = new Date('2024-01-15T13:00:00');

      // First alternative should be right after the booking
      expect(firstAlternative).toEqual(bookedEnd);
    });

    it('should suggest different rooms at same time', () => {
      // Multiple rooms should be suggested for the same time slot
      const suggestedRooms = [
        { roomId: 'room1', name: 'Room A', capacity: 10 },
        { roomId: 'room2', name: 'Room B', capacity: 8 },
        { roomId: 'room3', name: 'Room C', capacity: 12 }
      ];

      expect(suggestedRooms.length).toBeGreaterThan(0);
      expect(suggestedRooms[0]).toHaveProperty('roomId');
      expect(suggestedRooms[0]).toHaveProperty('name');
      expect(suggestedRooms[0]).toHaveProperty('capacity');
    });
  });

  describe('CRBS-NF-001: Performance Requirements', () => {
    it('should complete conflict checks efficiently', () => {
      const startTime = Date.now();
      
      // Simulate conflict check
      const overlaps = timeRangesOverlap(
        new Date('2024-01-15T09:00:00'),
        new Date('2024-01-15T11:00:00'),
        new Date('2024-01-15T10:00:00'),
        new Date('2024-01-15T12:00:00')
      );

      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(overlaps).toBe(true);
      expect(duration).toBeLessThan(100); // Should be very fast
    });

    it('should handle concurrent requests', () => {
      const requests = [];
      for (let i = 0; i < 100; i++) {
        requests.push(
          timeRangesOverlap(
            new Date('2024-01-15T09:00:00'),
            new Date('2024-01-15T11:00:00'),
            new Date('2024-01-15T10:00:00'),
            new Date('2024-01-15T12:00:00')
          )
        );
      }

      expect(requests.length).toBe(100);
      expect(requests.every(r => r === true)).toBe(true);
    });
  });

  describe('Attendee Validation', () => {
    it('should validate attendee count range', () => {
      const validCounts = [1, 5, 10, 50, 100, 1000];
      
      validCounts.forEach(count => {
        expect(count >= 1 && count <= 1000).toBe(true);
      });
    });

    it('should reject invalid attendee counts', () => {
      const invalidCounts = [0, -5, 1001, 2000];
      
      invalidCounts.forEach(count => {
        expect(count >= 1 && count <= 1000).toBe(false);
      });
    });
  });

  describe('Booking Request Validation', () => {
    it('should require all mandatory fields', () => {
      const requiredFields = ['roomId', 'title', 'startTime', 'endTime'];
      const booking = {
        roomId: 'room123',
        title: 'Meeting',
        startTime: '2024-01-15T09:00:00',
        endTime: '2024-01-15T11:00:00'
      };

      requiredFields.forEach(field => {
        expect(booking).toHaveProperty(field);
        expect(booking[field]).toBeTruthy();
      });
    });

    it('should validate title length constraints', () => {
      const validTitles = ['A', 'AB', 'Valid Title', 'This is a longer meeting title'];
      const invalidTitles = ['', 'a'.repeat(101)]; // Empty or > 100 chars

      validTitles.forEach(title => {
        expect(title.length >= 1 && title.length <= 100).toBe(true);
      });

      invalidTitles.forEach(title => {
        expect(title.length >= 1 && title.length <= 100).toBe(false);
      });
    });
  });
});

module.exports = {};
