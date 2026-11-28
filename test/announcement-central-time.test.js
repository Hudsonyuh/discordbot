const { test } = require('node:test');
const assert = require('node:assert/strict');
const { nextCentralAnnouncementAt } = require('../src/announcements');

test('daily announcement remains at 2 p.m. Central across DST', () => {
  // January is CST (UTC-6); July is CDT (UTC-5).
  assert.equal(new Date(nextCentralAnnouncementAt(Date.parse('2027-01-04T12:00:00Z'))).toISOString(), '2027-01-04T20:00:00.000Z');
  assert.equal(new Date(nextCentralAnnouncementAt(Date.parse('2027-07-04T12:00:00Z'))).toISOString(), '2027-07-04T19:00:00.000Z');
  assert.equal(new Date(nextCentralAnnouncementAt(Date.parse('2027-03-13T21:00:00Z'))).toISOString(), '2027-03-14T19:00:00.000Z');
});
