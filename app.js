const localPhotoFiles = [
  'Image_1769018754367.png',
  'Image_1769189405660_844.jpg',
  'Image_1769189408182_666.png',
  'Image_1769189410981_186.png',
  'Image_1769189418398_527.png',
  'Image_1777658162962_436_1777658248043edit.jpg',
  'Image_1777921767385_872.png',
  'Image_1790705764055_273.jpg',
  'Image_1790705765976_418.jpg',
  'Image_1790705772329_405.jpg',
  'Image_1790705781966_620.jpg',
  'Image_1790705785446_275.jpg',
  'Image_1790705816145_336.jpg',
  'Image_1790705860256_28.jpg',
  'Image_1790705861923_194.jpg',
  'Image_1790705864581_547.jpg',
  'Image_1790705867572_723.jpg',
  'Image_1790705876785_730.jpg',
  'Image_1790705889038_246.jpg',
  'Image_1790705896174_306.jpg',
  'Image_1790705900525_450.jpg',
  'Image_1790705907987_582.jpg',
  'Image_1790705917927_797.jpg',
  'Image_1790799145161_706.jpg',
  'Image_1790799155139_119.jpg',
  'Image_1791055323779_713.jpg',
  'Image_1791055325145_587.jpg',
  'Image_1791055344068_778.jpg',
  'Image_1791144197905_455.png',
  'Image_1791227201298_187.png',
  'Image_1791227203378_446.png',
  'Image_1791227209533_329.png',
  'Image_1791392921852_257.png',
  'VRChat_2026-01-22_01-15-28.196_1920x1080.png',
  'VRChat_2026-01-22_01-34-50.981_1920x1080.png',
  'VRChat_2026-01-22_01-39-13.710_1920x1080.png',
  'VRChat_2026-01-22_01-45-32.760_1920x1080.png',
  'VRChat_2026-01-22_01-56-33.155_1920x1080.png'
];

const localPhotoStart = new Date(Date.UTC(2026, 0, 1));
const localPhotoDates = [
  '2026-01-22', '2026-01-24', '2026-01-24', '2026-01-24', '2026-01-24',
  '2026-05-02', '2026-05-05',
  '2026-09-30', '2026-09-30', '2026-09-30', '2026-09-30', '2026-09-30', '2026-09-30', '2026-09-30', '2026-09-30', '2026-09-30',
  '2026-09-30', '2026-09-30', '2026-09-30', '2026-09-30', '2026-09-30', '2026-09-30', '2026-09-30',
  '2026-10-01', '2026-10-01',
  '2026-10-04', '2026-10-04', '2026-10-04', '2026-10-05', '2026-10-06', '2026-10-06', '2026-10-06', '2026-10-04',
  '2026-01-22', '2026-01-22', '2026-01-22', '2026-01-22', '2026-01-22'
];
let photos = localPhotoFiles.map(function (file, index) {
  const date = new Date(localPhotoStart);
  date.setUTCDate(date.getUTCDate() + index);
  const dateText = localPhotoDates[index] || date.toISOString().slice(0, 10);
  const source = './photos/' + encodeURIComponent(file);
  return {
    id: 'local-photo-' + String(index + 1).padStart(2, '0'),
    src: source,
    thumb: './thumbnails/' + encodeURIComponent(file) + '.jpg',
    globeThumb: './globe-thumbnails/' + encodeURIComponent(file) + '.jpg',
    date: dateText,
    title: file.replace(/\.[^.]+$/, '').replace(/_/g, ' '),
    ratio: 'landscape'
  };
});
const photoLibraryDatabaseName = 'photo-wall-library';
const photoLibraryFallbackKey = 'photo-wall-library-fallback-v1';
let photoLibraryDatabase = null;
let pendingUploadFiles = [];
let uploadPreviewUrl = null;
try {
  const savedDates = JSON.parse(localStorage.getItem('photo-wall-dates') || '{}');
  photos.forEach(function (photo) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(savedDates[photo.id] || '')) photo.date = savedDates[photo.id];
  });
} catch (error) {
  // Local storage is optional for this browser preview.
}

const stage = document.getElementById('space-stage');
const viewport = document.getElementById('space-viewport');
const nodes = document.getElementById('photo-nodes');
const currentDate = document.querySelector('#current-date time');
const archiveView = document.getElementById('archive-view');
const spaceView = document.getElementById('space-view');
const archiveGrid = document.getElementById('archive-grid');
const monthFilter = document.getElementById('month-filter');
const monthOptions = document.getElementById('month-options');
const monthFilterLabel = document.getElementById('month-filter-label');
const photoCount = document.getElementById('photo-count');
const photoDialog = document.getElementById('photo-dialog');
const dialogImage = document.getElementById('dialog-image');
const adminDialog = document.getElementById('admin-dialog');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let archiveMonth = 'all';
let photoEntrance;
let selectedPhoto = photos.find(function (photo) { return photo.src.endsWith('Image_1769189408182_666.png'); }) || photos[0];
let dialogPhotoIndex = 0;
let orientation = [0, 0, 0, 1];
let startOrientation = [0, 0, 0, 1];
let zoom = 1;
let viewReset = null;
let holdStartViewUntil = 0;
let dragging = false;
let dragMoved = false;
let dragVector = null;
let dragStart = null;
let inertiaAxis = [0, 0, 0];
let inertiaSpeed = 0;
let hoveredPhotoId = null;
let lastCenterIndex = -1;
let centerCandidate = -1;
let centerCandidateAt = 0;
let lastFrameTime = 0;
let spaceNodes = [];
let toastTimer;
let randomSeed = 318653;
let suppressClickUntil = 0;
let sphereRadius = 0;
let backgroundDragX = 0;
let backgroundDragY = 0;
let backgroundTargetX = 0;
let backgroundTargetY = 0;
let dateEditor;
let returnToAdminAfterPhoto = false;
let adminPhotoId = null;
let calendarMonth = new Date();

function seededRandom() {
  randomSeed = (randomSeed * 1664525 + 1013904223) >>> 0;
  return randomSeed / 4294967296;
}

function accessibleDate(date) {
  return date.replace(/-/g, ' / ');
}

function openPhotoLibraryDatabase() {
  if (photoLibraryDatabase) return Promise.resolve(photoLibraryDatabase);
  return new Promise(function (resolve, reject) {
    if (!window.indexedDB) {
      reject(new Error('当前浏览器不支持本地照片库'));
      return;
    }
    const request = window.indexedDB.open(photoLibraryDatabaseName, 1);
    request.onupgradeneeded = function () {
      const database = request.result;
      if (!database.objectStoreNames.contains('photos')) database.createObjectStore('photos', { keyPath: 'id' });
    };
    request.onsuccess = function () {
      photoLibraryDatabase = request.result;
      photoLibraryDatabase.onversionchange = function () {
        photoLibraryDatabase.close();
        photoLibraryDatabase = null;
      };
      resolve(photoLibraryDatabase);
    };
    request.onerror = function () { reject(request.error || new Error('打开本地照片库失败')); };
    request.onblocked = function () { reject(new Error('本地照片库正被其他页面占用，请关闭重复页面后重试')); };
  });
}

function readPhotoLibraryRecords() {
  return openPhotoLibraryDatabase().then(function (database) {
    return new Promise(function (resolve, reject) {
      const transaction = database.transaction('photos', 'readonly');
      const request = transaction.objectStore('photos').getAll();
      request.onsuccess = function () { resolve(request.result || []); };
      request.onerror = function () { reject(request.error || new Error('读取本地照片库失败')); };
      transaction.onerror = function () { reject(transaction.error || new Error('读取本地照片库失败')); };
    });
  });
}

function readFallbackPhotoRecords() {
  const raw = localStorage.getItem(photoLibraryFallbackKey);
  if (!raw) return [];
  const records = JSON.parse(raw);
  return Array.isArray(records) ? records : [];
}

function writeFallbackPhotoRecords(records) {
  localStorage.setItem(photoLibraryFallbackKey, JSON.stringify(records));
}

function blobToDataUrl(blob) {
  return new Promise(function (resolve, reject) {
    const reader = new FileReader();
    reader.onload = function () { resolve(reader.result); };
    reader.onerror = function () { reject(reader.error || new Error('读取照片失败')); };
    reader.readAsDataURL(blob);
  });
}

async function compactPhotoDataUrl(blob) {
  if (typeof createImageBitmap !== 'function' || typeof document.createElement !== 'function') return blobToDataUrl(blob);
  try {
    const bitmap = await createImageBitmap(blob);
    const maxSide = 1800;
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return canvas.toDataURL('image/jpeg', .84);
  } catch (error) {
    return blobToDataUrl(blob);
  }
}

function writePhotoLibraryRecords(records) {
  return openPhotoLibraryDatabase().then(function (database) {
    return new Promise(function (resolve, reject) {
      const transaction = database.transaction('photos', 'readwrite');
      const store = transaction.objectStore('photos');
      records.forEach(function (record) { store.put(record); });
      transaction.oncomplete = function () { resolve(); };
      transaction.onerror = function () { reject(transaction.error || new Error('保存到本地照片库失败')); };
      transaction.onabort = function () { reject(transaction.error || new Error('保存到本地照片库失败')); };
    });
  });
}

function photoFromLibraryRecord(record) {
  const source = record.dataUrl || (record.blob ? URL.createObjectURL(record.blob) : '');
  return {
    id: record.id,
    src: source,
    thumb: source,
    date: record.date,
    title: record.title,
    ratio: record.ratio || 'landscape',
    fileName: record.fileName || record.title,
    blob: record.blob || null,
    dataUrl: record.dataUrl || null,
    isStored: true
  };
}

function photoLibraryRecord(photo) {
  return { id: photo.id, blob: photo.blob || null, dataUrl: photo.dataUrl || null, date: photo.date, title: photo.title, ratio: photo.ratio, fileName: photo.fileName };
}

async function loadPhotoLibrary() {
  let indexedRecords = [];
  try {
    indexedRecords = await readPhotoLibraryRecords();
  } catch (error) {
    // file:// previews and privacy-restricted browsers may not expose IndexedDB.
  }
  let fallbackRecords = [];
  try {
    fallbackRecords = readFallbackPhotoRecords();
  } catch (error) {
    // Keep the static wall usable when browser storage is unavailable.
  }
  const indexedIds = new Set(indexedRecords.map(function (record) { return record.id; }));
  return indexedRecords.concat(fallbackRecords.filter(function (record) { return !indexedIds.has(record.id); })).map(photoFromLibraryRecord);
}

async function persistPhotoRecords(records) {
  const normalized = records.map(function (record) {
    return {
      id: record.id,
      blob: record.blob || null,
      dataUrl: record.dataUrl || null,
      date: record.date,
      title: record.title,
      ratio: record.ratio || 'landscape',
      fileName: record.fileName || record.title
    };
  });
  try {
    await writePhotoLibraryRecords(normalized);
    return { records: normalized, mode: 'IndexedDB' };
  } catch (indexedDbError) {
    const fallbackRecords = readFallbackPhotoRecords();
    const fallbackById = new Map(fallbackRecords.map(function (record) { return [record.id, record]; }));
    const compacted = await Promise.all(normalized.map(async function (record) {
      if (!record.dataUrl && record.blob) record.dataUrl = await compactPhotoDataUrl(record.blob);
      return record;
    }));
    compacted.forEach(function (record) {
      fallbackById.set(record.id, { id: record.id, dataUrl: record.dataUrl, date: record.date, title: record.title, ratio: record.ratio, fileName: record.fileName });
    });
    writeFallbackPhotoRecords(Array.from(fallbackById.values()));
    return { records: compacted, mode: '浏览器本地备份' };
  }
}

function wrapAngle(angle) {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

function normalizeVector(vector) {
  const length = Math.hypot.apply(Math, vector) || 1;
  return vector.map(function (value) { return value / length; });
}

function crossVector(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ];
}

function dotVector(a, b) {
  return a.reduce(function (sum, value, index) { return sum + value * b[index]; }, 0);
}

function multiplyQuaternion(a, b) {
  return normalizeVector([
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]
  ]);
}

function rotateVector(vector, quaternion) {
  const t = crossVector(quaternion, vector).map(function (value) { return value * 2; });
  const u = crossVector(quaternion, t);
  return vector.map(function (value, index) { return value + quaternion[3] * t[index] + u[index]; });
}

function quaternionBetween(a, b) {
  const d = dotVector(a, b);
  if (d < -0.99999) {
    const axis = normalizeVector(crossVector(a, Math.abs(a[0]) < .8 ? [1, 0, 0] : [0, 1, 0]));
    return [axis[0], axis[1], axis[2], 0];
  }
  const axis = crossVector(a, b);
  return normalizeVector([axis[0], axis[1], axis[2], 1 + d]);
}

function quaternionFromAxisAngle(axis, angle) {
  const half = angle / 2;
  const sin = Math.sin(half);
  return [axis[0] * sin, axis[1] * sin, axis[2] * sin, Math.cos(half)];
}

function interpolateOrientation(from, to, progress) {
  const dot = dotVector(from, to);
  const target = dot < 0 ? to.map(function (value) { return -value; }) : to;
  const angle = Math.acos(Math.min(1, Math.abs(dot)));
  if (angle < .001) {
    return normalizeVector(from.map(function (value, index) { return value + (target[index] - value) * progress; }));
  }
  const a = Math.sin((1 - progress) * angle) / Math.sin(angle);
  const b = Math.sin(progress * angle) / Math.sin(angle);
  return from.map(function (value, index) { return a * value + b * target[index]; });
}

function smoothstep(start, end, value) {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

function trackVector(event) {
  const rect = viewport.getBoundingClientRect();
  const width = viewport.clientWidth || 1;
  const height = viewport.clientHeight || 1;
  const x = (event.clientX - rect.left - width / 2) / (width * 1.4);
  const y = (event.clientY - rect.top - height / 2) / (height * 1.4);
  const distance = x * x + y * y;
  return distance < 1 ? [x, y, Math.sqrt(1 - distance)] : normalizeVector([x, y, 0]);
}

function initGalaxyField() {
  const canvas = document.getElementById('galaxy-field');
  if (!canvas) return;
  const context = canvas.getContext('2d', { alpha: true });
  if (!context) return;
  let fieldWidth = 0;
  let fieldHeight = 0;
  let fieldClock = 0;
  let lastFieldTime = performance.now();
  let fieldSeed = 77531;
  const fieldRandom = function () {
    fieldSeed = (fieldSeed * 1664525 + 1013904223) >>> 0;
    return fieldSeed / 4294967296;
  };
  const threads = [
    { rx: .63, ry: .26, angle: -.21, alpha: .24, rate: .14 },
    { rx: .44, ry: .36, angle: .27, alpha: .2, rate: -.11 },
    { rx: .68, ry: .22, angle: .12, alpha: .14, rate: .09 }
  ];
  const stars = Array.from({ length: 300 }, function (_, index) {
    return {
      x: fieldRandom(), y: fieldRandom(), phase: fieldRandom() * Math.PI * 2,
      alpha: .15 + fieldRandom() * .4, size: .65 + fieldRandom() * .65,
      depth: index % 4 ? .12 : .6, glow: index % 12 === 0, flare: index % 67 === 0
    };
  });
  threads.forEach(function (thread, index) {
    thread.stars = Array.from({ length: index === 0 ? 64 : 63 }, function (_, star) {
      return {
        angle: fieldRandom() * Math.PI * 2,
        phase: fieldRandom() * Math.PI * 2,
        size: star % 13 ? .7 + fieldRandom() * .8 : 1.8 + fieldRandom()
      };
    });
  });
  const halo = document.createElement('canvas');
  halo.width = halo.height = 24;
  const haloContext = halo.getContext('2d');
  const glow = haloContext.createRadialGradient(12, 12, 0, 12, 12, 12);
  glow.addColorStop(0, 'rgba(201,218,255,.95)');
  glow.addColorStop(.22, 'rgba(160,190,255,.38)');
  glow.addColorStop(1, 'rgba(147,179,255,0)');
  haloContext.fillStyle = glow;
  haloContext.fillRect(0, 0, 24, 24);

  function resizeField() {
    if (!spaceView.clientWidth || !spaceView.clientHeight) return;
    fieldWidth = spaceView.clientWidth;
    fieldHeight = spaceView.clientHeight;
    const fieldDpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(fieldWidth * fieldDpr);
    canvas.height = Math.round(fieldHeight * fieldDpr);
    context.setTransform(fieldDpr, 0, 0, fieldDpr, 0, 0);
  }
  function drawSparkle(x, y, size) {
    context.drawImage(halo, x - size * 2, y - size * 2, size * 4, size * 4);
    context.beginPath();
    for (let tip = 0; tip < 8; tip += 1) {
      const angle = tip * Math.PI / 4;
      const radius = tip % 2 ? size * .28 : size;
      const px = x + Math.cos(angle) * radius * .76;
      const py = y + Math.sin(angle) * radius;
      if (tip === 0) context.moveTo(px, py); else context.lineTo(px, py);
    }
    context.fill();
  }
  function frame(now) {
    const elapsed = Math.min(40, now - lastFieldTime);
    lastFieldTime = now;
    if (fieldWidth && !spaceView.hidden && !document.hidden) {
      if (!reducedMotion.matches) fieldClock += elapsed / 1000;
      const dragX = reducedMotion.matches ? 0 : backgroundDragX;
      const dragY = reducedMotion.matches ? 0 : backgroundDragY;
      context.clearRect(0, 0, fieldWidth, fieldHeight);
      context.fillStyle = '#e0e7ff';
      stars.forEach(function (star) {
        const x = star.x * (fieldWidth + 84) - 42 + dragX * star.depth;
        const y = star.y * (fieldHeight + 72) - 36 + dragY * star.depth;
        const flicker = Math.sin(fieldClock * (.6 + star.depth) + star.phase);
        context.globalAlpha = star.alpha * (.81 + .19 * flicker);
        if (star.flare) {
          context.globalAlpha = .67 + .2 * flicker;
          drawSparkle(x, y, 3.1 + star.size * 1.65 + flicker * .5);
        } else if (star.glow) {
          context.drawImage(halo, x - 5, y - 5, 10, 10);
          context.fillRect(x - .55, y - .55, 1.1, 1.1);
        } else context.fillRect(x, y, star.size, star.size);
      });
      const cx = fieldWidth * .5 + dragX * .68;
      const cy = fieldHeight * .5 + dragY * .68;
      const narrow = fieldWidth < 620;
      context.globalAlpha = 1;
      context.strokeStyle = '#e3d1b7';
      context.fillStyle = '#fff0df';
      context.lineWidth = .85;
      threads.forEach(function (thread, index) {
        const rx = fieldWidth * thread.rx * (narrow ? 1.14 : 1);
        const ry = fieldHeight * thread.ry * (narrow ? .8 : 1);
        const tilt = thread.angle + .065 * Math.sin(fieldClock * .105 + index) + dragY * .0017;
        context.globalAlpha = thread.alpha;
        context.beginPath();
        context.ellipse(cx, cy, rx, ry, tilt, 0, Math.PI * 2);
        context.stroke();
        const cosTilt = Math.cos(tilt);
        const sinTilt = Math.sin(tilt);
        thread.stars.forEach(function (star) {
          const angle = star.angle + fieldClock * thread.rate;
          const x = rx * Math.cos(angle);
          const y = ry * Math.sin(angle);
          const screenX = cx + x * cosTilt - y * sinTilt;
          const screenY = cy + x * sinTilt + y * cosTilt;
          const twinkle = Math.sin(fieldClock * .9 + star.phase);
          context.globalAlpha = star.size > 1.7 ? .62 + .24 * twinkle : .36 + .19 * twinkle;
          if (star.size > 1.7) drawSparkle(screenX, screenY, star.size * 1.15);
          else context.fillRect(screenX - star.size / 2, screenY - star.size / 2, star.size, star.size);
        });
      });
      context.globalAlpha = 1;
    }
    window.requestAnimationFrame(frame);
  }
  resizeField();
  new ResizeObserver(resizeField).observe(spaceView);
  window.requestAnimationFrame(frame);
}

function setPhotoThumbnail(image, photo, source = photo.thumb) {
  image.onerror = source === photo.src ? null : function () {
    setPhotoThumbnail(image, photo, source === photo.thumb ? photo.src : photo.thumb);
  };
  image.src = source;
}

function makePhotoButton(photo, image) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'space-photo';
  button.setAttribute('aria-label', '打开照片 ' + photo.date);
  button.dataset.photoId = photo.id;
  button.dataset.date = photo.date;
  const inner = document.createElement('span');
  inner.className = 'photo-inner';
  image.alt = photo.title;
  image.draggable = false;
  const date = document.createElement('span');
  date.className = 'node-date';
  date.textContent = photo.date.slice(5).replace('-', ' / ');
  inner.append(image, date);
  button.appendChild(inner);
  button.addEventListener('mouseenter', function () {
    hoveredPhotoId = photo.id;
  });
  button.addEventListener('focus', function () {
    hoveredPhotoId = photo.id;
  });
  button.addEventListener('mouseleave', function () { hoveredPhotoId = null; });
  button.addEventListener('blur', function () { hoveredPhotoId = null; });
  button.addEventListener('click', function (event) {
    if (performance.now() < suppressClickUntil) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    openPhoto(photo, image);
  });
  return button;
}

function photoSourceKey(photo) {
  const source = photo && (photo.src || photo.thumb || photo.id);
  if (!source) return '';
  try {
    return new URL(source, document.baseURI).href;
  } catch (error) {
    return source;
  }
}

function renderSpaceNodes() {
  nodes.replaceChildren();
  randomSeed = 318653;
  const seenSources = new Set();
  const uniquePhotos = photos.filter(function (photo) {
    const sourceKey = photoSourceKey(photo);
    if (seenSources.has(sourceKey)) return false;
    seenSources.add(sourceKey);
    return true;
  });
  const centerPhoto = uniquePhotos.find(function (photo) { return photo.id === selectedPhoto.id; }) || uniquePhotos[0];
  if (centerPhoto) {
    selectedPhoto = centerPhoto;
    currentDate.textContent = accessibleDate(centerPhoto.date);
  }
  const shuffled = uniquePhotos.filter(function (photo) { return photo.id !== centerPhoto.id; });
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(seededRandom() * (index + 1));
    const photo = shuffled[index];
    shuffled[index] = shuffled[swapIndex];
    shuffled[swapIndex] = photo;
  }
  const shown = [centerPhoto].concat(shuffled);
  const spherePoints = [{ x: 0, y: 0, z: 1 }];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let index = 1; index < shown.length; index += 1) {
    const y = 1 - (2 * (index + .5)) / shown.length;
    const radius = Math.sqrt(Math.max(0, 1 - y * y));
    const angle = index * goldenAngle + (seededRandom() - .5) * .06;
    spherePoints.push({ x: Math.cos(angle) * radius, y: y, z: Math.sin(angle) * radius });
  }
  sphereRadius = Math.sqrt(Math.max(12, shown.length) / 88);
  cancelViewReset();
  orientation = [0, 0, 0, 1];
  startOrientation = [0, 0, 0, 1];
  inertiaSpeed = 0;
  centerCandidate = -1;
  lastCenterIndex = -1;
  spaceNodes = [];
  shown.forEach(function (photo, index) {
    const image = document.createElement('img');
    const button = makePhotoButton(photo, image);
    const ratio = photo.ratio === 'portrait' ? .5625 : photo.ratio === 'square' ? 1 : 1.7778;
    const point = spherePoints[index];
    const globeSize = .9 + seededRandom() * .2;
    const angle = (seededRandom() - .5) * 5;
    const width = 180;
    button.style.width = width + 'px';
    button.style.height = width / ratio + 'px';
    nodes.appendChild(button);
    spaceNodes.push({ button: button, image: image, photo: photo, x: point.x, y: point.y, z: point.z, ratio: ratio, globeSize: globeSize, cardAngle: angle, width: width, height: width / ratio, fit: 1, fitTime: 0, renderX: NaN, renderY: NaN, renderScale: NaN, renderOpacity: NaN, renderAngle: NaN });
    if (index === 0) {
      image.fetchPriority = 'high';
      setPhotoThumbnail(image, photo, photo.globeThumb);
    }
  });
  window.requestAnimationFrame(function () {
    spaceNodes.forEach(function (item) { item.button.classList.add('is-ready'); });
  });
}

function drawCarousel() {
  if (!spaceNodes.length) return;
  const width = stage.clientWidth || viewport.clientWidth;
  const height = stage.clientHeight || viewport.clientHeight;
  const centerX = width / 2;
  const centerY = height * .49;
  const ordered = spaceNodes.map(function (item, index) {
    const vector = rotateVector([item.x, item.y, item.z], orientation);
    return { item: item, index: index, vector: vector };
  }).sort(function (a, b) { return b.vector[2] - a.vector[2]; });
  const nearestAngle = ordered.length ? Math.acos(Math.max(-1, Math.min(1, ordered[0].vector[2]))) * sphereRadius : 0;
  const nearestLens = nearestAngle / (nearestAngle + .4) / (1.35 / 1.75);
  const focalCompensation = 1 - Math.min(.8, nearestLens) * .7;
  const placed = [];
  const projected = [];
  ordered.forEach(function (entry) {
    const item = entry.item;
    const vector = entry.vector;
    const depth = vector[2];
    const baseWidth = Math.min(width * (width < 600 ? .44 : .27), 470) * item.globeSize;
    const baseHeight = baseWidth / item.ratio;
    if (Math.abs(item.width - baseWidth) > .5) {
      item.width = baseWidth;
      item.height = baseHeight;
      item.button.style.width = baseWidth + 'px';
      item.button.style.height = baseHeight + 'px';
    }
    const theta = Math.acos(Math.max(-1, Math.min(1, depth)));
    const angle = theta * sphereRadius;
    const lens = angle / (angle + .4) / (1.35 / 1.75);
    const tangent = Math.hypot(vector[0], vector[1]) || 1;
    const x = (vector[0] / tangent) * width * .52 * lens;
    const y = (vector[1] / tangent) * height * .52 * lens;
    const central = Math.min(1, (1 - Math.min(1, lens)) / focalCompensation);
    let scale = .22 + 1.32 * Math.pow(central, 1.4);
    scale = Math.min(scale, width * .42 / item.width, height * .58 / item.height, 1.55);
    const cardWidth = item.width * scale;
    const cardHeight = item.height * scale;
    const edge = smoothstep(-cardWidth * .4, width * .04, width / 2 - Math.abs(x)) * smoothstep(-cardHeight * .4, height * .04, height / 2 - Math.abs(y));
    let opacity = (1 - smoothstep(1.12, 1.6, angle)) * edge;
    const point = { item: item, index: entry.index, x: centerX + x, y: centerY + y, depth: depth, central: central, opacity: opacity, visible: opacity > .008, scale: scale, angle: item.cardAngle, bounds: null };
    if (point.visible) {
      const overlapBox = function (fit) {
        const radians = Math.abs(item.cardAngle) * Math.PI / 180;
        return { x: point.x, y: point.y, width: (cardWidth * Math.cos(radians) + cardHeight * Math.sin(radians)) * fit + 10, height: (cardHeight * Math.cos(radians) + cardWidth * Math.sin(radians)) * fit + 10 };
      };
      const overlapAmount = function (box, other) {
        const dx = Math.max(0, Math.min(box.x + box.width / 2, other.x + other.width / 2) - Math.max(box.x - box.width / 2, other.x - other.width / 2));
        const dy = Math.max(0, Math.min(box.y + box.height / 2, other.y + other.height / 2) - Math.max(box.y - box.height / 2, other.y - other.height / 2));
        return dx * dy / Math.min(box.width * box.height, other.width * other.height);
      };
      let fit = 1;
      if (opacity > .5) while (fit > .71 && placed.some(function (other) { return overlapAmount(overlapBox(fit), other) > .12; })) fit -= .025;
      const now = performance.now();
      item.fit = (item.fit || fit) + (fit - (item.fit || fit)) * (1 - Math.exp(-Math.min(40, Math.max(0, now - (item.fitTime || now))) / 100));
      item.fitTime = now;
      point.bounds = overlapBox(item.fit);
      const crowd = Math.max.apply(Math, [0].concat(placed.map(function (other) { return overlapAmount(point.bounds, other); })));
      opacity *= 1 - smoothstep(.1, .38, crowd);
      point.opacity = opacity;
      point.scale *= item.fit;
      if (opacity > .5) placed.push(point.bounds);
    }
    projected[entry.index] = point;
  });

  // Only queue cards near the front, in depth order. Recheck after each drag.
  let freeImageSlots = 5 - spaceNodes.filter(function (item) { return !item.image.complete; }).length;
  for (const entry of ordered) {
    if (freeImageSlots <= 0) break;
    const { image, photo } = entry.item;
    if (image.hasAttribute('src') || projected[entry.index].opacity < .03) continue;
    image.decoding = 'async';
    setPhotoThumbnail(image, photo, photo.globeThumb);
    freeImageSlots -= 1;
  }

  const nearestIndex = ordered.length ? ordered[0].index : -1;
  const now = performance.now();
  if (nearestIndex !== centerCandidate) {
    centerCandidate = nearestIndex;
    centerCandidateAt = now;
  }
  projected.forEach(function (point) {
    const item = point.item;
    const index = point.index;
    const button = item.button;
    const imageReady = item.image.complete && item.image.naturalWidth > 0;
    const targetOpacity = button.classList.contains('is-ready') && imageReady && point.visible ? point.opacity : 0;
    const smoothing = dragging ? .42 : .24;
    item.renderX = Number.isFinite(item.renderX) ? item.renderX + (point.x - item.renderX) * smoothing : point.x;
    item.renderY = Number.isFinite(item.renderY) ? item.renderY + (point.y - item.renderY) * smoothing : point.y;
    item.renderScale = Number.isFinite(item.renderScale) ? item.renderScale + (point.scale - item.renderScale) * smoothing : point.scale;
    item.renderOpacity = Number.isFinite(item.renderOpacity) ? item.renderOpacity + (targetOpacity - item.renderOpacity) * smoothing : targetOpacity;
    item.renderAngle = Number.isFinite(item.renderAngle) ? item.renderAngle + (point.angle - item.renderAngle) * smoothing : point.angle;
    button.style.transform = 'translate3d(' + item.renderX.toFixed(2) + 'px,' + item.renderY.toFixed(2) + 'px,0) translate(-50%,-50%) scale(' + item.renderScale.toFixed(3) + ') rotate(' + item.renderAngle.toFixed(2) + 'deg)';
    button.style.opacity = item.renderOpacity.toFixed(3);
    const zIndex = String(Math.round(80 + point.depth * 100 + point.central * 80));
    if (button.style.zIndex !== zIndex) button.style.zIndex = zIndex;
    const visibilityState = item.renderOpacity > .006 ? 'visible' : 'hidden';
    if (button.style.visibility !== visibilityState) button.style.visibility = visibilityState;
    const pointerEventsState = item.renderOpacity > .35 ? 'auto' : 'none';
    if (button.style.pointerEvents !== pointerEventsState) button.style.pointerEvents = pointerEventsState;
    const tabIndex = item.renderOpacity > .35 ? 0 : -1;
    if (button.tabIndex !== tabIndex) button.tabIndex = tabIndex;
    const isDistant = point.depth < .3;
    if (button.classList.contains('is-distant') !== isDistant) button.classList.toggle('is-distant', isDistant);
    const isTiny = point.scale < .32;
    if (button.classList.contains('tiny-photo') !== isTiny) button.classList.toggle('tiny-photo', isTiny);
  });

  const candidatePoint = nearestIndex >= 0 ? projected[nearestIndex] : null;
  const candidateItem = candidatePoint ? candidatePoint.item : null;
  const candidateSettled = candidatePoint && candidateItem &&
    Math.hypot(candidateItem.renderX - candidatePoint.x, candidateItem.renderY - candidatePoint.y) < Math.max(18, width * .018) &&
    Math.abs(candidateItem.renderScale - candidatePoint.scale) < .12;
  if (nearestIndex >= 0 && nearestIndex !== lastCenterIndex && now - centerCandidateAt > 320 && candidateSettled) {
    lastCenterIndex = nearestIndex;
    selectedPhoto = spaceNodes[nearestIndex].photo;
    currentDate.textContent = accessibleDate(selectedPhoto.date);
  }

  spaceNodes.forEach(function (item, index) {
    const isCentered = index === lastCenterIndex;
    if (item.button.classList.contains('is-centered') !== isCentered) item.button.classList.toggle('is-centered', isCentered);
    if (item.button.classList.contains('hero') !== isCentered) item.button.classList.toggle('hero', isCentered);
  });

}

function animateCarousel(now) {
  const elapsed = lastFrameTime ? Math.min(48, now - lastFrameTime) : 16;
  lastFrameTime = now;
  if (!spaceView.hidden) {
    if (backgroundDragX !== backgroundTargetX || backgroundDragY !== backgroundTargetY) {
      const follow = 1 - Math.exp(-elapsed / (dragging ? 55 : 240));
      const dx = backgroundTargetX - backgroundDragX;
      const dy = backgroundTargetY - backgroundDragY;
      backgroundDragX = Math.abs(dx) < .1 ? backgroundTargetX : backgroundDragX + dx * follow;
      backgroundDragY = Math.abs(dy) < .1 ? backgroundTargetY : backgroundDragY + dy * follow;
      spaceView.style.setProperty('--sky-drag-x', backgroundDragX.toFixed(2) + 'px');
      spaceView.style.setProperty('--sky-drag-y', backgroundDragY.toFixed(2) + 'px');
    }
    if (viewReset) {
      const progress = Math.max(0, Math.min(1, (now - viewReset.start) / 680));
      const eased = smoothstep(0, 1, progress);
      orientation = interpolateOrientation(viewReset.orientation, startOrientation, eased);
      zoom = viewReset.zoom + (1 - viewReset.zoom) * eased;
      applyStageTransform();
      if (progress === 1) {
        orientation = startOrientation.slice();
        cancelViewReset();
        holdStartViewUntil = now + 900;
      }
    } else if (!dragging && !photoDialog.open && !adminDialog.open) {
      if (inertiaSpeed > .00001) {
        const angle = inertiaSpeed * elapsed / 2;
        orientation = multiplyQuaternion(quaternionFromAxisAngle(inertiaAxis, angle), orientation);
        inertiaSpeed *= Math.exp(-elapsed / 155);
      } else if (!hoveredPhotoId && !document.hidden && now >= holdStartViewUntil) {
        orientation = multiplyQuaternion(quaternionFromAxisAngle([0, 1, 0], elapsed * .000014), orientation);
      }
    }
    drawCarousel();
  }
  window.requestAnimationFrame(animateCarousel);
}

function renderArchive() {
  archiveGrid.replaceChildren();
  if (archiveView.hidden) return;
  photos.forEach(function (photo, index) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'archive-card';
    card.dataset.month = photo.date.slice(0, 7);
    card.hidden = archiveMonth !== 'all' && card.dataset.month !== archiveMonth;
    card.setAttribute('aria-label', '查看 ' + photo.date + ' 的照片：' + photo.title);
    const minHeight = photo.ratio === 'portrait' ? 270 : (photo.ratio === 'square' ? 210 : 148);
    const image = document.createElement('img');
    image.alt = photo.title;
    image.loading = 'lazy';
    image.draggable = false;
    image.style.minHeight = minHeight + 'px';
    setPhotoThumbnail(image, photo);
    const caption = document.createElement('figcaption');
    const date = document.createElement('time');
    date.textContent = photo.date.replace(/-/g, ' / ');
    const number = document.createElement('span');
    number.className = 'archive-number';
    number.textContent = String(index + 1).padStart(2, '0');
    caption.append(date, number);
    card.append(image, caption);
    card.addEventListener('click', function () { openPhoto(photo); });
    archiveGrid.appendChild(card);
  });
  refreshRevealObserver();
  updateArchiveCount();
}

let revealObserver;
function refreshRevealObserver() {
  if (revealObserver) revealObserver.disconnect();
  const cards = Array.from(archiveGrid.querySelectorAll('.archive-card:not([hidden])'));
  if (!('IntersectionObserver' in window)) {
    cards.forEach(function (card) { card.classList.add('is-visible'); });
    return;
  }
  revealObserver = new IntersectionObserver(function (entries, observer) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -35px 0px' });
  cards.forEach(function (card, index) {
    card.classList.remove('is-visible');
    card.style.transitionDelay = (index % 8) * 45 + 'ms';
    revealObserver.observe(card);
  });
}

function populateMonths() {
  const values = Array.from(new Set(photos.map(function (photo) { return photo.date.slice(0, 7); }))).sort().reverse();
  if (!values.includes(archiveMonth)) archiveMonth = 'all';
  monthOptions.replaceChildren();
  ['all'].concat(values).forEach(function (value) {
    const option = document.createElement('button');
    const parts = value.split('-');
    option.type = 'button';
    option.dataset.month = value;
    option.textContent = value === 'all' ? '全部月份' : parts[0] + '年 ' + Number(parts[1]) + '月';
    option.setAttribute('aria-pressed', String(value === archiveMonth));
    if (value === archiveMonth) monthFilterLabel.textContent = option.textContent;
    monthOptions.appendChild(option);
  });
}

function setMonthOptionsOpen(open) {
  monthFilter.setAttribute('aria-expanded', String(open));
  monthOptions.inert = !open;
}

function updateArchiveCount() {
  const visible = archiveGrid.querySelectorAll('.archive-card:not([hidden])').length;
  photoCount.textContent = visible + ' 张';
  document.getElementById('archive-end').hidden = visible === 0;
}

function updateDatePhotoPreview(photo) {
  const preview = document.getElementById('date-photo-preview');
  if (!preview) return;
  if (!photo) {
    preview.removeAttribute('src');
    preview.hidden = true;
    return;
  }
  setPhotoThumbnail(preview, photo);
  preview.alt = '所选照片预览：' + photo.title;
  preview.hidden = false;
}

function setView(view) {
  const archive = view === 'archive';
  spaceView.hidden = archive;
  archiveView.hidden = !archive;
  document.body.classList.toggle('archive-mode', archive);
  if (archive) {
    cancelViewReset();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (archiveGrid.childElementCount) refreshRevealObserver();
    else renderArchive();
  } else {
    setMonthOptionsOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
    resetSpaceView();
    if (!reducedMotion.matches) viewport.animate([{ opacity: .38 }, { opacity: 1 }], { duration: 340, easing: 'ease-out' });
  }
}

function resetSpaceView() {
  inertiaSpeed = 0;
  if (reducedMotion.matches) {
    cancelViewReset();
    orientation = startOrientation.slice();
    zoom = 1;
    holdStartViewUntil = performance.now() + 900;
    applyStageTransform();
    drawCarousel();
    return;
  }
  viewReset = { start: performance.now(), orientation: orientation.slice(), zoom: zoom };
  stage.classList.add('is-resetting');
}

function cancelViewReset() {
  viewReset = null;
  stage.classList.remove('is-resetting');
}

function applyStageTransform() {
  stage.style.transform = 'scale(' + zoom + ')';
}

function openPhoto(photo, sourceImage) {
  const from = sourceImage && sourceImage.naturalWidth && !reducedMotion.matches
    ? sourceImage.getBoundingClientRect() : null;
  const thumb = from && from.width > 0 ? (sourceImage.currentSrc || sourceImage.src) : '';
  const index = photos.findIndex(function (item) { return item.id === photo.id; });
  dialogPhotoIndex = Math.max(0, index);
  if (photoEntrance) photoEntrance.cancel();
  photoDialog.classList.toggle('from-space', Boolean(thumb));
  dialogImage.style.removeProperty('--photo-ratio');
  if (thumb) dialogImage.style.setProperty('--photo-ratio', sourceImage.naturalWidth / sourceImage.naturalHeight);
  updatePhotoDialog(thumb);
  if (!photoDialog.open) photoDialog.showModal();
  if (!thumb) return;

  const to = dialogImage.getBoundingClientRect();
  const x = from.left - to.left + (from.width - to.width) / 2;
  const y = from.top - to.top + (from.height - to.height) / 2;
  if (to.width > 0 && to.height > 0) {
    photoEntrance = dialogImage.animate([
      { transform: 'translate(' + x + 'px,' + y + 'px) scale(' + from.width / to.width + ',' + from.height / to.height + ')' },
      { transform: 'none' }
    ], { duration: 460, easing: 'cubic-bezier(.22,.75,.2,1)' });
  }
  const original = new Image();
  original.onload = function () {
    if (photoDialog.open && dialogPhotoIndex === index && dialogImage.getAttribute('src') === thumb) dialogImage.src = photo.src;
  };
  original.src = photo.src;
}

function updatePhotoDialog(preview) {
  const photo = photos[dialogPhotoIndex];
  if (!photo) return;
  dialogImage.src = preview || photo.src;
  dialogImage.alt = photo.title;
  document.getElementById('dialog-date').textContent = accessibleDate(photo.date);
  document.getElementById('dialog-title').textContent = photo.title;
  document.getElementById('dialog-index').textContent = String(dialogPhotoIndex + 1).padStart(2, '0') + ' / ' + String(photos.length).padStart(2, '0');
}

function stepDialog(direction) {
  if (photoEntrance) photoEntrance.cancel();
  photoDialog.classList.remove('from-space');
  dialogImage.style.removeProperty('--photo-ratio');
  dialogPhotoIndex = (dialogPhotoIndex + direction + photos.length) % photos.length;
  updatePhotoDialog();
}

function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('is-on');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(function () { toast.classList.remove('is-on'); }, 2500);
}

function clearPhotoUploadPreview() {
  if (uploadPreviewUrl) URL.revokeObjectURL(uploadPreviewUrl);
  uploadPreviewUrl = null;
  const image = document.getElementById('upload-photo-preview');
  image.removeAttribute('src');
  image.hidden = true;
  document.getElementById('upload-photo-name').textContent = '选择照片后在此预览';
}

function previewLocalPhotos(files) {
  pendingUploadFiles = Array.from(files).filter(function (file) { return file.type.startsWith('image/'); });
  clearPhotoUploadPreview();
  const button = document.getElementById('add-photo-confirm');
  const status = document.getElementById('upload-status');
  if (!pendingUploadFiles.length) {
    button.disabled = true;
    button.textContent = '确认添加照片';
    status.textContent = '支持多选图片 · 选择后确认加入照片库';
    return;
  }
  const first = pendingUploadFiles[0];
  uploadPreviewUrl = URL.createObjectURL(first);
  const image = document.getElementById('upload-photo-preview');
  image.src = uploadPreviewUrl;
  image.alt = '待添加照片预览：' + first.name;
  image.hidden = false;
  document.getElementById('upload-photo-name').textContent = pendingUploadFiles.length > 1
    ? first.name + ' 等 ' + pendingUploadFiles.length + ' 张照片'
    : first.name;
  status.textContent = pendingUploadFiles.length + ' 张照片待添加';
  button.textContent = '确认添加 ' + pendingUploadFiles.length + ' 张照片';
  button.disabled = false;
}

async function getPhotoRatio(file) {
  if (typeof createImageBitmap !== 'function') return 'landscape';
  try {
    const bitmap = await createImageBitmap(file);
    const ratio = bitmap.width / bitmap.height;
    bitmap.close();
    return ratio < .82 ? 'portrait' : ratio > 1.2 ? 'landscape' : 'square';
  } catch (error) {
    return 'landscape';
  }
}

async function confirmLocalPhotos() {
  if (!pendingUploadFiles.length) return;
  const button = document.getElementById('add-photo-confirm');
  const status = document.getElementById('upload-status');
  const date = document.getElementById('add-photo-date').value;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    status.textContent = '请先选择照片日期';
    return;
  }
  button.disabled = true;
  status.textContent = '正在保存照片到本地照片库…';
  try {
    const records = await Promise.all(pendingUploadFiles.map(async function (file) {
      const id = 'added-photo-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
      return {
        id: id,
        blob: file.slice(0, file.size, file.type),
        date: date,
        title: file.name.replace(/\.[^.]+$/, ''),
        fileName: file.name,
        ratio: await getPhotoRatio(file)
      };
    }));
    const persisted = await persistPhotoRecords(records);
    const addedPhotos = persisted.records.map(photoFromLibraryRecord);
    photos = addedPhotos.concat(photos);
    renderSpaceNodes();
    archiveMonth = 'all';
    populateMonths();
    renderArchive();
    if (adminDialog.open) populateDateEditor();
    pendingUploadFiles = [];
    document.getElementById('photo-upload').value = '';
    clearPhotoUploadPreview();
    status.textContent = addedPhotos.length + ' 张照片已保存到' + persisted.mode + '，刷新后仍会保留';
    button.textContent = '确认添加照片';
    button.disabled = true;
    showToast(addedPhotos.length + ' 张照片已加入照片库');
  } catch (error) {
    button.disabled = false;
    status.textContent = '保存失败：' + (error && error.message ? error.message : '请重试');
  }
}

function localDateValue(date) {
  return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
}

function setCalendarMonthFromValue(value) {
  const match = /^(\d{4})-(\d{2})-\d{2}$/.exec(value || '');
  if (match) calendarMonth = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1));
}

function updateDatePickerText(value) {
  const label = document.getElementById('date-picker-value');
  label.textContent = /^\d{4}-\d{2}-\d{2}$/.test(value || '') ? value.replace(/-/g, ' / ') : '选择日期';
  setCalendarMonthFromValue(value);
  if (!document.getElementById('date-picker-popover').hidden) renderDateCalendar();
}

function closePhotoPicker(returnFocus) {
  const menu = document.getElementById('date-photo-menu');
  const trigger = document.getElementById('date-photo-trigger');
  menu.hidden = true;
  trigger.setAttribute('aria-expanded', 'false');
  if (returnFocus) trigger.focus();
}

function closeDateCalendar(returnFocus) {
  const popover = document.getElementById('date-picker-popover');
  const trigger = document.getElementById('date-picker-trigger');
  popover.hidden = true;
  trigger.setAttribute('aria-expanded', 'false');
  if (returnFocus) trigger.focus();
}

function renderPhotoPickerOptions() {
  const select = document.getElementById('date-photo-select');
  const menu = document.getElementById('date-photo-menu');
  const label = document.getElementById('date-photo-label');
  const selectedOption = select.options[select.selectedIndex];
  label.textContent = selectedOption ? selectedOption.textContent : '选择照片';
  menu.replaceChildren();
  Array.from(select.options).forEach(function (option, index) {
    const photo = photos.find(function (item) { return item.id === option.value; });
    if (!photo) return;
    const button = document.createElement('button');
    const image = document.createElement('img');
    const copy = document.createElement('span');
    const title = document.createElement('span');
    const date = document.createElement('span');
    const number = document.createElement('span');
    const selected = option.value === select.value;
    button.type = 'button';
    button.className = 'photo-option' + (selected ? ' is-selected' : '');
    button.dataset.photoId = photo.id;
    button.setAttribute('role', 'option');
    button.setAttribute('aria-selected', selected ? 'true' : 'false');
    button.setAttribute('aria-label', '选择照片 ' + photo.title + '，日期 ' + accessibleDate(photo.date));
    button.tabIndex = selected || (!select.value && index === 0) ? 0 : -1;
    setPhotoThumbnail(image, photo);
    image.alt = '';
    image.loading = 'lazy';
    copy.className = 'photo-option-copy';
    title.className = 'photo-option-title';
    title.textContent = photo.title;
    date.className = 'photo-option-date';
    date.textContent = accessibleDate(photo.date);
    number.className = 'photo-option-index';
    number.textContent = String(index + 1).padStart(2, '0');
    copy.append(title, date);
    button.append(image, copy, number);
    button.addEventListener('click', function () {
      select.value = photo.id;
      select.dispatchEvent(new Event('change', { bubbles: true }));
      closePhotoPicker(true);
    });
    menu.appendChild(button);
  });
}

function renderDateCalendar() {
  const heading = document.getElementById('calendar-month');
  const days = document.getElementById('calendar-days');
  const input = document.getElementById('date-photo-input');
  const year = calendarMonth.getUTCFullYear();
  const month = calendarMonth.getUTCMonth();
  const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const totalCells = 42;
  const selectedDate = input.value;
  const today = localDateValue(new Date());
  const todayParts = today.split('-').map(Number);
  const selectedParts = selectedDate.split('-').map(Number);
  let focusDate = year === todayParts[0] && month === todayParts[1] - 1 ? today : year + '-' + String(month + 1).padStart(2, '0') + '-01';
  if (selectedParts.length === 3 && selectedParts[0] === year && selectedParts[1] === month + 1) focusDate = selectedDate;
  heading.textContent = year + '年 ' + (month + 1) + '月';
  days.replaceChildren();
  for (let index = 0; index < totalCells; index += 1) {
    const date = new Date(Date.UTC(year, month, index - firstWeekday + 1));
    const dateValue = date.toISOString().slice(0, 10);
    const dateYear = date.getUTCFullYear();
    const dateMonth = date.getUTCMonth();
    const dateNumber = date.getUTCDate();
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'calendar-day';
    if (dateMonth !== month) button.classList.add('is-outside');
    if (dateValue === today) button.classList.add('is-today');
    if (dateValue === selectedDate) button.classList.add('is-selected');
    button.textContent = String(dateNumber);
    button.dataset.date = dateValue;
    button.setAttribute('aria-label', dateYear + '年' + (dateMonth + 1) + '月' + dateNumber + '日' + (dateValue === selectedDate ? '，已选择' : ''));
    if (dateValue === today) button.setAttribute('aria-current', 'date');
    button.tabIndex = dateValue === focusDate ? 0 : -1;
    button.addEventListener('click', function () {
      input.value = dateValue;
      updateDatePickerText(dateValue);
      closeDateCalendar(true);
    });
    button.addEventListener('keydown', function (event) {
      const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
      if (!Object.prototype.hasOwnProperty.call(offsets, event.key)) return;
      event.preventDefault();
      const nextDate = new Date(dateValue + 'T00:00:00Z');
      nextDate.setUTCDate(nextDate.getUTCDate() + offsets[event.key]);
      const nextValue = nextDate.toISOString().slice(0, 10);
      setCalendarMonthFromValue(nextValue);
      renderDateCalendar();
      const nextButton = days.querySelector('[data-date="' + nextValue + '"]');
      if (nextButton) nextButton.focus();
    });
    days.appendChild(button);
  }
}

function togglePhotoPicker() {
  const menu = document.getElementById('date-photo-menu');
  const trigger = document.getElementById('date-photo-trigger');
  const opening = menu.hidden;
  closeDateCalendar(false);
  menu.hidden = !opening;
  trigger.setAttribute('aria-expanded', opening ? 'true' : 'false');
  if (opening) {
    const option = menu.querySelector('[aria-selected="true"]') || menu.querySelector('[role="option"]');
    if (option) option.focus();
  }
}

function toggleDateCalendar() {
  const popover = document.getElementById('date-picker-popover');
  const trigger = document.getElementById('date-picker-trigger');
  const opening = popover.hidden;
  closePhotoPicker(false);
  if (!opening) {
    closeDateCalendar(false);
    return;
  }
  if (document.getElementById('date-photo-input').value) setCalendarMonthFromValue(document.getElementById('date-photo-input').value);
  else {
    const now = new Date();
    calendarMonth = new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1));
  }
  renderDateCalendar();
  popover.hidden = false;
  trigger.setAttribute('aria-expanded', 'true');
  const activeDay = popover.querySelector('.calendar-day.is-selected') || popover.querySelector('.calendar-day[tabindex="0"]');
  if (activeDay) activeDay.focus();
}

function populateDateEditor() {
  const select = document.getElementById('date-photo-select');
  if (!select) return;
  const previousPhotoId = select.value;
  closePhotoPicker(false);
  closeDateCalendar(false);
  select.replaceChildren();
  photos.forEach(function (photo, index) {
    const option = document.createElement('option');
    option.value = photo.id;
    option.textContent = String(index + 1).padStart(2, '0') + ' · ' + photo.title.slice(0, 28);
    select.appendChild(option);
  });
  if (photos.some(function (photo) { return photo.id === previousPhotoId; })) select.value = previousPhotoId;
  renderPhotoPickerOptions();
  const current = photos.find(function (photo) { return photo.id === select.value; }) || photos[0];
  if (current) {
    document.getElementById('date-photo-input').value = current.date;
    updateDatePickerText(current.date);
    updateDatePhotoPreview(current);
  } else {
    updateDatePhotoPreview(null);
  }
}

async function savePhotoDate() {
  const select = document.getElementById('date-photo-select');
  const input = document.getElementById('date-photo-input');
  const status = document.getElementById('date-editor-status');
  const photo = photos.find(function (item) { return item.id === select.value; });
  if (!photo || !/^\d{4}-\d{2}-\d{2}$/.test(input.value)) {
    status.textContent = '请选择有效日期';
    return;
  }
  const nextDate = input.value;
  if (photo.isStored) {
    const previousDate = photo.date;
    photo.date = nextDate;
    try {
      const persisted = await persistPhotoRecords([photoLibraryRecord(photo)]);
      const saved = persisted.records[0];
      photo.blob = saved.blob || null;
      photo.dataUrl = saved.dataUrl || null;
    } catch (error) {
      photo.date = previousDate;
      status.textContent = '照片日期保存失败：' + (error && error.message ? error.message : '请重试');
      return;
    }
  } else {
    photo.date = nextDate;
  }
  try {
    const savedDates = JSON.parse(localStorage.getItem('photo-wall-dates') || '{}');
    savedDates[photo.id] = photo.date;
    localStorage.setItem('photo-wall-dates', JSON.stringify(savedDates));
  } catch (error) {
    // The current view still updates if storage is unavailable.
  }
  renderSpaceNodes();
  populateMonths();
  renderArchive();
  currentDate.textContent = accessibleDate(selectedPhoto.date);
  status.textContent = '日期已保存：' + accessibleDate(photo.date);
}

function startDrag(event) {
  if (event.button !== 0) return;
  cancelViewReset();
  event.preventDefault();
  dragging = true;
  dragMoved = false;
  inertiaSpeed = 0;
  dragVector = trackVector(event);
  dragStart = { x: event.clientX, y: event.clientY, time: performance.now(), orientation: orientation.slice(), photoButton: event.target.closest('.space-photo') };
  if (viewport.setPointerCapture && event.pointerId !== undefined) viewport.setPointerCapture(event.pointerId);
}

function moveDrag(event) {
  if (!dragging || !dragStart || event.pointerId === undefined) return;
  const deltaX = event.clientX - dragStart.x;
  const deltaY = event.clientY - dragStart.y;
  if (!dragMoved && Math.hypot(deltaX, deltaY) > 4) {
    dragMoved = true;
    viewport.classList.add('is-dragging');
  }
  if (!dragMoved) return;
  event.preventDefault();
  backgroundTargetX = Math.max(-54, Math.min(54, deltaX * .24));
  backgroundTargetY = Math.max(-42, Math.min(42, deltaY * .24));
  const now = performance.now();
  const previous = dragStart.lastTime || now - 16;
  const elapsed = Math.max(8, now - previous);
  const nextVector = trackVector(event);
  const deltaQuaternion = quaternionBetween(dragVector, nextVector);
  const angle = 2 * Math.acos(Math.min(1, Math.abs(deltaQuaternion[3])));
  inertiaAxis = normalizeVector(deltaQuaternion.slice(0, 3));
  inertiaSpeed = Math.min(.004, angle / elapsed);
  orientation = multiplyQuaternion(deltaQuaternion, orientation);
  dragVector = nextVector;
  dragStart.lastTime = now;
}

function endDrag(event) {
  const wasMoved = dragMoved;
  const clickedPhotoButton = !wasMoved && dragStart && dragStart.photoButton;
  if (dragMoved) {
    suppressClickUntil = performance.now() + 350;
    inertiaSpeed = Math.min(.004, inertiaSpeed);
  } else {
    inertiaSpeed = 0;
  }
  backgroundTargetX = 0;
  backgroundTargetY = 0;
  if (event && viewport.hasPointerCapture(event.pointerId)) viewport.releasePointerCapture(event.pointerId);
  dragging = false;
  dragMoved = false;
  dragStart = null;
  dragVector = null;
  viewport.classList.remove('is-dragging');
  if (clickedPhotoButton && event && event.type === 'pointerup' && performance.now() >= suppressClickUntil) {
    const photo = photos.find(function (item) { return item.id === clickedPhotoButton.dataset.photoId; });
    if (photo) {
      suppressClickUntil = performance.now() + 350;
      openPhoto(photo, clickedPhotoButton.querySelector('img'));
    }
  }
}

async function initializePhotoWall() {
  initGalaxyField();
  document.getElementById('add-photo-date').value = localDateValue(new Date());
  try {
    const storedPhotos = await loadPhotoLibrary();
    photos = storedPhotos.concat(photos);
  } catch (error) {
    document.getElementById('upload-status').textContent = '无法读取本地照片库：' + (error && error.message ? error.message : '请确认浏览器允许本地存储');
  }
  currentDate.textContent = accessibleDate(selectedPhoto.date);
  renderSpaceNodes();
  hideWallLoaderWhenReady();
  populateMonths();
  renderArchive();
  drawCarousel();
  if (adminDialog.open) populateDateEditor();
  window.requestAnimationFrame(animateCarousel);
}

function hideWallLoaderWhenReady() {
  const loader = document.getElementById('wall-loader');
  const image = nodes.querySelector('img');
  const timeout = window.setTimeout(finish, 8000);
  if (!image || image.complete) finish();
  else {
    image.addEventListener('load', finish);
    image.addEventListener('error', finish);
  }

  function finish() {
    window.clearTimeout(timeout);
    if (image) {
      image.removeEventListener('load', finish);
      image.removeEventListener('error', finish);
    }
    loader.classList.add('is-hidden');
  }
}

initializePhotoWall();

document.getElementById('show-all').addEventListener('click', function () { setView('archive'); });
document.getElementById('show-space').addEventListener('click', function () { setView('space'); });
document.getElementById('recenter').addEventListener('click', resetSpaceView);
document.getElementById('open-admin').addEventListener('click', function () { adminDialog.showModal(); });
document.getElementById('open-admin').addEventListener('click', populateDateEditor);
document.getElementById('date-photo-trigger').addEventListener('click', togglePhotoPicker);
document.getElementById('date-picker-trigger').addEventListener('click', toggleDateCalendar);
document.getElementById('calendar-prev').addEventListener('click', function () {
  calendarMonth = new Date(Date.UTC(calendarMonth.getUTCFullYear(), calendarMonth.getUTCMonth() - 1, 1));
  renderDateCalendar();
});
document.getElementById('calendar-next').addEventListener('click', function () {
  calendarMonth = new Date(Date.UTC(calendarMonth.getUTCFullYear(), calendarMonth.getUTCMonth() + 1, 1));
  renderDateCalendar();
});
document.getElementById('calendar-clear').addEventListener('click', function () {
  const input = document.getElementById('date-photo-input');
  input.value = '';
  updateDatePickerText('');
  closeDateCalendar(true);
});
document.getElementById('calendar-today').addEventListener('click', function () {
  const today = localDateValue(new Date());
  document.getElementById('date-photo-input').value = today;
  updateDatePickerText(today);
  closeDateCalendar(true);
});
document.getElementById('date-photo-select').addEventListener('change', function () {
  const photo = photos.find(function (item) { return item.id === this.value; }, this);
  if (photo) {
    document.getElementById('date-photo-input').value = photo.date;
    updateDatePickerText(photo.date);
    updateDatePhotoPreview(photo);
    renderPhotoPickerOptions();
  }
});
document.getElementById('date-photo-menu').addEventListener('keydown', function (event) {
  const options = Array.from(this.querySelectorAll('[role="option"]'));
  const index = options.indexOf(document.activeElement);
  let nextIndex = index;
  if (event.key === 'ArrowDown') nextIndex = Math.min(options.length - 1, index + 1);
  else if (event.key === 'ArrowUp') nextIndex = Math.max(0, index - 1);
  else if (event.key === 'Home') nextIndex = 0;
  else if (event.key === 'End') nextIndex = options.length - 1;
  else if (event.key === 'Escape') {
    event.preventDefault();
    closePhotoPicker(true);
    return;
  } else return;
  event.preventDefault();
  if (options[nextIndex]) options[nextIndex].focus();
});
document.addEventListener('pointerdown', function (event) {
  const target = event.target;
  if (!target.closest('.photo-picker')) closePhotoPicker(false);
  if (!target.closest('.date-picker')) closeDateCalendar(false);
});
document.getElementById('date-photo-preview-button').addEventListener('click', function () {
  const select = document.getElementById('date-photo-select');
  const photo = photos.find(function (item) { return item.id === select.value; });
  if (!photo) return;
  returnToAdminAfterPhoto = true;
  adminPhotoId = photo.id;
  openPhoto(photo);
});
document.getElementById('save-photo-date').addEventListener('click', savePhotoDate);
document.getElementById('photo-upload').addEventListener('change', function (event) { previewLocalPhotos(event.target.files); });
document.getElementById('add-photo-confirm').addEventListener('click', confirmLocalPhotos);
monthFilter.addEventListener('click', function () { setMonthOptionsOpen(monthOptions.inert); });
monthOptions.addEventListener('click', function (event) {
  const option = event.target.closest('button[data-month]');
  if (!option) return;
  archiveMonth = option.dataset.month;
  monthFilterLabel.textContent = option.textContent;
  monthOptions.querySelectorAll('button').forEach(function (button) { button.setAttribute('aria-pressed', String(button === option)); });
  monthFilter.focus();
  setMonthOptionsOpen(false);
  archiveGrid.querySelectorAll('.archive-card').forEach(function (card) { card.hidden = archiveMonth !== 'all' && card.dataset.month !== archiveMonth; });
  refreshRevealObserver();
  updateArchiveCount();
});
document.addEventListener('pointerdown', function (event) {
  if (!monthOptions.inert && !monthFilter.parentElement.contains(event.target)) setMonthOptionsOpen(false);
});
monthFilter.parentElement.addEventListener('focusout', function (event) {
  if (event.relatedTarget && !this.contains(event.relatedTarget)) setMonthOptionsOpen(false);
});
document.querySelectorAll('[data-close-dialog]').forEach(function (button) { button.addEventListener('click', function () { button.closest('dialog').close(); }); });
document.querySelector('.dialog-prev').addEventListener('click', function () { stepDialog(-1); });
document.querySelector('.dialog-next').addEventListener('click', function () { stepDialog(1); });
photoDialog.addEventListener('close', function () {
  if (photoEntrance) photoEntrance.cancel();
  if (!returnToAdminAfterPhoto) return;
  const selectedId = adminPhotoId;
  returnToAdminAfterPhoto = false;
  adminPhotoId = null;
  window.setTimeout(function () {
    populateDateEditor();
    const select = document.getElementById('date-photo-select');
    const photo = photos.find(function (item) { return item.id === selectedId; });
    if (photo) {
      select.value = photo.id;
      document.getElementById('date-photo-input').value = photo.date;
      updateDatePickerText(photo.date);
      updateDatePhotoPreview(photo);
      renderPhotoPickerOptions();
    }
    if (!adminDialog.open) adminDialog.showModal();
  }, 0);
});
photoDialog.addEventListener('click', function (event) { if (event.target === photoDialog) photoDialog.close(); });
document.addEventListener('keydown', function (event) {
  if (event.key === 'Escape') {
    if (!monthOptions.inert && !adminDialog.open && !photoDialog.open) {
      monthFilter.focus();
      setMonthOptionsOpen(false);
      event.preventDefault();
      return;
    }
    if (!document.getElementById('date-photo-menu').hidden) {
      closePhotoPicker(true);
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (!document.getElementById('date-picker-popover').hidden) {
      closeDateCalendar(true);
      event.preventDefault();
      event.stopPropagation();
      return;
    }
  }
  if (!photoDialog.open) return;
  if (event.key === 'ArrowLeft') stepDialog(-1);
  if (event.key === 'ArrowRight') stepDialog(1);
});
viewport.addEventListener('pointerdown', startDrag);
viewport.addEventListener('pointermove', moveDrag);
viewport.addEventListener('pointerup', endDrag);
viewport.addEventListener('pointercancel', endDrag);
viewport.addEventListener('selectstart', function (event) { event.preventDefault(); });
viewport.addEventListener('dragstart', function (event) { event.preventDefault(); });
viewport.addEventListener('wheel', function (event) {
  event.preventDefault();
  cancelViewReset();
  zoom = Math.min(1.12, Math.max(.88, zoom + (event.deltaY < 0 ? .025 : -.025)));
  applyStageTransform();
}, { passive: false });
window.addEventListener('resize', function () {
  cancelViewReset();
  zoom = 1;
  applyStageTransform();
  drawCarousel();
});
