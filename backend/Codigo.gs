/**
 * =====================================================================
 *  BACKEND DE LA INVITACIÓN — Google Apps Script
 *  (el código vive en GitHub: backend/Codigo.gs; los datos en la planilla)
 * =====================================================================
 *
 *  La planilla tiene estas pestañas (se crean solas):
 *   - Invitados       → tu lista: nombre, lugares, teléfono. Cada uno recibe un código
 *                       y su estado (Pendiente / Viene / No viene) se actualiza solo.
 *   - Personas        → una fila por persona: si viene, si es adulto o niño/a y su menú.
 *                       Ideal para el salón y el catering.
 *   - Regalos         → la lista de regalos. Los invitados marcan "Lo regalo yo"
 *                       y queda reservado para que nadie lo repita.
 *   - Confirmaciones  → historial de todas las respuestas que llegan.
 *   - Resumen         → totales: cuántas personas vienen, pendientes, etc.
 *   - Ajustes         → la clave del panel de los novios.
 *
 *  INSTALACIÓN (una sola vez, desde una computadora):
 *   1. En la planilla: Extensiones > Apps Script.
 *   2. Borrá todo, pegá este archivo completo y guardá (💾).
 *   3. Implementar > Nueva implementación > ⚙️ "Aplicación web"
 *        Ejecutar como: Yo   ·   Quién tiene acceso: Cualquier persona
 *   4. Autorizá los permisos y copiá la URL que termina en /exec.
 *   5. Pegala en config.js → confirmacion.urlPlanilla
 *   6. En la pestaña "Ajustes" escribí una clave para el panel (celda B2).
 *
 *  ACTUALIZAR (cuando cambie este archivo en GitHub):
 *   Pegá el código nuevo, guardá y andá a Implementar > Gestionar implementaciones >
 *   ✏️ Editar > Versión: "Nueva versión" > Implementar. (La URL /exec no cambia.)
 */

var VERSION = "2.3";

var H_INVITADOS = "Invitados";
var H_CONFIRMACIONES = "Confirmaciones";
var H_RESUMEN = "Resumen";
var H_AJUSTES = "Ajustes";
var H_REGALOS = "Regalos";
var H_PERSONAS = "Personas";

var COL_INV = ["Código", "Nombre", "Lugares", "Teléfono", "Estado", "Personas confirmadas", "Última respuesta", "Notas",
               "Adultos", "Niños"];
var COL_CONF = ["Fecha", "Código", "Invitación", "Lugares reservados", "Nombre", "¿Asiste?", "Personas",
                "Detalle por persona", "Comida especial", "Canción", "Mensaje", "Adultos", "Niños"];
var COL_PER = ["Código", "Invitación", "Nombre", "Apellido", "¿Asiste?", "Adulto / Niño", "Alimentación", "Última respuesta"];
var TIPO_ADULTO = "Adulto", TIPO_NINO = "Niño/a", SIN_DIETA = "Ninguno";

var COL_REG = ["ID", "Regalo", "Detalle", "Precio aprox.", "Link", "Estado", "Reservado por", "Fecha", "Código invitado", "Token (no tocar)"];
var REG_LIBRE = "Disponible", REG_RESERVADO = "Reservado";

var ESTADO_PENDIENTE = "Pendiente", ESTADO_VIENE = "Viene", ESTADO_NO = "No viene";

/* ======================= ENTRADAS HTTP ======================= */

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.accion) return responder_(procesar_(p));
  procesar_({ accion: "estado" });   // prepara las pestañas y actualiza el Resumen
  return responder_({ ok: true, mensaje: "✅ El backend de la invitación está funcionando.", version: VERSION });
}

function doPost(e) {
  var datos = {};
  try {
    if (e && e.postData && e.postData.contents) datos = JSON.parse(e.postData.contents);
  } catch (err) {
    datos = (e && e.parameter) || {};          // compatibilidad con formularios viejos
  }
  if (!datos.accion) datos.accion = "confirmar";
  return responder_(procesar_(datos));
}

function procesar_(d) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    prepararPlanilla_();
    switch (d.accion) {
      case "estado":        actualizarResumen_(); return { ok: true, version: VERSION };
      case "invitacion":    return accionInvitacion_(d);
      case "confirmar":     return accionConfirmar_(d);
      case "regalos":       return accionRegalos_();
      case "reservar_regalo": return accionReservarRegalo_(d);
      case "cancelar_regalo": return accionCancelarRegalo_(d);
      case "admin_regalo_crear":   return conClave_(d, accionAdminRegaloCrear_);
      case "admin_regalo_editar":  return conClave_(d, accionAdminRegaloEditar_);
      case "admin_regalo_borrar":  return conClave_(d, accionAdminRegaloBorrar_);
      case "admin_regalo_liberar": return conClave_(d, accionAdminRegaloLiberar_);
      case "admin_datos":   return conClave_(d, accionAdminDatos_);
      case "admin_crear":   return conClave_(d, accionAdminCrear_);
      case "admin_editar":  return conClave_(d, accionAdminEditar_);
      case "admin_borrar":  return conClave_(d, accionAdminBorrar_);
      default:              return { ok: false, error: "Acción desconocida" };
    }
  } catch (err) {
    return { ok: false, error: String(err && err.message || err) };
  } finally {
    lock.releaseLock();
  }
}

function responder_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ======================= ACCIONES PÚBLICAS ======================= */

/** Datos de una invitación personalizada (lo que ve el invitado). */
function accionInvitacion_(d) {
  var inv = buscarInvitado_(d.codigo);
  if (!inv) return { ok: false, error: "no_encontrado" };
  var r = { ok: true, nombre: inv.nombre, lugares: inv.lugares, estado: inv.estado, personas: inv.personas, integrantes: [] };
  if (inv.estado !== ESTADO_PENDIENTE) {
    r.integrantes = leerPersonas_(inv.codigo);
    var ult = ultimaConfirmacion_(inv.codigo);
    if (ult) { r.cancion = String(ult[9] || ""); r.mensaje = String(ult[10] || ""); }
  }
  return r;
}

/** Guarda una confirmación de asistencia (con el detalle de cada persona de la invitación). */
function accionConfirmar_(d) {
  var codigo = limpiar_(d.codigo, 20).toUpperCase();
  var inv = codigo ? buscarInvitado_(codigo) : null;
  if (codigo && !inv) return { ok: false, error: "Invitación no encontrada. Revisá el link que te enviaron." };

  var lugares = inv ? inv.lugares : entero_(d.lugaresReservados, 1, 30, 2);
  var invitacion = inv ? inv.nombre : (limpiar_(d.invitacion, 120) || "(link general)");
  var lista = integrantes_(d, lugares);
  if (!lista.length) return { ok: false, error: "Falta el nombre." };

  var vienen = lista.filter(function (p) { return p.asiste === "Sí"; });
  var ninos = vienen.filter(function (p) { return p.tipo === TIPO_NINO; }).length;
  var adultos = vienen.length - ninos, personas = vienen.length;
  var asiste = personas > 0 ? "Sí" : "No";
  var nombre = vienen.length ? nombreCompleto_(vienen[0]) : invitacion;
  var detalle = lista.map(function (p) {
    if (p.asiste !== "Sí") return "❌ " + nombreCompleto_(p);
    var extra = [p.tipo === TIPO_NINO ? "niño/a" : "adulto"];
    if (p.comida !== SIN_DIETA) extra.push(p.comida);
    return "✅ " + nombreCompleto_(p) + " (" + extra.join(", ") + ")";
  }).join(" · ");
  var ahora = new Date();

  hoja_(H_CONFIRMACIONES).appendRow([
    ahora, codigo, invitacion, lugares, nombre, asiste, personas, detalle, textoMenus_(contarMenus_(vienen)),
    limpiar_(d.cancion, 200), limpiar_(d.mensaje, 1000), adultos, ninos
  ].map(seguro_));

  // Pestaña Personas: si la invitación ya había respondido, se reemplaza su respuesta anterior.
  var hp = hoja_(H_PERSONAS);
  if (codigo) borrarPersonas_(codigo);
  var filas = lista.map(function (p) {
    var si = p.asiste === "Sí";
    return [codigo, invitacion, p.nombre, p.apellido, si ? "Sí" : "No", si ? p.tipo : "", si ? p.comida : "", ahora].map(seguro_);
  });
  hp.getRange(hp.getLastRow() + 1, 1, filas.length, COL_PER.length).setValues(filas);

  if (inv) {
    var hi = hoja_(H_INVITADOS);
    hi.getRange(inv.fila, 5, 1, 3).setValues([[asiste === "Sí" ? ESTADO_VIENE : ESTADO_NO, personas, ahora]]);
    hi.getRange(inv.fila, 9, 1, 2).setValues([[adultos, ninos]]);
  }
  actualizarResumen_();
  return { ok: true, personas: personas, adultos: adultos, ninos: ninos, asiste: asiste };
}

/** Lista de personas que manda el formulario (nunca más que los lugares reservados). */
function integrantes_(d, lugares) {
  var lista = d.integrantes;
  if (Object.prototype.toString.call(lista) !== "[object Array]" || !lista.length) {
    // Formulario viejo: una sola persona + cantidad.
    var si = d.asiste === "Sí" || d.asiste === "Si", n = si ? entero_(d.personas, 1, lugares, 1) : 1;
    lista = [{ nombre: d.nombre, asiste: si ? "Sí" : "No", comida: d.comida }];
    for (var k = 2; k <= n; k++) lista.push({ nombre: "Acompañante " + k, asiste: "Sí" });
  }
  return lista.slice(0, lugares).map(function (p, i) {
    p = p || {};
    var asiste = p.asiste === "Sí" || p.asiste === "Si" ? "Sí" : "No";
    var comida = limpiar_(p.comida, 80);
    return {
      nombre: limpiar_(p.nombre, 60) || ("Invitado " + (i + 1)),
      apellido: limpiar_(p.apellido, 60),
      asiste: asiste,
      tipo: /^ni/i.test(String(p.tipo || "")) ? TIPO_NINO : TIPO_ADULTO,
      comida: !comida || /^ningun/i.test(comida) ? SIN_DIETA : comida
    };
  });
}

/** La última respuesta que mandó una invitación (para recuperar su canción y mensaje). */
function ultimaConfirmacion_(codigo) {
  var h = hoja_(H_CONFIRMACIONES), n = h.getLastRow() - 1;
  if (n <= 0) return null;
  var filas = h.getRange(2, 1, n, COL_CONF.length).getValues();
  for (var i = filas.length - 1; i >= 0; i--) if (String(filas[i][1]).trim().toUpperCase() === codigo) return filas[i];
  return null;
}

function nombreCompleto_(p) { return p ? (p.nombre + " " + (p.apellido || "")).trim() : ""; }

function contarMenus_(personas) {
  var m = {};
  personas.forEach(function (p) { if (p.comida && p.comida !== SIN_DIETA) m[p.comida] = (m[p.comida] || 0) + 1; });
  return m;
}
function textoMenus_(m) {
  return Object.keys(m).map(function (k) { return k + ": " + m[k]; }).join(", ");
}

/* ======================= ACCIONES DEL PANEL ======================= */

function conClave_(d, fn) {
  var clave = String(hoja_(H_AJUSTES).getRange("B2").getValue() || "").trim();
  if (!clave || clave === "ESCRIBÍ-TU-CLAVE-ACÁ") {
    return { ok: false, error: "sin_clave", mensaje: "Primero escribí una clave en la pestaña Ajustes de la planilla (celda B2)." };
  }
  if (String(d.clave || "") !== clave) {
    Utilities.sleep(1500);   // frena intentos al azar
    return { ok: false, error: "clave_incorrecta", mensaje: "Clave incorrecta." };
  }
  return fn(d);
}

function accionAdminDatos_() {
  completarCodigos_();
  actualizarResumen_();
  var invitados = leerInvitados_().map(function (i) {
    return { codigo: i.codigo, nombre: i.nombre, lugares: i.lugares, telefono: i.telefono,
             estado: i.estado, personas: i.personas, adultos: i.adultos, ninos: i.ninos,
             fecha: fechaTexto_(i.fecha), notas: i.notas };
  });
  var hc = hoja_(H_CONFIRMACIONES), n = hc.getLastRow() - 1, confirmaciones = [];
  if (n > 0) {
    confirmaciones = hc.getRange(2, 1, n, COL_CONF.length).getValues().map(function (r) {
      return { fecha: fechaTexto_(r[0]), codigo: r[1], invitacion: r[2], lugares: r[3], nombre: r[4], asiste: r[5],
               personas: r[6], detalle: r[7], comida: r[8], cancion: r[9], mensaje: r[10],
               adultos: r[11], ninos: r[12] };
    }).reverse();
  }
  var t = { invitaciones: invitados.length, lugares: 0, vienen: 0, personas: 0, adultos: 0, ninos: 0,
            noVienen: 0, pendientes: 0, personasPendientes: 0, menus: menusConfirmados_() };
  invitados.forEach(function (i) {
    t.lugares += i.lugares;
    if (i.estado === ESTADO_VIENE) { t.vienen++; t.personas += i.personas; t.adultos += (i.adultos + i.ninos) ? i.adultos : i.personas; t.ninos += i.ninos; }
    else if (i.estado === ESTADO_NO) t.noVienen++;
    else { t.pendientes++; t.personasPendientes += i.lugares; }
  });
  completarRegalos_();
  var regalos = leerRegalos_().map(function (g) {
    return { id: g.id, nombre: g.nombre, detalle: g.detalle, precio: g.precio, link: g.link,
             reservado: g.reservado, reservadoPor: g.reservadoPor, fecha: fechaTexto_(g.fecha) };
  });
  var urlHoja = SpreadsheetApp.getActiveSpreadsheet().getUrl();
  return { ok: true, version: VERSION, totales: t, invitados: invitados, confirmaciones: confirmaciones,
           regalos: regalos, planilla: urlHoja };
}

function accionAdminCrear_(d) {
  var nombre = limpiar_(d.nombre, 120);
  if (!nombre) return { ok: false, mensaje: "Escribí el nombre del invitado." };
  var codigo = nuevoCodigo_();
  hoja_(H_INVITADOS).appendRow([codigo, nombre, entero_(d.lugares, 1, 30, 2), limpiar_(d.telefono, 30),
                                ESTADO_PENDIENTE, "", "", limpiar_(d.notas, 300)].map(seguro_));
  return { ok: true, codigo: codigo };
}

function accionAdminEditar_(d) {
  var inv = buscarInvitado_(d.codigo);
  if (!inv) return { ok: false, mensaje: "No encontré ese invitado." };
  hoja_(H_INVITADOS).getRange(inv.fila, 2, 1, 3).setValues([[
    seguro_(limpiar_(d.nombre, 120) || inv.nombre), entero_(d.lugares, 1, 30, inv.lugares), seguro_(limpiar_(d.telefono, 30))
  ]]);
  return { ok: true };
}

function accionAdminBorrar_(d) {
  var inv = buscarInvitado_(d.codigo);
  if (!inv) return { ok: false, mensaje: "No encontré ese invitado." };
  hoja_(H_INVITADOS).deleteRow(inv.fila);
  borrarPersonas_(inv.codigo);
  actualizarResumen_();
  return { ok: true };
}

/* ======================= REGALOS ======================= */

/** Lista pública: no muestra quién reservó cada regalo. */
function accionRegalos_() {
  completarRegalos_();
  var lista = leerRegalos_().map(function (g) {
    return { id: g.id, nombre: g.nombre, detalle: g.detalle, precio: g.precio, link: g.link, reservado: g.reservado };
  });
  return { ok: true, regalos: lista };
}

function accionReservarRegalo_(d) {
  var g = buscarRegalo_(d.id);
  if (!g) return { ok: false, error: "Ese regalo ya no está en la lista." };
  if (g.reservado) return { ok: false, error: "¡Alguien ya eligió este regalo! Elegí otro de la lista 💝" };
  var nombre = limpiar_(d.nombre, 120);
  if (!nombre) return { ok: false, error: "Escribí tu nombre para reservarlo." };
  var token = Utilities.getUuid();
  hoja_(H_REGALOS).getRange(g.fila, 6, 1, 5).setValues([[REG_RESERVADO, seguro_(nombre), new Date(),
    seguro_(limpiar_(d.codigo, 20).toUpperCase()), token]]);
  actualizarResumen_();
  return { ok: true, token: token };
}

/** El invitado que reservó puede liberar su regalo (con el código secreto que guardó su celular). */
function accionCancelarRegalo_(d) {
  var g = buscarRegalo_(d.id);
  if (!g || !g.reservado) return { ok: true };
  if (!d.token || String(d.token) !== g.token) return { ok: false, error: "Solo quien lo reservó puede liberarlo. Escribile a los novios." };
  liberarRegalo_(g);
  return { ok: true };
}

function accionAdminRegaloCrear_(d) {
  var nombre = limpiar_(d.nombre, 120);
  if (!nombre) return { ok: false, mensaje: "Escribí el nombre del regalo." };
  completarRegalos_();
  var id = nuevoIdRegalo_();
  hoja_(H_REGALOS).appendRow([id, seguro_(nombre), seguro_(limpiar_(d.detalle, 300)), seguro_(limpiar_(d.precio, 40)),
                              linkSeguro_(d.link), REG_LIBRE, "", "", "", ""]);
  actualizarResumen_();
  return { ok: true, id: id };
}

function accionAdminRegaloEditar_(d) {
  var g = buscarRegalo_(d.id);
  if (!g) return { ok: false, mensaje: "No encontré ese regalo." };
  hoja_(H_REGALOS).getRange(g.fila, 2, 1, 4).setValues([[
    seguro_(limpiar_(d.nombre, 120) || g.nombre), seguro_(limpiar_(d.detalle, 300)), seguro_(limpiar_(d.precio, 40)), linkSeguro_(d.link)
  ]]);
  return { ok: true };
}

function accionAdminRegaloBorrar_(d) {
  var g = buscarRegalo_(d.id);
  if (!g) return { ok: false, mensaje: "No encontré ese regalo." };
  hoja_(H_REGALOS).deleteRow(g.fila);
  actualizarResumen_();
  return { ok: true };
}

function accionAdminRegaloLiberar_(d) {
  var g = buscarRegalo_(d.id);
  if (!g) return { ok: false, mensaje: "No encontré ese regalo." };
  liberarRegalo_(g);
  return { ok: true };
}

function liberarRegalo_(g) {
  hoja_(H_REGALOS).getRange(g.fila, 6, 1, 5).setValues([[REG_LIBRE, "", "", "", ""]]);
  actualizarResumen_();
}

function leerRegalos_() {
  var h = hoja_(H_REGALOS), n = h.getLastRow() - 1;
  if (n <= 0) return [];
  return h.getRange(2, 1, n, COL_REG.length).getValues().map(function (r, i) {
    return { fila: i + 2, id: String(r[0]).trim().toUpperCase(), nombre: String(r[1]).trim(), detalle: String(r[2] || ""),
             precio: precioTexto_(r[3]), link: linkSeguro_(r[4]), reservado: r[5] === REG_RESERVADO,
             reservadoPor: String(r[6] || ""), fecha: r[7], codigo: String(r[8] || ""), token: String(r[9] || "") };
  }).filter(function (g) { return g.nombre; });
}

function buscarRegalo_(id) {
  id = String(id || "").trim().toUpperCase();
  if (!id) return null;
  var lista = leerRegalos_();
  for (var i = 0; i < lista.length; i++) if (lista[i].id === id) return lista[i];
  return null;
}

/** Si escribiste regalos a mano en la pestaña "Regalos", les asigna ID y estado. */
function completarRegalos_() {
  var h = hoja_(H_REGALOS);
  leerRegalos_().forEach(function (g) {
    var fila = h.getRange(g.fila, 1, 1, 6).getValues()[0];
    if (!String(fila[0]).trim()) h.getRange(g.fila, 1).setValue(nuevoIdRegalo_());
    if (fila[5] !== REG_LIBRE && fila[5] !== REG_RESERVADO) h.getRange(g.fila, 6).setValue(REG_LIBRE);
  });
}

function nuevoIdRegalo_() {
  var max = 0;
  leerRegalos_().forEach(function (g) { var n = parseInt(String(g.id).replace(/\D/g, ""), 10); if (n > max) max = n; });
  return "R" + (max + 1);
}

function precioTexto_(v) {
  if (typeof v === "number") return "$" + String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  var t = String(v || "").trim();
  return /^\d+$/.test(t) ? precioTexto_(Number(t)) : t;
}

function linkSeguro_(v) {
  var t = String(v || "").trim();
  return /^https?:\/\//i.test(t) ? t.slice(0, 500) : "";
}

/* ======================= PLANILLA ======================= */

function hoja_(nombre) { return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nombre); }

/** Crea las pestañas que falten, con títulos y formato. */
function prepararPlanilla_() {
  var libro = SpreadsheetApp.getActiveSpreadsheet();

  var hc = libro.getSheetByName(H_CONFIRMACIONES);
  if (!hc) {
    // Si la planilla es nueva, reutiliza la primera pestaña vacía.
    var primera = libro.getSheets()[0];
    hc = (primera && primera.getLastRow() <= 1 && libro.getSheets().length === 1)
      ? primera.setName(H_CONFIRMACIONES) : libro.insertSheet(H_CONFIRMACIONES);
  }
  asegurarTitulos_(hc, COL_CONF, "#fbe9ed");

  var hi = libro.getSheetByName(H_INVITADOS);
  if (!hi) {
    hi = libro.insertSheet(H_INVITADOS, 0);
    titulos_(hi, COL_INV, "#f3d6dc");
    hi.getRange("C:C").setNumberFormat("0");
    hi.getRange("E2:E").setDataValidation(SpreadsheetApp.newDataValidation()
      .requireValueInList([ESTADO_PENDIENTE, ESTADO_VIENE, ESTADO_NO], true).build());
    hi.setColumnWidth(2, 220);
  }
  asegurarTitulos_(hi, COL_INV, "#f3d6dc");

  var hp = libro.getSheetByName(H_PERSONAS);
  if (!hp) {
    hp = libro.insertSheet(H_PERSONAS, 1);
    hp.setColumnWidth(2, 200); hp.setColumnWidth(3, 160); hp.setColumnWidth(4, 160); hp.setColumnWidth(7, 180);
  }
  asegurarTitulos_(hp, COL_PER, "#f3d6dc");

  if (!libro.getSheetByName(H_RESUMEN)) libro.insertSheet(H_RESUMEN, 1);

  var hr = libro.getSheetByName(H_REGALOS);
  if (!hr) {
    hr = libro.insertSheet(H_REGALOS, 2);
    titulos_(hr, COL_REG, "#f3d6dc");
    hr.getRange("F2:F").setDataValidation(SpreadsheetApp.newDataValidation()
      .requireValueInList([REG_LIBRE, REG_RESERVADO], true).build());
    hr.setColumnWidth(2, 220); hr.setColumnWidth(3, 260);
  }

  if (!libro.getSheetByName(H_AJUSTES)) {
    var a = libro.insertSheet(H_AJUSTES);
    a.getRange("A1:B1").setValues([["Ajuste", "Valor"]]).setFontWeight("bold");
    a.getRange("A2:B2").setValues([["Clave del panel de los novios", "ESCRIBÍ-TU-CLAVE-ACÁ"]]);
    a.getRange("A4").setValue("Cambiá la celda B2 por una clave que solo sepan ustedes. Se usa para entrar al panel (admin.html).");
    a.setColumnWidth(1, 260); a.setColumnWidth(2, 260);
  }
}

/** Escribe los totales en la pestaña Resumen (calculados acá, sin fórmulas). */
function actualizarResumen_() {
  var t = { vienen: 0, personas: 0, adultos: 0, ninos: 0, noVienen: 0, pendientes: 0, lugares: 0, total: 0 };
  leerInvitados_().forEach(function (i) {
    t.total++; t.lugares += i.lugares;
    if (i.estado === ESTADO_VIENE) { t.vienen++; t.personas += i.personas; t.adultos += (i.adultos + i.ninos) ? i.adultos : i.personas; t.ninos += i.ninos; }
    else if (i.estado === ESTADO_NO) t.noVienen++;
    else t.pendientes++;
  });
  var regalos = leerRegalos_(), regalosReservados = regalos.filter(function (g) { return g.reservado; }).length;
  var hc = hoja_(H_CONFIRMACIONES), n = hc.getLastRow() - 1, sinCodigo = 0;
  if (n > 0) hc.getRange(2, 2, n, 1).getValues().forEach(function (r) { if (!String(r[0]).trim()) sinCodigo++; });

  var filas = [
    ["Personas que vienen", t.personas],
    ["   Adultos", t.adultos],
    ["   Niños", t.ninos],
    ["Invitaciones que confirmaron que vienen", t.vienen],
    ["Invitaciones que no vienen", t.noVienen],
    ["Invitaciones pendientes", t.pendientes],
    ["Lugares reservados (total)", t.lugares],
    ["Total de invitaciones", t.total],
    ["Respuestas por link general (sin código)", sinCodigo],
    ["Regalos elegidos", regalosReservados + " de " + regalos.length]
  ];
  var menus = menusConfirmados_();
  Object.keys(menus).forEach(function (k) { filas.push(["Menú " + k, menus[k]]); });

  var r = hoja_(H_RESUMEN);
  r.clear();
  r.getRange("A1").setValue("Resumen").setFontWeight("bold").setFontSize(14);
  r.getRange(2, 1, filas.length, 2).setValues(filas);
  r.getRange(2, 1, filas.length, 1).setFontWeight("bold");
  r.getRange("B2").setFontSize(18).setFontColor("#7b1e2e").setFontWeight("bold");
  r.getRange(filas.length + 3, 1).setValue("Se actualiza solo con cada respuesta y cada vez que abrís el panel. El detalle de cada persona está en la pestaña Personas.").setFontColor("#6e6a6c");
  r.setColumnWidth(1, 330);
}

/** Escribe los títulos si faltan o cambiaron (por ejemplo, al agregar columnas nuevas). */
function asegurarTitulos_(h, cols, color) {
  var actual = h.getRange(1, 1, 1, cols.length).getValues()[0];
  for (var i = 0; i < cols.length; i++) if (actual[i] !== cols[i]) { titulos_(h, cols, color); return; }
}

function titulos_(h, cols, color) {
  h.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight("bold").setBackground(color);
  h.setFrozenRows(1);
}

function leerInvitados_() {
  var h = hoja_(H_INVITADOS), n = h.getLastRow() - 1;
  if (n <= 0) return [];
  return h.getRange(2, 1, n, COL_INV.length).getValues().map(function (r, i) {
    return { fila: i + 2, codigo: String(r[0]).trim().toUpperCase(), nombre: String(r[1]).trim(),
             lugares: entero_(r[2], 1, 30, 1), telefono: String(r[3]).trim(),
             estado: r[4] === ESTADO_VIENE || r[4] === ESTADO_NO ? r[4] : ESTADO_PENDIENTE,
             personas: Number(r[5]) || 0, fecha: r[6], notas: String(r[7] || ""),
             adultos: Number(r[8]) || 0, ninos: Number(r[9]) || 0 };
  }).filter(function (i) { return i.nombre; });
}

function buscarInvitado_(codigo) {
  codigo = String(codigo || "").trim().toUpperCase();
  if (!codigo) return null;
  var lista = leerInvitados_();
  for (var i = 0; i < lista.length; i++) if (lista[i].codigo === codigo) return lista[i];
  return null;
}

function filasPersonas_() {
  var h = hoja_(H_PERSONAS), n = h.getLastRow() - 1;
  return n > 0 ? h.getRange(2, 1, n, COL_PER.length).getValues() : [];
}

/** Las personas de una invitación (para mostrarle su respuesta si entra desde otro celular). */
function leerPersonas_(codigo) {
  return filasPersonas_().filter(function (r) { return String(r[0]).trim().toUpperCase() === codigo; })
    .map(function (r) {
      return { nombre: String(r[2]), apellido: String(r[3]), asiste: r[4] === "Sí" ? "Sí" : "No",
               tipo: r[5] === TIPO_NINO ? TIPO_NINO : TIPO_ADULTO, comida: String(r[6] || SIN_DIETA) };
    });
}

function borrarPersonas_(codigo) {
  var h = hoja_(H_PERSONAS), filas = filasPersonas_();
  for (var i = filas.length - 1; i >= 0; i--) {
    if (String(filas[i][0]).trim().toUpperCase() === codigo) h.deleteRow(i + 2);
  }
}

/** Cuántos menús especiales hay entre las personas confirmadas. */
function menusConfirmados_() {
  var activos = {};
  leerInvitados_().forEach(function (i) { activos[i.codigo] = i.estado === ESTADO_VIENE; });
  var lista = filasPersonas_().filter(function (r) {
    var c = String(r[0]).trim().toUpperCase();
    return r[4] === "Sí" && (!c || activos[c]);
  }).map(function (r) { return { comida: String(r[6] || SIN_DIETA) }; });
  return contarMenus_(lista);
}

/** Si escribiste nombres a mano en "Invitados", les asigna código y estado. */
function completarCodigos_() {
  var h = hoja_(H_INVITADOS);
  leerInvitados_().forEach(function (i) {
    var fila = h.getRange(i.fila, 1, 1, 5).getValues()[0];
    if (!String(fila[0]).trim()) h.getRange(i.fila, 1).setValue(nuevoCodigo_());
    if (!String(fila[2]).trim()) h.getRange(i.fila, 3).setValue(1);
    if (!String(fila[4]).trim()) h.getRange(i.fila, 5).setValue(ESTADO_PENDIENTE);
  });
}

function nuevoCodigo_() {
  var letras = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", usados = {};
  leerInvitados_().forEach(function (i) { usados[i.codigo] = true; });
  var c;
  do {
    c = "";
    for (var i = 0; i < 6; i++) c += letras.charAt(Math.floor(Math.random() * letras.length));
  } while (usados[c]);
  return c;
}

/* ======================= UTILIDADES ======================= */

function limpiar_(v, max) { return String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max || 500); }
function entero_(v, min, max, def) { var n = parseInt(v, 10); if (isNaN(n)) n = def; return Math.max(min, Math.min(max, n)); }
/** Evita que un texto escrito por un invitado se interprete como fórmula. */
function seguro_(v) { return typeof v === "string" && /^[=+\-@]/.test(v) ? "'" + v : v; }
function fechaTexto_(f) {
  return f instanceof Date ? Utilities.formatDate(f, Session.getScriptTimeZone(), "dd/MM/yyyy HH:mm") : String(f || "");
}

/** Para probar desde el editor de Apps Script: ejecutá esta función (▶) y mirá la planilla. */
function probar() {
  prepararPlanilla_();
  actualizarResumen_();
  Logger.log(JSON.stringify(accionAdminDatos_().totales));
}
