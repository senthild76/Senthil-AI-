(() => {
  // ── State ──
  let activeYear = 'all';
  let searchQuery = '';
  let sortOrder = 'az';

  // ── Lightbox state ──
  let lbImages = [];
  let lbIndex = 0;

  // ── DOM refs ──
  const grid = document.getElementById('grid');
  const searchInput = document.getElementById('search');
  const sortSelect = document.getElementById('sort');
  const themeToggle = document.getElementById('themeToggle');
  const resultCount = document.getElementById('resultCount');
  const lightbox = document.getElementById('lightbox');
  const lbImg = document.getElementById('lbImg');
  const lbName = document.getElementById('lbName');
  const lbSci = document.getElementById('lbSci');
  const lbCounter = document.getElementById('lbCounter');

  // ── Theme ──
  const savedTheme = localStorage.getItem('ssky-theme') || 'light';
  setTheme(savedTheme);

  themeToggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    setTheme(current === 'dark' ? 'light' : 'dark');
  });

  function setTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    themeToggle.textContent = t === 'dark' ? '☀️' : '🌙';
    localStorage.setItem('ssky-theme', t);
  }

  // ── Year buttons ──
  document.querySelectorAll('.year-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      activeYear = btn.dataset.year;
      document.querySelectorAll('.year-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      render();
    });
  });

  // ── Search ──
  searchInput.addEventListener('input', e => {
    searchQuery = e.target.value.toLowerCase().trim();
    render();
  });

  // ── Sort ──
  sortSelect.addEventListener('change', e => {
    sortOrder = e.target.value;
    render();
  });

  // ── Filter & sort ──
  function getFiltered() {
    let list = SPECIES_DATA.filter(s => s.primary !== null);

    if (activeYear !== 'all') {
      list = list.filter(s => String(s.year) === activeYear);
    }

    if (searchQuery) {
      list = list.filter(s =>
        s.commonName.toLowerCase().includes(searchQuery) ||
        s.scientificName.toLowerCase().includes(searchQuery)
      );
    }

    list.sort((a, b) => {
      if (sortOrder === 'az') return a.commonName.localeCompare(b.commonName);
      if (sortOrder === 'za') return b.commonName.localeCompare(a.commonName);
      if (sortOrder === 'newest') return b.year - a.year;
      if (sortOrder === 'oldest') return a.year - b.year;
      if (sortOrder === 'most')   return (b.extras.length + 1) - (a.extras.length + 1);
      return 0;
    });

    return list;
  }

  // ── Render ──
  function render() {
    const list = getFiltered();
    resultCount.textContent = `${list.length} species`;
    grid.innerHTML = '';

    if (list.length === 0) {
      grid.innerHTML = `
        <div class="empty-state">
          <div class="icon">🔍</div>
          <h3>No species found</h3>
          <p>Try a different search term or year filter.</p>
        </div>`;
      return;
    }

    list.forEach(species => {
      const allImages = [species.primary, ...species.extras];
      const card = document.createElement('div');
      card.className = 'card';

      const hasExtras = species.extras.length > 0;
      const totalPhotos = allImages.length;

      card.innerHTML = `
        <div class="card-img-wrap" data-images='${JSON.stringify(allImages)}' data-name="${escHtml(species.commonName)}" data-sci="${escHtml(species.scientificName)}">
          <img src="${imgUrl(species.primary)}" alt="${escHtml(species.commonName)}" loading="lazy">
          ${totalPhotos > 1 ? `<span class="photo-count-badge">📷 ${totalPhotos}</span>` : ''}
          <div class="card-img-overlay">
            <button class="view-full-btn">View fullscreen</button>
          </div>
        </div>
        <div class="card-body">
          <div class="card-name">${escHtml(species.commonName)}</div>
          <div class="card-sci">${escHtml(species.scientificName)}</div>
          <div class="card-meta">
            <span class="year-tag">${species.year}</span>
          </div>
          ${hasExtras ? `
          <button class="gallery-toggle" data-open="false">
            <span class="chevron">▾</span> Show ${species.extras.length} more photo${species.extras.length > 1 ? 's' : ''}
          </button>
          <div class="gallery-grid">
            ${species.extras.map(id => `
              <div class="gallery-thumb" data-images='${JSON.stringify(allImages)}' data-idx="${allImages.indexOf(id)}" data-name="${escHtml(species.commonName)}" data-sci="${escHtml(species.scientificName)}">
                <img src="${imgUrl(id)}" alt="${escHtml(species.commonName)}" loading="lazy">
              </div>
            `).join('')}
          </div>` : ''}
        </div>`;

      grid.appendChild(card);
    });

    bindCardEvents();
  }

  function escHtml(s) {
    return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  // ── Card events ──
  function bindCardEvents() {
    // Primary image click → lightbox at index 0
    document.querySelectorAll('.card-img-wrap').forEach(wrap => {
      wrap.addEventListener('click', e => {
        if (e.target.classList.contains('view-full-btn') || wrap.contains(e.target)) {
          openLightbox(
            JSON.parse(wrap.dataset.images),
            0,
            wrap.dataset.name,
            wrap.dataset.sci
          );
        }
      });
    });

    // Gallery thumbs
    document.querySelectorAll('.gallery-thumb').forEach(thumb => {
      thumb.addEventListener('click', () => {
        openLightbox(
          JSON.parse(thumb.dataset.images),
          parseInt(thumb.dataset.idx),
          thumb.dataset.name,
          thumb.dataset.sci
        );
      });
    });

    // Gallery toggle
    document.querySelectorAll('.gallery-toggle').forEach(btn => {
      btn.addEventListener('click', () => {
        const isOpen = btn.dataset.open === 'true';
        const galleryGrid = btn.nextElementSibling;
        btn.dataset.open = !isOpen;
        btn.classList.toggle('open', !isOpen);
        galleryGrid.classList.toggle('open', !isOpen);
        const count = galleryGrid.querySelectorAll('.gallery-thumb').length;
        if (isOpen) {
          btn.innerHTML = `<span class="chevron">▾</span> Show ${count} more photo${count > 1 ? 's' : ''}`;
        } else {
          btn.innerHTML = `<span class="chevron">▾</span> Hide extra photos`;
          btn.classList.add('open');
        }
      });
    });
  }

  // ── Lightbox ──
  function openLightbox(images, index, name, sci) {
    lbImages = images;
    lbIndex = index;
    lbName.textContent = name;
    lbSci.textContent = sci;
    updateLightboxImg();
    lightbox.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    lightbox.classList.remove('active');
    document.body.style.overflow = '';
    lbImg.src = '';
  }

  function updateLightboxImg() {
    lbImg.src = imgUrl(lbImages[lbIndex]);
    lbCounter.textContent = `${lbIndex + 1} / ${lbImages.length}`;
  }

  document.getElementById('lbClose').addEventListener('click', closeLightbox);
  document.getElementById('lbPrev').addEventListener('click', () => {
    lbIndex = (lbIndex - 1 + lbImages.length) % lbImages.length;
    updateLightboxImg();
  });
  document.getElementById('lbNext').addEventListener('click', () => {
    lbIndex = (lbIndex + 1) % lbImages.length;
    updateLightboxImg();
  });

  lightbox.addEventListener('click', e => {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener('keydown', e => {
    if (!lightbox.classList.contains('active')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') { lbIndex = (lbIndex - 1 + lbImages.length) % lbImages.length; updateLightboxImg(); }
    if (e.key === 'ArrowRight') { lbIndex = (lbIndex + 1) % lbImages.length; updateLightboxImg(); }
  });

  // ── Init ──
  render();
})();
