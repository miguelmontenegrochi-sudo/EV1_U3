export const API_URL = import.meta.env.VITE_API_URL

const MENSAJES_HTTP = {
  400: 'La solicitud no es válida. Revisa los datos e inténtalo nuevamente.',
  401: 'Tu sesión expiró o no es válida. Inicia sesión nuevamente.',
  409: 'La solicitud entra en conflicto con el estado actual. Actualiza e inténtalo nuevamente.',
}

// fetch centralizado de la API. pensado para el cold start del servidor
// en Render (plan free): duerme tras ~15 min y el despertar tarda hasta
// ~1 minuto, así que NO hay timeout corto — la request espera lo que haga
// falta. agrega el token automáticamente cuando hay sesión.
export async function apiFetch(ruta, opciones = {}, mensajeError = 'Ocurrió un error inesperado') {
  const cabeceras = new Headers(opciones.headers)
  const token = localStorage.getItem('token')
  if (token) {
    cabeceras.set('Authorization', `Bearer ${token}`)
  }

  let respuesta
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      ...opciones,
      headers: cabeceras,
    })
  } catch (e) {
    // TypeError = fallo de red (servidor caído o aún despertando, sin
    // internet): nunca mostrar el error crudo al usuario
    if (e instanceof TypeError) {
      throw new Error(
        'No se pudo conectar con el servidor. Intenta de nuevo en unos segundos.',
        { cause: e },
      )
    }
    throw e
  }

  // 204 = sin contenido (DELETEs): no hay json que leer
  if (respuesta.status === 204) return null

  const datos = await respuesta.json().catch(() => ({}))

  if (!respuesta.ok) {
    // guardamos el status para que la app pueda detectar un 401
    // (sesión expirada) y los errores de negocio (409, 404, etc.)
    const mensaje =
      datos.error || MENSAJES_HTTP[respuesta.status] || mensajeError
    const error = new Error(mensaje)
    error.status = respuesta.status
    // el cuerpo completo queda disponible para errores de negocio que
    // traen datos extra (ej. 409 de manage incluye memberEditUntil, y los
    // 429 de cuota incluyen reason/resetsAt); Retry-After llega por header
    error.datos = datos
    error.retryAfter = respuesta.headers.get('Retry-After')
    throw error
  }

  return datos
}

// Ping no bloqueante para despertar el backend antes de que el usuario inicie sesión.
export async function despertarServidor() {
  return apiFetch('/health', {}, 'No se pudo conectar con el servidor')
}
