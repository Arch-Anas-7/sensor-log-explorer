# Sensor Log Explorer

A small browser tool for plotting temperature and humidity from a CSV. Open `index.html` in a modern browser to explore the built-in sample or select a file from your device. It runs offline and keeps the file in your browser.

## CSV format

Use the exact header below and UTC timestamps ending in `Z`. The tool accepts plain decimal values and sorts readings by time. Files can contain up to 2,000 readings and be up to 1 MiB.

```csv
timestamp,temperature_c,humidity_pct
2026-12-02T09:00:00Z,21.1,58
2026-12-02T09:45:00Z,21.7,57
```

Switch metrics to inspect minimum, average and maximum values. Expand **View readings** to see the exact values. If a file fails validation, the previous chart stays available and the error identifies the first invalid row.

## Tests

Run the parser tests with Node.js 20 or newer. No packages are needed.

```sh
node --test sensor-data.test.js
```
