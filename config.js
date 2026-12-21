/* =====================================================================
   ✏️  ARCHIVO DE CONFIGURACIÓN — ¡SOLO TENÉS QUE EDITAR ESTE ARCHIVO!
   ---------------------------------------------------------------------
   - Cambiá los textos que están entre comillas "así".
   - Si no querés usar una sección, dejala vacía:  []  o  ""
   - Las fotos van en la carpeta /fotos y los videos en /videos.
   ===================================================================== */

window.BODA = {

  /* ---------- 1. LOS NOVIOS ---------- */
  novio1: "Santi",
  novio2: "Sol",
  iniciales: "S & S",

  // Fecha y hora de la ceremonia. Formato: AAAA-MM-DDTHH:MM:00-03:00 (-03:00 = hora Argentina)
  fecha: "2027-02-05T19:30:00-03:00",
  fechaTexto: "Viernes 5 de febrero de 2027",

  frase: "Hay momentos en la vida que son especiales por sí solos, pero compartirlos con las personas que queremos los hace inolvidables.",
  hashtag: "#SantiYSol2027",

  /* ---------- 2. FOTO DE PORTADA Y MÚSICA ---------- */
  fotoPortada: "fotos/portada.jpg",           // Foto de fondo en PC (horizontal). Vacío = fondo bordó
  fotoPortadaCelular: "fotos/portada-celular.jpg", // Foto de fondo en celular (vertical). Vacío = usa la de PC
  musica: "",                                 // Ej: "musica/cancion.mp3"  (vacío = sin música)

  /* ---------- 3. NUESTRA HISTORIA (opcional) ---------- */
  historia: [
    // { fecha: "2020", titulo: "Nos conocimos", texto: "...", foto: "fotos/historia1.jpg" }
  ],

  /* ---------- 4. CEREMONIA Y FIESTA ---------- */
  // "link": pegá el link de Google Maps del lugar (botón "Cómo llegar").
  // "direccion": opcional; si la escribís, además se muestra un mapa dentro de la invitación.
  eventos: [
    {
      titulo: "Iglesia",
      icono: "⛪",
      hora: "19:30 hs",
      lugar: "Ceremonia religiosa",
      direccion: "",
      link: "https://maps.app.goo.gl/2MKFMVgZNpsU1SFL8"
    },
    {
      titulo: "Salón",
      icono: "🥂",
      hora: "21:00 hs",
      lugar: "Ceremonia y fiesta",
      direccion: "",
      link: "https://maps.app.goo.gl/14rBdLSW4CCv9jAi8"
    }
  ],

  /* ---------- 5. CRONOGRAMA DEL DÍA (opcional) ---------- */
  // Vacío = no se muestra. Ejemplo: { hora: "22:00", texto: "Cena", icono: "🍽️" }
  cronograma: [
  ],

  /* ---------- 6. CÓDIGO DE VESTIMENTA ---------- */
  vestimenta: {
    titulo: "Elegante",
    texto: "Les pedimos no vestir de blanco, rosa, gris ni bordó: son los colores de nuestra boda 💕",
    tituloColores: "Colores que NO se pueden usar",
    coloresNo: ["#ffffff", "#e8a6b4", "#9a9597", "#7b1e2e"]   // se muestran tachados (dejá [] si no querés)
  },

  /* ---------- 7. NUESTRO BOOK (galería de fotos) ---------- */
  // Las fotos están en /fotos/book (y una copia chica en /fotos/book/mini para que cargue rápido).
  // Para sacar una foto, borrá su línea. Para cambiar el orden, mové las líneas.
  galeria: [
    "fotos/book/01.jpg", "fotos/book/02.jpg", "fotos/book/03.jpg",
    "fotos/book/04.jpg", "fotos/book/05.jpg", "fotos/book/06.jpg",
    "fotos/book/07.jpg", "fotos/book/08.jpg", "fotos/book/09.jpg",
    "fotos/book/10.jpg", "fotos/book/11.jpg", "fotos/book/12.jpg"
  ],

  /* ---------- 8. VIDEOS ---------- */
  // Dos opciones:
  //  a) Video de YouTube:  { youtube: "https://www.youtube.com/watch?v=XXXXXXX", titulo: "..." }
  //  b) Archivo propio:    { archivo: "videos/mi-video.mp4", titulo: "..." }   (recomendado: menos de 50 MB)
  videos: [
    // { youtube: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", titulo: "Nuestra pre-boda" }
  ],

  /* ---------- 9. CONFIRMACIÓN DE ASISTENCIA (RSVP) ---------- */
  confirmacion: {
    fechaLimite: "5 de enero de 2027",
    // Pegá acá la dirección de tu Google Apps Script (ver README, paso "Planilla de confirmaciones").
    // Si lo dejás vacío, las confirmaciones se envían por WhatsApp.
    urlPlanilla: "https://script.google.com/macros/s/AKfycbzMumATRBx1QuNbGK6KF2Gh6lG-7oPp_2sZ8bhDYV-JTfHWH2gZH7xFS2QNKzXOiaI8sg/exec",
    // WhatsApp que recibe las confirmaciones: código de país + área sin 0 + número sin 15. Ej: 5491123456789
    whatsapp: "5491158958374",
    // Máximo de lugares si el link NO trae una cantidad personalizada
    lugaresPorDefecto: 2,
    // El formulario muestra una tarjeta por cada lugar reservado: nombre, apellido y si viene.
    preguntarNinos: true,     // pregunta si cada persona es adulto o niño/a
    preguntarComida: true,    // pregunta el menú de cada persona
    opcionesComida: ["Ninguno", "Vegetariano", "Vegano", "Celíaco (sin TACC)", "Diabético", "Otro (contalo en el mensaje)"],
    preguntarCancion: true
  },

  /* ---------- 10. REGALOS ---------- */
  regalos: {
    texto: "Su presencia es nuestro mejor regalo 💝 Si además quieren hacernos un obsequio, pueden elegir algo de nuestra lista o hacer una transferencia.",
    // true = muestra la lista de regalos que cargás desde el panel (pestaña 🎁 Regalos) o en la planilla.
    listaRegalos: true,
    cuentas: [
      { titular: "Santiago Fabian Toledo", alias: "sys.boda.regalos" }
    ],
    aviso: "Antes de confirmar la transferencia, verificá que el titular que te muestra tu banco sea Santiago Fabian Toledo.",
    listaUrl: ""   // Link a una lista de regalos de una tienda (opcional)
  },

  /* ---------- 11. FOTOS DE LOS INVITADOS ---------- */
  // Creá una carpeta compartida en Google Drive o un álbum de Google Fotos con permiso para "agregar"
  // y pegá el link acá. Los invitados podrán subir sus fotos de la fiesta.
  fotosInvitados: {
    texto: "¡Queremos ver la fiesta desde tus ojos! Subí tus fotos y videos del casamiento a nuestro álbum compartido.",
    url: ""
  },

  /* ---------- 12. ALOJAMIENTO (opcional, para invitados de otras ciudades) ---------- */
  alojamiento: [
    // { nombre: "Hotel Ejemplo", texto: "A 5 cuadras del salón. Mencioná la boda para un descuento.", url: "https://..." }
  ],

  /* ---------- 13. PREGUNTAS FRECUENTES ---------- */
  preguntas: [
    { p: "¿Hay estacionamiento?", r: "Sí, el salón cuenta con estacionamiento." },
    { p: "¿Hasta cuándo puedo confirmar?", r: "Hasta el 5 de enero de 2027. Necesitamos saberlo para organizar las mesas." },
    { p: "Tengo una dieta especial, ¿qué hago?", r: "Indicalo al confirmar tu asistencia: para cada persona podés elegir su menú (vegetariano, vegano, sin TACC, etc.) y lo vamos a tener en cuenta." }
  ],

  /* ---------- 14. CONTACTO ---------- */
  contactos: [
    { nombre: "Santi", whatsapp: "5491158958374" }
  ]
};
