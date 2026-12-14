// Creates the three overdue demo tickets through the admin API, so the demo
// does not need to open Settings -> Demo tools on stage.
//
// Usage:
//   node tools/create-overdue.js
//
// The API must be running on API_URL (default http://127.0.0.1:3000).

const API_URL = process.env.API_URL || 'http://127.0.0.1:3000';

async function main() {
  const login = await fetch(`${API_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@company.com', password: '123456' }),
  });

  if (!login.ok) {
    throw new Error(`admin login failed (HTTP ${login.status})`);
  }

  const { token } = await login.json();
  const response = await fetch(`${API_URL}/api/settings/demo/overdue-tickets`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw new Error(`create overdue tickets failed (HTTP ${response.status})`);
  }

  const result = await response.json();
  console.log(`Created ${result.created ?? 0} overdue ticket(s).`);
  console.log('Now open Tickets and press "Escalate overdue".');
}

main().catch((err) => {
  console.error('FAILED:', err.message);
  process.exit(1);
});
