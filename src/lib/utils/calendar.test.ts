import { describe, expect, it } from 'vitest';

import { buildIcsCalendar } from './calendar';

describe('buildIcsCalendar', () => {
  it('builds one calendar with a VEVENT for every event', () => {
    const events = [
      {
        uid: 'engagement-1-milestone-1@hiresettle',
        title: 'Retention unlock: Acme',
        description: 'The "First payment" milestone for Acme is estimated to unlock.',
        startDate: new Date('2026-01-15T09:00:00Z'),
        url: 'https://app.hiresettle.test/dashboard/engagements/engagement-1',
      },
      {
        uid: 'engagement-2-milestone-2@hiresettle',
        title: 'Retention unlock: Globex',
        description: 'The "Final payment" milestone for Globex is estimated to unlock.',
        startDate: new Date('2026-02-20T09:00:00Z'),
        url: 'https://app.hiresettle.test/dashboard/engagements/engagement-2',
      },
    ];

    const result = buildIcsCalendar(events);

    expect(result.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(result.match(/END:VEVENT/g)).toHaveLength(2);
    expect(result).toContain('UID:engagement-1-milestone-1@hiresettle');
    expect(result).toContain('UID:engagement-2-milestone-2@hiresettle');
    expect(result).toContain('SUMMARY:Retention unlock: Acme');
    expect(result).toContain('SUMMARY:Retention unlock: Globex');
    expect(result).toContain(
      'URL:https://app.hiresettle.test/dashboard/engagements/engagement-1',
    );
    expect(result).toContain(
      'URL:https://app.hiresettle.test/dashboard/engagements/engagement-2',
    );
  });
});
