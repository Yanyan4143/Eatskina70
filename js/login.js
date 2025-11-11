// Minimal, local-only user system with hashed passwords stored in localStorage

// Hashing
async function sha256hex(str){
  const enc = new TextEncoder().encode(str);
  const hash = await crypto.subtle.digest('SHA-256', enc);
  return Array.from(new Uint8Array(hash)).map(b=>b.toString(16).padStart(2,'0')).join('');
}

// Storage
function loadUsers(){ try{ return JSON.parse(localStorage.getItem('pos_users_v1'))||[]; }catch(e){return[];} }
function saveUsers(users){ localStorage.setItem('pos_users_v1', JSON.stringify(users)); }

// DOM
const title = document.getElementById('title');
const setupForm = document.getElementById('setupForm');
const loginForm = document.getElementById('loginForm');
const setupError = document.getElementById('setupError');
const loginError = document.getElementById('loginError');

const setupUsername = document.getElementById('setupUsername');
const setupPassword = document.getElementById('setupPassword');
const setupPassword2 = document.getElementById('setupPassword2');
const createAdminBtn = document.getElementById('createAdminBtn');

const loginUsername = document.getElementById('loginUsername');
const loginPassword = document.getElementById('loginPassword');
const loginBtn = document.getElementById('loginBtn');

// Init
(async function init(){
  const users = loadUsers();
  if(!users.length){
    title.textContent = 'Initial Setup — Create Admin';
    setupForm.style.display = 'block';
    loginForm.style.display = 'none';
  } else {
    title.textContent = 'POS Login';
    setupForm.style.display = 'none';
    loginForm.style.display = 'block';
  }
})();

// Create Admin
createAdminBtn.addEventListener('click', async ()=>{
  setupError.textContent = '';
  const u = setupUsername.value.trim();
  const p = setupPassword.value;
  const p2 = setupPassword2.value;
  if(!u || !p) { setupError.textContent = 'Enter username and password.'; return; }
  if(p.length < 6){ setupError.textContent = 'Password must be >= 6 characters.'; return; }
  if(p!==p2){ setupError.textContent = 'Passwords do not match.'; return; }

  const users = loadUsers();
  const hashed = await sha256hex(p);
  users.push({id: Date.now().toString(36), username:u, passwordHash:hashed, role:'Admin'});
  saveUsers(users);
  alert('Admin created. Redirecting to login.');
  setupForm.style.display='none';
  loginForm.style.display='block';
  title.textContent='POS Login';
});

// Login
loginBtn.addEventListener('click', async ()=>{
  loginError.textContent = '';
  const u = loginUsername.value.trim();
  const p = loginPassword.value;
  if(!u || !p){ loginError.textContent='Enter username and password.'; return; }

  const users = loadUsers();
  const hashed = await sha256hex(p);
  const user = users.find(x=>x.username===u && x.passwordHash===hashed);
  if(!user){ loginError.textContent='Invalid credentials.'; return; }

  localStorage.setItem('pos_user', JSON.stringify({id:user.id, username:user.username, role:user.role}));
  window.location.href='index.html';
});
