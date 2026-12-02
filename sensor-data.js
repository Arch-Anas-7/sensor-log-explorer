'use strict';

const sensorHeader = 'timestamp,temperature_c,humidity_pct';
const maxSensorRows = 2000;

function parseSensorLog(csv) {
  const [header, ...lines] = csv.replace(/^\uFEFF/, '').trim().split(/\r?\n/);
  if (header !== sensorHeader) throw new Error(`Expected header: ${sensorHeader}`);
  if (!lines.length) throw new Error('Add at least one reading after the header.');
  if (lines.length > maxSensorRows) throw new Error(`Use ${maxSensorRows} readings or fewer.`);

  const readings = lines.map((line, index) => {
    const columns = line.split(',').map((value) => value.trim());
    const [timestamp, temp, humidity] = columns;
    const time = Date.parse(timestamp);
    const matchesTimestamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(timestamp);
    if (columns.length !== 3 || !matchesTimestamp || !Number.isFinite(time)
        || new Date(time).toISOString().replace('.000', '') !== timestamp) {
      throw new Error(`Line ${index + 2}: use a UTC timestamp like 2026-12-02T10:00:00Z and three columns.`);
    }

    const temperature = Number(temp);
    const humidityValue = Number(humidity);
    const decimal = /^-?(?:\d+(?:\.\d+)?|\.\d+)$/;
    if (!decimal.test(temp) || !decimal.test(humidity) || !Number.isFinite(temperature)
        || temperature < -273.15 || temperature > 1000 || humidityValue < 0 || humidityValue > 100) {
      throw new Error(`Line ${index + 2}: expected temperature from −273.15 to 1000 °C and humidity from 0 to 100%.`);
    }
    return { time, temperature, humidity: humidityValue };
  });

  return readings.sort((a, b) => a.time - b.time);
}

if (typeof module !== 'undefined') module.exports = { parseSensorLog };
