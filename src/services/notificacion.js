import { apiFetch } from './api'

const LIMITE_LOCAL = 100
let modoLocal = false

function claveLocal(usuarioId) {
  return `notificaciones:${String(usuarioId ?? 'sesion')}`
}

function idNotificacion(notificacion) {
  return notificacion.id ?? notificacion._id
}

function leerNotificacionesLocales(usuarioId) {
  const guardadas = localStorage.getItem(claveLocal(usuarioId))
  if (!guardadas) return []

  try {
    const notificaciones = JSON.parse(guardadas)
    if (!Array.isArray(notificaciones)) {
      throw new Error('El historial local de notificaciones no es válido')
    }
    return notificaciones
  } catch (e) {
    throw new Error('No se pudo leer el historial local de notificaciones', {
      cause: e,
    })
  }
}

function guardarNotificacionesLocales(usuarioId, notificaciones) {
  localStorage.setItem(
    claveLocal(usuarioId),
    JSON.stringify(notificaciones.slice(0, LIMITE_LOCAL)),
  )
}

function paginaLocal(usuarioId, cursor) {
  const notificaciones = leerNotificacionesLocales(usuarioId)
  const inicio = cursor ? Number(cursor) : 0
  if (!Number.isInteger(inicio) || inicio < 0) {
    throw new Error('El cursor local de notificaciones no es válido')
  }

  const pagina = notificaciones.slice(inicio, inicio + 20)
  const fin = inicio + pagina.length
  return {
    notifications: pagina,
    nextCursor: fin < notificaciones.length ? String(fin) : null,
    unreadCount: notificaciones.filter((notificacion) => !notificacion.read)
      .length,
  }
}

function guardarPaginaLocal(usuarioId, notificaciones) {
  const anteriores = leerNotificacionesLocales(usuarioId)
  const idsNuevos = new Set(notificaciones.map(idNotificacion))
  guardarNotificacionesLocales(usuarioId, [
    ...notificaciones,
    ...anteriores.filter(
      (notificacion) => !idsNuevos.has(idNotificacion(notificacion)),
    ),
  ])
}

function marcarLocal(usuarioId, id) {
  const notificaciones = leerNotificacionesLocales(usuarioId)
  guardarNotificacionesLocales(
    usuarioId,
    notificaciones.map((notificacion) =>
      String(idNotificacion(notificacion)) === String(id)
        ? { ...notificacion, read: true }
        : notificacion,
    ),
  )
}

export function estaEnModoLocal() {
  return modoLocal
}

export function registrarNotificacionLocal(notificacion, usuarioId) {
  const id = idNotificacion(notificacion) ?? `local-${Date.now()}`
  const actuales = leerNotificacionesLocales(usuarioId)
  if (actuales.some((item) => String(idNotificacion(item)) === String(id))) {
    return false
  }

  guardarNotificacionesLocales(usuarioId, [
    {
      ...notificacion,
      id,
      read: Boolean(notificacion.read),
      createdAt: notificacion.createdAt ?? new Date().toISOString(),
    },
    ...actuales,
  ])
  return true
}

// GET /notifications?limit=20&cursor=...; en modo local guarda hasta 100
// notificaciones recibidas por WebSocket en este navegador.
export async function obtenerNotificaciones(cursor, usuarioId) {
  if (modoLocal) return paginaLocal(usuarioId, cursor)

  let ruta = '/notifications?limit=20'
  if (cursor) ruta += `&cursor=${encodeURIComponent(cursor)}`

  let datos
  try {
    datos = await apiFetch(
      ruta,
      {},
      'No se pudieron obtener las notificaciones',
    )
  } catch (e) {
    if (e.status !== 404) throw e
    modoLocal = true
    return paginaLocal(usuarioId, cursor)
  }

  if (!Array.isArray(datos?.notifications)) {
    throw new Error('La respuesta de notificaciones no tiene un formato válido')
  }

  if (datos.nextCursor != null && typeof datos.nextCursor !== 'string') {
    throw new Error('El cursor de notificaciones no tiene un formato válido')
  }

  guardarPaginaLocal(usuarioId, datos.notifications)
  return {
    notifications: datos.notifications,
    nextCursor: datos.nextCursor ?? null,
    unreadCount: datos.unreadCount,
  }
}

// GET /notifications/unread-count; si faltan ambas rutas REST, el conteo
// representa únicamente las notificaciones locales de este navegador.
export async function obtenerConteoNoLeidas(usuarioId) {
  if (modoLocal) return paginaLocal(usuarioId).unreadCount

  try {
    const datos = await apiFetch(
      '/notifications/unread-count',
      {},
      'No se pudo obtener el conteo de notificaciones',
    )
    const conteo = datos?.unreadCount ?? datos?.count
    if (!Number.isInteger(conteo) || conteo < 0) {
      throw new Error('La respuesta del conteo de notificaciones no es válida')
    }
    return conteo
  } catch (e) {
    if (e.status !== 404) throw e
  }

  try {
    const historial = await apiFetch(
      '/notifications?limit=1',
      {},
      'No se pudo obtener el conteo de notificaciones',
    )
    const conteo = historial?.unreadCount
    if (!Number.isInteger(conteo) || conteo < 0) {
      throw new Error('La respuesta del conteo de notificaciones no es válida')
    }
    return conteo
  } catch (e) {
    if (e.status !== 404) throw e
    modoLocal = true
    return paginaLocal(usuarioId).unreadCount
  }
}

// PUT /notifications/:id/read
export async function marcarNotificacionLeida(notificacionId, usuarioId) {
  if (modoLocal) {
    marcarLocal(usuarioId, notificacionId)
    return
  }

  try {
    await apiFetch(
      `/notifications/${encodeURIComponent(notificacionId)}/read`,
      { method: 'PUT' },
      'No se pudo marcar la notificación como leída',
    )
  } catch (e) {
    if (e.status !== 404) throw e
    modoLocal = true
    marcarLocal(usuarioId, notificacionId)
  }
}

// PUT /notifications/read-all
export async function marcarTodasNotificacionesLeidas(usuarioId) {
  if (modoLocal) {
    guardarNotificacionesLocales(
      usuarioId,
      leerNotificacionesLocales(usuarioId).map((notificacion) => ({
        ...notificacion,
        read: true,
      })),
    )
    return
  }

  try {
    await apiFetch(
      '/notifications/read-all',
      { method: 'PUT' },
      'No se pudieron marcar todas las notificaciones como leídas',
    )
  } catch (e) {
    if (e.status !== 404) throw e
    modoLocal = true
    guardarNotificacionesLocales(
      usuarioId,
      leerNotificacionesLocales(usuarioId).map((notificacion) => ({
        ...notificacion,
        read: true,
      })),
    )
  }
}
