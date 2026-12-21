/* Translations. Keys are the English text; {name} marks a value filled in at runtime.
 * Anything missing from a language falls back to English. */
const I18N = {
  id: {
    /* header & static UI */
    'Average Price Planner': 'Perencana Harga Rata-rata',
    'Scan portfolio → plan buy → new average': 'Pindai portofolio → rencanakan beli → rata-rata baru',
    'Scan portfolio': 'Pindai portofolio',
    '📷 Choose screenshot': '📷 Pilih tangkapan layar',
    '📄 Open Excel plan': '📄 Buka rencana Excel',
    '+ Enter manually': '+ Isi manual',
    '<b>Open Excel plan</b> loads a plan exported from this app (yours or someone else\'s). On PC you can also paste a screenshot with <b>Ctrl+V</b>. Everything is processed on this device, and nothing is uploaded.':
      '<b>Buka rencana Excel</b> memuat rencana yang diekspor dari aplikasi ini (milik Anda atau orang lain). Di PC Anda juga bisa menempel tangkapan layar dengan <b>Ctrl+V</b>. Semua diproses di perangkat ini dan tidak ada yang diunggah.',
    'Show raw OCR text': 'Tampilkan teks OCR mentah',
    'Pick holding': 'Pilih saham',
    'Check current position': 'Periksa posisi saat ini',
    'Ticker': 'Kode saham',
    'e.g. VICI': 'mis. VICI',
    'Close price': 'Harga penutupan',
    'Avg price': 'Harga rata-rata',
    'Volume (shares)': 'Volume (lembar)',
    'Use precise avg from Stock Value ÷ Volume:': 'Pakai rata-rata presisi dari Nilai Saham ÷ Volume:',
    'Cash available': 'Kas tersedia',
    'needed for % / amount allocation': 'diperlukan untuk alokasi % / nominal',
    'Buy fee %': 'Biaya beli %',
    'Sell fee %': 'Biaya jual %',
    'Include buy fee in average price': 'Masukkan biaya beli ke harga rata-rata',
    "⚠ The numbers for this row didn't pass the cross-check (Avg × Volume ≠ Stock Value). Compare them with the screenshot before relying on the result.":
      '⚠ Angka pada baris ini tidak lolos cek silang (Rata-rata × Volume ≠ Nilai Saham). Cocokkan dengan tangkapan layar sebelum memakai hasilnya.',
    '⚡ Smart planner': '⚡ Perencana pintar',
    'Set a target and a price ladder. The app spreads lots over the tranches, following IDX tick sizes (fraksi harga), then fills the buy or sell planner for you.':
      'Tentukan target dan tangga harga. Aplikasi membagi lot ke setiap tahap sesuai fraksi harga BEI, lalu mengisi rencana beli atau jual untuk Anda.',
    'Plan for': 'Rencana untuk',
    'Buy plan': 'Rencana beli',
    'Sell plan': 'Rencana jual',
    'Cash to use': 'Kas yang dipakai',
    'Target net proceeds': 'Target hasil bersih',
    '% cash': '% kas',
    'Anchor': 'Patokan',
    'Starting price': 'Harga awal',
    'Ending price': 'Harga akhir',
    ' (highest buy)': ' (beli tertinggi)',
    ' (lowest buy)': ' (beli terendah)',
    ' (lowest sell)': ' (jual terendah)',
    ' (highest sell)': ' (jual tertinggi)',
    'Close': 'Penutupan',
    'Tranches': 'Jumlah tahap',
    'Ticks between tranches': 'Jarak tick antar tahap',
    'Split': 'Pembagian',
    'Equal amount per tranche': 'Nominal sama per tahap',
    'Equal lots per tranche': 'Lot sama per tahap',
    'Pyramid (more at better prices)': 'Piramida (lebih banyak di harga lebih baik)',
    'Apply to buy planner': 'Terapkan ke rencana beli',
    'Apply to sell planner': 'Terapkan ke rencana jual',
    'Buy planner': 'Rencana beli',
    'Size each tranche by <b>lots</b>, by <b>% of cash</b>, or by a fixed <b>amount (Rp)</b>. Lots are rounded down so the tranche fits its cash.':
      'Atur ukuran tiap tahap dengan <b>lot</b>, <b>% kas</b>, atau <b>nominal (Rp)</b> tetap. Lot dibulatkan ke bawah agar tahap muat di kasnya.',
    '+ Add tranche': '+ Tambah tahap',
    'Use close price': 'Pakai harga penutupan',
    'Buy result': 'Hasil beli',
    'Sell planner': 'Rencana jual',
    'Sell from': 'Jual dari',
    'Current position': 'Posisi saat ini',
    'Position after planned buys': 'Posisi setelah rencana beli',
    'Size each tranche by <b>lots</b>, by <b>% of position</b>, or by the <b>amount (Rp)</b> of cash you want to raise.':
      'Atur ukuran tiap tahap dengan <b>lot</b>, <b>% posisi</b>, atau <b>nominal (Rp)</b> kas yang ingin Anda dapatkan.',
    'Sell result': 'Hasil jual',
    'Reverse: how many lots to reach a target average?': 'Kebalikan: berapa lot untuk mencapai target rata-rata?',
    'Target avg price': 'Target harga rata-rata',
    'Buy price': 'Harga beli',
    'Export': 'Ekspor',
    '⬇ Export to Excel': '⬇ Ekspor ke Excel',
    'Share .xlsx': 'Bagikan .xlsx',
    'One workbook with a <b>Buy Plan</b> sheet and a <b>Sell Plan</b> sheet. Works offline. Anyone with this app can open the file again with <b>📄 Open Excel plan</b>.':
      'Satu workbook dengan sheet <b>Rencana Beli</b> dan <b>Rencana Jual</b>. Bisa offline. Siapa pun yang memakai aplikasi ini bisa membuka file ini lagi dengan <b>📄 Buka rencana Excel</b>.',
    'IDX lot = 100 shares · Works offline after the first load': '1 lot BEI = 100 lembar · Bisa offline setelah dibuka pertama kali',
    'Preparing offline…': 'Menyiapkan mode offline…',
    '✓ Works offline': '✓ Bisa offline',
    'Offline not ready': 'Offline belum siap',
    'Online only': 'Hanya online',

    /* scanning */
    'Reading numbers…': 'Membaca angka…',
    'Double-checking at higher zoom…': 'Memeriksa ulang dengan zoom lebih besar…',
    'Trying sharper contrast…': 'Mencoba kontras lebih tajam…',
    'Loading OCR engine…': 'Memuat mesin OCR…',
    'Preparing image…': 'Menyiapkan gambar…',
    'No stock rows recognised.': 'Tidak ada baris saham yang terbaca.',
    'Try a sharper or less cropped screenshot, check the raw text below, or enter the position manually.':
      'Coba tangkapan layar yang lebih tajam atau tidak terlalu terpotong, periksa teks mentah di bawah, atau isi posisi secara manual.',
    'Found <b>{n}</b> holding(s)': 'Ditemukan <b>{n}</b> saham',
    ' and cash <b>{c}</b>': ' dan kas <b>{c}</b>',
    '{a}/{b} passed cross-check': '{a}/{b} lolos cek silang',
    'OCR failed:': 'OCR gagal:',

    /* holdings */
    'No holdings yet. Scan a screenshot or enter manually.': 'Belum ada saham. Pindai tangkapan layar atau isi manual.',
    'Avg': 'Rata-rata',
    'enter ticker': 'isi kode',
    'manual': 'manual',
    '✓ checked': '✓ cocok',
    '↻ rebuilt': '↻ diperbaiki',
    '⚠ verify': '⚠ periksa',
    'A misread number was rebuilt from the other columns': 'Angka yang salah baca dihitung ulang dari kolom lain',
    'Manual entry': 'Isian manual',
    'Imported from Excel': 'Diimpor dari Excel',
    '(not a whole lot)': '(bukan lot bulat)',

    /* smart planner */
    'Tick at {p}: <b>Rp {t}</b>': 'Fraksi di {p}: <b>Rp {t}</b>',
    '{k} tick(s) ≈ Rp {gap} between tranches': '{k} tick ≈ Rp {gap} antar tahap',
    'Enter cash available in step 3 to use % of cash.': 'Isi kas tersedia di langkah 3 untuk memakai % kas.',
    'Enter a target, a price, the number of tranches and the tick gap.': 'Isi target, harga, jumlah tahap, dan jarak tick.',
    "{p} isn't a valid IDX price, so the ladder starts from {s}.": '{p} bukan harga BEI yang valid, jadi tangga dimulai dari {s}.',
    'Only {n} tranche(s) fit before the price reaches Rp 1.': 'Hanya {n} tahap yang muat sebelum harga mencapai Rp 1.',
    'Target {t} is more than the cash available ({c}).': 'Target {t} melebihi kas tersedia ({c}).',
    'Some tranches got 0 lot: the target is too small for this many tranches.': 'Beberapa tahap mendapat 0 lot: target terlalu kecil untuk jumlah tahap ini.',
    "The position ({l} lot) isn't enough to raise {t} at these prices.": 'Posisi ({l} lot) tidak cukup untuk mendapatkan {t} di harga ini.',
    'Cash used': 'Kas terpakai',
    'Net proceeds': 'Hasil bersih',
    'target': 'target',
    '{x} left over': 'sisa {x}',
    '+{x} over': 'lebih {x}',
    '{x} short': 'kurang {x}',
    'Total lots': 'Total lot',
    'avg buy price': 'rata-rata harga beli',
    'avg sell price': 'rata-rata harga jual',
    'Price': 'Harga',
    'Ticks': 'Tick',
    'Lots': 'Lot',

    /* tranches */
    'Buy price #{n}': 'Harga beli #{n}',
    'Sell price #{n}': 'Harga jual #{n}',
    'Size by': 'Ukuran',
    '% pos.': '% posisi',
    '% of cash': '% kas',
    '% of position': '% posisi',
    'Amount (Rp)': 'Nominal (Rp)',
    'Remove': 'Hapus',
    'enter cash available in step 3': 'isi kas tersedia di langkah 3',
    'not enough for 1 lot (needs {c})': 'tidak cukup untuk 1 lot (perlu {c})',
    'capped at {n} lot (position used up)': 'dibatasi {n} lot (posisi habis)',
    '{p} is not a valid IDX price (tick Rp {t}) → use {a} or {b}': '{p} bukan harga BEI yang valid (fraksi Rp {t}) → pakai {a} atau {b}',
    'Cash used <b>{u}</b> (incl. fee {f})': 'Kas terpakai <b>{u}</b> (termasuk biaya {f})',
    '{p}% of cash': '{p}% dari kas',
    'cash used <b>{u}</b> of {a}': 'kas terpakai <b>{u}</b> dari {a}',
    '{x} unused': '{x} tidak terpakai',
    'Tranches allocate {p}% of cash (more than 100%).': 'Total alokasi tahap {p}% dari kas (lebih dari 100%).',
    'Planned buys need {u}, which is {d} more than the cash available.': 'Rencana beli butuh {u}, lebih {d} dari kas tersedia.',
    'net proceeds <b>{n}</b>': 'hasil bersih <b>{n}</b>',
    'P/L': 'L/R',
    'Tranches sell {p}% of the position (more than 100%).': 'Tahap menjual {p}% dari posisi (lebih dari 100%).',
    'Some tranches were capped because the position runs out.': 'Beberapa tahap dibatasi karena posisi habis.',

    /* buy result */
    'Fill in the current position and at least one planned buy.': 'Isi posisi saat ini dan minimal satu rencana beli.',
    'New average price': 'Harga rata-rata baru',
    '{c} vs current {a}': '{c} dibanding rata-rata saat ini {a}',
    'Total position': 'Total posisi',
    '+{n} lot bought': '+{n} lot dibeli',
    'Cash needed': 'Kas dibutuhkan',
    'incl. fee {f}': 'termasuk biaya {f}',
    'Cash after buy': 'Kas setelah beli',
    'Not enough cash': 'Kas tidak cukup',
    'from {c}': 'dari {c}',
    'enter cash in step 3': 'isi kas di langkah 3',
    'Break-even sell price': 'Harga jual impas (BEP)',
    'exact': 'tepatnya',
    '{n} ticks': '{n} tick',
    '{p} from close': '{p} dari penutupan',
    'P/L at close, after buy': 'L/R di harga penutupan, setelah beli',
    'now {x} (net of sell fee)': 'saat ini {x} (setelah biaya jual)',
    'Avg of new buys': 'Rata-rata pembelian baru',
    '{x} incl. fee': '{x} termasuk biaya',
    'Avg after': 'Rata-rata setelah',
    'Average uses price + buy fee for the new shares. Your broker may show its average differently, so compare it with one real trade.':
      'Rata-rata memakai harga + biaya beli untuk saham baru. Broker Anda mungkin menghitung rata-rata secara berbeda, jadi cocokkan dengan satu transaksi nyata.',
    'Average uses price only (fee excluded) for the new shares. Your broker may show its average differently, so compare it with one real trade.':
      'Rata-rata hanya memakai harga (tanpa biaya) untuk saham baru. Broker Anda mungkin menghitung rata-rata secara berbeda, jadi cocokkan dengan satu transaksi nyata.',

    /* sell result */
    'Fill in the current position (avg price and volume) first.': 'Isi posisi saat ini (harga rata-rata dan volume) terlebih dahulu.',
    'Position to sell from: <b>{l} lot</b> at avg {a}. Add a sell price and size.': 'Posisi yang dijual: <b>{l} lot</b> dengan rata-rata {a}. Tambahkan harga dan ukuran jual.',
    'Realized P/L': 'L/R terealisasi',
    'from position after buys': 'dari posisi setelah beli',
    'from current position': 'dari posisi saat ini',
    '{p} on cost of shares sold (avg {a})': '{p} dari modal saham yang dijual (rata-rata {a})',
    'Lots sold': 'Lot terjual',
    '{p}% of {l} lot': '{p}% dari {l} lot',
    'after sell fee {f}': 'setelah biaya jual {f}',
    'Remaining position': 'Sisa posisi',
    'worth {v} at close': 'senilai {v} di harga penutupan',
    'avg stays {a}': 'rata-rata tetap {a}',
    'Cash after sells': 'Kas setelah jual',
    'incl. cash left after buys': 'termasuk sisa kas setelah beli',
    'incl. cash available': 'termasuk kas tersedia',
    'Left': 'Sisa',
    "P/L = net proceeds − shares sold × avg price. Selling doesn't change the average of the shares you keep.":
      'L/R = hasil bersih − lembar terjual × harga rata-rata. Menjual tidak mengubah rata-rata saham yang Anda simpan.',

    /* reverse */
    'Enter a target average and a buy price.': 'Isi target rata-rata dan harga beli.',
    'Not reachable:': 'Tidak bisa dicapai:',
    'the target must lie between the buy price{f} and the current average ({a}).': 'target harus berada di antara harga beli{f} dan rata-rata saat ini ({a}).',
    ' (incl. fee: {c})': ' (termasuk biaya: {c})',
    'Lots to buy': 'Lot yang dibeli',
    '{s} shares at {p}': '{s} lembar di {p}',
    'Resulting avg': 'Rata-rata hasil',
    'cost {c} incl. fee': 'biaya {c} termasuk fee',

    /* export / import */
    'Buy Plan': 'Rencana Beli',
    'Sell Plan': 'Rencana Jual',
    'Generated {d}': 'Dibuat {d}',
    'Position to sell from': 'Posisi yang dijual',
    'Average price': 'Harga rata-rata',
    'Buy fee': 'Biaya beli',
    'Sell fee': 'Biaya jual',
    'Buy fee in average': 'Biaya beli masuk rata-rata',
    'Yes': 'Ya',
    'No': 'Tidak',
    'Based on': 'Berdasarkan',
    'Cash before sells': 'Kas sebelum jual',
    'Input': 'Input',
    'Allocated cash': 'Kas dialokasikan',
    'Shares': 'Lembar',
    'Gross value': 'Nilai kotor',
    'Unused allocation': 'Alokasi tidak terpakai',
    'Total lots after': 'Total lot setelahnya',
    'Avg price after': 'Rata-rata setelahnya',
    'Note': 'Catatan',
    'Total': 'Total',
    'Result': 'Hasil',
    'Change vs current average': 'Perubahan vs rata-rata saat ini',
    'Total position (lots)': 'Total posisi (lot)',
    'Total cash used (incl. fee)': 'Total kas terpakai (termasuk biaya)',
    'Cash left after buys': 'Sisa kas setelah beli',
    'Break-even sell price (net of fee)': 'Harga jual impas (setelah biaya)',
    'P/L at close after buys': 'L/R di harga penutupan setelah beli',
    'No buy tranches planned.': 'Belum ada tahap beli.',
    'Sell price': 'Harga jual',
    'Gross proceeds': 'Hasil kotor',
    'Cost basis': 'Modal',
    'Return': 'Imbal hasil',
    'Lots remaining': 'Sisa lot',
    'Net proceeds (after fee)': 'Hasil bersih (setelah biaya)',
    'Remaining position (lots)': 'Sisa posisi (lot)',
    'Remaining value at close': 'Nilai sisa di harga penutupan',
    'No sell tranches planned.': 'Belum ada tahap jual.',
    'Fill in the current position first.': 'Isi posisi saat ini terlebih dahulu.',
    'Could not load the Excel library': 'Gagal memuat pustaka Excel',
    'Building workbook…': 'Membuat workbook…',
    'Shared {f}': '{f} dibagikan',
    'Saved <b>{f}</b> to your Downloads.': '<b>{f}</b> tersimpan di folder Download.',
    'Export failed:': 'Ekspor gagal:',
    'Opening Excel plan…': 'Membuka rencana Excel…',
    'This file has no Buy Plan / Sell Plan sheet. Only Excel files exported by this app can be opened.':
      'File ini tidak punya sheet Rencana Beli / Rencana Jual. Hanya file Excel hasil ekspor aplikasi ini yang bisa dibuka.',
    'Loaded plan for <b>{t}</b> from <b>{f}</b>': 'Rencana <b>{t}</b> dimuat dari <b>{f}</b>',
    '{b} buy / {s} sell tranche(s)': '{b} tahap beli / {s} tahap jual',
    '(read from the visible sheets; check the numbers)': '(dibaca dari sheet yang terlihat; periksa angkanya)',
    'Could not open the Excel file:': 'Gagal membuka file Excel:'    ,
    /* voice & gestures */
    'Voice command': 'Perintah suara',
    'Hand gestures': 'Gerakan tangan',
    'Undo': 'Urungkan',
    '(on-device)': '(di perangkat)',
    '(online)': '(online)',
    'Camera is not available in this browser.': 'Kamera tidak tersedia di browser ini.',
    'Camera permission was denied.': 'Izin kamera ditolak.',
    'Cancel': 'Batal',
    'Cancelled.': 'Dibatalkan.',
    'Confirm': 'Konfirmasi',
    'Could not start gestures: {e}': 'Gagal memulai gerakan tangan: {e}',
    'Downloading the on-device voice pack for {l}… (one time)': 'Mengunduh paket suara di perangkat untuk {l}… (sekali saja)',
    'Export the plan to Excel': 'Ekspor rencana ke Excel',
    'Gestures on: 👍 confirm · 👎 cancel/undo · ✌ voice · ☝/✊ scroll · ✋ stop': 'Gerakan aktif: 👍 konfirmasi · 👎 batal/urungkan · ✌ suara · ☝/✊ gulir · ✋ berhenti',
    'Listening…': 'Mendengarkan…',
    'Microphone permission was denied.': 'Izin mikrofon ditolak.',
    'No connection for online speech recognition.': 'Tidak ada koneksi untuk pengenalan suara online.',
    'No speech heard. Tap 🎤 and try again.': 'Tidak ada suara terdengar. Ketuk 🎤 dan coba lagi.',
    'Nothing to confirm.': 'Tidak ada yang perlu dikonfirmasi.',
    'Nothing to undo.': 'Tidak ada yang bisa diurungkan.',
    "On-device speech recognition for <b>{l}</b> isn't available on this device.": 'Pengenalan suara di perangkat untuk <b>{l}</b> tidak tersedia di perangkat ini.',
    'Or show 👍 to confirm, 👎 to cancel (gestures on).': 'Atau tunjukkan 👍 untuk konfirmasi, 👎 untuk batal (gerakan aktif).',
    'Set <b>{f}</b> to <b>{v}</b>': 'Ubah <b>{f}</b> menjadi <b>{v}</b>',
    "Sorry, I didn't understand that.": 'Maaf, perintah tidak dipahami.',
    'Speech recognition is not allowed here.': 'Pengenalan suara tidak diizinkan di sini.',
    'Starting camera and hand tracking… (first time downloads ~13 MB)': 'Menyalakan kamera dan pelacakan tangan… (pertama kali mengunduh ~13 MB)',
    'Try: <b>“beli 930 50 lot”</b>, <b>“buy 900 30 percent”</b>, <b>“jual 1100 10 juta”</b>, <b>“kas 50 juta”</b>, <b>“undo”</b>.': 'Coba: <b>“beli 930 50 lot”</b>, <b>“beli 900 30 persen”</b>, <b>“jual 1100 10 juta”</b>, <b>“kas 50 juta”</b>, <b>“urungkan”</b>.',
    'Undo the last voice change': 'Urungkan perubahan suara terakhir',
    "Use Google's online speech recognition instead? <b>Your voice is sent to Google</b> to be turned into text; nothing else from the app is sent.": 'Pakai pengenalan suara online Google? <b>Suara Anda dikirim ke Google</b> untuk diubah menjadi teks; tidak ada data lain dari aplikasi yang dikirim.',
    'Use online': 'Pakai online',
    'Voice input is not supported in this browser. Use Chrome.': 'Input suara tidak didukung browser ini. Gunakan Chrome.',
    'Voice pack ready. Tap 🎤 again to speak.': 'Paket suara siap. Ketuk 🎤 lagi untuk bicara.',
    'show a hand': 'tunjukkan tangan',
    '↶ Undone.': '↶ Diurungkan.',
    'Add buy tranche: <b>{p}</b> · <b>{s}</b>': 'Tambah tahap beli: <b>{p}</b> · <b>{s}</b>',
    'Add sell tranche: <b>{p}</b> · <b>{s}</b>': 'Tambah tahap jual: <b>{p}</b> · <b>{s}</b>',
    'Remove the last buy tranche': 'Hapus tahap beli terakhir',
    'Target profit': 'Target keuntungan',
    'Per account': 'Per akun',
    "each account follows the same plan; P/L uses each account's own average": 'setiap akun mengikuti rencana yang sama; L/R memakai rata-rata masing-masing akun',
    'Account': 'Akun',
    'Owner': 'Pemilik',
    'Held': 'Dimiliki',
    'Sell': 'Jual',
    '% sold': '% terjual',
    'Rounding each account to whole lots gives {a} lot in total, vs {b} lot for the combined line. Use the per-account numbers for your orders.': 'Pembulatan ke lot bulat per akun menghasilkan total {a} lot, dibanding {b} lot pada baris gabungan. Pakai angka per akun untuk order Anda.',
    'Per-account split is only shown for "Sell from: Current position", because planned buys are not assigned to an account.': 'Pembagian per akun hanya ditampilkan untuk "Jual dari: Posisi saat ini", karena rencana beli tidak dialokasikan ke akun tertentu.',
    'Lots to sell': 'Lot yang dijual',
    'You hold only {l} lot, so the plan sells {l} lot.': 'Anda hanya memegang {l} lot, jadi rencana menjual {l} lot.',
    '{p}% of position': '{p}% dari posisi',
    'Net proceeds (Rp)': 'Hasil bersih (Rp)',
    'Profit (Rp)': 'Keuntungan (Rp)',
    'Profit (% of cost)': 'Keuntungan (% modal)',
    'Realized profit': 'Keuntungan terealisasi',
    'return {p} on shares sold': 'imbal hasil {p} atas saham terjual',
    "Tranches at or below break-even ({b}) can't add profit, so they get 0 lot.": 'Tahap di bawah atau sama dengan harga impas ({b}) tidak menambah keuntungan, jadi mendapat 0 lot.',
    'Every price in the ladder is at or below break-even ({b}). Raise the price.': 'Semua harga di tangga berada di bawah atau sama dengan harga impas ({b}). Naikkan harganya.',
    "The position ({l} lot) isn't enough to reach a profit of {t} at these prices.": 'Posisi ({l} lot) tidak cukup untuk mencapai keuntungan {t} di harga ini.',
    ' in <b>{a}</b> accounts': ' di <b>{a}</b> akun',
    'All accounts ({n})': 'Semua akun ({n})',
    'Remove the last sell tranche': 'Hapus tahap jual terakhir',
    'of cash': 'dari kas',
    'of position': 'dari posisi'
  }
};

let LANG = 'en';
function t(key, vars) {
  let s = (LANG !== 'en' && I18N[LANG] && I18N[LANG][key] !== undefined) ? I18N[LANG][key] : key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
  return s;
}

// Static page text: remember the English once, then show it in the chosen language.
const _orig = new WeakMap();
const norm = x => x.replace(/\s+/g, ' ').trim();
function translateStatic(root) {
  // whole-element texts that contain markup
  root.querySelectorAll('[data-i]').forEach(el => {
    if (!_orig.has(el)) _orig.set(el, norm(el.innerHTML));
    el.innerHTML = t(_orig.get(el));
  });
  // plain text nodes everywhere else (labels, buttons, options, headings)
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(n) {
      if (!n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
      const p = n.parentElement;
      if (!p || p.closest('[data-i],[data-dyn],script,style,pre')) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }
  });
  const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const n of nodes) {
    if (!_orig.has(n)) _orig.set(n, norm(n.nodeValue));
    const en = _orig.get(n), lead = n.nodeValue.match(/^\s*/)[0], trail = n.nodeValue.match(/\s*$/)[0];
    n.nodeValue = lead + t(en) + trail;
  }
  root.querySelectorAll('[placeholder]').forEach(el => {
    if (!_orig.has(el)) _orig.set(el, el.getAttribute('placeholder'));
    el.setAttribute('placeholder', t(_orig.get(el)));
  });
}
