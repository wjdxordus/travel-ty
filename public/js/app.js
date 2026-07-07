(function () {
  const TRIP_START = '2026-07-31';
  const TRIP_END = '2026-08-05';

  // ---------- Tabs ----------

  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabPanels = document.querySelectorAll('.tab-panel');

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      tabBtns.forEach((b) => b.classList.remove('active'));
      tabPanels.forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
    });
  });

  // ---------- Walking hero animation ----------

  function startWalker(imgEl, name, frameCount) {
    let frame = 1;
    setInterval(() => {
      frame = (frame % frameCount) + 1;
      imgEl.src = `images/${name}-${frame}.png`;
    }, 160);
  }
  startWalker(document.getElementById('walker-chan'), 'chan', 8);
  startWalker(document.getElementById('walker-tae'), 'tae', 8);

  // ---------- Helpers ----------

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str || '';
    return div.innerHTML;
  }

  // ---------- Photos ----------

  const photoInput = document.getElementById('photo-input');
  const previewImg = document.getElementById('preview-img');
  const fileNameEl = document.getElementById('dropzone-text');
  const uploadForm = document.getElementById('upload-form');
  const uploadBtn = document.getElementById('upload-btn');
  const gallery = document.getElementById('gallery');
  const photosEmpty = document.getElementById('photos-empty');
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCaption = document.getElementById('lightbox-caption');
  const lightboxPrev = lightbox.querySelector('.lightbox-prev');
  const lightboxNext = lightbox.querySelector('.lightbox-next');

  let currentPhotos = [];
  let currentPhotoIndex = -1;

  function renderLightboxPhoto() {
    const photo = currentPhotos[currentPhotoIndex];
    if (!photo) return;
    lightboxImg.src = `/uploads/${encodeURIComponent(photo.filename)}`;
    lightboxCaption.textContent = photo.caption || '';
    lightboxCaption.hidden = !photo.caption;
    lightboxPrev.disabled = currentPhotoIndex <= 0;
    lightboxNext.disabled = currentPhotoIndex >= currentPhotos.length - 1;
  }

  function openLightbox(index) {
    currentPhotoIndex = index;
    renderLightboxPhoto();
    lightbox.hidden = false;
  }

  function closeLightbox() {
    lightbox.hidden = true;
    lightboxImg.src = '';
  }

  function showPrevPhoto() {
    if (currentPhotoIndex > 0) {
      currentPhotoIndex -= 1;
      renderLightboxPhoto();
    }
  }

  function showNextPhoto() {
    if (currentPhotoIndex < currentPhotos.length - 1) {
      currentPhotoIndex += 1;
      renderLightboxPhoto();
    }
  }

  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  lightbox.querySelector('.lightbox-close').addEventListener('click', closeLightbox);
  lightboxPrev.addEventListener('click', showPrevPhoto);
  lightboxNext.addEventListener('click', showNextPhoto);
  document.addEventListener('keydown', (e) => {
    if (lightbox.hidden) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') showPrevPhoto();
    if (e.key === 'ArrowRight') showNextPhoto();
  });

  function showPreview(files) {
    if (!files || files.length === 0) return;
    const url = URL.createObjectURL(files[0]);
    previewImg.src = url;
    previewImg.hidden = false;
    fileNameEl.textContent =
      files.length === 1 ? files[0].name : `${files.length}장 선택됨`;
  }

  photoInput.addEventListener('change', () => {
    showPreview(photoInput.files);
  });

  async function loadPhotos() {
    const res = await fetch('/api/photos');
    const photos = await res.json();
    currentPhotos = photos;
    gallery.innerHTML = '';
    photosEmpty.hidden = photos.length > 0;
    photos.forEach((photo, index) => {
      const card = document.createElement('div');
      card.className = 'photo-card';
      card.innerHTML = `
        <img class="photo-thumb" src="/uploads/${encodeURIComponent(photo.filename)}" alt="${escapeHtml(photo.caption)}" />
        <button class="photo-delete" title="삭제">✖</button>
        ${photo.caption ? `<div class="photo-info"><p class="photo-caption">${escapeHtml(photo.caption)}</p></div>` : ''}
      `;
      card.querySelector('.photo-thumb').addEventListener('click', () => {
        openLightbox(index);
      });
      card.querySelector('.photo-delete').addEventListener('click', async (e) => {
        e.stopPropagation();
        if (!confirm('이 사진을 삭제할까요?')) return;
        await fetch(`/api/photos/${photo.id}`, { method: 'DELETE' });
        loadPhotos();
      });
      gallery.appendChild(card);
    });
  }

  uploadForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const files = photoInput.files;
    if (!files || files.length === 0) {
      alert('사진을 선택해주세요!');
      return;
    }
    const formData = new FormData();
    Array.from(files).forEach((file) => formData.append('photo', file));
    formData.append('caption', document.getElementById('caption-input').value);

    uploadBtn.disabled = true;
    uploadBtn.textContent = '업로드 중... 🌀';
    try {
      const res = await fetch('/api/photos', { method: 'POST', body: formData });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || '업로드에 실패했어요.');
      }
      uploadForm.reset();
      previewImg.hidden = true;
      previewImg.src = '';
      fileNameEl.textContent = '선택된 파일 없음';
      await loadPhotos();
    } catch (err) {
      alert(err.message);
    } finally {
      uploadBtn.disabled = false;
      uploadBtn.textContent = '업로드하기 🎈';
    }
  });

  // ---------- Schedule ----------

  const dayTabsEl = document.getElementById('day-tabs');
  const scheduleForm = document.getElementById('schedule-form');
  const scheduleList = document.getElementById('schedule-list');
  const scheduleEmpty = document.getElementById('schedule-empty');
  const startTimeSelect = document.getElementById('start-time');
  const endTimeSelect = document.getElementById('end-time');

  function populateHourSelect(selectEl, includeEmptyOption) {
    selectEl.innerHTML = '';
    if (includeEmptyOption) {
      const emptyOpt = document.createElement('option');
      emptyOpt.value = '';
      emptyOpt.textContent = '종료 시간 없음';
      selectEl.appendChild(emptyOpt);
    }
    for (let h = 0; h < 24; h++) {
      const hh = String(h).padStart(2, '0');
      const opt = document.createElement('option');
      opt.value = `${hh}:00`;
      opt.textContent = `${hh}:00`;
      selectEl.appendChild(opt);
    }
  }
  populateHourSelect(startTimeSelect, false);
  populateHourSelect(endTimeSelect, true);
  startTimeSelect.value = '09:00';

  function tripDates() {
    const dates = [];
    let cur = new Date(`${TRIP_START}T00:00:00`);
    const end = new Date(`${TRIP_END}T00:00:00`);
    while (cur <= end) {
      const y = cur.getFullYear();
      const m = String(cur.getMonth() + 1).padStart(2, '0');
      const d = String(cur.getDate()).padStart(2, '0');
      dates.push(`${y}-${m}-${d}`);
      cur.setDate(cur.getDate() + 1);
    }
    return dates;
  }

  function formatDayLabel(dateStr) {
    const d = new Date(`${dateStr}T00:00:00`);
    const weekday = ['일', '월', '화', '수', '목', '금', '토'][d.getDay()];
    return `${d.getMonth() + 1}/${d.getDate()} (${weekday})`;
  }

  const allDates = tripDates();
  let selectedDate = allDates.includes(todayStr()) ? todayStr() : allDates[0];

  function todayStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function renderDayTabs() {
    dayTabsEl.innerHTML = '';
    allDates.forEach((date) => {
      const btn = document.createElement('button');
      btn.className = 'day-tab-btn' + (date === selectedDate ? ' active' : '');
      btn.textContent = formatDayLabel(date);
      btn.addEventListener('click', () => {
        selectedDate = date;
        renderDayTabs();
        loadSchedules();
      });
      dayTabsEl.appendChild(btn);
    });
  }

  function formatTimeRange(start, end) {
    return end ? `${start} - ${end}` : start;
  }

  async function loadSchedules() {
    const res = await fetch(`/api/schedules?date=${encodeURIComponent(selectedDate)}`);
    const items = await res.json();
    scheduleList.innerHTML = '';
    scheduleEmpty.hidden = items.length > 0;
    items.forEach((item) => {
      const el = document.createElement('div');
      el.className = 'schedule-item';
      el.innerHTML = `
        <div class="schedule-time">${formatTimeRange(item.start_time, item.end_time)}</div>
        <div class="schedule-body">
          <p class="schedule-title">${escapeHtml(item.title)}</p>
          ${item.memo ? `<p class="schedule-memo">${escapeHtml(item.memo)}</p>` : ''}
        </div>
        <button class="schedule-delete" title="삭제">✖</button>
      `;
      el.querySelector('.schedule-delete').addEventListener('click', async () => {
        if (!confirm('이 일정을 삭제할까요?')) return;
        await fetch(`/api/schedules/${item.id}`, { method: 'DELETE' });
        loadSchedules();
      });
      scheduleList.appendChild(el);
    });
  }

  scheduleForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = {
      date: selectedDate,
      start_time: document.getElementById('start-time').value,
      end_time: document.getElementById('end-time').value || null,
      title: document.getElementById('schedule-title').value,
      memo: document.getElementById('schedule-memo').value,
    };
    const res = await fetch('/api/schedules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const err = await res.json();
      alert(err.error || '일정 등록에 실패했어요.');
      return;
    }
    scheduleForm.reset();
    startTimeSelect.value = '09:00';
    endTimeSelect.value = '';
    loadSchedules();
  });

  renderDayTabs();

  // ---------- Init ----------
  loadPhotos();
  loadSchedules();
})();
