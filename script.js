/* EDITOR COVER + PREVIEW: muat setelah script.js */
const editor = document.createElement('section');
editor.className = 'editor';
editor.setAttribute('role', 'dialog');
const range = (id, label, min, max, val) =>
  `<label>${label}<input type="range" id="${id}" min="${min}" max="${max}" value="${val}"></label>`;
editor.innerHTML = `<div class="editor-panel">
  <div class="ed-view"><canvas id="edCanvas"></canvas></div>
  <div class="ed-tools">
    <h2>Atur cover fotomu</h2>
    <label>Gambar cover<select id="edCover">${Object.entries(covers).map(([cat, list]) =>
      `<optgroup label="${cat}">${list.map(([id, name]) => `<option value="${id}">${name}</option>`).join('')}</optgroup>`).join('')}</select></label>
    <label>Warna kertas (tanpa cover)<input type="color" id="edColor" value="#efe3c6"></label>
    ${range('edTop', 'Ruang atas', 30, 300, 90)}
    ${range('edBottom', 'Ruang bawah', 180, 500, 250)}
    ${range('edSide', 'Tepi samping', 16, 120, 44)}
    ${range('edGap', 'Jarak antar foto', 0, 60, 18)}
    <label>Judul<input type="text" id="edTitle" maxlength="28" value="DEWA Photo Booth"></label>
    <button class="primary-action" id="edSave" type="button">Simpan ke galeri</button>
    <button class="secondary-action" id="edBack" type="button">Kembali pilih foto</button>
  </div></div>`;
document.body.append(editor);
const edCanvas = $('#edCanvas');
let edPhotos = [], edRun = 0;

async function renderCover() {
  const run = ++edRun;
  const num = id => Number($(id).value);
  const top = num('#edTop'), bottom = num('#edBottom'), side = num('#edSide'), gap = num('#edGap');
  const list = edPhotos.slice(0, { single: 1, polaroid: 1, duo: 2 }[layout] || 8), n = list.length;
  const cols = ['grid', 'collage', 'duo'].includes(layout) && n > 1 ? 2 : 1;
  const W = 800, cw = (W - side * 2 - gap * (cols - 1)) / cols;
  const ch = cw * list[0].height / list[0].width; // ikut rasio hasil jepretan
  const rows = Math.ceil(n / cols);
  const stagger = layout === 'collage' && cols > 1 ? 40 : 0;
  const out = document.createElement('canvas');
  out.width = W;
  out.height = Math.round(top + rows * ch + (rows - 1) * gap + stagger + bottom);
  const H = out.height, c = out.getContext('2d');

  await background(c, W, H);
  if (cover === 'none') { c.fillStyle = $('#edColor').value; c.fillRect(0, 0, W, H); }
  if (run !== edRun) return false; // ada perubahan yang lebih baru

  if (layout === 'film') {
    c.fillStyle = '#1d140e';
    c.fillRect(side - 14, top - 14, W - side * 2 + 28, H - top - bottom + 28);
  }
  list.forEach((p, i) => {
    const col = i % cols;
    const x = side + col * (cw + gap);
    const y = top + Math.floor(i / cols) * (ch + gap) + (col ? stagger : 0);
    const edge = layout === 'film' ? 3 : 10;
    c.save();
    c.translate(x + cw / 2, y + ch / 2);
    if (layout === 'collage') c.rotate((i % 2 ? 2.5 : -2.5) * Math.PI / 180);
    c.shadowColor = '#0006'; c.shadowBlur = 16; c.shadowOffsetY = 6;
    c.fillStyle = '#fbf5e6';
    c.fillRect(-cw / 2 - edge, -ch / 2 - edge, cw + edge * 2, ch + edge * 2);
    c.shadowColor = 'transparent';
    draw(c, p, -cw / 2, -ch / 2, cw, ch);
    c.restore();
  });

  const text = (t, y, size) => {
    c.font = `${size}px "Special Elite", monospace`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const tw = Math.min(c.measureText(t).width + 40, W - 40);
    c.fillStyle = '#efe3c6ee'; c.fillRect((W - tw) / 2, y - size * .75, tw, size * 1.5);
    c.fillStyle = '#2b1d14'; c.fillText(t, W / 2, y, tw - 20);
  };
  const mid = H - bottom / 2;
  const title = $('#edTitle').value.trim(), message = $('#captionInput').value.trim();
  if (title) text(title, mid - 30, 40);
  text(new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }), mid + 20, 20);
  if (message) text(message, captionPos === 'top' ? top / 2 : captionPos === 'center' ? (top + H - bottom) / 2 : mid + 62, 22);
  if (sticker) { c.font = '48px sans-serif'; c.textAlign = 'center'; c.fillText(sticker, W - 50, Math.max(top / 2, 34)); }

  edCanvas.width = W; edCanvas.height = H;
  edCanvas.getContext('2d').drawImage(out, 0, 0);
  return true;
}

async function openEditor() {
  edPhotos = session.filter(x => x.selected).map(x => x.raw);
  if (!edPhotos.length) return notice('Pilih minimal satu foto.');
  closeReview();
  $('#edCover').value = cover;
  edCanvas.width = 0; // buang preview sesi sebelumnya
  editor.classList.add('open');
  await renderCover();
  edCanvas.classList.remove('print');
  void edCanvas.offsetWidth; // ulangi animasi cetak
  edCanvas.classList.add('print');
}

editor.addEventListener('input', e => {
  if (e.target.id === 'edCover') cover = e.target.value;
  renderCover();
});
$('#edBack').onclick = () => { editor.classList.remove('open'); openReview(); };
$('#edSave').onclick = async () => {
  if (!await renderCover()) return;
  add(edCanvas.toDataURL('image/jpeg', .92));
  editor.classList.remove('open');
  notice('Tersimpan di galeri. Tekan tombol kuning untuk unduh.');
};
$('#makePrintButton').onclick = openEditor;
$('#makePrintButton').textContent = 'Preview & edit cover';
