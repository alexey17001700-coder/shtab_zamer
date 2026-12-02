/* ===== Замеры сеток — логика ===== */
(function () {
  'use strict';

  var STORE_KEY = 'shtab_zamer_v1';
  var state = { address: '', rooms: [] };
  var uid = 0;

  function nextId() { return 'id' + (++uid) + '_' + Date.now(); }

  /* ---------- DOM ---------- */
  var $ = function (s) { return document.querySelector(s); };
  var addrEl = $('#addr');
  var roomsEl = $('#rooms');
  var customRoomEl = $('#customRoom');
  var modal = $('#modal');
  var previewEl = $('#preview');
  var help = $('#help');
  var toastEl = $('#toast');

  /* ---------- Сохранение ---------- */
  function save() {
    try {
      state.address = addrEl.value.trim();
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch (e) { /* приватный режим — молча */ }
  }

  function load() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return;
      var d = JSON.parse(raw);
      if (d && typeof d === 'object') {
        state.address = d.address || '';
        state.rooms = Array.isArray(d.rooms) ? d.rooms : [];
      }
    } catch (e) { /* ignore */ }
  }

  /* ---------- Тост ---------- */
  var toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 1800);
  }

  /* ---------- Рендер ---------- */
  function render() {
    roomsEl.innerHTML = '';

    if (!state.rooms.length) {
      var e = document.createElement('div');
      e.className = 'empty';
      e.innerHTML = 'Пока пусто.<br>Выбери помещение ниже 👇';
      roomsEl.appendChild(e);
      return;
    }

    state.rooms.forEach(function (room, ri) {
      roomsEl.appendChild(roomNode(room, ri));
    });
  }

  function roomNode(room, ri) {
    var box = document.createElement('div');
    box.className = 'room';

    /* шапка комнаты */
    var head = document.createElement('div');
    head.className = 'room-head';

    var title = document.createElement('div');
    title.className = 'room-title';
    title.innerHTML = '🏠 <span>' + esc(room.name) + '</span>';

    var right = document.createElement('div');
    right.style.display = 'flex';
    right.style.alignItems = 'center';
    right.style.gap = '6px';

    var cnt = document.createElement('span');
    cnt.className = 'room-count';
    cnt.textContent = room.grids.length + ' сет.';

    var del = document.createElement('button');
    del.className = 'room-del';
    del.textContent = '🗑';
    del.title = 'Удалить помещение';
    del.onclick = function () {
      if (confirm('Удалить «' + room.name + '» со всеми сетками?')) {
        state.rooms.splice(ri, 1);
        save(); render();
      }
    };

    right.appendChild(cnt);
    right.appendChild(del);
    head.appendChild(title);
    head.appendChild(right);
    box.appendChild(head);

    /* сетки */
    room.grids.forEach(function (g, gi) {
      box.appendChild(gridNode(room, g, ri, gi));
    });

    /* добавить сетку */
    var addBtn = document.createElement('button');
    addBtn.className = 'add-grid';
    addBtn.textContent = '+ Сетка';
    addBtn.onclick = function () {
      room.grids.push({ id: nextId(), h: '', w: '' });
      save(); render();
    };
    box.appendChild(addBtn);

    return box;
  }

  function gridNode(room, g, ri, gi) {
    var item = document.createElement('div');
    item.className = 'grid-item';

    var top = document.createElement('div');
    top.className = 'grid-top';

    var name = document.createElement('span');
    name.className = 'grid-name';
    name.textContent = 'Сетка ' + (gi + 1);

    var del = document.createElement('button');
    del.className = 'grid-del';
    del.textContent = '✕';
    del.title = 'Удалить сетку';
    del.onclick = function () {
      room.grids.splice(gi, 1);
      save(); render();
    };

    top.appendChild(name);
    top.appendChild(del);
    item.appendChild(top);

    var dims = document.createElement('div');
    dims.className = 'dims';

    dims.appendChild(dimField('Высота', g.h, function (v) {
      g.h = v; save();
    }));
    dims.appendChild(dimField('Ширина', g.w, function (v) {
      g.w = v; save();
    }));

    item.appendChild(dims);
    return item;
  }

  function dimField(label, value, onChange) {
    var wrap = document.createElement('div');
    wrap.className = 'dim';

    var lab = document.createElement('label');
    lab.textContent = label;

    var inp = document.createElement('input');
    inp.className = 'inp';
    inp.type = 'number';
    inp.inputMode = 'decimal';
    inp.placeholder = '0';
    inp.value = value || '';
    inp.oninput = function () { onChange(inp.value.trim()); };

    var unit = document.createElement('span');
    unit.className = 'unit';
    unit.textContent = 'мм';

    wrap.appendChild(lab);
    wrap.appendChild(inp);
    wrap.appendChild(unit);
    return wrap;
  }

  /* ---------- Помощники ---------- */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ---------- Сборка текста ---------- */
  function buildText() {
    var addr = addrEl.value.trim();
    var lines = [];
    lines.push('📐 ЗАМЕРЫ СЕТОК');
    lines.push('━━━━━━━━━━━━━━━');
    if (addr) {
      lines.push('📍 Адрес: ' + addr);
      lines.push('');
    }

    var total = 0;
    state.rooms.forEach(function (room) {
      lines.push('🏠 ' + room.name.toUpperCase());
      if (!room.grids.length) {
        lines.push('   (сеток нет)');
      } else {
        room.grids.forEach(function (g, i) {
          total++;
          var h = g.h ? g.h + ' мм' : '—';
          var w = g.w ? g.w + ' мм' : '—';
          lines.push('   • Сетка ' + (i + 1) + ': высота ' + h + ' × ширина ' + w);
        });
      }
      lines.push('');
    });

    lines.push('━━━━━━━━━━━━━━━');
    lines.push('Всего помещений: ' + state.rooms.length + ' | сеток: ' + total);
    return lines.join('\n');
  }

  /* ---------- Проверка ---------- */
  function validate() {
    if (!state.rooms.length) { toast('Добавь хотя бы одно помещение'); return false; }
    var any = false;
    state.rooms.forEach(function (r) {
      r.grids.forEach(function (g) { if (g.h || g.w) any = true; });
    });
    if (!any) { toast('Впиши размеры хотя бы одной сетки'); return false; }
    return true;
  }

  /* ---------- Открыть предпросмотр ---------- */
  function openSend() {
    if (!validate()) return;
    var text = buildText();
    previewEl.textContent = text;
    var enc = encodeURIComponent(text);

    $('#lnkWa').href = 'https://wa.me/?text=' + enc;
    $('#lnkTg').href = 'https://t.me/share/url?url=&text=' + enc;
    $('#lnkSms').href = 'sms:?&body=' + enc;
    $('#lnkMail').href = 'mailto:?subject=' + encodeURIComponent('Замеры сеток') + '&body=' + enc;

    modal.classList.add('open');
  }

  /* ---------- Поделиться (нативно) ---------- */
  function nativeShare() {
    var text = buildText();
    if (navigator.share) {
      navigator.share({ title: 'Замеры сеток', text: text })
        .catch(function () { /* отменил — ок */ });
    } else {
      copyText(text);
      toast('Скопировано — вставь в мессенджер');
    }
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        toast('Скопировано ✓');
      }).catch(function () { fallbackCopy(text); });
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); toast('Скопировано ✓'); }
    catch (e) { toast('Не удалось скопировать'); }
    document.body.removeChild(ta);
  }

  /* ---------- Очистка ---------- */
  function clearAll() {
    if (!confirm('Очистить все замеры?')) return;
    state.rooms = [];
    addrEl.value = '';
    save(); render();
    toast('Очищено');
  }

  /* ---------- События ---------- */
  addrEl.addEventListener('input', save);

  document.querySelectorAll('#roomChips .chip').forEach(function (c) {
    c.onclick = function () { addRoom(c.getAttribute('data-room')); };
  });

  $('#btnCustomRoom').onclick = function () {
    var v = customRoomEl.value.trim();
    if (!v) { toast('Впиши название'); return; }
    addRoom(v);
    customRoomEl.value = '';
  };
  customRoomEl.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); $('#btnCustomRoom').click(); }
  });

  function addRoom(name) {
    var exists = state.rooms.some(function (r) { return r.name.toLowerCase() === name.toLowerCase(); });
    if (exists) { toast('«' + name + '» уже есть'); return; }
    state.rooms.push({ id: nextId(), name: name, grids: [{ id: nextId(), h: '', w: '' }] });
    save(); render();
    toast('Добавлено: ' + name);
    setTimeout(function () {
      var rooms = roomsEl.querySelectorAll('.room');
      if (rooms.length) rooms[rooms.length - 1].scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  }

  $('#btnSend').onclick = openSend;
  $('#btnClear').onclick = clearAll;
  $('#btnCopy').onclick = function () { copyText(buildText()); };
  $('#btnShare').onclick = nativeShare;
  $('#modalClose').onclick = function () { modal.classList.remove('open'); };
  $('#btnHelp').onclick = function () { help.classList.add('open'); };
  $('#helpClose').onclick = function () { help.classList.remove('open'); };

  modal.addEventListener('click', function (e) { if (e.target === modal) modal.classList.remove('open'); });
  help.addEventListener('click', function (e) { if (e.target === help) help.classList.remove('open'); });

  /* ---------- Автоподстройка под экран ---------- */
  function fitScreen() {
    var h = (window.visualViewport && window.visualViewport.height) ? window.visualViewport.height : window.innerHeight;
    document.documentElement.style.setProperty('--app-h', h + 'px');
  }
  window.addEventListener('resize', fitScreen);
  window.addEventListener('orientationchange', function () { setTimeout(fitScreen, 120); });
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', fitScreen);
    window.visualViewport.addEventListener('scroll', fitScreen);
  }

  /* ---------- Старт ---------- */
  load();
  addrEl.value = state.address;
  render();
  fitScreen();

  /* первый запуск — подсказка */
  if (!state.rooms.length) {
    setTimeout(function () { help.classList.add('open'); }, 400);
  }
})();
