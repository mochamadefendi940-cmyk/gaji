// Ganti dengan URL Web App Apps Script (berakhiran /exec)
const API_URL = 'https://script.google.com/macros/s/AKfycbzMVIRknHVOiwbhX-ixsuJ-W_ZvDZRO-urEyOsWvioqmF0LlLCeFt_wQD9m40sP2ucY/exec';

// Pengganti google.script.run supaya kode lama tetap jalan di Vercel
function kirim(fn, args, ok, gagal) {
  let pin = localStorage.getItem('pin');
  if (!pin) {
    pin = (prompt('Masukkan PIN') || '').trim();
    localStorage.setItem('pin', pin);
  }
  // text/plain supaya Apps Script menerima permintaan dari domain lain
  fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ pin, fn, args }) })
    .then(r => r.json())
    .catch(() => { throw new Error('Gagal terhubung ke server. Cek internet dan URL Apps Script.'); })
    .then(r => {
      if (!r.ok) throw new Error(r.error);
      ok(r.data);
    })
    .catch(e => {
      gagal(e);
      if (e.message === 'PIN salah') {
        localStorage.removeItem('pin');
        document.getElementById('ok').onclick = () => location.reload();
      }
    });
}

window.google = { script: { get run() {
  let ok, gagal;
  const p = new Proxy({}, { get(_, nama) {
    if (nama === 'withSuccessHandler') return f => { ok = f; return p; };
    if (nama === 'withFailureHandler') return f => { gagal = f; return p; };
    return (...args) => kirim(nama, args, ok, gagal);
  } });
  return p;
} } };
