const apiBase = '';
let authToken = localStorage.getItem('token');
let currentUser = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;
let currentLocation = 'All';

// Elements
const toastEl = new bootstrap.Toast(document.getElementById('toast'));
const toastBody = document.getElementById('toastBody');
const authSection = document.getElementById('authSection');
const appSection = document.getElementById('appSection');
const userChip = document.getElementById('userChip');
const logoutBtn = document.getElementById('logoutBtn');
const slotsGrid = document.getElementById('slotsGrid');
const historyBody = document.getElementById('historyBody');
const historyCount = document.getElementById('historyCount');
const adminPanel = document.getElementById('adminPanel');
const authTitle = document.getElementById('authTitle');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const switchToSignup = document.getElementById('switchToSignup');
const switchToLogin = document.getElementById('switchToLogin');
const vehicleTypeSelect = document.getElementById('vehicleTypeSelect');
const slotTypeSelect = document.getElementById('slotType');
const locationSelect = document.getElementById('locationSelect');
const selectedLocationLabel = document.getElementById('selectedLocationLabel');
const totalCountEl = document.getElementById('totalCount');
const bookedCountEl = document.getElementById('bookedCount');
const vacantCountEl = document.getElementById('vacantCount');

const payBookingId = document.getElementById('payBookingId');
const payAmount = document.getElementById('payAmount');
const payMethod = document.getElementById('payMethod');
const payStatus = document.getElementById('payStatus');
const paySubmit = document.getElementById('paySubmit');
const payVehicleType = document.getElementById('payVehicleType');

// Helpers
const rateFor = (type) => {
  if (type === 'bike' || type === 'two') return 30;
  if (type === 'car' || type === 'four') return 60;
  if (type === 'heavy') return 100;
  return 60;
};

const headers = () =>
  authToken
    ? { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` }
    : { 'Content-Type': 'application/json' };

function showToast(message) {
  toastBody.textContent = message;
  toastEl.show();
}

function setAuthState(user, token) {
  currentUser = user;
  authToken = token;
  if (token) localStorage.setItem('token', token); else localStorage.removeItem('token');
  if (user) localStorage.setItem('user', JSON.stringify(user)); else localStorage.removeItem('user');
  const signedIn = Boolean(user && token);
  authSection.classList.toggle('d-none', signedIn);
  appSection.classList.toggle('d-none', !signedIn);
  logoutBtn.classList.toggle('d-none', !signedIn);
  if (signedIn) {
    userChip.textContent = `${user.name} ? ${user.role}`;
    adminPanel.classList.toggle('d-none', user.role !== 'admin');
    loadSlots();
    loadBookings();
  } else {
    userChip.textContent = '';
    slotsGrid.innerHTML = '';
    historyBody.innerHTML = '';
    historyCount.textContent = '0';
    totalCountEl.textContent = bookedCountEl.textContent = vacantCountEl.textContent = '0';
  }
}

function switchAuth(view) {
  const loginMode = view === 'login';
  authTitle.textContent = loginMode ? 'Login' : 'Sign up';
  loginForm.classList.toggle('d-none', !loginMode);
  registerForm.classList.toggle('d-none', loginMode);
}

// Auth
async function login(e) {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;
  const res = await fetch(`${apiBase}/api/auth/login`, { method: 'POST', headers: headers(), body: JSON.stringify({ email, password }) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return showToast(data.message || 'Login failed');
  setAuthState(data.user, data.token);
  showToast('Logged in');
}

async function register(e) {
  e.preventDefault();
  const body = {
    name: document.getElementById('regName').value,
    email: document.getElementById('regEmail').value,
    password: document.getElementById('regPassword').value,
    role: document.getElementById('regRole').value
  };
  const res = await fetch(`${apiBase}/api/auth/register`, { method: 'POST', headers: headers(), body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return showToast(data.message || 'Registration failed');
  setAuthState(data.user, data.token);
  showToast('Account created');
}

// Slots
async function loadSlots() {
  slotsGrid.className = 'slot-map row g-3';
  slotsGrid.innerHTML = '<p class="text-secondary">Loading slots...</p>';
  try {
    const res = await fetch(`${apiBase}/api/slots`);
    const slots = await res.json();
    if (!res.ok) return showToast(slots.message || 'Could not load slots');

    const locations = Array.from(new Set(slots.map((s) => s.location || 'Main Building'))).sort();
    if (locationSelect) {
      locationSelect.innerHTML = '<option value="All">All Locations</option>' + locations.map((l) => `<option value="${l}">${l}</option>`).join('');
      if (!currentLocation) currentLocation = 'All';
      locationSelect.value = currentLocation;
    }
    if (selectedLocationLabel) selectedLocationLabel.textContent = currentLocation === 'All' ? 'All Locations' : currentLocation;

    const filtered = currentLocation === 'All' ? slots : slots.filter((s) => (s.location || 'Main Building') === currentLocation);

    const total = filtered.length;
    const booked = filtered.filter((s) => s.status === 'booked').length;
    const vacant = total - booked;
    totalCountEl.textContent = total;
    bookedCountEl.textContent = booked;
    vacantCountEl.textContent = vacant;

    slotsGrid.innerHTML = '';
    if (filtered.length === 0) {
      slotsGrid.innerHTML = '<p class="text-secondary">No slots here. Admins can create slots.</p>';
      return;
    }

    filtered.forEach((slot) => {
      const isAvailable = slot.status === 'available';
      const statusClass = isAvailable ? 'seat-available' : 'seat-booked';
      const seat = document.createElement('button');
      seat.type = 'button';
      seat.className = `slot-seat ${statusClass} ${slot.vehicleType || 'car'}`;
      if (!isAvailable || !authToken) seat.disabled = true;
      seat.innerHTML = `
        <div class="slot-seat__top">
          <span class="slot-seat__name">${slot.name}</span>
          ${currentUser?.role === 'admin' ? `<span class="slot-seat__delete" data-del="${slot._id}">?</span>` : ''}
        </div>
        <div class="slot-seat__meta">${slot.location || 'Building'} ? ${slot.level || 'Level'}</div>
        <div class="slot-seat__icon">${vehicleIcon(slot.vehicleType)}</div>
      `;
      seat.addEventListener('click', () => bookSlot(slot._id, slot.vehicleType));
      if (currentUser?.role === 'admin') {
        const del = seat.querySelector('[data-del]');
        if (del) del.addEventListener('click', (e) => { e.stopPropagation(); deleteSlot(slot._id); });
      }
      slotsGrid.appendChild(seat);
    });
  } catch (err) {
    console.error('Load slots error', err);
    showToast('Could not load slots');
  }
}

// Booking
async function bookSlot(slotId, vehicleType) {
  if (!authToken) return showToast('Login first');
  const vehicle = vehicleType || vehicleTypeSelect.value;
  const amount = rateFor(vehicle);
  const res = await fetch(`${apiBase}/api/bookings`, { method: 'POST', headers: headers(), body: JSON.stringify({ slotId, amount }) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return showToast(data.message || 'Booking failed');
  showToast('Slot booked. Complete payment to confirm.');
  selectPayment({ ...data, vehicle });
  loadSlots();
  loadBookings();
}

function selectPayment(booking) {
  payBookingId.value = booking._id;
  const vehicle = booking.vehicle || payVehicleType.value;
  payVehicleType.value = vehicle;
  payAmount.value = booking.amount || rateFor(vehicle);
  payStatus.textContent = 'Awaiting payment';
  paySubmit.disabled = false;
}

// Bookings
async function loadBookings() {
  const res = await fetch(`${apiBase}/api/bookings/me`, { headers: headers() });
  const bookings = await res.json();
  if (!res.ok) return showToast(bookings.message || 'Could not load bookings');
  historyBody.innerHTML = '';
  historyCount.textContent = bookings.length;
  if (bookings.length === 0) {
    historyBody.innerHTML = '<tr><td colspan="5" class="text-secondary">No bookings yet</td></tr>';
    return;
  }
  bookings.forEach((b) => {
    const row = document.createElement('tr');
    const payBtn = b.paymentStatus === 'unpaid' && b.status === 'active'
      ? `<button class="btn btn-sm btn-light" data-pay="${b._id}">Pay</button>`
      : '';
    const cancelBtn = b.status === 'active' ? `<button class="btn btn-sm btn-outline-light ms-2" data-cancel="${b._id}">Cancel</button>` : '';
    row.innerHTML = `
      <td>${b.slot?.name || 'N/A'}</td>
      <td><span class="badge ${b.status === 'active' ? 'badge-available' : 'badge-booked'}">${b.status}</span></td>
      <td>${b.paymentStatus}</td>
      <td>${formatDate(b.startTime)}</td>
      <td class="text-end">${payBtn}${cancelBtn}</td>`;
    const payButton = row.querySelector('[data-pay]');
    if (payButton) payButton.addEventListener('click', () => selectPayment(b));
    const cancelButton = row.querySelector('[data-cancel]');
    if (cancelButton) cancelButton.addEventListener('click', () => cancelBooking(b._id));
    historyBody.appendChild(row);
  });
}

async function cancelBooking(id) {
  const res = await fetch(`${apiBase}/api/bookings/${id}`, { method: 'DELETE', headers: headers() });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return showToast(data.message || 'Cancel failed');
  showToast('Booking cancelled');
  loadSlots();
  loadBookings();
}

async function payForBooking(e) {
  e.preventDefault();
  if (!payBookingId.value) return;
  const res = await fetch(`${apiBase}/api/bookings/${payBookingId.value}/pay`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ paymentMethod: payMethod.value, amount: Number(payAmount.value) })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return showToast(data.message || 'Payment failed');
  payStatus.textContent = 'Paid';
  paySubmit.disabled = true;
  showToast('Payment confirmed');
  loadBookings();
}

// Admin slots
async function addSlot(e) {
  e.preventDefault();
  const body = {
    name: document.getElementById('slotName').value,
    level: document.getElementById('slotLevel').value,
    vehicleType: slotTypeSelect ? slotTypeSelect.value : 'car',
    location: document.getElementById('slotLocation')?.value || 'Main Building'
  };
  const res = await fetch(`${apiBase}/api/slots`, { method: 'POST', headers: headers(), body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return showToast(data.message || 'Could not create slot');
  showToast('Slot added');
  e.target.reset();
  if (slotTypeSelect) slotTypeSelect.value = 'car';
  loadSlots();
}

async function deleteSlot(id) {
  if (!confirm('Delete this slot?')) return;
  const res = await fetch(`${apiBase}/api/slots/${id}`, { method: 'DELETE', headers: headers() });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return showToast(data.message || 'Delete failed');
  showToast('Slot deleted');
  loadSlots();
}

function formatDate(d) {
  return d ? new Date(d).toLocaleString() : '';
}

function logout() {
  setAuthState(null, null);
}

// Events
loginForm.addEventListener('submit', login);
registerForm.addEventListener('submit', register);
switchToSignup.addEventListener('click', () => switchAuth('signup'));
switchToLogin.addEventListener('click', () => switchAuth('login'));
vehicleTypeSelect.addEventListener('change', () => {
  payVehicleType.value = vehicleTypeSelect.value;
  payAmount.value = rateFor(vehicleTypeSelect.value);
});
payVehicleType.addEventListener('change', () => {
  payAmount.value = rateFor(payVehicleType.value);
});
if (locationSelect) locationSelect.addEventListener('change', () => { currentLocation = locationSelect.value; loadSlots(); });
document.getElementById('refreshBtn').addEventListener('click', () => { loadSlots(); loadBookings(); });
document.getElementById('slotForm').addEventListener('submit', addSlot);
logoutBtn.addEventListener('click', logout);
document.getElementById('paymentForm').addEventListener('submit', payForBooking);

authSection.classList.remove('d-none');
appSection.classList.add('d-none');
switchAuth('login');
setAuthState(currentUser, authToken);
payAmount.value = rateFor(payVehicleType.value);
