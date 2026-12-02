'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { parseSensorLog } = require('./sensor-data.js');

const header = 'timestamp,temperature_c,humidity_pct';

test('accepts BOM and CRLF and sorts UTC timestamps', () => {
  const data = '\uFEFF' + header + '\r\n2026-12-02T10:00:00Z,24,55\r\n2026-12-02T09:00:00Z,-2.5,100\r\n';
  assert.deepEqual(parseSensorLog(data), [
    { time: Date.UTC(2026, 11, 2, 9), temperature: -2.5, humidity: 100 },
    { time: Date.UTC(2026, 11, 2, 10), temperature: 24, humidity: 55 },
  ]);
});

test('requires the documented header and at least one row', () => {
  assert.throws(() => parseSensorLog('time,temp,humidity'), /Expected header/);
  assert.throws(() => parseSensorLog(header), /at least one/);
});

test('rejects dates that the native parser would roll into the next month', () => {
  assert.throws(() => parseSensorLog(`${header}\n2026-02-30T09:00:00Z,20,30`), /Line 2/);
});

test('rejects missing numbers and humidity outside the physical range', () => {
  for (const badRow of ['2026-12-02T09:00:00Z,,30', '2026-12-02T09:00:00Z,20,110']) {
    assert.throws(() => parseSensorLog(`${header}\n${badRow}`), /expected temperature/);
  }
});

test('rejects an oversized data set', () => {
  const row = '\n2026-12-02T09:00:00Z,19,55';
  assert.throws(() => parseSensorLog(header + row.repeat(2001)), /2000 readings/);
});
