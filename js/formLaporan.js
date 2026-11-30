/**
 * Shared interactive controller for Polije Siaga Lost & Found report forms.
 * Expects window.POLIJE_FORM_CONFIG = { mode: 'lost' | 'found', ticketPrefix: 'HLG' | 'TMN', defaultStatus: '...' }
 */
(function () {
  const cfg = window.POLIJE_FORM_CONFIG || {
    mode: 'lost',
    ticketPrefix: 'HLG',
    defaultStatus: 'Kehilangan'
  };

  // Navbar scroll effect
  const navbar = document.querySelector('.custom-navbar');
  if (navbar) {
    window.addEventListener('scroll', () => {
      navbar.classList.toggle('scrolled', window.scrollY > 20);
    });
  }

  const form = document.getElementById('reportForm');
  const namaBarang = document.getElementById('namaBarang');
  const ciriBarang = document.getElementById('ciriBarang');
  const lokasiInput = document.getElementById('lokasiKejadian');
  const tanggalInput = document.getElementById('tanggalKejadian');
  const waktuInput = document.getElementById('waktuKejadian');
  const namaPelapor = document.getElementById('namaPelapor');
  const identitasPelapor = document.getElementById('identitasPelapor');
  const kontakPelapor = document.getElementById('kontakPelapor');
  const kategoriHidden = document.getElementById('kategoriBarang');

  // Photo upload elements
  const dropzone = document.getElementById('photoDropzone');
  const fileInput = document.getElementById('fileInput');
  const previewBox = document.getElementById('photoPreviewBox');
  const previewUploadImg = document.getElementById('photoPreviewImg');
  const previewFileName = document.getElementById('photoFileName');
  const changePhotoBtn = document.getElementById('changePhotoBtn');
  const removePhotoBtn = document.getElementById('removePhotoBtn');

  // Live preview card elements
  const cardPreviewTitle = document.getElementById('cardPreviewTitle');
  const cardPreviewCiri = document.getElementById('cardPreviewCiri');
  const cardPreviewLocation = document.getElementById('cardPreviewLocation');
  const cardPreviewDate = document.getElementById('cardPreviewDate');
  const cardPreviewCategory = document.getElementById('cardPreviewCategory');
  const cardPreviewImg = document.getElementById('cardPreviewImg');
  const cardPreviewPlaceholder = document.getElementById('cardPreviewPlaceholder');
  const cardPreviewHandover = document.getElementById('cardPreviewHandover');

  // Progress elements
  const progressBar = document.getElementById('formProgressBar');
  const progressText = document.getElementById('formProgressText');

  // Toast helper
  let toastTimer = null;
  function showToast(message) {
    const toast = document.getElementById('psToast');
    const toastText = document.getElementById('psToastText');
    if (!toast || !toastText) return;
    toastText.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
  }

  // Default date & time to today
  if (tanggalInput && !tanggalInput.value) {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    tanggalInput.value = `${yyyy}-${mm}-${dd}`;
  }

  if (waktuInput && !waktuInput.value) {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    waktuInput.value = `${hh}:${min}`;
  }

  function formatIndoDate(dateStr, timeStr) {
    if (!dateStr) return 'Hari ini';
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const formatted = `${parseInt(parts[2], 10)} ${months[parseInt(parts[1], 10) - 1] || parts[1]} ${parts[0]}`;
    return timeStr ? `${formatted}, ${timeStr} WIB` : formatted;
  }

  // Category chips
  let selectedCategoryLabel = 'Elektronik & Gadget';
  document.querySelectorAll('.choice-chip[data-category]').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.choice-chip[data-category]').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      selectedCategoryLabel = chip.getAttribute('data-label') || chip.textContent.trim();
      if (kategoriHidden) kategoriHidden.value = chip.getAttribute('data-category');
      if (cardPreviewCategory) cardPreviewCategory.textContent = selectedCategoryLabel;
      updateProgress();
    });
  });

  // Quick location chips
  document.querySelectorAll('.location-quick-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.location-quick-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      if (lokasiInput) {
        lokasiInput.value = chip.getAttribute('data-location') || chip.textContent.trim();
        lokasiInput.classList.remove('is-invalid');
        syncLivePreview();
      }
    });
  });

  // Handover option cards (found mode)
  let handoverSummary = 'Diserahkan ke Posko Satpam';
  const poskoSelectWrap = document.getElementById('poskoSelectWrap');
  const poskoSelect = document.getElementById('poskoTujuan');
  document.querySelectorAll('.handover-card-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.handover-card-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const mode = btn.getAttribute('data-handover');
      if (poskoSelectWrap) {
        poskoSelectWrap.classList.toggle('d-none', mode !== 'posko');
      }
      if (mode === 'posko' && poskoSelect) {
        handoverSummary = `Diamankan di ${poskoSelect.value}`;
      } else {
        handoverSummary = 'Diamankan sementara oleh penemu';
      }
      if (cardPreviewHandover) cardPreviewHandover.textContent = handoverSummary;
    });
  });

  if (poskoSelect) {
    poskoSelect.addEventListener('change', () => {
      handoverSummary = `Diamankan di ${poskoSelect.value}`;
      if (cardPreviewHandover) cardPreviewHandover.textContent = handoverSummary;
    });
  }

  // Reporter type toggle (Civitas vs Tamu)
  document.querySelectorAll('.reporter-seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.reporter-seg-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const type = btn.getAttribute('data-reporter');
      const labelEl = document.getElementById('identitasLabel');
      if (type === 'civitas') {
        if (labelEl) labelEl.textContent = 'NIM / NIP';
        if (identitasPelapor) identitasPelapor.placeholder = 'Contoh: E41230123';
      } else {
        if (labelEl) labelEl.textContent = 'No. Identitas (KTP / SIM)';
        if (identitasPelapor) identitasPelapor.placeholder = 'Contoh: 3509xxxxxxxxxxxx (opsional)';
      }
    });
  });

  // Photo drag & drop + preview
  let currentPhotoDataUrl = '';
  function handleFile(file) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Pilih file gambar (JPG, PNG, atau WebP)');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('Ukuran foto maksimal 5 MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      currentPhotoDataUrl = e.target.result;
      if (previewUploadImg) previewUploadImg.src = currentPhotoDataUrl;
      if (previewFileName) previewFileName.textContent = file.name;
      if (dropzone) dropzone.classList.add('d-none');
      if (previewBox) previewBox.classList.remove('d-none');

      if (cardPreviewImg && cardPreviewPlaceholder) {
        cardPreviewImg.src = currentPhotoDataUrl;
        cardPreviewImg.classList.remove('d-none');
        cardPreviewPlaceholder.classList.add('d-none');
      }
    };
    reader.readAsDataURL(file);
  }

  function clearPhoto() {
    currentPhotoDataUrl = '';
    if (fileInput) fileInput.value = '';
    if (dropzone) dropzone.classList.remove('d-none');
    if (previewBox) previewBox.classList.add('d-none');
    if (cardPreviewImg && cardPreviewPlaceholder) {
      cardPreviewImg.src = '';
      cardPreviewImg.classList.add('d-none');
      cardPreviewPlaceholder.classList.remove('d-none');
    }
  }

  if (dropzone && fileInput) {
    dropzone.addEventListener('click', () => fileInput.click());
    dropzone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        fileInput.click();
      }
    });
    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('drag-over');
    });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('drag-over'));
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('drag-over');
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleFile(e.dataTransfer.files[0]);
      }
    });
    fileInput.addEventListener('change', () => {
      if (fileInput.files && fileInput.files[0]) {
        handleFile(fileInput.files[0]);
      }
    });
  }

  if (changePhotoBtn && fileInput) {
    changePhotoBtn.addEventListener('click', () => fileInput.click());
  }
  if (removePhotoBtn) {
    removePhotoBtn.addEventListener('click', () => {
      clearPhoto();
      showToast('Foto dihapus');
    });
  }

  // Live preview + completeness meter
  function updateProgress() {
    const requiredFields = [namaBarang, ciriBarang, lokasiInput, tanggalInput, namaPelapor, kontakPelapor].filter(Boolean);
    const filled = requiredFields.filter(el => el.value.trim().length > 0).length;
    const total = requiredFields.length;
    const pct = total ? Math.round((filled / total) * 100) : 0;

    if (progressBar) progressBar.style.width = `${pct}%`;
    if (progressText) progressText.textContent = `${filled} / ${total} bagian wajib terisi`;
  }

  function syncLivePreview() {
    if (cardPreviewTitle) {
      cardPreviewTitle.textContent = (namaBarang && namaBarang.value.trim()) ||
        (cfg.mode === 'lost' ? 'Nama Barang Hilang...' : 'Nama Barang Temuan...');
    }
    if (cardPreviewCiri) {
      cardPreviewCiri.textContent = (ciriBarang && ciriBarang.value.trim()) ||
        'Ciri-ciri khusus barang akan muncul di pratinjau kartu ini.';
    }
    if (cardPreviewLocation) {
      cardPreviewLocation.textContent = (lokasiInput && lokasiInput.value.trim()) || 'Area Kampus Polije';
    }
    if (cardPreviewDate) {
      cardPreviewDate.textContent = formatIndoDate(
        tanggalInput ? tanggalInput.value : '',
        waktuInput ? waktuInput.value : ''
      );
    }
    updateProgress();
  }

  [namaBarang, ciriBarang, lokasiInput, tanggalInput, waktuInput, namaPelapor, kontakPelapor].forEach((el) => {
    if (!el) return;
    el.addEventListener('input', () => {
      el.classList.remove('is-invalid');
      syncLivePreview();
    });
    el.addEventListener('change', syncLivePreview);
  });

  // Form submission -> validation + confirmation receipt modal
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const requiredFields = [namaBarang, ciriBarang, lokasiInput, tanggalInput, namaPelapor, kontakPelapor].filter(Boolean);
      let firstInvalid = null;

      requiredFields.forEach((el) => {
        const valid = el.value.trim().length > 0;
        el.classList.toggle('is-invalid', !valid);
        if (!valid && !firstInvalid) firstInvalid = el;
      });

      if (firstInvalid) {
        firstInvalid.focus();
        firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
        showToast('Lengkapi bagian yang ditandai merah terlebih dahulu');
        return;
      }

      const ticketCode = `PS-${cfg.ticketPrefix}-2026-${Math.floor(1000 + Math.random() * 9000)}`;
      const ticketEl = document.getElementById('modalTicketCode');
      const summaryItemEl = document.getElementById('modalSummaryItem');
      const summaryLocEl = document.getElementById('modalSummaryLocation');
      const summaryStatusEl = document.getElementById('modalSummaryStatus');

      if (ticketEl) ticketEl.textContent = ticketCode;
      if (summaryItemEl) summaryItemEl.textContent = `${namaBarang.value.trim()} (${selectedCategoryLabel})`;
      if (summaryLocEl) summaryLocEl.textContent = `${lokasiInput.value.trim()} • ${formatIndoDate(tanggalInput.value, waktuInput ? waktuInput.value : '')}`;
      if (summaryStatusEl) summaryStatusEl.textContent = cfg.mode === 'found' ? handoverSummary : 'Dalam Pencocokan Posko 24 Jam';

      const modalEl = document.getElementById('successModal');
      if (modalEl && window.bootstrap) {
        const modal = window.bootstrap.Modal.getOrCreateInstance(modalEl);
        modal.show();
      }
    });
  }

  const copyTicketBtn = document.getElementById('copyTicketBtn');
  if (copyTicketBtn) {
    copyTicketBtn.addEventListener('click', async () => {
      const code = document.getElementById('modalTicketCode')?.textContent || '';
      try {
        await navigator.clipboard.writeText(code);
        showToast(`Kode tiket ${code} disalin`);
      } catch (_) {
        showToast(`Kode tiket: ${code}`);
      }
    });
  }

  const resetFormBtn = document.getElementById('resetFormAfterSubmit');
  if (resetFormBtn && form) {
    resetFormBtn.addEventListener('click', () => {
      form.reset();
      clearPhoto();
      document.querySelectorAll('.location-quick-chip').forEach(c => c.classList.remove('active'));
      if (tanggalInput) {
        const now = new Date();
        tanggalInput.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      }
      if (waktuInput) {
        const now = new Date();
        waktuInput.value = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      }
      syncLivePreview();
    });
  }

  // Initial render
  syncLivePreview();
})();
