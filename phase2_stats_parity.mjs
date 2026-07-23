// Phase 2 verification: computeSensorStats parity with the old DataContext logic
// Load real sample CSV, apply the same normalization, compute both ways, deep-compare.

import { readFileSync } from 'node:fs';
import Papa from 'papaparse';
import { computeSensorStats } from './src/lib/sensorStats.js';

const CSV = './csv_data/TUAIRWASHER_SupplyFanK_Temperature_2026-06-18T12-42-19.csv';

// exact copy of the normalization from src/context/DataContext.jsx lines 20-58
function parseCsvRows(csvText) {
  const results = Papa.parse(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim().replace(/^"/, '').replace(/"$/, ''),
  });
  return results.data.map((row, idx) => {
    const normalized = {};
    for (const k in row) {
      normalized[k.trim().replace(/"/g, '')] = typeof row[k] === 'string'
        ? row[k].trim().replace(/^="/, '').replace(/"$/, '')
        : row[k];
    }
    const ts = normalized['TimeStamp'] || normalized['timestamp'] || normalized['Timestamp'];
    const temp = parseFloat(normalized['Temperature'] || normalized['temperature'] || 0);
    const high = parseFloat(normalized['High'] || normalized['high'] || 80);
    const low = parseFloat(normalized['Low'] || normalized['low'] || 15);
    const status = (normalized['Status'] || normalized['status'] || 'NORMAL').toUpperCase();
    if (!ts || Number.isNaN(temp)) return null;
    const date = new Date(ts);
    return {
      idx, timestamp: date, ts: date.getTime(),
      temp, high, low, status,
      dateStr: date.toLocaleDateString('en-GB'),
      timeStr: date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
      hour: date.getHours(),
      dayKey: date.toISOString().slice(0, 10),
    };
  }).filter(Boolean);
}

// exact copy of the stats formula from src/context/DataContext.jsx lines 85-118
function oldStats(parsedRows) {
  if (!parsedRows.length) return null;
  const temps = parsedRows.map((r) => r.temp);
  const alertRows = parsedRows.filter((r) => r.status !== 'NORMAL');
  const highRows = parsedRows.filter((r) => r.status === 'HIGH');
  const lowRows = parsedRows.filter((r) => r.status === 'LOW');
  const avg = temps.reduce((a, b) => a + b, 0) / temps.length;
  const max = Math.max(...temps);
  const min = Math.min(...temps);
  const variance = temps.reduce((a, b) => a + Math.pow(b - avg, 2), 0) / temps.length;
  const stdDev = Math.sqrt(variance);
  const maxRow = parsedRows[temps.indexOf(max)];
  const minRow = parsedRows[temps.indexOf(min)];
  return {
    count: parsedRows.length,
    avg: +avg.toFixed(2),
    max: +max.toFixed(2),
    min: +min.toFixed(2),
    stdDev: +stdDev.toFixed(2),
    alertCount: alertRows.length,
    highCount: highRows.length,
    lowCount: lowRows.length,
    normalPct: +((parsedRows.filter((r) => r.status === 'NORMAL').length / parsedRows.length) * 100).toFixed(1),
    maxRow, minRow,
    dateStart: parsedRows[0]?.timestamp,
    dateEnd: parsedRows[parsedRows.length - 1]?.timestamp,
    currentHigh: parsedRows[parsedRows.length - 1]?.high,
    currentLow: parsedRows[parsedRows.length - 1]?.low,
    lastTemp: parsedRows[parsedRows.length - 1]?.temp,
    lastStatus: parsedRows[parsedRows.length - 1]?.status,
  };
}

function normalize(obj) {
  // canonicalize for comparison — Date -> ISO, row objects -> row.idx
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v instanceof Date) out[k] = v.toISOString();
    else if (v && typeof v === 'object' && 'idx' in v) out[k] = `row#${v.idx}`;
    else out[k] = v;
  }
  return out;
}

const csvText = readFileSync(CSV, 'utf8').replace(/^﻿/, '');
const rows = parseCsvRows(csvText);
console.log(`Loaded ${rows.length} rows from ${CSV.split('/').pop()}`);

const oldOut = normalize(oldStats(rows));
const newOut = normalize(computeSensorStats(rows));

const oldJson = JSON.stringify(oldOut, null, 2);
const newJson = JSON.stringify(newOut, null, 2);

if (oldJson === newJson) {
  console.log('PARITY OK — computeSensorStats output matches old DataContext formula');
  console.log('---sample of new output---');
  console.log(newJson);
} else {
  console.log('!! PARITY FAILED !!');
  console.log('---OLD---'); console.log(oldJson);
  console.log('---NEW---'); console.log(newJson);
  process.exit(1);
}
