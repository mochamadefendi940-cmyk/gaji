// Ganti dengan URL Web App Apps Script (berakhiran /exec)
const API_URL = 'https://script.google.com/macros/s/AKfycbzMVIRknHVOiwbhX-ixsuJ-W_ZvDZRO-urEyOsWvioqmF0LlLCeFt_wQD9m40sP2ucY/exec';

// Pengganti google.script.run supaya kode lama tetap jalan di Vercel
let menungguPin = null;

// Jendela pop up untuk PIN
function mintaPin(pesan) {
  if (menungguPin) return menungguPin;
  menungguPin = new Promise(selesai => {
    const latar = document.createElement('div');
    latar.style.cssText = 'position:fixed;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;padding:24px;background:#132238cc';
    latar.innerHTML = `
      <div role="dialog" aria-modal="true" aria-labelledby="judulPin" style="width:100%;max-width:340px;background:#fff;border-radius:18px;padding:24px;text-align:center">
        <img src="icon-192.png" alt="" width="64" height="64">
        <h2 id="judulPin">Masukkan PIN</h2>
        <p role="alert" style="margin:0;color:#c62828"></p>
        <input type="password" aria-label="PIN" autocomplete="current-password" style="text-align:center">
        <button type="button">Masuk</button>
      </div>`;
    const input = latar.querySelector('input'), tombol = latar.querySelector('button');
    latar.querySelector('p').textContent = pesan || '';
    const masuk = () => {
      const pin = input.value.trim();
      if (!pin) return input.focus();
      localStorage.setItem('pin', pin);
      latar.remove();
      menungguPin = null;
      selesai(pin);
    };
    tombol.onclick = masuk;
    input.onkeydown = e => { if (e.key === 'Enter') masuk(); };
    document.body.append(latar);
    input.focus();
  });
  return menungguPin;
}

// Pengganti google.script.run supaya kode lama tetap jalan di Vercel
async function kirim(fn, args, ok, gagal) {
  const pin = localStorage.getItem('pin') || await mintaPin();
  let r;
  try {
    // text/plain supaya Apps Script menerima permintaan dari domain lain
    const res = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ pin, fn, args }) });
    r = await res.json();
  } catch (e) {
    return gagal(new Error('Gagal terhubung ke server. Cek internet dan URL Apps Script.'));
  }
  if (r.ok) return ok(r.data);
  if (r.error === 'PIN salah') {
    localStorage.removeItem('pin');
    await mintaPin('PIN salah, coba lagi.');
    return kirim(fn, args, ok, gagal);
  }
  gagal(new Error(r.error));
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
