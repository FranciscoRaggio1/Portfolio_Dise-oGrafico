/* =========================================
   PORTFOLIO ADMIN — GITHUB API MANAGER
   ========================================= */

// ─── ESTADO ───────────────────────────────
let cfg = null;   // { token, owner, repo, branch }
let content = null;  // parsed content.json
let contentSHA = null; // SHA del archivo en GitHub
let currentPage = 'dashboard';
let editingId = null;  // ID del item que se está editando

// ─── INIT ─────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  loadConfig();
  setupLoginForm();
  setupNav();
});

// ─── CONFIG (localStorage) ────────────────
function loadConfig() {
  const saved = localStorage.getItem('portfolio_cfg');
  if (saved) {
    cfg = JSON.parse(saved);
    startApp();
  }
}

function saveConfig(data) {
  cfg = data;
  localStorage.setItem('portfolio_cfg', JSON.stringify(cfg));
}

function logout() {
  localStorage.removeItem('portfolio_cfg');
  location.reload();
}

// ─── LOGIN ────────────────────────────────
function setupLoginForm() {
  const form = document.getElementById('login-form');
  if (!form) return;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const token = document.getElementById('f-token').value.trim();
    const owner = document.getElementById('f-owner').value.trim();
    const repo  = document.getElementById('f-repo').value.trim();
    const branch = document.getElementById('f-branch').value.trim() || 'main';

    const btn = form.querySelector('button[type=submit]');
    btn.textContent = 'Verificando...';
    btn.disabled = true;

    const ok = await testConnection(token, owner, repo);
    if (ok) {
      saveConfig({ token, owner, repo, branch });
      startApp();
    } else {
      btn.textContent = 'Conectar';
      btn.disabled = false;
      showToast('No se pudo conectar. Verificá el token y el repo.', 'error');
    }
  });
}

async function testConnection(token, owner, repo) {
  try {
    const r = await ghFetch(`https://api.github.com/repos/${owner}/${repo}`, token);
    return r.ok;
  } catch { return false; }
}

// ─── APP INIT ─────────────────────────────
async function startApp() {
  document.getElementById('login-screen').style.display = 'none';
  const app = document.getElementById('app');
  app.classList.add('active');

  // Actualizar sidebar
  document.getElementById('sidebar-repo').innerHTML =
    `<strong>${cfg.owner}/${cfg.repo}</strong><br>${cfg.branch}`;

  showSaving('Cargando contenido...');
  const ok = await fetchContent();
  hideSaving();

  if (!ok) {
    showToast('No se encontró content.json en el repo.', 'error');
    return;
  }

  navigate('dashboard');
}

// ─── GITHUB API ───────────────────────────
function ghFetch(url, token, options = {}) {
  return fetch(url, {
    ...options,
    headers: {
      'Authorization': `Bearer ${token || cfg.token}`,
      'Accept': 'application/vnd.github.v3+json',
      'Content-Type': 'application/json',
      ...options.headers
    }
  });
}

async function fetchContent() {
  try {
    const r = await ghFetch(
      `https://api.github.com/repos/${cfg.owner}/${cfg.repo}/contents/content.json?ref=${cfg.branch}`
    );
    if (!r.ok) return false;
    const data = await r.json();
    contentSHA = data.sha;
    content = JSON.parse(atob(data.content.replace(/\n/g, '')));
    return true;
  } catch (e) {
    console.error(e);
    return false;
  }
}

async function saveContent() {
  showSaving('Guardando en GitHub...');
  try {
    const body = {
      message: `Admin: actualización de contenido ${new Date().toISOString()}`,
      content: btoa(unescape(encodeURIComponent(JSON.stringify(content, null, 2)))),
      branch: cfg.branch,
      sha: contentSHA
    };
    const r = await ghFetch(
      `https://api.github.com/repos/${cfg.owner}/${cfg.repo}/contents/content.json`,
      cfg.token,
      { method: 'PUT', body: JSON.stringify(body) }
    );
    if (r.ok) {
      const data = await r.json();
      contentSHA = data.content.sha;
      hideSaving();
      showToast('Guardado exitosamente ✓', 'success');
      return true;
    } else {
      throw new Error(await r.text());
    }
  } catch (e) {
    hideSaving();
    console.error(e);
    showToast('Error al guardar: ' + e.message, 'error');
    return false;
  }
}

// Sube una imagen al repo en /images/ y devuelve la URL pública
async function uploadImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result.split(',')[1];
      const filename = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const path = `images/${filename}`;

      try {
        // Verificar si ya existe
        let sha = undefined;
        const check = await ghFetch(
          `https://api.github.com/repos/${cfg.owner}/${cfg.repo}/contents/${path}`
        );
        if (check.ok) { const d = await check.json(); sha = d.sha; }

        const body = {
          message: `Upload image: ${filename}`,
          content: base64,
          branch: cfg.branch,
          ...(sha && { sha })
        };

        const r = await ghFetch(
          `https://api.github.com/repos/${cfg.owner}/${cfg.repo}/contents/${path}`,
          cfg.token,
          { method: 'PUT', body: JSON.stringify(body) }
        );

        if (r.ok) {
          const publicURL = `https://raw.githubusercontent.com/${cfg.owner}/${cfg.repo}/${cfg.branch}/${path}`;
          resolve(publicURL);
        } else {
          reject(new Error('Error al subir imagen'));
        }
      } catch(e) { reject(e); }
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// ─── NAVEGACIÓN ───────────────────────────
function setupNav() {
  document.querySelectorAll('[data-page]').forEach(el => {
    el.addEventListener('click', () => navigate(el.dataset.page));
  });
}

function navigate(page) {
  currentPage = page;
  editingId = null;

  document.querySelectorAll('.nav-item').forEach(el => {
    el.classList.toggle('active', el.dataset.page === page);
  });

  const titles = {
    dashboard: 'Dashboard',
    projects: 'Proyectos',
    'project-edit': 'Proyecto',
    blog: 'Blog',
    'blog-edit': 'Post',
    about: 'Sobre mí',
    settings: 'Configuración'
  };
  document.getElementById('topbar-title').textContent = titles[page] || page;

  const area = document.getElementById('page-content');
  switch(page) {
    case 'dashboard':   renderDashboard(area); break;
    case 'projects':    renderProjectsList(area); break;
    case 'project-edit': renderProjectForm(area); break;
    case 'blog':        renderBlogList(area); break;
    case 'blog-edit':   renderBlogForm(area); break;
    case 'about':       renderAboutForm(area); break;
    case 'settings':    renderSettings(area); break;
  }
}

// ─── DASHBOARD ────────────────────────────
function renderDashboard(area) {
  const d = content.designer;
  area.innerHTML = `
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-number">${content.projects?.length || 0}</div>
        <div class="stat-label">Proyectos</div>
      </div>
      <div class="stat-card">
        <div class="stat-number">${content.blog?.length || 0}</div>
        <div class="stat-label">Posts</div>
      </div>
      <div class="stat-card">
        <div class="stat-number">${content.projects?.filter(p=>p.featured).length || 0}</div>
        <div class="stat-label">Destacados</div>
      </div>
    </div>

    <div class="dashboard-info">
      <h3>Sitio publicado</h3>
      <dl>
        <div class="info-row">
          <dt>URL</dt>
          <dd><a href="https://${cfg.owner}.github.io/${cfg.repo}" target="_blank" rel="noopener">
            ${cfg.owner}.github.io/${cfg.repo} ↗
          </a></dd>
        </div>
        <div class="info-row">
          <dt>Diseñador</dt>
          <dd>${d.name}</dd>
        </div>
        <div class="info-row">
          <dt>Email</dt>
          <dd>${d.email || '—'}</dd>
        </div>
        <div class="info-row">
          <dt>Repositorio</dt>
          <dd><a href="https://github.com/${cfg.owner}/${cfg.repo}" target="_blank">
            ${cfg.owner}/${cfg.repo} ↗
          </a></dd>
        </div>
        <div class="info-row">
          <dt>Rama</dt>
          <dd>${cfg.branch}</dd>
        </div>
      </dl>
    </div>

    <p style="color:var(--muted);font-size:0.8rem;margin-top:1.25rem">
      Los cambios se publican automáticamente en 1–3 minutos después de guardar.
    </p>`;
}

// ─── PROYECTOS LISTA ──────────────────────
function renderProjectsList(area) {
  const projects = content.projects || [];
  area.innerHTML = `
    <div class="list-header">
      <h2 style="font-size:1rem;font-weight:500">Todos los proyectos (${projects.length})</h2>
      <button class="btn btn-accent" onclick="newProject()">+ Nuevo proyecto</button>
    </div>
    <div class="items-list" id="projects-list">
      ${projects.length === 0 ? '<p style="color:var(--muted);font-size:0.85rem">No hay proyectos aún. ¡Creá el primero!</p>' :
        projects.map(p => `
          <div class="item-row" data-id="${p.id}">
            ${p.image
              ? `<img class="item-thumb" src="${p.image}" alt="${p.title}" onerror="this.style.display='none'">`
              : `<div class="item-thumb-placeholder">🖼</div>`}
            <div class="item-info">
              <div class="item-title">${p.title}</div>
              <div class="item-meta">${p.category} · ${p.year} ${p.featured ? '· <span style="color:var(--accent)">★ Destacado</span>' : ''}</div>
            </div>
            <div class="item-actions">
              <button class="btn btn-outline btn-sm" onclick="editProject('${p.id}')">Editar</button>
              <button class="btn btn-danger btn-sm" onclick="deleteProject('${p.id}')">Borrar</button>
            </div>
          </div>`).join('')}
    </div>`;
}

function newProject() {
  editingId = null;
  navigate('project-edit');
}

function editProject(id) {
  editingId = id;
  navigate('project-edit');
}

async function deleteProject(id) {
  if (!confirm('¿Seguro que querés borrar este proyecto?')) return;
  content.projects = content.projects.filter(p => p.id !== id);
  const ok = await saveContent();
  if (ok) navigate('projects');
}

// ─── PROYECTO FORM ────────────────────────
function renderProjectForm(area) {
  const isNew = !editingId;
  const p = isNew ? {
    id: '', title: '', category: '', description: '',
    year: new Date().getFullYear().toString(),
    image: '', featured: false, tags: []
  } : content.projects.find(x => x.id === editingId);

  if (!p) { navigate('projects'); return; }

  const categories = [...new Set((content.projects || []).map(x => x.category).filter(Boolean))];

  area.innerHTML = `
    <div style="margin-bottom:1.25rem">
      <button class="btn btn-outline btn-sm" onclick="navigate('projects')">← Volver</button>
    </div>
    <div class="form-card">
      <h2>${isNew ? 'Nuevo proyecto' : 'Editar proyecto'}</h2>
      <p class="form-sub">${isNew ? 'Completá los datos del nuevo trabajo.' : `Editando: <strong>${p.title}</strong>`}</p>

      <div class="form-row">
        <label>Título *</label>
        <input type="text" id="p-title" value="${esc(p.title)}" placeholder="Nombre del proyecto">
      </div>

      <div class="form-cols">
        <div class="form-row">
          <label>Categoría *</label>
          <input type="text" id="p-category" value="${esc(p.category)}"
            placeholder="Branding, Editorial, etc."
            list="cat-list">
          <datalist id="cat-list">
            ${categories.map(c => `<option value="${esc(c)}">`).join('')}
          </datalist>
        </div>
        <div class="form-row">
          <label>Año</label>
          <input type="number" id="p-year" value="${p.year}" min="2000" max="2099">
        </div>
      </div>

      <div class="form-row">
        <label>Descripción</label>
        <textarea id="p-desc" rows="4">${esc(p.description)}</textarea>
      </div>

      <div class="form-row">
        <label>Imagen principal</label>
        ${p.image ? `<img class="img-preview" id="p-img-preview" src="${p.image}" alt="preview">` :
          `<img class="img-preview" id="p-img-preview" src="" alt="preview" style="display:none">`}
        <div class="img-upload-area" id="p-img-drop">
          <div class="img-upload-icon">📁</div>
          <div class="img-upload-text">Arrastrá o hacé clic para subir</div>
          <div class="img-upload-sub">PNG, JPG, WEBP — Se sube al repositorio</div>
          <input type="file" id="p-img-file" accept="image/*" style="display:none">
        </div>
        <div class="img-or">— o pegá una URL —</div>
        <input type="url" id="p-img-url" value="${esc(p.image)}" placeholder="https://...">
      </div>

      <div class="form-row">
        <label>Tags (Enter para agregar)</label>
        <div class="tags-input-wrap" id="tags-wrap">
          ${(p.tags || []).map(t => tagChip(t)).join('')}
          <input class="tags-input" id="tags-input" type="text" placeholder="Escribí un tag...">
        </div>
      </div>

      <div class="form-row">
        <label class="checkbox-row">
          <input type="checkbox" id="p-featured" ${p.featured ? 'checked' : ''}>
          Proyecto destacado (aparece primero)
        </label>
      </div>

      <div class="form-actions">
        <button class="btn btn-primary" onclick="saveProject(${isNew}, '${p.id}')">
          ${isNew ? 'Crear proyecto' : 'Guardar cambios'}
        </button>
        <button class="btn btn-outline" onclick="navigate('projects')">Cancelar</button>
      </div>
    </div>`;

  // Image file upload
  const dropArea = document.getElementById('p-img-drop');
  const fileInput = document.getElementById('p-img-file');
  dropArea.addEventListener('click', () => fileInput.click());
  dropArea.addEventListener('dragover', e => { e.preventDefault(); dropArea.classList.add('drag-over'); });
  dropArea.addEventListener('dragleave', () => dropArea.classList.remove('drag-over'));
  dropArea.addEventListener('drop', e => {
    e.preventDefault();
    dropArea.classList.remove('drag-over');
    const file = e.dataTransfer.files[0];
    if (file) handleImageFile(file);
  });
  fileInput.addEventListener('change', () => {
    if (fileInput.files[0]) handleImageFile(fileInput.files[0]);
  });

  // URL input preview
  document.getElementById('p-img-url').addEventListener('input', e => {
    const preview = document.getElementById('p-img-preview');
    preview.src = e.target.value;
    preview.style.display = e.target.value ? 'block' : 'none';
  });

  // Tags
  setupTagsInput();
}

async function handleImageFile(file) {
  showToast('Subiendo imagen...', '');
  showSaving('Subiendo imagen al repositorio...');
  try {
    const url = await uploadImage(file);
    document.getElementById('p-img-url').value = url;
    const preview = document.getElementById('p-img-preview');
    preview.src = url;
    preview.style.display = 'block';
    hideSaving();
    showToast('Imagen subida ✓', 'success');
  } catch(e) {
    hideSaving();
    showToast('Error al subir: ' + e.message, 'error');
  }
}

function setupTagsInput() {
  const input = document.getElementById('tags-input');
  if (!input) return;
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const val = input.value.trim().replace(/,/g, '');
      if (val) {
        const wrap = document.getElementById('tags-wrap');
        wrap.insertBefore(parseHTML(tagChip(val)), input);
        input.value = '';
        setupTagRemove();
      }
    }
    if (e.key === 'Backspace' && !input.value) {
      const chips = document.querySelectorAll('.tag-chip');
      if (chips.length) chips[chips.length - 1].remove();
    }
  });
  setupTagRemove();
}

function setupTagRemove() {
  document.querySelectorAll('.tag-chip button').forEach(btn => {
    btn.onclick = () => btn.closest('.tag-chip').remove();
  });
}

function tagChip(t) {
  return `<span class="tag-chip">${esc(t)}<button type="button">×</button></span>`;
}

function getTags() {
  return [...document.querySelectorAll('.tag-chip')]
    .map(c => c.textContent.replace('×','').trim())
    .filter(Boolean);
}

async function saveProject(isNew, oldId) {
  const title = document.getElementById('p-title').value.trim();
  const category = document.getElementById('p-category').value.trim();
  if (!title || !category) {
    showToast('Título y categoría son obligatorios.', 'error'); return;
  }
  const id = isNew
    ? title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g,'') + '-' + Date.now()
    : oldId;

  const project = {
    id,
    title,
    category,
    description: document.getElementById('p-desc').value.trim(),
    year: document.getElementById('p-year').value,
    image: document.getElementById('p-img-url').value.trim(),
    featured: document.getElementById('p-featured').checked,
    tags: getTags()
  };

  if (!content.projects) content.projects = [];

  if (isNew) {
    content.projects.unshift(project);
  } else {
    const idx = content.projects.findIndex(p => p.id === oldId);
    if (idx !== -1) content.projects[idx] = project;
    else content.projects.push(project);
  }

  const ok = await saveContent();
  if (ok) navigate('projects');
}

// ─── BLOG LISTA ───────────────────────────
function renderBlogList(area) {
  const posts = content.blog || [];
  area.innerHTML = `
    <div class="list-header">
      <h2 style="font-size:1rem;font-weight:500">Posts del blog (${posts.length})</h2>
      <button class="btn btn-accent" onclick="newPost()">+ Nuevo post</button>
    </div>
    <div class="items-list">
      ${posts.length === 0 ? '<p style="color:var(--muted);font-size:0.85rem">No hay posts aún.</p>' :
        posts.map(p => `
          <div class="item-row">
            <div class="item-thumb-placeholder">📝</div>
            <div class="item-info">
              <div class="item-title">${p.title}</div>
              <div class="item-meta">${formatDate(p.date)}</div>
            </div>
            <div class="item-actions">
              <button class="btn btn-outline btn-sm" onclick="editPost('${p.id}')">Editar</button>
              <button class="btn btn-danger btn-sm" onclick="deletePost('${p.id}')">Borrar</button>
            </div>
          </div>`).join('')}
    </div>`;
}

function newPost() { editingId = null; navigate('blog-edit'); }
function editPost(id) { editingId = id; navigate('blog-edit'); }

async function deletePost(id) {
  if (!confirm('¿Borrar este post?')) return;
  content.blog = content.blog.filter(p => p.id !== id);
  const ok = await saveContent();
  if (ok) navigate('blog');
}

// ─── BLOG FORM ────────────────────────────
function renderBlogForm(area) {
  const isNew = !editingId;
  const p = isNew ? {
    id: '', title: '', date: new Date().toISOString().slice(0,10),
    excerpt: '', content: '', image: ''
  } : content.blog.find(x => x.id === editingId);

  if (!p) { navigate('blog'); return; }

  area.innerHTML = `
    <div style="margin-bottom:1.25rem">
      <button class="btn btn-outline btn-sm" onclick="navigate('blog')">← Volver</button>
    </div>
    <div class="form-card">
      <h2>${isNew ? 'Nuevo post' : 'Editar post'}</h2>
      <p class="form-sub">${isNew ? 'Escribí un nuevo artículo.' : `Editando: <strong>${p.title}</strong>`}</p>

      <div class="form-row">
        <label>Título *</label>
        <input type="text" id="b-title" value="${esc(p.title)}" placeholder="Título del artículo">
      </div>
      <div class="form-row">
        <label>Fecha</label>
        <input type="date" id="b-date" value="${p.date}">
      </div>
      <div class="form-row">
        <label>Resumen (se muestra en la lista)</label>
        <textarea id="b-excerpt" rows="2">${esc(p.excerpt)}</textarea>
      </div>
      <div class="form-row">
        <label>Contenido completo</label>
        <textarea id="b-content" rows="12" style="min-height:200px">${esc(p.content)}</textarea>
      </div>
      <div class="form-row">
        <label>Imagen (URL)</label>
        <input type="url" id="b-image" value="${esc(p.image)}" placeholder="https://...">
      </div>
      <div class="form-actions">
        <button class="btn btn-primary" onclick="savePost(${isNew}, '${p.id}')">
          ${isNew ? 'Publicar post' : 'Guardar cambios'}
        </button>
        <button class="btn btn-outline" onclick="navigate('blog')">Cancelar</button>
      </div>
    </div>`;
}

async function savePost(isNew, oldId) {
  const title = document.getElementById('b-title').value.trim();
  if (!title) { showToast('El título es obligatorio.', 'error'); return; }

  const id = isNew
    ? title.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now()
    : oldId;

  const post = {
    id,
    title,
    date: document.getElementById('b-date').value,
    excerpt: document.getElementById('b-excerpt').value.trim(),
    content: document.getElementById('b-content').value.trim(),
    image: document.getElementById('b-image').value.trim()
  };

  if (!content.blog) content.blog = [];

  if (isNew) {
    content.blog.unshift(post);
  } else {
    const idx = content.blog.findIndex(p => p.id === oldId);
    if (idx !== -1) content.blog[idx] = post;
    else content.blog.push(post);
  }

  const ok = await saveContent();
  if (ok) navigate('blog');
}

// ─── SOBRE MÍ ─────────────────────────────
function renderAboutForm(area) {
  const d = content.designer;
  area.innerHTML = `
    <div class="form-card" style="max-width:100%">
      <h2>Sobre mí</h2>
      <p class="form-sub">Información personal que aparece en el portfolio.</p>
      <div class="bio-grid">
        <div>
          <div class="form-cols">
            <div class="form-row">
              <label>Nombre completo *</label>
              <input type="text" id="d-name" value="${esc(d.name)}">
            </div>
            <div class="form-row">
              <label>Ciudad / País</label>
              <input type="text" id="d-location" value="${esc(d.location||'')}">
            </div>
          </div>
          <div class="form-row">
            <label>Tagline (frase de la página principal)</label>
            <textarea id="d-tagline" rows="3">${esc(d.tagline)}</textarea>
          </div>
          <div class="form-row">
            <label>Bio (texto en la sección "Sobre mí")</label>
            <textarea id="d-bio" rows="5">${esc(d.bio)}</textarea>
          </div>
          <div class="form-row">
            <label>Email de contacto</label>
            <input type="email" id="d-email" value="${esc(d.email||'')}">
          </div>
          <div style="margin-bottom:1rem;padding-bottom:1rem;border-bottom:1px solid var(--border)">
            <div class="form-row" style="margin-bottom:0.5rem">
              <label>Instagram (URL)</label>
              <input type="url" id="d-instagram" value="${esc(d.social?.instagram||'')}">
            </div>
            <div class="form-row" style="margin-bottom:0.5rem">
              <label>Behance (URL)</label>
              <input type="url" id="d-behance" value="${esc(d.social?.behance||'')}">
            </div>
            <div class="form-row" style="margin-bottom:0">
              <label>LinkedIn (URL)</label>
              <input type="url" id="d-linkedin" value="${esc(d.social?.linkedin||'')}">
            </div>
          </div>
          <div class="form-actions" style="border:none;margin:0;padding:0">
            <button class="btn btn-primary" onclick="saveAbout()">Guardar cambios</button>
          </div>
        </div>
        <div>
          ${d.photo
            ? `<img class="avatar-preview" id="avatar-preview" src="${d.photo}" alt="foto">`
            : `<div class="avatar-placeholder" id="avatar-placeholder" onclick="document.getElementById('d-photo-file').click()">👤</div>`}
          <input type="file" id="d-photo-file" accept="image/*" style="display:none">
          <button class="btn btn-outline btn-sm btn-full" onclick="document.getElementById('d-photo-file').click()">
            📁 Subir foto
          </button>
          <p style="color:var(--muted);font-size:0.72rem;margin-top:0.5rem;text-align:center">
            Recomendado: 600×800px, formato vertical
          </p>
          <div class="form-row" style="margin-top:1rem">
            <label>O pegá URL de la foto</label>
            <input type="url" id="d-photo" value="${esc(d.photo||'')}" placeholder="https://...">
          </div>
        </div>
      </div>
    </div>`;

  // Photo file upload
  document.getElementById('d-photo-file').addEventListener('change', async function() {
    if (!this.files[0]) return;
    showSaving('Subiendo foto...');
    try {
      const url = await uploadImage(this.files[0]);
      document.getElementById('d-photo').value = url;
      const prevEl = document.getElementById('avatar-preview') || document.getElementById('avatar-placeholder');
      if (prevEl) {
        const img = document.createElement('img');
        img.className = 'avatar-preview';
        img.id = 'avatar-preview';
        img.src = url;
        img.alt = 'foto';
        prevEl.replaceWith(img);
      }
      hideSaving();
      showToast('Foto subida ✓', 'success');
    } catch(e) {
      hideSaving();
      showToast('Error al subir: ' + e.message, 'error');
    }
  });
}

async function saveAbout() {
  content.designer = {
    ...content.designer,
    name: document.getElementById('d-name').value.trim(),
    tagline: document.getElementById('d-tagline').value,
    bio: document.getElementById('d-bio').value.trim(),
    email: document.getElementById('d-email').value.trim(),
    location: document.getElementById('d-location').value.trim(),
    photo: document.getElementById('d-photo').value.trim(),
    social: {
      instagram: document.getElementById('d-instagram').value.trim(),
      behance: document.getElementById('d-behance').value.trim(),
      linkedin: document.getElementById('d-linkedin').value.trim(),
    }
  };
  const ok = await saveContent();
  if (ok) navigate('about');
}

// ─── CONFIGURACIÓN ────────────────────────
function renderSettings(area) {
  area.innerHTML = `
    <div class="form-card">
      <h2>Configuración del sitio</h2>
      <p class="form-sub">Ajustes generales del portfolio.</p>

      <div class="form-row">
        <label>Título del sitio</label>
        <input type="text" id="s-title" value="${esc(content.site?.title||'')}">
      </div>
      <div class="form-row">
        <label>Descripción (meta SEO)</label>
        <textarea id="s-desc" rows="2">${esc(content.site?.description||'')}</textarea>
      </div>
      <div class="form-row">
        <label>ID de Formspree (formulario de contacto)
          <span style="color:var(--accent);font-family:DM Mono,monospace;font-size:0.6em;letter-spacing:0.1em;margin-left:8px">
            <a href="https://formspree.io" target="_blank" rel="noopener">¿Qué es esto? ↗</a>
          </span>
        </label>
        <input type="text" id="s-formspree" value="${esc(content.site?.formspree_id||'')}" placeholder="xxxxxxxx">
        <p style="color:var(--muted);font-size:0.75rem;margin-top:4px">
          Registrate gratis en formspree.io, creá un form, copiá el ID (8 caracteres al final de la URL).
        </p>
      </div>
      <div class="form-actions">
        <button class="btn btn-primary" onclick="saveSettings()">Guardar</button>
      </div>
    </div>

    <div class="form-card" style="margin-top:1.5rem;max-width:500px">
      <h2>Sesión</h2>
      <p class="form-sub" style="margin-bottom:1rem">Conectado a <strong>${cfg.owner}/${cfg.repo}</strong></p>
      <button class="btn btn-outline" onclick="logout()">Cerrar sesión</button>
    </div>`;
}

async function saveSettings() {
  content.site = {
    ...content.site,
    title: document.getElementById('s-title').value.trim(),
    description: document.getElementById('s-desc').value.trim(),
    formspree_id: document.getElementById('s-formspree').value.trim()
  };
  await saveContent();
}

// ─── UI HELPERS ───────────────────────────
function showSaving(msg = 'Guardando...') {
  const el = document.getElementById('saving-overlay');
  el.querySelector('.saving-text').textContent = msg;
  el.classList.add('active');
}
function hideSaving() {
  document.getElementById('saving-overlay').classList.remove('active');
}

function showToast(msg, type = '') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = msg;
  container.appendChild(toast);
  setTimeout(() => { toast.style.opacity = '0'; toast.style.transition = 'opacity 0.3s'; }, 2800);
  setTimeout(() => toast.remove(), 3200);
}

function parseHTML(str) {
  const d = document.createElement('div');
  d.innerHTML = str;
  return d.firstChild;
}

function esc(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' });
}
