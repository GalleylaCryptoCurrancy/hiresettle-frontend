import { describe, expect, it } from 'vitest';

import {
  chainEventsToCsv, filterChainEventsByDate, timerPillClass, usdcToStroops,
} from './index';
import type { ChainEvent } from '@/types';

const sampleEvent: ChainEvent = {
  id: 'event-1',
  engagementId: 'ENG-123',
  eventName: 'MilestoneConfirmed',
  ledger: 42,
  txHash: 'abc123',
  payload: {
    amount: '10,000',
    milestone: { index: 2, note: 'approved' },
    tags: ['audit', 'paid'],
  },
  createdAt: '2026-04-15T12:30:00.000Z',
};

describe('usdcToStroops', () => {
  it('converts USDC amounts to stroops without losing precision', () => {
    expect(usdcToStroops('0')).toBe(0n);
    expect(usdcToStroops('1')).toBe(10_000_000n);
    expect(usdcToStroops('1.2')).toBe(12_000_000n);
    expect(usdcToStroops('0.0000001')).toBe(1n);
    expect(usdcToStroops('12.1234567')).toBe(121_234_567n);
  });

  it('rejects empty, negative, and malformed amounts with clear errors', () => {
    expect(() => usdcToStroops('')).toThrow(/cannot be empty/i);
    expect(() => usdcToStroops('-5')).toThrow(/must not be negative/i);
    expect(() => usdcToStroops('abc')).toThrow(/valid decimal number/i);
    expect(() => usdcToStroops('1.2.3')).toThrow(/valid decimal number/i);
  });

  it('rejects amounts with more than seven decimal places', () => {
    expect(() => usdcToStroops('0.00000001')).toThrow(
      /cannot have more than 7 decimal places/i,
    );
  });
});

describe('timerPillClass', () => {
  it('returns the approaching class for non-unlockable timers with three days or less remaining', () => {
    expect(timerPillClass(3, false)).toBe('timer-approaching');
    expect(timerPillClass(1, false)).toBe('timer-approaching');
  });

  it('returns the active class for timers with more than three days remaining', () => {
    expect(timerPillClass(4, false)).toBe('timer-active');
  });

  it('returns the ready class when unlockable or the countdown has elapsed', () => {
    expect(timerPillClass(3, true)).toBe('timer-ready');
    expect(timerPillClass(0, false)).toBe('timer-ready');
  });
});

describe('chainEventsToCsv', () => {
  it('exports event fields and flattens nested payloads into readable columns', () => {
    expect(chainEventsToCsv([sampleEvent])).toBe(
      'Ledger,Event name,Engagement ID,Tx hash,Timestamp,Payload: amount,Payload: milestone.index,Payload: milestone.note,Payload: tags\r\n' +
      '42,MilestoneConfirmed,ENG-123,abc123,2026-04-15T12:30:00.000Z,"10,000",2,approved,"[""audit"",""paid""]"',
    );
  });

  it('includes the union of payload columns and leaves missing values empty', () => {
    const otherEvent = { ...sampleEvent, payload: { reason: 'review' } };
    const csv = chainEventsToCsv([sampleEvent, otherEvent]);

    expect(csv).toContain('Payload: reason');
    expect(csv.split('\r\n')[2]).toContain('review');
  });
});

describe('filterChainEventsByDate', () => {
  it('includes events on both selected calendar dates and excludes events outside them', () => {
    const before = {
      ...sampleEvent,
      id: 'before',
      createdAt: new Date(2026, 3, 14, 23, 59, 59, 999).toISOString(),
    };
    const onDate = {
      ...sampleEvent,
      id: 'on-date',
      createdAt: new Date(2026, 3, 15, 12, 30).toISOString(),
    };
    const after = {
      ...sampleEvent,
      id: 'after',
      createdAt: new Date(2026, 3, 16, 0, 0).toISOString(),
    };
    const lastOnEndDate = {
      ...sampleEvent,
      id: 'last',
      createdAt: new Date(2026, 3, 15, 23, 59, 59, 999).toISOString(),
    };

    expect(filterChainEventsByDate([before, onDate, lastOnEndDate, after], '2026-04-15', '2026-04-15')
      .map((event) => event.id)).toEqual(['on-date', 'last']);
  });
});
