# Portfolio — Guía de instalación completa

Portfolio profesional para diseñador gráfico con panel de administración integrado.

---

## ¿Qué incluye?

- **Sitio portfolio** minimalista y elegante (HTML/CSS/JS puro)
- **Panel de admin** en `/admin` para gestionar todo el contenido
- **Sin servidor propio** — todo corre en GitHub Pages (gratis)
- **Sin base de datos** — el contenido se guarda en `content.json` dentro del repo
- **Subida de imágenes** directa al repositorio desde el panel admin

---

## Paso 1 — Crear el repositorio en GitHub

1. Andá a [github.com/new](https://github.com/new)
2. Nombrá el repo: `portfolio` (o como quieras)
3. Dejalo **público** (necesario para GitHub Pages gratuito)
4. **No** inicialices con README (ya viene uno)
5. Hacé clic en "Create repository"

---

## Paso 2 — Subir los archivos

### Opción A — Desde la interfaz web (sin instalar nada)

1. En tu repositorio nuevo, hacé clic en **"uploading an existing file"**
2. Arrastrá **todos los archivos y carpetas** de este proyecto
3. Escribí un mensaje de commit como "Primer upload del portfolio"
4. Hacé clic en **"Commit changes"**

> ⚠️ **Importante:** La carpeta `admin/` debe quedar en la raíz del repo, no dentro de otra carpeta.

### Opción B — Con Git (si sabés usarlo)

```bash
cd portfolio
git init
git add .
git commit -m "Primer commit del portfolio"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/TU-REPO.git
git push -u origin main
```

---

## Paso 3 — Activar GitHub Pages

1. En el repo, andá a **Settings → Pages** (en el menú lateral)
2. En "Source", seleccioná **"Deploy from a branch"**
3. En "Branch", seleccioná **main** y la carpeta **/ (root)**
4. Hacé clic en **Save**
5. En 1–2 minutos el sitio estará en: `https://TU-USUARIO.github.io/TU-REPO`

---

## Paso 4 — Crear el Token de GitHub

El panel admin usa la API de GitHub para guardar cambios. Necesitás un token:

1. Andá a: [github.com/settings/tokens/new](https://github.com/settings/tokens/new)
2. En **"Note"** escribí: `Portfolio Admin`
3. En **"Expiration"**: elegí `No expiration` (o la que prefieras)
4. En **"Select scopes"**: tildá ✅ `repo` (todo el bloque)
5. Hacé clic en **"Generate token"**
6. **Copiá el token** (solo se muestra una vez) — empieza con `ghp_...`

---

## Paso 5 — Acceder al panel de administración

1. Abrí: `https://TU-USUARIO.github.io/TU-REPO/admin`
2. Completá el formulario:
   - **Token**: el token que copiaste en el paso 4
   - **Usuario**: tu usuario de GitHub
   - **Repositorio**: el nombre del repo (`portfolio`)
   - **Rama**: `main`
3. Hacé clic en **Conectar**

✅ El token se guarda **solo en tu navegador** (localStorage). No va a ningún servidor externo.

---

## Paso 6 — Configurar el formulario de contacto (opcional)

Para recibir mensajes del formulario:

1. Registrate gratis en [formspree.io](https://formspree.io)
2. Creá un nuevo formulario
3. Copiá el ID del formulario (los 8 caracteres al final de la URL)
4. En el panel admin → **Configuración** → pegá el ID en "Formspree ID"
5. Guardá

---

## Estructura de archivos

```
portfolio/
├── index.html          ← Sitio principal
├── content.json        ← TODO el contenido editable
├── .nojekyll           ← Necesario para GitHub Pages
├── css/
│   └── style.css       ← Estilos del portfolio
├── js/
│   └── main.js         ← Lógica del sitio
├── images/             ← Imágenes subidas por el admin (se crea automáticamente)
└── admin/
    ├── index.html      ← Panel de administración
    ├── admin.css       ← Estilos del admin
    └── admin.js        ← Lógica del admin (GitHub API)
```

---

## Uso del panel de administración

### Proyectos
- **Nuevo proyecto**: completá título, categoría, año, descripción e imagen
- **Imagen**: podés subir un archivo (se sube al repo en `/images/`) o pegar una URL
- **Tags**: escribí un tag y presioná Enter para agregarlo
- **Destacado**: los proyectos destacados aparecen primero en el portfolio

### Blog
- **Nuevo post**: completá título, fecha, resumen y contenido completo
- El resumen aparece en la lista; el contenido completo en el modal

### Sobre mí
- Editá nombre, bio, tagline, email y redes sociales
- Subí tu foto de perfil directamente desde el panel

### ¿Cuándo se publican los cambios?
Cada vez que guardás desde el admin, se hace un commit automático al repo.
GitHub Pages procesa el cambio y lo publica en **1 a 3 minutos**.

---

## Imágenes — Recomendaciones

| Uso | Tamaño recomendado | Formato |
|-----|-------------------|---------|
| Proyectos | 1200×900px | JPG/WEBP |
| Foto perfil | 600×800px | JPG/WEBP |
| Blog | 1200×630px | JPG/WEBP |

Para imágenes más pesadas (más de 2MB), recomendamos subir a **Cloudinary** (gratis hasta 25GB) y pegar la URL en el campo correspondiente.

---

## Dominio personalizado (opcional a futuro)

Si en algún momento comprás un dominio, GitHub Pages permite configurarlo gratis:
- Settings → Pages → Custom domain
- Agregás un archivo `CNAME` con el dominio
- Configurás el DNS en tu proveedor

---

## Preguntas frecuentes

**¿Se puede perder el contenido?**
No. Todo está en el repositorio de GitHub, que actúa como historial de cambios. Podés ver todos los commits y revertir si hace falta.

**¿El token es seguro?**
El token se guarda en el localStorage de tu navegador y solo se usa para hacer llamadas a la API de GitHub. Nunca se envía a ningún otro servidor. Si usás la computadora de otra persona, cerrá sesión desde el panel (Configuración → Cerrar sesión) antes de irte.

**¿Puedo usar el admin desde el celular?**
Sí, el panel es responsive. Las funciones de subida de imágenes también funcionan en móvil.

**¿Cuántos proyectos puedo tener?**
Sin límite práctico. GitHub Pages soporta sitios con cientos de páginas/imágenes.
