const DEFAULT_IMAGE =
  'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=900&q=80';
const DEFAULT_FLAG =
  'https://flagcdn.com/w80/us.png';

const state = {
  events: [],
  activeEventTab: 'Upcoming',
  selectedEvent: null,
  currentTicketIndex: 0,
};

const views = {
  form: document.getElementById('view-form'),
  events: document.getElementById('view-events'),
  detail: document.getElementById('view-detail'),
  barcode: document.getElementById('view-barcode'),
  account: document.getElementById('view-account'),
};

const bottomTabBar = document.getElementById('bottomTabBar');
const form = document.getElementById('eventForm');
const cancelBtn = document.getElementById('cancelBtn');
const generateBarcodeBtn = document.getElementById('generateBarcodeBtn');
const longBarcodeInput = document.getElementById('longBarcodeNumber');
const saveEventBtn = document.getElementById('saveEventBtn');
const statusBanner = document.getElementById('statusBanner');

function showView(name) {
  Object.entries(views).forEach(([key, el]) => {
    el.classList.toggle('active', key === name);
  });

  const showTabs = name === 'events' || name === 'account';
  bottomTabBar.classList.toggle('hidden', !showTabs);

  if (showTabs) {
    document.querySelectorAll('.bottom-tab-bar .tab-item').forEach((btn) => {
      const target = btn.dataset.nav;
      const isMyTickets = name === 'events' && btn.textContent.trim() === 'My Tickets';
      const isAccount = name === 'account' && target === 'account';
      btn.classList.toggle('active', isMyTickets || isAccount);
    });
  }

  window.scrollTo({ top: 0, behavior: 'instant' });
}

function showStatus(message, type) {
  statusBanner.textContent = message;
  statusBanner.className = `status-banner ${type}`;
}

function hideStatus() {
  statusBanner.className = 'status-banner hidden';
  statusBanner.textContent = '';
}

function generateBarcode() {
  let code = '';
  for (let i = 0; i < 16; i += 1) {
    code += Math.floor(Math.random() * 10);
  }
  return code;
}

function formatDateLine(ev) {
  const parts = [ev.dayOfWeek, ev.date, ev.time].filter(Boolean);
  return parts.length ? parts.join(' \u00b7 ') : 'Date TBD';
}

function formatVenueLine(ev) {
  if (ev.venue && ev.location) return `${ev.venue} - ${ev.location}`;
  return ev.venue || ev.location || 'Venue TBD';
}

function computeSeatLabel(startingSeat, offset) {
  const trimmed = (startingSeat || '').trim();
  if (!trimmed) return String(offset + 1);
  const num = Number(trimmed);
  if (!Number.isNaN(num) && Number.isFinite(num)) {
    return String(num + offset);
  }
  return offset === 0 ? trimmed : `${trimmed}-${offset + 1}`;
}

function updateAccountFromEvents() {
  const latest = state.events[0];
  if (!latest) return;

  const displayName = latest.username || 'Marie Hudson';
  const displayEmail = latest.email || 'mariehudson08@gmail.com';
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('') || 'MH';

  document.getElementById('accountName').textContent = displayName;
  document.getElementById('accountEmail').textContent = displayEmail;
  document.getElementById('accountInitials').textContent = initials;
}

function renderEventsList() {
  const upcoming = state.events.filter((e) => (e.tab || 'Upcoming') !== 'Past');
  const past = state.events.filter((e) => e.tab === 'Past');

  document.getElementById('upcomingCount').textContent = String(upcoming.length);
  document.getElementById('pastCount').textContent = String(past.length);

  const flagEl = document.getElementById('eventsFlagImg');
  const firstFlag = state.events.find((e) => e.flagLink)?.flagLink;
  flagEl.src = firstFlag || DEFAULT_FLAG;

  const isPast = state.activeEventTab === 'Past';
  document.getElementById('tabUpcomingBtn').classList.toggle('active', !isPast);
  document.getElementById('tabPastBtn').classList.toggle('active', isPast);
  document.getElementById('eventsSubheading').textContent = isPast
    ? 'All Past Events'
    : 'All Upcoming Events';

  const listToRender = isPast ? past : upcoming;
  const container = document.getElementById('eventsList');
  container.innerHTML = '';

  if (listToRender.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.innerHTML = `
      <p>No ${isPast ? 'past' : 'upcoming'} events yet.</p>
      <button type="button" class="primary-btn" id="emptyAddBtn">Add New Event</button>
    `;
    container.appendChild(empty);
    empty.querySelector('#emptyAddBtn').addEventListener('click', () => showView('form'));
    return;
  }

  listToRender.forEach((ev) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'event-card';
    const imgUrl = ev.imageLink || DEFAULT_IMAGE;

    card.innerHTML = `
      <div class="event-hero" style="background-image: url('${imgUrl.replace(/'/g, "\\'")}')">
        <div class="event-date-pill">${escapeHtml(formatDateLine(ev))}</div>
      </div>
      <div class="event-card-body">
        <h3 class="event-card-title">${escapeHtml(ev.showTitle || 'Untitled Event')}</h3>
        <hr class="event-card-divider" />
        <div class="event-card-venue">${escapeHtml(formatVenueLine(ev))}</div>
      </div>
    `;

    card.addEventListener('click', () => openEventDetail(ev));
    container.appendChild(card);
  });
}

const eventsLoadingOverlay = document.getElementById('eventsLoadingOverlay');
const detailSkeletonOverlay = document.getElementById('detailSkeletonOverlay');
let eventsLoadTimer = null;
let detailLoadTimer = null;

function showEventsWithLoading(durationMs = 500) {
  renderEventsList();
  showView('events');
  eventsLoadingOverlay.classList.remove('hidden');
  if (eventsLoadTimer) clearTimeout(eventsLoadTimer);
  eventsLoadTimer = setTimeout(() => {
    eventsLoadingOverlay.classList.add('hidden');
  }, durationMs);
}

function openEventDetail(ev) {
  state.selectedEvent = ev;
  state.currentTicketIndex = 0;

  detailSkeletonOverlay.classList.remove('hidden');
  if (detailLoadTimer) clearTimeout(detailLoadTimer);
  detailLoadTimer = setTimeout(() => {
    detailSkeletonOverlay.classList.add('hidden');
  }, 550);

  const title = ev.showTitle || 'Untitled Event';
  const venueLine = formatVenueLine(ev);
  const subtitle = [ev.date, venueLine].filter(Boolean).join(' \u00b7 ');
  const imgUrl = ev.imageLink || DEFAULT_IMAGE;
  const count = Math.max(1, Number(ev.numberOfTickets) || 1);

  document.getElementById('detailHeaderTitle').textContent = title;
  document.getElementById('detailHeaderSubtitle').textContent = subtitle;

  document.getElementById('detailHero').innerHTML = `
    <div class="event-hero" style="background-image: url('${imgUrl.replace(/'/g, "\\'")}')">
      <div class="event-date-pill">${escapeHtml(formatDateLine(ev))}</div>
    </div>
    <div class="detail-hero-info">
      <h2 class="event-card-title">${escapeHtml(title)}</h2>
      <div class="detail-hero-meta">
        <span>${escapeHtml(venueLine)}</span>
        <span class="ticket-count-badge">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/>
          </svg>
          x${count}
        </span>
      </div>
    </div>
  `;

  document.getElementById('detailOrderNumber').textContent = ev.orderNumber
    ? `Order #${ev.orderNumber}`
    : 'Order #Pending';
  document.getElementById('detailTicketCount').textContent = `x${count} Ticket${count > 1 ? 's' : ''}`;

  const seatCardsContainer = document.getElementById('detailSeatCards');
  seatCardsContainer.innerHTML = '';
  const standardLabel = ev.ticketStandard || 'Standard Tickets';

  for (let i = 0; i < count; i += 1) {
    const seatCard = document.createElement('div');
    seatCard.className = 'seat-card';
    seatCard.innerHTML = `
      <div class="seat-card-header">${escapeHtml(standardLabel)}</div>
      <div class="seat-card-grid">
        <div>
          <div class="seat-col-label">SECTION</div>
          <div class="seat-col-value">${escapeHtml(ev.sec || '-')}</div>
        </div>
        <div>
          <div class="seat-col-label">ROW</div>
          <div class="seat-col-value">${escapeHtml(ev.row || '-')}</div>
        </div>
        <div>
          <div class="seat-col-label">SEAT</div>
          <div class="seat-col-value">${escapeHtml(computeSeatLabel(ev.seatStartingNumber, i))}</div>
        </div>
      </div>
    `;
    seatCardsContainer.appendChild(seatCard);
  }

  const mapQuery = encodeURIComponent([ev.venue, ev.location, ev.country].filter(Boolean).join(', ') || 'Sanford Stadium, Athens GA');
  document.getElementById('venueMapFrame').src = `https://maps.google.com/maps?q=${mapQuery}&t=&z=14&ie=UTF8&iwloc=&output=embed`;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;
  document.getElementById('openInMapsLink').href = mapsUrl;
  document.getElementById('getDirectionsLink').href = mapsUrl;

  document.getElementById('socialMiniPoster').innerHTML = `
    <img src="${imgUrl.replace(/"/g, '&quot;')}" alt="${escapeHtml(title)}" />
    <div class="social-mini-meta">
      <div>${escapeHtml(formatDateLine(ev))}</div>
      <strong>${escapeHtml(title)}</strong>
      <div>${escapeHtml(venueLine)}</div>
    </div>
  `;

  showView('detail');
}

function drawBarcodeGraphic(seedText) {
  const canvas = document.getElementById('barcodeCanvas');
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i += 1) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const nextBit = () => {
    hash ^= hash << 13;
    hash ^= hash >>> 17;
    hash ^= hash << 5;
    return (hash >>> 0) % 2;
  };

  ctx.fillStyle = '#000000';
  // Left guard bars
  ctx.fillRect(6, 4, 8, h - 8);
  ctx.fillRect(18, 4, 3, h - 8);
  ctx.fillRect(24, 4, 3, h - 8);

  // PDF417-like 2D matrix middle
  const cols = 38;
  const rows = 8;
  const startX = 34;
  const cellW = (w - 68) / cols;
  const cellH = (h - 8) / rows;

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (nextBit() === 1) {
        ctx.fillRect(
          Math.floor(startX + c * cellW),
          Math.floor(4 + r * cellH),
          Math.ceil(cellW),
          Math.ceil(cellH)
        );
      }
    }
  }

  // Right guard bars
  ctx.fillRect(w - 30, 4, 3, h - 8);
  ctx.fillRect(w - 24, 4, 3, h - 8);
  ctx.fillRect(w - 14, 4, 8, h - 8);
}

function renderBarcodeTicket() {
  const ev = state.selectedEvent;
  if (!ev) return;

  const total = Math.max(1, Number(ev.numberOfTickets) || 1);
  if (state.currentTicketIndex < 0) state.currentTicketIndex = 0;
  if (state.currentTicketIndex >= total) state.currentTicketIndex = total - 1;

  const title = ev.showTitle || 'Untitled Event';
  const subtitle = [ev.date, formatVenueLine(ev)].filter(Boolean).join(' \u00b7 ');
  const imgUrl = ev.imageLink || DEFAULT_IMAGE;
  const levelText = ev.level || ev.admissionType || 'GENERAL';
  const seatText = computeSeatLabel(ev.seatStartingNumber, state.currentTicketIndex);

  document.getElementById('barcodeHeaderTitle').textContent = title;
  document.getElementById('barcodeHeaderSubtitle').textContent = subtitle;
  document.getElementById('ticketPassMedia').style.backgroundImage = `url('${imgUrl.replace(/'/g, "\\'")}')`;

  document.getElementById('passStandard').textContent = ev.ticketStandard || 'Standard Tickets';
  document.getElementById('passLevelTop').textContent = levelText;
  document.getElementById('passSection').textContent = ev.sec || '-';
  document.getElementById('passLevelBar').textContent = levelText;
  document.getElementById('passRowSeat').textContent = `ROW ${ev.row || '-'} \u00b7 SEAT ${seatText}`;
  document.getElementById('ticketPagerText').textContent = `${state.currentTicketIndex + 1} of ${total}`;

  drawBarcodeGraphic(`${ev.longBarcodeNumber || ev.id}-${state.currentTicketIndex}`);
}

function openTicketInfoModal() {
  const ev = state.selectedEvent;
  if (!ev) return;

  const chevronSvg = `
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <polyline points="6 9 12 15 18 9"></polyline>
    </svg>
  `;

  const deliveryLabel = ev.deliveryType || 'Email delivery';
  const entranceLabel = ev.level || ev.admissionType || 'LOWER LEVEL';
  const refNum = ev.referenceNumber || '-';
  const holderName = ev.username || 'Marie Hudson';
  const barcodeVal = ev.longBarcodeNumber || '-';
  const faceVal = ev.ticketFaceValue || '-';
  const grandVal = ev.grandTotal || '-';
  const purchaseVal = ev.purchaseDate || '-';
  const eventName = ev.showTitle || 'Untitled Event';

  const container = document.getElementById('ticketInfoRows');
  container.innerHTML = `
    <div class="accordion-item open">
      <button type="button" class="accordion-trigger">
        <span>IMPORTANT NOTES</span>
        ${chevronSvg}
      </button>
      <div class="accordion-panel">
        <div class="info-box-group">
          <div class="info-field">
            <div class="info-field-box">${escapeHtml(deliveryLabel)}</div>
          </div>
          <div class="info-field">
            <div class="info-field-label">ENTRANCE</div>
            <div class="info-field-box">${escapeHtml(entranceLabel)}</div>
          </div>
          <div class="info-field">
            <div class="info-field-label">Reference Number</div>
            <div class="info-field-box">${escapeHtml(refNum)}</div>
          </div>
          <div class="info-field">
            <div class="info-field-label">Ticket Holder</div>
            <div class="info-field-box">${escapeHtml(holderName)}</div>
          </div>
        </div>
      </div>
    </div>

    <div class="accordion-item">
      <button type="button" class="accordion-trigger">
        <span>ORDER DETAILS</span>
        ${chevronSvg}
      </button>
      <div class="accordion-panel">
        <div class="info-field">
          <div class="info-field-label">Long Barcode Number</div>
          <div class="info-field-box">${escapeHtml(barcodeVal)}</div>
        </div>
        <div class="price-subheading">Ticket Price</div>
        <div class="price-split-row">
          <span class="price-split-label">Ticket Face Value</span>
          <span class="price-split-box">${escapeHtml(faceVal)}</span>
        </div>
        <div class="price-split-row">
          <span class="price-split-label grand">GRAND TOTAL</span>
          <span class="price-split-box">${escapeHtml(grandVal)}</span>
        </div>
        <div class="info-field">
          <div class="info-field-label">Purchase Date</div>
          <div class="info-field-box">${escapeHtml(purchaseVal)}</div>
        </div>
      </div>
    </div>

    <div class="accordion-item">
      <button type="button" class="accordion-trigger">
        <span>EVENT INFORMATION</span>
        ${chevronSvg}
      </button>
      <div class="accordion-panel">
        <div class="info-field">
          <div class="info-field-label">Event Name</div>
          <div class="info-field-box">${escapeHtml(eventName)}</div>
        </div>
      </div>
    </div>

    <div class="terms-section">
      <h4>Terms &amp; Conditions</h4>
      <p>
        Take care of your ticket, as it cannot be replaced if lost, stolen or destroyed, and is valid only for event and seat printed on ticket. This ticket is a revocable license to attend the event listed on the front of the ticket and is subject to the full terms found at www.ticketmaster.com. Such license may be revoked without refund for noncompliance with terms. Unlawful sale or attempted sale prohibited. Tickets obtained from unauthorized sources may be invalid, lost, stolen, or counterfeit and if so, are void. Maximum resale restrictions may apply.
      </p>
    </div>
  `;

  container.querySelectorAll('.accordion-trigger').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      trigger.closest('.accordion-item').classList.toggle('open');
    });
  });

  document.getElementById('ticketInfoModal').classList.remove('hidden');
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Event Listeners
generateBarcodeBtn.addEventListener('click', () => {
  longBarcodeInput.value = generateBarcode();
});

cancelBtn.addEventListener('click', () => {
  form.reset();
  hideStatus();
  if (state.events.length > 0) {
    renderEventsList();
    showView('events');
  }
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  hideStatus();

  const formData = new FormData(form);
  const payload = Object.fromEntries(formData.entries());

  saveEventBtn.disabled = true;
  saveEventBtn.textContent = 'Saving...';

  try {
    const response = await fetch('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Failed to save event');
    }

    state.events.unshift(data.event);
    state.activeEventTab = data.event.tab === 'Past' ? 'Past' : 'Upcoming';
    updateAccountFromEvents();
    form.reset();
    showEventsWithLoading(550);
  } catch (err) {
    showStatus(err.message || 'An error occurred while saving.', 'error');
  } finally {
    saveEventBtn.disabled = false;
    saveEventBtn.textContent = 'Save Event';
  }
});

document.getElementById('tabUpcomingBtn').addEventListener('click', () => {
  state.activeEventTab = 'Upcoming';
  renderEventsList();
});

document.getElementById('tabPastBtn').addEventListener('click', () => {
  state.activeEventTab = 'Past';
  renderEventsList();
});

document.getElementById('addEventIconBtn').addEventListener('click', () => {
  hideStatus();
  showView('form');
});

document.getElementById('accountAddEventBtn').addEventListener('click', () => {
  hideStatus();
  showView('form');
});

document.querySelectorAll('.bottom-tab-bar .tab-item').forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.nav;
    if (target === 'events') {
      showEventsWithLoading(450);
    } else if (target === 'account') {
      updateAccountFromEvents();
      showView('account');
    } else if (target === 'form') {
      showView('form');
    }
  });
});

document.getElementById('detailBackBtn').addEventListener('click', () => {
  renderEventsList();
  showView('events');
});

document.querySelectorAll('.detail-subtabs .subtab').forEach((tabBtn) => {
  tabBtn.addEventListener('click', () => {
    const target = tabBtn.dataset.detailTab;
    document.querySelectorAll('.detail-subtabs .subtab').forEach((b) => {
      b.classList.toggle('active', b === tabBtn);
    });
    document.getElementById('detailTicketsPane').classList.toggle('hidden', target !== 'tickets');
    document.getElementById('detailExtrasPane').classList.toggle('hidden', target !== 'extras');
  });
});

function openBarcodeFromDetail() {
  renderBarcodeTicket();
  showView('barcode');
}

document.getElementById('viewTicketsBtn').addEventListener('click', openBarcodeFromDetail);
document.getElementById('detailTopBarcodeBtn').addEventListener('click', openBarcodeFromDetail);
document.getElementById('detailInfoDotsBtn').addEventListener('click', openTicketInfoModal);

document.getElementById('barcodeBackBtn').addEventListener('click', () => {
  showView('detail');
});

document.getElementById('prevTicketBtn').addEventListener('click', () => {
  state.currentTicketIndex -= 1;
  renderBarcodeTicket();
});

document.getElementById('nextTicketBtn').addEventListener('click', () => {
  state.currentTicketIndex += 1;
  renderBarcodeTicket();
});

document.getElementById('ticketInfoBtn').addEventListener('click', openTicketInfoModal);
document.querySelector('.modal-grab-handle').addEventListener('click', () => {
  document.getElementById('ticketInfoModal').classList.add('hidden');
});
document.getElementById('ticketInfoModal').addEventListener('click', (e) => {
  if (e.target === e.currentTarget) {
    e.currentTarget.classList.add('hidden');
  }
});

const appToast = document.getElementById('appToast');
let toastTimer = null;

function showToast(message) {
  appToast.textContent = message;
  appToast.classList.remove('hidden');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    appToast.classList.add('hidden');
  }, 2600);
}

// Swipe left/right on barcode ticket card for mobile touch
const ticketPassCard = document.querySelector('.ticket-pass-card');
let touchStartX = 0;

ticketPassCard.addEventListener(
  'touchstart',
  (e) => {
    touchStartX = e.changedTouches[0].screenX;
  },
  { passive: true }
);

ticketPassCard.addEventListener(
  'touchend',
  (e) => {
    const deltaX = e.changedTouches[0].screenX - touchStartX;
    if (Math.abs(deltaX) < 40) return;
    if (deltaX < 0) {
      state.currentTicketIndex += 1;
    } else {
      state.currentTicketIndex -= 1;
    }
    renderBarcodeTicket();
  },
  { passive: true }
);

document.getElementById('appleWalletBtn').addEventListener('click', () => {
  showToast('Pass added to Apple Wallet');
});

document.getElementById('eventsHelpBtn').addEventListener('click', () => {
  showToast('Tap any event to view tickets, map, or transfer');
});

document.getElementById('shareGoingBtn').addEventListener('click', async () => {
  const ev = state.selectedEvent;
  if (!ev) return;
  const shareText = `Going to ${ev.showTitle || 'this event'} at ${formatVenueLine(ev)}!`;
  if (navigator.share) {
    try {
      await navigator.share({ title: ev.showTitle || 'Event Tickets', text: shareText });
      return;
    } catch {
      // User cancelled or share unsupported
    }
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(shareText);
      showToast('Event details copied to share');
      return;
    } catch {
      // Ignore clipboard error
    }
  }
  showToast(shareText);
});

// Transfer Authentication & Select Tickets flow
const transferAuthModal = document.getElementById('transferAuthModal');
const transferAuthSpinnerPane = document.getElementById('transferAuthSpinnerPane');
const transferAuthFormPane = document.getElementById('transferAuthFormPane');
const transferSelectPane = document.getElementById('transferSelectPane');
const oneTimeCodeInput = document.getElementById('oneTimeCodeInput');
const confirmCodeBtn = document.getElementById('confirmCodeBtn');
const authConfirmedMsg = document.getElementById('authConfirmedMsg');
const transferRecipientEmail = document.getElementById('transferRecipientEmail');
let transferSpinnerTimer = null;

document.getElementById('transferBtn').addEventListener('click', () => {
  const ev = state.selectedEvent;
  const last4 = (ev && ev.phoneLast4) ? ev.phoneLast4 : '2608';
  document.getElementById('authPhonePrompt').textContent =
    `A one-time code has been sent to ******${last4}. Please enter your code.`;
  document.getElementById('transferAuthTitle').textContent = 'Authentication';

  oneTimeCodeInput.value = '';
  transferRecipientEmail.value = '';
  confirmCodeBtn.disabled = true;
  authConfirmedMsg.classList.add('hidden');
  transferAuthSpinnerPane.classList.remove('hidden');
  transferAuthFormPane.classList.add('hidden');
  transferSelectPane.classList.add('hidden');
  transferAuthModal.classList.remove('hidden');

  if (transferSpinnerTimer) clearTimeout(transferSpinnerTimer);
  transferSpinnerTimer = setTimeout(() => {
    transferAuthSpinnerPane.classList.add('hidden');
    transferAuthFormPane.classList.remove('hidden');
  }, 850);
});

document.getElementById('cancelTransferAuthBtn').addEventListener('click', () => {
  if (transferSpinnerTimer) clearTimeout(transferSpinnerTimer);
  transferAuthModal.classList.add('hidden');
});

oneTimeCodeInput.addEventListener('input', () => {
  confirmCodeBtn.disabled = oneTimeCodeInput.value.trim().length === 0;
});

confirmCodeBtn.addEventListener('click', () => {
  const ev = state.selectedEvent;
  const count = ev ? Math.max(1, Number(ev.numberOfTickets) || 1) : 1;
  const optionsContainer = document.getElementById('transferSeatOptions');
  optionsContainer.innerHTML = '';

  for (let i = 0; i < count; i += 1) {
    const seatLabel = computeSeatLabel(ev ? ev.seatStartingNumber : '', i);
    const labelEl = document.createElement('label');
    labelEl.className = 'transfer-seat-option';
    labelEl.innerHTML = `
      <span>Sec ${escapeHtml((ev && ev.sec) || '-')} &middot; Row ${escapeHtml((ev && ev.row) || '-')} &middot; Seat ${escapeHtml(seatLabel)}</span>
      <input type="checkbox" checked />
    `;
    optionsContainer.appendChild(labelEl);
  }

  document.getElementById('transferAuthTitle').textContent = 'Transfer Tickets';
  transferAuthFormPane.classList.add('hidden');
  transferSelectPane.classList.remove('hidden');
});

document.getElementById('sendTransferBtn').addEventListener('click', () => {
  const email = transferRecipientEmail.value.trim();
  if (!email) {
    showToast('Enter a recipient email');
    return;
  }
  const checkedCount = document.querySelectorAll('#transferSeatOptions input:checked').length;
  if (checkedCount === 0) {
    showToast('Select at least one ticket');
    return;
  }
  transferAuthModal.classList.add('hidden');
  showToast(`Transferred ${checkedCount} ticket${checkedCount > 1 ? 's' : ''} to ${email}`);
});

// Initial load of existing events in background & register iOS PWA service worker
(async function init() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
  try {
    const res = await fetch('/api/events');
    if (res.ok) {
      const data = await res.json();
      state.events = Array.isArray(data.events) ? data.events : [];
      updateAccountFromEvents();
    }
  } catch {
    // Ignore initial fetch errors
  }
})();
