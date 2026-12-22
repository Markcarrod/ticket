const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.VERCEL
  ? path.join('/tmp', 'event-form-data')
  : path.join(__dirname, 'data');
const EVENTS_FILE = path.join(DATA_DIR, 'events.json');

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(EVENTS_FILE)) {
    fs.writeFileSync(EVENTS_FILE, '[]', 'utf8');
  }
}

function readEvents() {
  ensureDataFile();
  try {
    const raw = fs.readFileSync(EVENTS_FILE, 'utf8');
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function generateBarcodeNumber() {
  let digits = '';
  for (let i = 0; i < 16; i += 1) {
    digits += Math.floor(Math.random() * 10);
  }
  return digits;
}

app.get('/api/events', (_req, res) => {
  res.json({ events: readEvents() });
});

app.post('/api/events', (req, res) => {
  const payload = req.body || {};

  const eventRecord = {
    id: Date.now().toString(),
    tab: payload.tab || 'Upcoming',
    showTitle: (payload.showTitle || '').trim(),
    ticketType: (payload.ticketType || '').trim(),
    imageLink: (payload.imageLink || '').trim(),
    date: (payload.date || '').trim(),
    time: (payload.time || '').trim(),
    dayOfWeek: (payload.dayOfWeek || '').trim(),
    country: (payload.country || '').trim(),
    location: (payload.location || '').trim(),
    venue: (payload.venue || '').trim(),
    ticketStandard: (payload.ticketStandard || '').trim(),
    admissionType: payload.admissionType || 'Normal',
    sec: (payload.sec || '').trim(),
    row: (payload.row || '').trim(),
    seatStartingNumber: (payload.seatStartingNumber || '').trim(),
    level: (payload.level || '').trim(),
    numberOfTickets: Number(payload.numberOfTickets) || 1,
    flagLink: (payload.flagLink || '').trim(),
    username: (payload.username || '').trim(),
    orderNumber: (payload.orderNumber || '').trim(),
    email: (payload.email || '').trim(),
    phoneLast4: (payload.phoneLast4 || '').trim(),
    referenceNumber: (payload.referenceNumber || '').trim(),
    orderNumberInfo: (payload.orderNumberInfo || '').trim(),
    ticketFaceValue: (payload.ticketFaceValue || '').trim(),
    grandTotal: (payload.grandTotal || '').trim(),
    deliveryType: (payload.deliveryType || '').trim(),
    purchaseDate: (payload.purchaseDate || '').trim(),
    longBarcodeNumber: (payload.longBarcodeNumber || '').trim() || generateBarcodeNumber(),
    createdAt: new Date().toISOString(),
  };

  const events = readEvents();
  events.unshift(eventRecord);
  fs.writeFileSync(EVENTS_FILE, JSON.stringify(events, null, 2), 'utf8');

  res.status(201).json({
    message: 'Event saved successfully',
    event: eventRecord,
  });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`New Event form server running at http://localhost:${PORT}`);
  });
}

module.exports = app;
