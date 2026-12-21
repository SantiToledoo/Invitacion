# 💍 Invitación de boda online

Invitación digital lista para publicar gratis en **GitHub Pages** y enviar por WhatsApp.
Está pensada para que **cualquier invitado la pueda usar**, aunque casi no use tecnología: letra grande, botones grandes, un menú fijo abajo y un solo botón para cada cosa.

## ¿Qué incluye?

| Sección | Para qué sirve |
|---|---|
| 💌 **Sobre animado** | Lo primero que ve el invitado: “Tocá aquí para abrir”. Si el link es personalizado, lo saluda por su nombre. |
| ⏳ **Cuenta regresiva** | Días, horas, minutos y segundos que faltan. |
| 📅 **Agendar** | Un botón para Google Calendar y otro para iPhone/Outlook (con recordatorio el día anterior). |
| ❤️ **Nuestra historia** | Línea de tiempo con fotos. |
| 📍 **Ceremonia y fiesta** | Hora, dirección, mapa y botón **“Cómo llegar”** (abre Google Maps con el recorrido). |
| 🕒 **Cronograma** | Qué pasa a cada hora. |
| 👗 **Vestimenta** | Código de vestimenta y paleta de colores sugerida. |
| ✅ **Confirmar asistencia** | Una tarjeta por cada lugar reservado (si la invitación es para 7, aparecen 7): nombre, apellido, “¡Confirmo! / No podré asistir”, si es **adulto o niño/a** y su **menú** (vegetariano, vegano, sin TACC…). Al final, canción para la fiesta y mensaje. Si ya respondieron, ven su respuesta aunque abran el link desde otro celular, y la pueden cambiar. |
| 📷 **Galería** | Fotos en grilla; al tocar se ven grandes y se pueden pasar deslizando. |
| 🎬 **Videos** | De YouTube o archivos propios. |
| 🎁 **Regalos** | **Lista de regalos**: cada invitado toca “Lo regalo yo” y queda reservado a su nombre para que nadie lo repita (puede liberarlo si cambia de idea). Además, alias con botón **“Copiar”**, titular y un aviso para que verifiquen los datos antes de transferir. |
| 📸 **Compartí tus fotos** | Botón para que los invitados suban sus fotos a un álbum compartido + hashtag. |
| 🏨 **Alojamiento** | Hoteles recomendados (opcional). |
| ❓ **Preguntas frecuentes** | Estacionamiento, dietas, etc. |
| 💬 **Contacto** | Botones de WhatsApp de los novios. |
| 🎵 **Música** | Música de fondo opcional con botón para pausar. |

Las secciones que dejes vacías en la configuración **desaparecen solas**.

---

## 1. Personalizar (un solo archivo)

Todo se cambia en **`config.js`**. Abrilo (en GitHub: tocá el archivo y luego el lápiz ✏️), cambiá los textos entre comillas y guardá con **“Commit changes”**.

### Fotos (portada y "Nuestro book")
- **Portada:** `fotoPortada` (foto horizontal, se usa en PC) y `fotoPortadaCelular` (foto vertical, se usa en el celular). En PC el texto va a la izquierda, así que conviene una foto con la pareja a la derecha o al centro.
- **Nuestro book:** las fotos están en `fotos/book/` (01.jpg, 02.jpg…) y una copia chica de cada una en `fotos/book/mini/` para que la grilla cargue rápido. En `config.js` → `galeria` está la lista: para sacar una foto borrá su línea; para cambiar el orden mové las líneas.
- Para agregar una foto nueva: subila a `fotos/book/` en GitHub (**Add file → Upload files**, máximo 25 MB por archivo) y agregá su nombre en `galeria`. Si no tiene copia chica en `mini/`, se usa la grande.

> 💡 Ideal: fotos de menos de **1 MB** (podés achicarlas gratis en squoosh.app). Ojo con mayúsculas: `Foto.JPG` no es lo mismo que `foto.jpg`.

### Cargar videos
- **Recomendado:** subilo a YouTube (puede ser “No listado”) y pegá el link:
  `videos: [{ youtube: "https://www.youtube.com/watch?v=XXXX", titulo: "Pre-boda" }]`
- **Archivo propio:** subilo a la carpeta `videos` (máximo 100 MB por archivo, ideal menos de 50 MB, formato `.mp4`):
  `videos: [{ archivo: "videos/mi-video.mp4", titulo: "Pre-boda" }]`

### Música
Subí un `.mp3` a la carpeta `musica` y escribí `musica: "musica/cancion.mp3"`. Empieza a sonar cuando el invitado abre el sobre.

### Fotos de los invitados durante la fiesta
Creá un álbum compartido en **Google Fotos** (o una carpeta de Google Drive con permiso de “Editor” para cualquiera con el link) y pegá el link en `fotosInvitados.url`.

---

## 2. Backend: planilla de Google + panel de los novios

**Cómo está armado:**

```
GitHub (este repositorio)                 Google Sheets (tu planilla)
├─ la invitación (index.html)   ──────▶   ├─ Invitados       ← tu lista, con el estado de cada uno
├─ el panel (admin.html)        ◀──────   ├─ Personas        ← una fila por persona: viene, adulto/niño, menú
                                          ├─ Resumen         ← totales automáticos (adultos, niños, menús)
└─ backend/Codigo.gs  ── se pega en ──▶   ├─ Regalos         ← lista de regalos y quién eligió cada uno
                                          ├─ Confirmaciones  ← historial de respuestas
                                          └─ Ajustes         ← clave del panel
```

- **El código** (invitación, panel y backend) vive en GitHub.
- **Los datos** (invitados y respuestas) viven en tu planilla privada de Google. Nunca se suben a GitHub.

### Instalar el backend (una sola vez, desde una computadora)
1. Abrí tu planilla **“Confirmaciones - Boda Santi y Sol”** en Google Drive.
2. Menú **Extensiones → Apps Script**.
3. Borrá todo y pegá el contenido de **`backend/Codigo.gs`**. Guardá (💾).
4. **Implementar → Nueva implementación** → ⚙️ **Aplicación web** →
   *Ejecutar como:* **Yo** · *Quién tiene acceso:* **Cualquier persona** → **Implementar**.
5. Aceptá los permisos (si aparece “Google no verificó esta app”: *Configuración avanzada → Ir a…*).
6. Copiá la **URL de la aplicación web** (termina en `/exec`) y pegala en `config.js` → `urlPlanilla`.
7. Abrí la URL una vez en el navegador: se crean solas las pestañas **Invitados, Resumen, Regalos, Confirmaciones y Ajustes**.
8. En **Ajustes**, celda **B2**, escribí la **clave** para el panel.

### Actualizar el backend (si cambia `backend/Codigo.gs` en GitHub)
Pegá el código nuevo, guardá y andá a **Implementar → Gestionar implementaciones → ✏️ → Versión: Nueva versión → Implementar**. La URL `/exec` no cambia.

### El panel de los novios
👉 **`https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/admin.html`** (entrás con la clave de Ajustes)

- 📊 Totales: personas confirmadas (adultos y niños), cuántas invitaciones vienen, no vienen y están pendientes, y los menús especiales.
- 👥 Lista de invitados con su estado, buscador y filtros.
- ➕ Crear invitaciones: nombre + lugares → link personal → **Enviar por WhatsApp**.
- 💌 Todas las respuestas, persona por persona, con canciones y mensajes. Si una familia cambia su respuesta, la anterior queda marcada como “respuesta anterior”.
- 🎁 Lista de regalos: agregar (nombre, detalle, precio, link de ejemplo), editar, borrar y ver **quién eligió cada uno**. Si alguien se equivocó, tocá 🔓 **Liberar** y vuelve a estar disponible. También podés escribirlos directo en la pestaña **Regalos** de la planilla (los invitados nunca ven quién eligió qué).
- También podés escribir nombres directo en la pestaña **Invitados** de la planilla: al tocar 🔄 Actualizar en el panel se les asigna un código.

Para mostrar u ocultar la lista en la invitación: `config.js` → `regalos.listaRegalos` (`true` / `false`). Los datos de transferencia están en `regalos.cuentas`.

**Seguridad:** cada invitado tiene un código propio y no puede confirmar más lugares de los reservados (lo controla la planilla, no el celular). El panel pide clave. Si alguien escribe una fórmula en el formulario, se guarda como texto.

Si no configurás el backend, la confirmación igual funciona: se abre WhatsApp con el mensaje armado para el número de `confirmacion.whatsapp`.

---

## 3. Publicar en GitHub Pages (gratis)

1. Subí estos archivos a la rama **`main`** de tu repositorio (o uní esta rama a `main` con un Pull Request).
2. En GitHub: **Settings → Pages → Build and deployment → Source: “GitHub Actions”**.
3. En la pestaña **Actions** vas a ver “Publicar invitación en GitHub Pages”. Cuando quede en verde ✅, la invitación está online en:
   **`https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/`**
4. Cada vez que cambies algo (fotos, textos), se vuelve a publicar sola en 1–2 minutos.

> Alternativa: *Settings → Pages → Source: “Deploy from a branch” → main / (root)*. También funciona.
> El repositorio tiene que ser **público** para usar Pages gratis.

---

## 4. Enviar la invitación

Desde el **panel** (`admin.html`) → **➕ Agregar** → nombre y lugares → **💬 Enviar por WhatsApp**.
Cada invitado recibe un link como `https://.../?c=VD422T`: la invitación lo saluda por su nombre, le muestra sus lugares reservados y su respuesta aparece en tu planilla y en el panel.

Sin backend también funcionan los links manuales: `https://.../?invitado=Familia%20García&lugares=4`.

---

## Cambiar colores
Al principio de **`styles.css`** están los colores (`--acento`, `--fondo`, etc.). Cambiá esos códigos y listo.

## Archivos
```
index.html             → la invitación
config.js              → ✏️ TODOS tus datos (lo único que hay que editar)
styles.css             → diseño y colores
app.js                 → funcionamiento (no hace falta tocarlo)
admin.html             → panel de los novios (con clave)
backend/Codigo.gs      → backend: se pega en Apps Script de la planilla
fotos/  videos/  musica/
```

## Probar en tu computadora
Abrí `index.html` con doble clic, o ejecutá `python3 -m http.server` y entrá a http://localhost:8000.
