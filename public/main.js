const apiBase = '';
let authToken = localStorage.getItem('token');
let currentUser = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;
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

const headers = () => authToken ? { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` } : { 'Content-Type': 'application/json' };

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
  }
}

async function login(e) {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;
  const res = await fetch(`${apiBase}/api/auth/login`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();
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
  const res = await fetch(`${apiBase}/api/auth/register`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify(body)
  });
  const data = await res.json();
  if (!res.ok) return showToast(data.message || 'Registration failed');
  setAuthState(data.user, data.token);
  showToast('Account created');
}

async function loadSlots() {
  slotsGrid.innerHTML = '<p class="text-secondary">Loading slots...</p>';
  const res = await fetch(`${apiBase}/api/slots`);
  const slots = await res.json();
  if (!res.ok) return showToast('Could not load slots');
  slotsGrid.innerHTML = '';
  if (slots.length === 0) {
    slotsGrid.innerHTML = '<p class="text-secondary">No slots yet. Admins can create slots.</p>';
    return;
  }
  slots.forEach((slot) => {
    const card = document.createElement('div');
    card.className = 'col-12 col-sm-6 col-lg-4';
    const badgeClass = slot.status === 'available' ? 'badge-available' : slot.status === 'booked' ? 'badge-booked' : 'badge-blocked';
    const disabled = slot.status !== 'available' || !authToken;
    card.innerHTML = `
      <div class="card h-100">
        <div class="card-body d-flex flex-column gap-2">
          <div class="d-flex justify-content-between align-items-start">
            <div>
              <h6 class="mb-1">${slot.name}</h6>
              <p class="text-secondary small mb-0">Level ${slot.level}</p>
            </div>
            <span class="badge ${badgeClass}">${slot.status}</span>
          </div>
          <button class="btn btn-sm btn-primary mt-auto" ${disabled ? 'disabled' : ''} data-id="${slot._id}">Book</button>
        </div>
      </div>`;
    const btn = card.querySelector('button');
    btn.addEventListener('click', () => bookSlot(slot._id));
    slotsGrid.appendChild(card);
  });
}

async function bookSlot(slotId) {
  if (!authToken) return showToast('Login first');
  const res = await fetch(`${apiBase}/api/bookings`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ slotId })
  });
  const data = await res.json();
  if (!res.ok) return showToast(data.message || 'Booking failed');
  showToast('Slot booked');
  loadSlots();
  loadBookings();
}

async function loadBookings() {
  const res = await fetch(`${apiBase}/api/bookings/me`, { headers: headers() });
  const bookings = await res.json();
  if (!res.ok) return showToast('Could not load bookings');
  historyBody.innerHTML = '';
  historyCount.textContent = bookings.length;
  if (bookings.length === 0) {
    historyBody.innerHTML = '<tr><td colspan="5" class="text-secondary">No bookings yet</td></tr>';
    return;
  }
  bookings.forEach((b) => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${b.slot?.name || 'N/A'}</td>
      <td><span class="badge ${b.status === 'active' ? 'badge-available' : 'badge-booked'}">${b.status}</span></td>
      <td>${formatDate(b.startTime)}</td>
      <td>${b.endTime ? formatDate(b.endTime) : '?'}</td>
      <td class="text-end">${b.status === 'active' ? `<button class="btn btn-sm btn-outline-light" data-id="${b._id}">Cancel</button>` : ''}</td>`;
    const btn = row.querySelector('button');
    if (btn) btn.addEventListener('click', () => cancelBooking(b._id));
    historyBody.appendChild(row);
  });
}

async function cancelBooking(id) {
  const res = await fetch(`${apiBase}/api/bookings/${id}`, {
    method: 'DELETE',
    headers: headers()
  });
  const data = await res.json();
  if (!res.ok) return showToast(data.message || 'Cancel failed');
  showToast('Booking cancelled');
  loadSlots();
  loadBookings();
}

async function addSlot(e) {
  e.preventDefault();
  const body = { name: document.getElementById('slotName').value, level: document.getElementById('slotLevel').value };
  const res = await fetch(`${apiBase}/api/slots`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify(body)
  });
  const data = await res.json();
  if (!res.ok) return showToast(data.message || 'Could not create slot');
  showToast('Slot added');
  e.target.reset();
  loadSlots();
}

function formatDate(d) {
  return d ? new Date(d).toLocaleString() : '';
}

function logout() {
  setAuthState(null, null);
}

// Event bindings

document.getElementById('loginForm').addEventListener('submit', login);

document.getElementById('registerForm').addEventListener('submit', register);

document.getElementById('refreshBtn').addEventListener('click', () => {
  loadSlots();
  loadBookings();
});

document.getElementById('slotForm').addEventListener('submit', addSlot);

logoutBtn.addEventListener('click', logout);

// Init
setAuthState(currentUser, authToken);
