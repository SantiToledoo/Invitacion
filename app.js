/* =====================================================================
   Lógica de la invitación. No hace falta tocar este archivo:
   todo se configura en config.js
   ===================================================================== */
(function () {
  "use strict";
  var B = window.BODA || {};
  var $ = function (id) { return document.getElementById(id); };

  function esc(t) {
    return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function ocultarSeccion(id) {
    var el = $(id); if (el) el.classList.add("oculto");
    var link = document.querySelector('.menu-inferior a[href="#' + id + '"]');
    if (link) link.classList.add("oculto");
  }
  function aviso(msg) {
    var a = $("aviso");
    a.textContent = msg;
    a.classList.add("visible");
    clearTimeout(aviso._t);
    aviso._t = setTimeout(function () { a.classList.remove("visible"); }, 2600);
  }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }

  /* ---------- Invitado personalizado (desde el link) ---------- */
  var params = new URLSearchParams(location.search);
  var invitado = (params.get("invitado") || params.get("i") || "").trim().slice(0, 80);
  var lugaresParam = parseInt(params.get("lugares") || params.get("l"), 10);
  var conf = B.confirmacion || {};
  var maxLugares = lugaresParam > 0 ? Math.min(lugaresParam, 30) : (conf.lugaresPorDefecto || 2);
  var codigo = (params.get("c") || "").replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 12);
  var claveRsvp = "rsvp:" + (codigo || invitado || "general");

  /* Llamada al backend (Google Apps Script). Usa text/plain para evitar bloqueos del navegador. */
  function api(datos) {
    return fetch(conf.urlPlanilla, {
      method: "POST", redirect: "follow",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(datos)
    }).then(function (r) { return r.json(); });
  }

  /* ---------- Textos básicos ---------- */
  var nombres = (B.novio1 || "") + " & " + (B.novio2 || "");
  document.title = "¡Nos casamos! " + nombres;
  $("sello").textContent = B.iniciales || "♥";
  $("sobre-nombres").textContent = nombres;
  $("titulo-nombres").innerHTML = '<span>' + esc(B.novio1) + '</span> <span class="y">&amp;</span> <span>' + esc(B.novio2) + '</span>';
  $("fecha-texto").textContent = B.fechaTexto || "";
  $("pie-nombres").textContent = nombres;
  $("pie-fecha").textContent = B.fechaTexto || "";
  $("frase").textContent = B.frase || "";
  if (B.fotoPortada || B.fotoPortadaCelular) {
    var pf = $("portada-foto"), fpc = B.fotoPortada || B.fotoPortadaCelular;
    pf.style.setProperty("--foto-pc", "url('" + encodeURI(fpc) + "')");
    pf.style.setProperty("--foto-cel", "url('" + encodeURI(B.fotoPortadaCelular || fpc) + "')");
    $("inicio").classList.add("con-foto");
  }

  /* ---------- Sobre de bienvenida ---------- */
  var sobre = $("sobre");
  document.body.classList.add("bloqueado");
  function abrirSobre() {
    sobre.classList.add("abierto");
    document.body.classList.remove("bloqueado");
    setTimeout(function () { sobre.remove(); }, 900);
    if (B.musica) reproducir();
  }
  sobre.addEventListener("click", abrirSobre);
  sobre.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abrirSobre(); } });

  /* ---------- Música ---------- */
  var audio = $("audio"), btnM = $("btn-musica");
  function reproducir() {
    audio.play().then(function () { btnM.classList.add("sonando"); btnM.textContent = "🎵"; })
      .catch(function () { btnM.classList.remove("sonando"); btnM.textContent = "🔇"; });
  }
  if (B.musica) {
    audio.src = B.musica;
    btnM.classList.remove("oculto");
    btnM.addEventListener("click", function () {
      if (audio.paused) reproducir();
      else { audio.pause(); btnM.classList.remove("sonando"); btnM.textContent = "🔇"; }
    });
  }

  /* ---------- Cuenta regresiva ---------- */
  var fechaBoda = new Date(B.fecha);
  function tick() {
    var d = fechaBoda - new Date();
    if (isNaN(d)) return;
    if (d <= 0) {
      $("cuenta").innerHTML = '<p class="destacado-texto" style="grid-column:1/-1">¡Llegó el gran día! 🎉</p>';
      clearInterval(timer);
      return;
    }
    $("c-dias").textContent = Math.floor(d / 864e5);
    $("c-horas").textContent = Math.floor(d / 36e5) % 24;
    $("c-min").textContent = Math.floor(d / 6e4) % 60;
    $("c-seg").textContent = Math.floor(d / 1e3) % 60;
  }
  var timer = setInterval(tick, 1000); tick();

  /* ---------- Agendar en calendario ---------- */
  (function () {
    if (isNaN(fechaBoda)) return;
    var fin = new Date(fechaBoda.getTime() + 10 * 36e5);
    var fmt = function (d) { return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""); };
    var lugar = (B.eventos && B.eventos[0]) ? B.eventos[0].lugar + ", " + B.eventos[0].direccion : "";
    var titulo = "Casamiento de " + nombres;
    var g = "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(titulo) +
      "&dates=" + fmt(fechaBoda) + "/" + fmt(fin) + "&location=" + encodeURIComponent(lugar) +
      "&details=" + encodeURIComponent(location.origin + location.pathname);
    var ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Invitacion//ES", "BEGIN:VEVENT",
      "UID:" + fmt(fechaBoda) + "@invitacion", "DTSTAMP:" + fmt(new Date()), "DTSTART:" + fmt(fechaBoda), "DTEND:" + fmt(fin),
      "SUMMARY:" + titulo, "LOCATION:" + lugar.replace(/,/g, "\\,"),
      "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", "DESCRIPTION:Mañana es el casamiento", "END:VALARM",
      "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    var icsUrl = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    $("botones-calendario").innerHTML =
      '<a class="boton" target="_blank" rel="noopener" href="' + esc(g) + '">📅 Agendar en Google</a>' +
      '<a class="boton secundario" download="casamiento.ics" href="' + icsUrl + '">📆 Agendar en iPhone / otro</a>';
  })();

  /* ---------- Historia ---------- */
  if (B.historia && B.historia.length) {
    $("lista-historia").innerHTML = B.historia.map(function (h) {
      return '<article class="hito aparecer">' + (h.foto ? '<img loading="lazy" src="' + esc(h.foto) + '" alt="' + esc(h.titulo) + '">' : "") +
        '<div><span class="anio">' + esc(h.fecha) + '</span><h3>' + esc(h.titulo) + '</h3><p>' + esc(h.texto) + '</p></div></article>';
    }).join("");
  } else ocultarSeccion("historia");

  /* ---------- Eventos / lugares ---------- */
  if (B.eventos && B.eventos.length) {
    $("lista-eventos").innerHTML = B.eventos.map(function (ev) {
      var q = encodeURIComponent([ev.lugar, ev.direccion].filter(Boolean).join(", "));
      var ir = ev.link || ("https://www.google.com/maps/dir/?api=1&destination=" + q);
      return '<article class="tarjeta aparecer"><div class="tarjeta-cuerpo">' +
        '<p class="icono-grande">' + esc(ev.icono || "📍") + '</p><h3>' + esc(ev.titulo) + '</h3>' +
        '<p class="hora">' + esc(ev.hora) + '</p>' +
        (ev.lugar && ev.lugar !== ev.titulo ? '<p><b>' + esc(ev.lugar) + '</b></p>' : "") +
        (ev.direccion ? '<p class="direccion">' + esc(ev.direccion) + '</p>' : "") +
        (ev.nota ? '<p class="nota-evento">' + esc(ev.nota) + '</p>' : "") +
        '<a class="boton boton-ancho" target="_blank" rel="noopener" href="' + esc(ir) + '">📍 Ver ubicación / Cómo llegar</a>' +
        '</div>' + (ev.direccion ? '<iframe loading="lazy" title="Mapa ' + esc(ev.titulo) + '" src="https://www.google.com/maps?q=' + q + '&output=embed"></iframe>' : "") + '</article>';
    }).join("");
  } else ocultarSeccion("lugar");

  /* ---------- Cronograma ---------- */
  if (B.cronograma && B.cronograma.length) {
    $("lista-cronograma").innerHTML = B.cronograma.map(function (c) {
      return '<li class="aparecer"><span class="c-icono">' + esc(c.icono) + '</span><span class="c-hora">' + esc(c.hora) + '</span><span>' + esc(c.texto) + '</span></li>';
    }).join("");
  } else ocultarSeccion("cronograma");

  /* ---------- Vestimenta ---------- */
  if (B.vestimenta && B.vestimenta.titulo) {
    $("vestimenta-titulo").textContent = B.vestimenta.titulo;
    $("vestimenta-texto").textContent = B.vestimenta.texto || "";
    var no = B.vestimenta.coloresNo || [];
    $("vestimenta-colores").innerHTML = no.length
      ? '<p class="paleta-titulo">🚫 ' + esc(B.vestimenta.tituloColores || "Colores que no se pueden usar") + '</p>' +
        no.map(function (c) { return '<span class="color-no" style="background:' + esc(c) + '"></span>'; }).join("")
      : "";
  } else ocultarSeccion("vestimenta");

  /* ---------- Galería + visor ---------- */
  var fotos = B.galeria || [], actual = 0;
  if (fotos.length) {
    $("grilla-fotos").innerHTML = fotos.map(function (f, i) {
      var mini = f.replace(/([^\/]+)$/, "mini/$1");   // copia chica para la grilla (si no existe, usa la grande)
      return '<button data-i="' + i + '" aria-label="Ver foto ' + (i + 1) + '"><img loading="lazy" src="' + esc(mini) +
        '" data-grande="' + esc(f) + '" onerror="if(this.src.indexOf(this.dataset.grande)<0)this.src=this.dataset.grande" alt="Foto ' + (i + 1) + '"></button>';
    }).join("");
    $("grilla-fotos").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (b) abrirVisor(+b.dataset.i);
    });
  } else ocultarSeccion("galeria");
  function abrirVisor(i) {
    actual = (i + fotos.length) % fotos.length;
    $("visor-img").src = fotos[actual];
    $("visor").classList.remove("oculto");
    document.body.classList.add("bloqueado");
  }
  function cerrarVisor() { $("visor").classList.add("oculto"); document.body.classList.remove("bloqueado"); }
  $("visor-cerrar").onclick = cerrarVisor;
  $("visor-ant").onclick = function () { abrirVisor(actual - 1); };
  $("visor-sig").onclick = function () { abrirVisor(actual + 1); };
  $("visor").addEventListener("click", function (e) { if (e.target.id === "visor") cerrarVisor(); });
  document.addEventListener("keydown", function (e) {
    if ($("visor").classList.contains("oculto")) return;
    if (e.key === "Escape") cerrarVisor();
    if (e.key === "ArrowLeft") abrirVisor(actual - 1);
    if (e.key === "ArrowRight") abrirVisor(actual + 1);
  });
  var tx = null;
  $("visor").addEventListener("touchstart", function (e) { tx = e.touches[0].clientX; }, { passive: true });
  $("visor").addEventListener("touchend", function (e) {
    if (tx === null) return;
    var dx = e.changedTouches[0].clientX - tx; tx = null;
    if (Math.abs(dx) > 50) abrirVisor(actual + (dx < 0 ? 1 : -1));
  });

  /* ---------- Videos ---------- */
  function idYoutube(url) {
    var m = String(url).match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
    return m ? m[1] : null;
  }
  if (B.videos && B.videos.length) {
    $("lista-videos").innerHTML = B.videos.map(function (v) {
      var inner = "";
      if (v.youtube && idYoutube(v.youtube)) {
        inner = '<iframe loading="lazy" title="' + esc(v.titulo || "Video") + '" src="https://www.youtube-nocookie.com/embed/' + idYoutube(v.youtube) +
          '" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>';
      } else if (v.archivo) {
        inner = '<video controls playsinline preload="metadata" src="' + esc(v.archivo) + '"></video>';
      }
      return '<div class="aparecer">' + (v.titulo ? '<h3>' + esc(v.titulo) + '</h3>' : "") + '<div class="video-caja">' + inner + '</div></div>';
    }).join("");
  } else ocultarSeccion("videos");

  /* ---------- Regalos ---------- */
  var R = B.regalos || {};
  var hayCuentas = R.cuentas && R.cuentas.length;
  var usaLista = !!(R.listaRegalos && conf.urlPlanilla);
  if (R.texto || hayCuentas || R.listaUrl || usaLista) {
    $("regalos-texto").textContent = R.texto || "";
    if (hayCuentas) {
      $("cuentas").innerHTML = R.cuentas.map(function (c) {
        var fila = function (et, val, copiable) {
          if (!val) return "";
          return '<div class="dato"><div><b>' + et + '</b><code>' + esc(val) + '</code></div>' +
            (copiable ? '<button class="btn-copiar" data-copiar="' + esc(val) + '">📋 Copiar</button>' : "") + '</div>';
        };
        return '<div class="cuenta-banco">' + fila("Alias", c.alias, true) + fila("Titular", c.titular) +
          fila("Banco", c.banco) + fila("CBU / CVU", c.cbu, true) + '</div>';
      }).join("") + (R.aviso ? '<p class="aviso-datos">⚠️ ' + esc(R.aviso) + '</p>' : "");
      $("transferencia").classList.remove("oculto");
    }
    if (R.listaUrl) $("regalos-lista").innerHTML = '<p><a class="boton secundario" target="_blank" rel="noopener" href="' + esc(R.listaUrl) + '">🛍️ Ver lista de regalos de la tienda</a></p>';
    if (usaLista) cargarRegalos();
  } else ocultarSeccion("regalos");

  /* Lista de regalos: los invitados reservan uno para que no se repita. */
  var regalos = [], regaloElegido = null, verTodosRegalos = false, REGALOS_VISIBLES = 12;
  function misRegalos() { try { return JSON.parse(lsGet("regalos-mios") || "{}"); } catch (e) { return {}; } }
  function guardarMisRegalos(m) { lsSet("regalos-mios", JSON.stringify(m)); }

  function cargarRegalos() {
    return api({ accion: "regalos" }).then(function (r) {
      if (!r.ok) return;
      regalos = r.regalos || [];
      pintarRegalos();
    }).catch(function () {});
  }

  function pintarRegalos() {
    var caja = $("lista-regalos-caja");
    caja.classList.toggle("oculto", !regalos.length);
    if (!regalos.length) return;
    var mios = misRegalos();
    var orden = regalos.slice().sort(function (a, b) {
      var pa = mios[a.id] ? 0 : a.reservado ? 2 : 1, pb = mios[b.id] ? 0 : b.reservado ? 2 : 1;
      return pa - pb;
    });
    $("lista-regalos").innerHTML = orden.map(function (g, k) {
      var mio = g.reservado && mios[g.id];
      var pie;
      if (mio) pie = '<p class="regalo-estado mio">✅ Lo vas a regalar vos</p>' +
        '<button class="boton secundario boton-ancho" data-cancelar-regalo="' + esc(g.id) + '">Ya no lo regalo</button>';
      else if (g.reservado) pie = '<p class="regalo-estado">💝 Ya lo eligió alguien</p>';
      else pie = '<button class="boton boton-ancho" data-reservar="' + esc(g.id) + '">🎁 Lo regalo yo</button>';
      var link = /^https?:\/\//i.test(g.link || "") ? g.link : "";
      var escondido = !verTodosRegalos && k >= REGALOS_VISIBLES;   // con muchos regalos, primero se ven 12
      return '<article class="regalo' + (g.reservado && !mio ? ' reservado' : '') + (mio ? ' mio' : '') + (escondido ? ' oculto' : '') + '">' +
        '<h4>' + esc(g.nombre) + '</h4>' +
        (g.detalle ? '<p class="regalo-detalle">' + esc(g.detalle) + '</p>' : '') +
        (g.precio ? '<p class="regalo-precio">' + esc(g.precio) + '</p>' : '') +
        (link ? '<a class="regalo-link" target="_blank" rel="noopener" href="' + esc(link) + '">🔗 Ver ejemplo</a>' : '') +
        '<div class="regalo-pie">' + pie + '</div></article>';
    }).join("");
    var mas = $("btn-mas-regalos"), faltan = orden.length - REGALOS_VISIBLES;
    mas.classList.toggle("oculto", verTodosRegalos || faltan <= 0);
    mas.textContent = "⬇️ Ver todos los regalos (" + faltan + " más)";
  }
  $("btn-mas-regalos").onclick = function () { verTodosRegalos = true; pintarRegalos(); };

  function abrirModalRegalo(g) {
    regaloElegido = g;
    $("modal-regalo-nombre").textContent = g.nombre;
    var p0 = leerPersonas()[0] || {};
    $("r-nombre").value = (p0.nombre ? (p0.nombre + " " + p0.apellido).trim() : "") || invitado || "";
    $("error-regalo").classList.add("oculto");
    $("modal-regalo").classList.remove("oculto");
    document.body.classList.add("bloqueado");
    setTimeout(function () { $("r-nombre").focus(); }, 50);
  }
  function cerrarModalRegalo() {
    $("modal-regalo").classList.add("oculto");
    document.body.classList.remove("bloqueado");
    regaloElegido = null;
  }
  $("cancelar-modal").onclick = cerrarModalRegalo;
  $("modal-regalo").addEventListener("click", function (e) { if (e.target.id === "modal-regalo") cerrarModalRegalo(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && regaloElegido) cerrarModalRegalo(); });

  $("lista-regalos").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.reservar) {
      var g = regalos.filter(function (x) { return x.id === b.dataset.reservar; })[0];
      if (g) abrirModalRegalo(g);
    }
    if (b.dataset.cancelarRegalo) {
      var id = b.dataset.cancelarRegalo, mios = misRegalos();
      if (!confirm("¿Querés liberar este regalo para que lo pueda elegir otra persona?")) return;
      b.disabled = true;
      api({ accion: "cancelar_regalo", id: id, token: mios[id] }).then(function (r) {
        if (!r.ok) { alert(r.error || "No se pudo liberar."); b.disabled = false; return; }
        delete mios[id]; guardarMisRegalos(mios);
        aviso("Listo, el regalo quedó libre");
        cargarRegalos();
      }).catch(function () { b.disabled = false; aviso("Sin conexión. Probá de nuevo."); });
    }
  });

  $("form-regalo").addEventListener("submit", function (e) {
    e.preventDefault();
    if (!regaloElegido) return;
    var nombre = $("r-nombre").value.trim(), err = $("error-regalo"), btn = $("btn-reservar");
    if (!nombre) { err.textContent = "👆 Escribí tu nombre."; err.classList.remove("oculto"); $("r-nombre").focus(); return; }
    btn.disabled = true; btn.textContent = "⏳ Reservando...";
    var id = regaloElegido.id;
    api({ accion: "reservar_regalo", id: id, nombre: nombre, codigo: codigo }).then(function (r) {
      btn.disabled = false; btn.textContent = "✅ Sí, lo regalo yo";
      if (!r.ok) { cerrarModalRegalo(); aviso("⚠️ " + (r.error || "No se pudo reservar. Probá de nuevo.")); cargarRegalos(); return; }
      var mios = misRegalos(); mios[id] = r.token; guardarMisRegalos(mios);
      cerrarModalRegalo();
      aviso("🎁 ¡Gracias! El regalo quedó reservado a tu nombre");
      lanzarConfeti();
      cargarRegalos();
    }).catch(function () {
      btn.disabled = false; btn.textContent = "✅ Sí, lo regalo yo";
      err.textContent = "⚠️ Sin conexión. Probá de nuevo en un ratito."; err.classList.remove("oculto");
    });
  });

  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-copiar]"); if (!b) return;
    var t = b.getAttribute("data-copiar");
    var ok = function () { aviso("✅ ¡Copiado! Ya lo podés pegar"); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(ok, function () { copiarViejo(t); ok(); });
    else { copiarViejo(t); ok(); }
  });
  function copiarViejo(t) {
    var ta = document.createElement("textarea"); ta.value = t; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); } catch (e) {} ta.remove();
  }

  /* ---------- Alojamiento ---------- */
  if (B.alojamiento && B.alojamiento.length) {
    $("lista-alojamiento").innerHTML = B.alojamiento.map(function (a) {
      return '<article class="tarjeta aparecer"><div class="tarjeta-cuerpo"><p class="icono-grande">🏨</p><h3>' + esc(a.nombre) + '</h3><p>' + esc(a.texto) + '</p>' +
        (a.url ? '<a class="boton" target="_blank" rel="noopener" href="' + esc(a.url) + '">Ver más</a>' : "") + '</div></article>';
    }).join("");
  } else ocultarSeccion("alojamiento");

  /* =====================================================================
     CONFIRMACIÓN DE ASISTENCIA — una tarjeta por cada persona de la invitación
     ===================================================================== */
  var form = $("form-rsvp");
  var lugaresFijos = !!codigo || lugaresParam > 0;   // invitación personal: una tarjeta por lugar reservado
  var opcionesComida = conf.opcionesComida || ["Ninguna", "Vegetariano", "Vegano", "Celíaco (sin TACC)", "Otra"];
  var esOtra = function (o) { return /^otr/i.test(o || ""); };   // "Otra": abre un casillero para escribir cuál
  var iconoDieta = function (o) {
    return /ningun/i.test(o) ? "🍽️" : /vegetar/i.test(o) ? "🥗" : /vegan/i.test(o) ? "🌱" : /cel[ií]ac|tacc/i.test(o) ? "🌾" : esOtra(o) ? "✏️" : "•";
  };
  /* Separa lo guardado ("Vegano", "Otra: sin lactosa"...) en el botón elegido y el texto de "¿Cuál?". */
  function leerDieta(valor) {
    valor = String(valor || "");
    if (!valor || /^ningun/i.test(valor)) return { opcion: opcionesComida[0], cual: "" };
    if (opcionesComida.indexOf(valor) >= 0) return { opcion: valor, cual: "" };
    var otra = opcionesComida.filter(esOtra)[0];
    if (!otra) return { opcion: opcionesComida[0], cual: "" };
    return { opcion: otra, cual: valor.replace(/^otr[oa]s?\s*(\([^)]*\))?\s*:?\s*/i, "") };
  }
  if (conf.fechaLimite) {   // fecha límite: arriba (después de la cuenta regresiva) y en "Confirmá tu asistencia"
    $("texto-limite").innerHTML = "📅 Confirmá antes del <b>" + esc(conf.fechaLimite) + "</b>";
    $("texto-limite").className = "limite-destacado";
    $("aviso-limite").innerHTML = '<p>📅 Por favor, confirmá tu asistencia antes del <b>' + esc(conf.fechaLimite) + '</b></p>' +
      '<a class="boton" href="#confirmar">✅ Confirmar asistencia</a>';
    $("aviso-limite").classList.remove("oculto");
  }
  if (!conf.preguntarCancion) $("bloque-cancion").classList.add("oculto");

  function tarjetaPersona(i, p, total) {
    p = p || {};
    if (/^Invitado \d+$/.test(p.nombre || "")) p.nombre = "";   // sin nombre: se deja el casillero vacío
    var n = "p" + i, titulo = total === 1 ? "Tus datos" : "Invitado " + (i + 1);
    var marcado = function (a, b) { return a === b ? " checked" : ""; };
    var dieta = leerDieta(p.comida);
    return '<fieldset class="persona" data-i="' + i + '">' +
      '<legend>' + titulo + '</legend>' +
      (!lugaresFijos && i > 0 ? '<button type="button" class="quitar-persona" data-quitar="' + i + '" aria-label="Quitar persona">✕</button>' : '') +
      '<div class="fila-2">' +
        '<div><label for="' + n + '-nombre">Nombre</label><input id="' + n + '-nombre" data-campo="nombre" type="text" autocomplete="' + (i ? "off" : "given-name") + '" value="' + esc(p.nombre || "") + '"></div>' +
        '<div><label for="' + n + '-apellido">Apellido</label><input id="' + n + '-apellido" data-campo="apellido" type="text" autocomplete="' + (i ? "off" : "family-name") + '" value="' + esc(p.apellido || "") + '"></div>' +
      '</div>' +
      '<p class="pregunta">¿Confirmás tu asistencia?</p>' +
      '<div class="opciones-grandes">' +
        '<label class="opcion"><input type="radio" name="' + n + '-asiste" value="Sí"' + marcado(p.asiste, "Sí") + '><span>🎉 ¡Confirmo!</span></label>' +
        '<label class="opcion"><input type="radio" name="' + n + '-asiste" value="No"' + marcado(p.asiste, "No") + '><span>😢 No podré asistir</span></label>' +
      '</div>' +
      '<div class="persona-extra' + (p.asiste === "No" ? " oculto" : "") + '">' +
        (conf.preguntarNinos !== false ?
          '<p class="pregunta">¿Es adulto o niño/a?</p>' +
          '<div class="opciones-grandes">' +
            '<label class="opcion"><input type="radio" name="' + n + '-tipo" value="Adulto"' + (p.tipo === "Niño/a" ? "" : " checked") + '><span>👤 Adulto</span></label>' +
            '<label class="opcion"><input type="radio" name="' + n + '-tipo" value="Niño/a"' + marcado(p.tipo, "Niño/a") + '><span class="doble">🧒 Niño/a<small>hasta 12 años</small></span></label>' +
          '</div>' : '') +
        (conf.preguntarComida !== false ?
          '<p class="pregunta">¿Alguna restricción alimentaria?</p>' +
          '<div class="opciones-dieta">' + opcionesComida.map(function (o) {
            return '<label class="opcion"><input type="radio" name="' + n + '-dieta" value="' + esc(o) + '"' + marcado(o, dieta.opcion) + '><span>' + iconoDieta(o) + ' ' + esc(o) + '</span></label>';
          }).join("") + '</div>' +
          '<div class="dieta-otra' + (esOtra(dieta.opcion) ? '' : ' oculto') + '">' +
            '<label for="' + n + '-dieta-otra">¿Cuál?</label>' +
            '<input id="' + n + '-dieta-otra" data-campo="dieta-otra" type="text" maxlength="60" autocomplete="off" placeholder="Ej: diabético, sin lactosa, alergia al maní" value="' + esc(dieta.cual) + '">' +
          '</div>' : '') +
      '</div>' +
    '</fieldset>';
  }

  function comidaDe(f, i, cual) {
    var d = f.querySelector('input[name="p' + i + '-dieta"]:checked'), o = d ? d.value : opcionesComida[0];
    return esOtra(o) && cual ? o + ": " + cual : o;
  }

  /* Lee lo que completó el invitado en cada tarjeta. */
  function leerPersonas() {
    return Array.prototype.map.call(document.querySelectorAll("#integrantes .persona"), function (f) {
      var i = f.dataset.i, sel = function (q) { var e = f.querySelector(q); return e ? e.value : ""; };
      var asiste = f.querySelector('input[name="p' + i + '-asiste"]:checked');
      var tipo = f.querySelector('input[name="p' + i + '-tipo"]:checked');
      return { nombre: sel('[data-campo="nombre"]').trim(), apellido: sel('[data-campo="apellido"]').trim(),
               asiste: asiste ? asiste.value : "", tipo: tipo ? tipo.value : "Adulto",
               comida: comidaDe(f, i, sel('[data-campo="dieta-otra"]').trim()) };
    });
  }

  function pintarPersonas(lista, cantidad) {
    var html = "";
    for (var i = 0; i < cantidad; i++) html += tarjetaPersona(i, lista[i], cantidad);
    $("integrantes").innerHTML = html;
    $("btn-agregar-persona").classList.toggle("oculto", lugaresFijos || cantidad >= maxLugares);
    $("btn-ninguno").classList.toggle("oculto", cantidad < 2);
    actualizarResumen();
  }

  function actualizarResumen() {
    var l = leerPersonas(), vienen = l.filter(function (p) { return p.asiste === "Sí"; });
    var ninos = vienen.filter(function (p) { return p.tipo === "Niño/a"; }).length;
    document.querySelectorAll("#integrantes .persona").forEach(function (f, k) {
      f.querySelector(".persona-extra").classList.toggle("oculto", l[k].asiste === "No");
      var otra = f.querySelector(".dieta-otra");
      if (otra) otra.classList.toggle("oculto", !esOtra(l[k].comida));
      f.classList.toggle("viene", l[k].asiste === "Sí");
      f.classList.toggle("no-viene", l[k].asiste === "No");
    });
    if (conf.preguntarCancion) $("bloque-cancion").classList.toggle("oculto", l.length > 0 && l.every(function (p) { return p.asiste === "No"; }));
    var r = $("resumen-rsvp"), respondieron = l.filter(function (p) { return p.asiste; }).length;
    if (!respondieron || l.length < 2) { r.classList.add("oculto"); return; }
    r.innerHTML = vienen.length
      ? "🎉 Van a venir <b>" + vienen.length + (l.length > 1 ? " de " + l.length : "") + "</b>" +
        (ninos ? " (" + (vienen.length - ninos) + " adulto" + (vienen.length - ninos === 1 ? "" : "s") + " y " + ninos + " niño" + (ninos === 1 ? "" : "s") + ")" : "")
      : "😢 Nadie puede venir";
    r.classList.remove("oculto");
  }

  form.addEventListener("change", actualizarResumen);
  form.addEventListener("change", function (e) {   // al elegir "Otra", el cursor va al casillero "¿Cuál?"
    if (/-dieta$/.test(e.target.name || "") && esOtra(e.target.value)) {
      var c = e.target.closest(".persona").querySelector('[data-campo="dieta-otra"]');
      if (c && !c.value) c.focus();
    }
  });
  form.addEventListener("input", function (e) {   // al corregir, se borra el aviso de error
    var t = e.target.closest(".persona.falta");
    if (t) { t.classList.remove("falta"); $("error-form").classList.add("oculto"); }
  });
  form.addEventListener("change", function (e) {
    var t = e.target.closest(".persona.falta");
    if (t) { t.classList.remove("falta"); $("error-form").classList.add("oculto"); }
  });
  form.addEventListener("click", function (e) {
    var q = e.target.closest("[data-quitar]");
    if (!q) return;
    var l = leerPersonas(); l.splice(+q.dataset.quitar, 1);
    pintarPersonas(l, l.length);
  });
  $("btn-agregar-persona").onclick = function () {
    var l = leerPersonas();
    if (l.length < maxLugares) { pintarPersonas(l, l.length + 1); var u = document.querySelector("#integrantes .persona:last-child input"); if (u) u.focus(); }
  };
  $("btn-ninguno").onclick = function () {
    document.querySelectorAll('#integrantes input[value="No"]').forEach(function (r) { r.checked = true; });
    actualizarResumen();
  };

  /* Muestra el nombre y los lugares del invitado (del link o de la planilla). */
  function aplicarInvitado(nombre, lugares) {
    invitado = nombre;
    if (lugares > 0) maxLugares = Math.min(lugares, 30);
    var sp = $("sobre-para");   // el sobre se borra al abrirlo: si la planilla contesta después, ya no está
    if (sp) sp.textContent = "Querido/a " + nombre + ", tenés una invitación especial";
    var s = $("saludo-invitado");
    s.textContent = "✨ Invitación para: " + nombre;
    s.classList.remove("oculto");
    var li = $("lugares-info");
    li.innerHTML = "🎟️ Reservamos <b>" + maxLugares + (maxLugares === 1 ? " lugar</b> para vos" : " lugares</b> para ustedes");
    li.classList.remove("oculto");
    if (lugaresFijos) pintarPersonas(leerPersonas(), maxLugares);
  }

  pintarPersonas([], lugaresFijos ? maxLugares : 1);
  if (invitado) aplicarInvitado(invitado, maxLugares);

  function mostrarConfirmado(d) {
    $("aviso-limite").classList.add("oculto");   // ya respondió: no hace falta recordarle la fecha
    var box = $("ya-confirmado"), si = d.asiste === "Sí", l = d.integrantes || [];
    var saludo = invitado || d.nombre;
    var vienen = l.filter(function (p) { return p.asiste === "Sí"; }), noVienen = l.filter(function (p) { return p.asiste !== "Sí"; });
    var nombreDe = function (p) { return esc((p.nombre + " " + (p.apellido || "")).trim()); };
    box.innerHTML = '<p class="icono-grande">' + (si ? "🥳" : "💌") + '</p>' +
      '<h3>' + (si ? "¡Gracias, " + esc(saludo) + "! " + (d.personas > 1 ? "Los" : "Te") + " esperamos" : "¡Gracias por avisarnos, " + esc(saludo) + "!") + '</h3>' +
      (si ? '<p>Confirmaste <b>' + d.personas + (d.personas == 1 ? " lugar" : " lugares") + '</b>.</p>' : '<p>Los vamos a extrañar.</p>') +
      (vienen.length ? '<ul class="lista-confirmados">' + vienen.map(function (p) {
        return '<li>✅ ' + nombreDe(p) + (p.tipo === "Niño/a" ? " <small>(niño/a)</small>" : "") +
          (p.comida && !/^ningun/i.test(p.comida) ? " <small>· " + esc(p.comida) + "</small>" : "") + '</li>';
      }).join("") + '</ul>' : '') +
      (si && noVienen.length ? '<p class="ayuda">No vienen: ' + noVienen.map(nombreDe).join(", ") + '</p>' : '') +
      '<button class="boton secundario" id="btn-cambiar">✏️ Cambiar mi respuesta</button>';
    box.classList.remove("oculto");
    form.classList.add("oculto");
    $("btn-cambiar").onclick = function () {
      lsDel(claveRsvp);
      box.classList.add("oculto");
      form.classList.remove("oculto");
      if (l.length) pintarPersonas(l, lugaresFijos ? maxLugares : l.length);
      if (d.cancion) $("f-cancion").value = d.cancion;
      if (d.mensaje) $("f-mensaje").value = d.mensaje;
    };
  }
  var previo = null;
  try { previo = JSON.parse(lsGet(claveRsvp) || "null"); } catch (e) {}
  if (previo) mostrarConfirmado(previo);

  /* Invitación personal: hasta que la planilla diga cuántos lugares tiene, no se muestra ningún número
     (antes se veía el valor por defecto, 2, y en celulares lentos quedaba así). */
  if (codigo && conf.urlPlanilla) {
    var invLista = false;
    var esperando = function (si) {
      form.classList.toggle("esperando", si);
      $("cargando-inv").classList.toggle("oculto", !si);
    };
    var sinDatos = function () {   // no se pudo leer la planilla: formulario libre, como el link general
      if (invLista) return;
      invLista = true; esperando(false);
      lugaresFijos = false; maxLugares = Math.max(maxLugares, 10);
      pintarPersonas(leerPersonas().slice(0, 1), 1);
    };
    var noEncontrada = function () {   // el código no existe (por ejemplo, una invitación borrada)
      invLista = true; esperando(false);
      form.classList.add("oculto"); $("ya-confirmado").classList.add("oculto");
      var wa = String(conf.whatsapp || "").replace(/\D/g, "");
      $("inv-no-encontrada").innerHTML = '<p class="icono-grande">😕</p><h3>No encontramos esta invitación</h3>' +
        '<p>Puede que el link esté incompleto o que lo hayamos cambiado. Escribinos y te pasamos el correcto.</p>' +
        (wa ? '<a class="boton" target="_blank" rel="noopener" href="https://wa.me/' + wa + '">💬 Escribinos por WhatsApp</a>' : '');
      $("inv-no-encontrada").classList.remove("oculto");
    };
    var cargarInvitacion = function (intento) {
      api({ accion: "invitacion", codigo: codigo }).then(function (r) {
        if (!r.ok) return r.error === "no_encontrado" ? noEncontrada() : sinDatos();
        invLista = true; esperando(false); lugaresFijos = true;
        aplicarInvitado(r.nombre, r.lugares);
        // Si ya respondieron desde otro celular, se muestra su respuesta.
        if (!previo && r.integrantes && r.integrantes.length) {
          var vienen = r.integrantes.filter(function (p) { return p.asiste === "Sí"; }).length;
          mostrarConfirmado({ nombre: r.nombre, asiste: vienen ? "Sí" : "No", personas: vienen, integrantes: r.integrantes,
                              cancion: r.cancion || "", mensaje: r.mensaje || "" });
        }
      }).catch(function (e) {   // falla de conexión: se reintenta dos veces antes de rendirse
        if (window.console) console.warn("No se pudo leer la invitación:", e);
        if (intento < 3) setTimeout(function () { cargarInvitacion(intento + 1); }, 2000); else sinDatos();
      });
    };
    if (!previo) esperando(true);
    setTimeout(sinDatos, 25000);   // si la planilla no contesta en 25 segundos, se puede confirmar igual
    cargarInvitacion(1);
  }

  function enviarPorWhatsapp(d) {
    var l = d.integrantes || [];
    var txt = "¡Hola! Respondo la invitación" + (invitado ? " de *" + invitado + "*" : "") + " al casamiento de " + nombres + ".\n\n" +
      l.map(function (p) {
        var n = (p.nombre + " " + (p.apellido || "")).trim();
        return p.asiste === "Sí"
          ? "✅ " + n + " — " + (p.tipo === "Niño/a" ? "niño/a" : "adulto") + (p.comida && !/^ningun/i.test(p.comida) ? " — " + p.comida : "")
          : "❌ " + n + " — no puede ir";
      }).join("\n") +
      (d.cancion ? "\n\n🎶 Canción: " + d.cancion : "") +
      (d.mensaje ? "\n💌 " + d.mensaje : "");
    window.open("https://wa.me/" + String(conf.whatsapp || "").replace(/\D/g, "") + "?text=" + encodeURIComponent(txt), "_blank");
  }

  function marcarError(msg, tarjeta) {
    var err = $("error-form");
    err.textContent = msg; err.classList.remove("oculto");
    document.querySelectorAll(".persona.falta").forEach(function (f) { f.classList.remove("falta"); });
    if (tarjeta) {
      tarjeta.classList.add("falta");
      tarjeta.scrollIntoView({ behavior: "smooth", block: "center" });
      var inp = Array.prototype.filter.call(tarjeta.querySelectorAll("input[type=text]"), function (x) { return !x.value && x.offsetParent; })[0];
      if (inp) setTimeout(function () { inp.focus(); }, 400);
    }
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var l = leerPersonas().map(function (p, k, todos) {
      if (!p.nombre) p.nombre = todos.length === 1 && invitado && p.asiste === "No" ? invitado : "Invitado " + (k + 1);
      return p;
    });
    var tarjetas = document.querySelectorAll("#integrantes .persona");
    var titulo = function (k) { return l.length === 1 ? "" : " (Invitado " + (k + 1) + ")"; };
    for (var k = 0; k < l.length; k++) {
      if (!l[k].asiste) return marcarError("👆 Tocá si viene o no" + titulo(k) + ".", tarjetas[k]);
      if (l[k].asiste === "Sí" && (/^Invitado \d+$/.test(l[k].nombre) || !l[k].apellido)) return marcarError("👆 Escribí el nombre y el apellido" + titulo(k) + ".", tarjetas[k]);
      if (l[k].asiste === "Sí" && esOtra(l[k].comida) && opcionesComida.indexOf(l[k].comida) >= 0) return marcarError("✏️ Contanos cuál es la restricción alimentaria" + titulo(k) + ".", tarjetas[k]);
    }
    if (!codigo && !invitado && /^Invitado \d+$/.test(l[0].nombre)) return marcarError("👆 Escribí tu nombre.", tarjetas[0]);
    $("error-form").classList.add("oculto");
    document.querySelectorAll(".persona.falta").forEach(function (f) { f.classList.remove("falta"); });

    var vienen = l.filter(function (p) { return p.asiste === "Sí"; });
    var si = vienen.length > 0;
    var primero = vienen[0] || l[0];
    var d = {
      fecha: new Date().toLocaleString("es-AR"),
      codigo: codigo,
      invitacion: invitado || "(link general)",
      lugaresReservados: maxLugares,
      nombre: (primero.nombre + " " + primero.apellido).trim() || invitado,
      asiste: si ? "Sí" : "No",
      personas: vienen.length,
      integrantes: l,
      cancion: si ? ($("f-cancion").value || "").trim() : "",
      mensaje: ($("f-mensaje").value || "").trim()
    };

    var btn = $("btn-enviar");
    var terminar = function () {
      lsSet(claveRsvp, JSON.stringify(d));
      mostrarConfirmado(d);
      $("confirmar").scrollIntoView({ behavior: "smooth" });
      if (si) lanzarConfeti();
    };

    if (conf.urlPlanilla) {
      btn.disabled = true; btn.textContent = "⏳ Enviando...";
      var listo = function () { btn.disabled = false; btn.textContent = "✅ Enviar confirmación"; };
      api(Object.assign({ accion: "confirmar" }, d))
        .then(function (r) {
          listo();
          if (r.ok) { d.personas = r.personas; aviso("✅ ¡Confirmación enviada!"); terminar(); }
          else marcarError("⚠️ " + (r.error || "No se pudo enviar. Probá de nuevo."));
        })
        .catch(function () {
          listo();
          aviso("Sin conexión: te abrimos WhatsApp para enviarla");
          enviarPorWhatsapp(d); terminar();
        });
    } else {
      enviarPorWhatsapp(d); terminar();
    }
  });

  /* ---------- Confeti ---------- */
  function lanzarConfeti() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var c = document.createElement("canvas");
    c.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:400";
    c.width = innerWidth; c.height = innerHeight; document.body.appendChild(c);
    var ctx = c.getContext("2d"), cols = ["#7b1e2e", "#e8a6b4", "#9a9597", "#ffffff", "#1c1a1b"], ps = [];
    for (var i = 0; i < 140; i++) ps.push({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * .5, r: 4 + Math.random() * 6, vy: 2 + Math.random() * 3, vx: -1 + Math.random() * 2, a: Math.random() * 6, col: cols[i % cols.length] });
    var t0 = Date.now();
    (function loop() {
      ctx.clearRect(0, 0, c.width, c.height);
      ps.forEach(function (p) { p.y += p.vy; p.x += p.vx + Math.sin(p.a += .05); ctx.fillStyle = p.col; ctx.fillRect(p.x, p.y, p.r, p.r * .6); });
      if (Date.now() - t0 < 3500) requestAnimationFrame(loop); else c.remove();
    })();
  }

  /* ---------- Animación al hacer scroll ---------- */
  var els = document.querySelectorAll(".aparecer");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("visible"); io.unobserve(en.target); } });
    }, { threshold: .12 });
    els.forEach(function (el) { io.observe(el); });
  } else els.forEach(function (el) { el.classList.add("visible"); });
})();
