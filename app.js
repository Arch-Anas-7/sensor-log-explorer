'use strict';

const sample = `${sensorHeader}
2026-12-02T09:00:00Z,21.1,58
2026-12-02T09:45:00Z,21.7,57
2026-12-02T10:30:00Z,22.6,54
2026-12-02T11:15:00Z,23.8,52
2026-12-02T12:00:00Z,24.1,51
2026-12-02T12:45:00Z,23.6,53
2026-12-02T13:30:00Z,23.2,54
2026-12-02T14:15:00Z,22.9,56`;

const fileInput = document.querySelector('#file');
const metric = document.querySelector('#metric');
const chart = document.querySelector('#chart');
const context = chart.getContext('2d');
const status = document.querySelector('#status');
const stats = document.querySelector('#stats');
const table = document.querySelector('#readings');
const number = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });
const timeLabel = new Intl.DateTimeFormat('en-GB', {
  month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC',
});

let readings = [];
let loadVersion = 0;

function showStatus(message, error = false) {
  status.textContent = message;
  status.classList.toggle('error', error);
}

function renderChart() {
  const { width, height } = chart.getBoundingClientRect();
  if (!width || !height) return;
  const pixelRatio = window.devicePixelRatio || 1;
  chart.width = Math.round(width * pixelRatio);
  chart.height = Math.round(height * pixelRatio);
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

  const values = readings.map((reading) => reading[metric.value]);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const average = values.reduce((sum, value) => sum + value, 0) / values.length;
  const unit = metric.value === 'temperature' ? ' °C' : '%';
  const figures = [['Minimum', low], ['Average', average], ['Maximum', high]];
  stats.replaceChildren(...figures.map(([label, value]) => {
    const item = document.createElement('div');
    const title = document.createElement('dt');
    const reading = document.createElement('dd');
    title.textContent = label;
    reading.textContent = `${number.format(value)}${unit}`;
    item.append(title, reading);
    return item;
  }));
  chart.setAttribute('aria-label', `${metric.selectedOptions[0].text}. Minimum ${number.format(low)}${unit}, maximum ${number.format(high)}${unit}. Times in UTC.`);

  const padding = Math.max((high - low) * 0.12, 0.25);
  const yMin = low - padding;
  const yMax = high + padding;
  const firstTime = readings[0].time;
  const lastTime = readings.at(-1).time;
  const left = 55;
  const top = 15;
  const right = width - 12;
  const bottom = height - 33;
  const xFor = (time) => firstTime === lastTime ? (left + right) / 2 : left + (time - firstTime) / (lastTime - firstTime) * (right - left);
  const yFor = (value) => bottom - (value - yMin) / (yMax - yMin) * (bottom - top);

  context.font = '12px system-ui';
  context.strokeStyle = '#395b51';
  context.fillStyle = '#b0cfc4';
  context.textAlign = 'right';
  for (let tick = 0; tick <= 4; tick += 1) {
    const value = yMin + (yMax - yMin) * tick / 4;
    const y = yFor(value);
    context.beginPath();
    context.moveTo(left, y);
    context.lineTo(right, y);
    context.stroke();
    context.fillText(number.format(value), left - 8, y + 4);
  }

  context.textAlign = 'left';
  context.fillText(timeLabel.format(firstTime), left, bottom + 22);
  if (lastTime !== firstTime) {
    context.textAlign = 'right';
    context.fillText(timeLabel.format(lastTime), right, bottom + 22);
  }

  context.strokeStyle = '#aef3cc';
  context.fillStyle = '#aef3cc';
  context.lineWidth = 2.5;
  context.beginPath();
  readings.forEach((reading, index) => {
    const x = xFor(reading.time);
    const y = yFor(values[index]);
    if (index === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  });
  context.stroke();
  if (readings.length <= 40) {
    readings.forEach((reading, index) => {
      context.beginPath();
      context.arc(xFor(reading.time), yFor(values[index]), 3, 0, 2 * Math.PI);
      context.fill();
    });
  }
}

function loadData(csv, source) {
  readings = parseSensorLog(csv);
  const rows = document.createDocumentFragment();
  for (const { time, temperature, humidity } of readings) {
    const row = document.createElement('tr');
    for (const value of [new Date(time).toISOString().replace('.000', ''), number.format(temperature), number.format(humidity)]) {
      const cell = document.createElement('td');
      cell.textContent = value;
      row.append(cell);
    }
    rows.append(row);
  }
  table.replaceChildren(rows);
  showStatus(`${source} · ${readings.length} ${readings.length === 1 ? 'reading' : 'readings'}`);
  renderChart();
}

function loadSample() {
  loadVersion += 1;
  fileInput.value = '';
  loadData(sample, 'Sample data');
}

fileInput.addEventListener('change', async () => {
  const file = fileInput.files[0];
  if (!file) return;
  const version = ++loadVersion;
  try {
    if (file.size > 1024 * 1024) throw new Error('Choose a CSV file under 1 MB.');
    const csv = await file.text();
    if (version === loadVersion) loadData(csv, file.name);
  } catch (error) {
    if (version === loadVersion) {
      showStatus(`${error.message} The chart still shows the previous data.`, true);
      fileInput.value = '';
    }
  }
});

document.querySelector('#sample').addEventListener('click', loadSample);
metric.addEventListener('change', renderChart);
loadSample();
new ResizeObserver(renderChart).observe(chart.parentElement);
