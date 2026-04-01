/* =========================================
   PORTFOLIO — MAIN JS
   ========================================= */

// ─── ESTADO ───────────────────────────────
let data = null;
let activeFilter = 'todos';
let openModal = null;

// ─── INIT ─────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  await loadContent();
  initCursor();
  initNav();
  initReveal();
});

async function loadContent() {
  try {
    // Ruta relativa: funciona tanto en localhost como en GitHub Pages /repo/
    const r = await fetch(`./content.json?t=${Date.now()}`);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    data = await r.json();
    renderAll();
  } catch (e) {
    console.warn('No se pudo cargar content.json:', e);
    document.getElementById('projects-container').innerHTML =
      '<p style="color:#B84040;font-family:monospace;font-size:0.8rem">Error cargando content.json — revisá la consola</p>';
  }
}

function renderAll() {
  renderHero();
  renderProjects();
  renderAbout();
  renderBlog();
  renderContact();
  renderFooter();
  // Re-init reveal after rendering
  setTimeout(initReveal, 50);
}

// ─── HERO ─────────────────────────────────
function renderHero() {
  const d = data.designer;
  document.title = `${d.name} — ${data.site.title}`;

  const nameEl = document.getElementById('hero-name');
  const taglineEl = document.getElementById('hero-tagline');
  if (nameEl) nameEl.textContent = d.name;
  if (taglineEl) taglineEl.textContent = d.tagline;
}

// ─── PROYECTOS ────────────────────────────
function renderProjects() {
  const container = document.getElementById('projects-container');
  if (!container) return;

  const categories = ['todos', ...new Set(data.projects.map(p => p.category))];
  renderFilters(categories);
  renderProjectCards(container, data.projects);
}

function renderFilters(categories) {
  const bar = document.getElementById('filter-bar');
  if (!bar) return;
  bar.innerHTML = categories.map(c =>
    `<button class="filter-btn${c === 'todos' ? ' active' : ''}" data-cat="${c}">
      ${c.charAt(0).toUpperCase() + c.slice(1)}
    </button>`
  ).join('');
  bar.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      activeFilter = btn.dataset.cat;
      bar.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const filtered = activeFilter === 'todos'
        ? data.projects
        : data.projects.filter(p => p.category === activeFilter);
      renderProjectCards(document.getElementById('projects-container'), filtered);
    });
  });
}

function renderProjectCards(container, projects) {
  // Alternating layout: big-small, small-big, half-half
  const layouts = [
    ['col-7','col-5'],
    ['col-5','col-7'],
    ['col-6','col-6'],
    ['col-4','col-8'],
  ];

  let html = '';
  projects.forEach((p, i) => {
    const pair = layouts[Math.floor(i / 2) % layouts.length];
    const cls = pair[i % 2];
    html += `
      <article class="project-card ${cls} reveal" data-id="${p.id}" style="transition-delay:${(i%4)*0.08}s">
        ${p.image ? `<img class="project-img" src="${p.image}" alt="${p.title}" loading="lazy">` : ''}
        <div class="project-overlay">
          <div class="project-overlay-cat">${p.category}</div>
          <div class="project-overlay-title">${p.title}</div>
        </div>
        <div class="project-meta">
          <span class="project-meta-title">${p.title}</span>
          <span class="project-meta-year">${p.year}</span>
        </div>
      </article>`;
  });

  container.innerHTML = html;
  container.querySelectorAll('.project-card').forEach(card => {
    card.addEventListener('click', () => {
      const project = data.projects.find(p => p.id === card.dataset.id);
      if (project) openProjectModal(project);
    });
  });

  setTimeout(() => {
    container.querySelectorAll('.reveal').forEach(el => {
      el.classList.add('visible');
    });
  }, 30);
}

function openProjectModal(p) {
  const overlay = document.getElementById('modal-overlay');
  overlay.innerHTML = `
    <div class="modal">
      <button class="modal-close" id="modal-close-btn">✕</button>
      ${p.image ? `<img class="modal-img" src="${p.image}" alt="${p.title}">` : ''}
      <div class="modal-body">
        <div class="modal-cat">${p.category} — ${p.year}</div>
        <h3 class="modal-title">${p.title}</h3>
        <p class="modal-desc">${p.description}</p>
        ${p.tags?.length ? `<div class="modal-tags">${p.tags.map(t=>`<span class="modal-tag">${t}</span>`).join('')}</div>` : ''}
      </div>
    </div>`;
  overlay.classList.add('open');
  openModal = overlay;
  document.getElementById('modal-close-btn').addEventListener('click', closeModal);
  overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(); });
}

function closeModal() {
  if (openModal) {
    openModal.classList.remove('open');
    setTimeout(() => { if (openModal) openModal.innerHTML = ''; }, 400);
    openModal = null;
  }
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

// ─── SOBRE MÍ ─────────────────────────────
function renderAbout() {
  const d = data.designer;
  const nameEl = document.getElementById('about-name');
  const bioEl = document.getElementById('about-bio');
  const photoEl = document.getElementById('about-photo');
  const locEl = document.getElementById('about-location');
  const socialEl = document.getElementById('about-social');

  if (nameEl) nameEl.textContent = d.name;
  if (bioEl) bioEl.textContent = d.bio;
  if (locEl) locEl.textContent = d.location || '';

  if (photoEl) {
    if (d.photo) {
      photoEl.innerHTML = `<img src="${d.photo}" alt="${d.name}">`;
    } else {
      photoEl.innerHTML = `<div class="about-photo-placeholder">${d.name.charAt(0)}</div>`;
    }
  }

  if (socialEl && d.social) {
    const links = Object.entries(d.social)
      .filter(([, v]) => v)
      .map(([k, v]) => `<a href="${v}" target="_blank" rel="noopener">${k}</a>`);
    socialEl.innerHTML = links.join('');
  }

  const emailEl = document.getElementById('about-email');
  if (emailEl) emailEl.href = `mailto:${d.email}`;
}

// ─── BLOG ─────────────────────────────────
function renderBlog() {
  const container = document.getElementById('blog-container');
  if (!container || !data.blog?.length) return;

  container.innerHTML = data.blog.map((post, i) => `
    <article class="blog-card reveal" data-id="${post.id}" style="transition-delay:${i*0.1}s">
      <div class="blog-date">${formatDate(post.date)}</div>
      <h3 class="blog-title">${post.title}</h3>
      <p class="blog-excerpt">${post.excerpt}</p>
      <span class="blog-read-more">Leer</span>
    </article>`
  ).join('');

  container.querySelectorAll('.blog-card').forEach(card => {
    card.addEventListener('click', () => {
      const post = data.blog.find(p => p.id === card.dataset.id);
      if (post) openBlogModal(post);
    });
  });
}

function openBlogModal(post) {
  const overlay = document.getElementById('modal-overlay');
  overlay.innerHTML = `
    <div class="modal">
      <button class="modal-close" id="modal-close-btn">✕</button>
      <div class="modal-body">
        <div class="blog-modal-date">${formatDate(post.date)}</div>
        <h3 class="blog-modal-title">${post.title}</h3>
        <div class="blog-modal-content">${post.content.split('\n').map(p=>`<p>${p}</p>`).join('')}</div>
      </div>
    </div>`;
  overlay.classList.add('open');
  openModal = overlay;
  document.getElementById('modal-close-btn').addEventListener('click', closeModal);
  overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(); });
}

// ─── CONTACTO ─────────────────────────────
function renderContact() {
  const d = data.designer;
  const emailLink = document.getElementById('contact-email');
  if (emailLink) {
    emailLink.href = `mailto:${d.email}`;
    emailLink.textContent = d.email;
  }
  const form = document.getElementById('contact-form');
  if (form && data.site.formspree_id && data.site.formspree_id !== 'TU_ID_FORMSPREE') {
    form.action = `https://formspree.io/f/${data.site.formspree_id}`;
  }
}

// ─── FOOTER ───────────────────────────────
function renderFooter() {
  const nameEl = document.getElementById('footer-name');
  if (nameEl) nameEl.textContent = data.designer.name;
  const yearEl = document.getElementById('footer-year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
}

// ─── CURSOR ───────────────────────────────
function initCursor() {
  if (window.matchMedia('(hover: none)').matches) return;
  const dot = document.querySelector('.cursor');
  const ring = document.querySelector('.cursor-follower');
  if (!dot || !ring) return;

  let mx = 0, my = 0, rx = 0, ry = 0;
  document.addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY;
    dot.style.transform = `translate(${mx}px, ${my}px) translate(-50%,-50%)`;
  });

  function animRing() {
    rx += (mx - rx) * 0.12;
    ry += (my - ry) * 0.12;
    ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%,-50%)`;
    requestAnimationFrame(animRing);
  }
  animRing();

  document.querySelectorAll('a, button, .project-card, .blog-card').forEach(el => {
    el.addEventListener('mouseenter', () => {
      dot.style.transform += ' scale(2)';
      ring.style.opacity = '0.3';
      ring.style.transform += ' scale(1.5)';
    });
    el.addEventListener('mouseleave', () => {
      ring.style.opacity = '0.5';
    });
  });
}

// ─── NAVEGACIÓN ───────────────────────────
function initNav() {
  const nav = document.getElementById('nav');
  window.addEventListener('scroll', () => {
    nav.classList.toggle('scrolled', window.scrollY > 60);
  });

  const toggle = document.querySelector('.nav-toggle');
  const links = document.querySelector('.nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', () => links.classList.toggle('open'));
    links.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => links.classList.remove('open'));
    });
  }
}

// ─── REVEAL ON SCROLL ─────────────────────
function initReveal() {
  const els = document.querySelectorAll('.reveal:not(.visible)');
  if (!els.length) return;
  const obs = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        obs.unobserve(e.target);
      }
    });
  }, { threshold: 0.1 });
  els.forEach(el => obs.observe(el));
}

// ─── UTILIDADES ───────────────────────────
function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' });
}
