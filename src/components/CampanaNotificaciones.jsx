import { useCallback, useEffect, useRef, useState } from 'react'
import {
  estaEnModoLocal,
  marcarNotificacionLeida,
  marcarTodasNotificacionesLeidas,
  obtenerConteoNoLeidas,
  obtenerNotificaciones,
  registrarNotificacionLocal,
} from '../services/notificacion'
import {
  suscribirseMensajes,
  suscribirseReconexion,
} from '../services/stream'

function identificador(notificacion) {
  return notificacion.id ?? notificacion._id
}

function estaLeida(notificacion) {
  return Boolean(notificacion.read ?? notificacion.isRead)
}

function nombreActor(actor) {
  const nombre = `${actor?.name ?? ''} ${actor?.lastName ?? ''}`.trim()
  return nombre || 'Alguien'
}

function textoNotificacion(notificacion) {
  const actor = nombreActor(notificacion.actor)
  const tituloPost = notificacion.post?.title
    ? ` «${notificacion.post.title}»`
    : ''
  const textoComentario = notificacion.comment?.content
  const reaccion = {
    like: '👍',
    love: '❤️',
    laugh: '😂',
    wow: '😮',
    sad: '😢',
    angry: '😡',
  }[notificacion.reaction]

  switch (notificacion.type) {
    case 'follow':
      return `${actor} comenzó a seguirte.`
    case 'comment:on-post':
      return textoComentario
        ? `${actor} comentó en tu publicación${tituloPost}: «${textoComentario}»`
        : `${actor} comentó en tu publicación${tituloPost}.`
    case 'reaction:on-post':
      return `${actor} reaccionó ${reaccion ?? 'a tu publicación'}${
        reaccion ? ` a tu publicación${tituloPost}` : ''
      }.`
    case 'reaction:on-comment':
      return `${actor} reaccionó ${reaccion ?? 'a tu comentario'}${
        textoComentario ? `: «${textoComentario}»` : ''
      }.`
    default:
      return notificacion.message ?? notificacion.title ?? 'Tienes una notificación nueva.'
  }
}

function fechaNotificacion(valor) {
  if (!valor) return null

  const fecha = new Date(valor)
  if (Number.isNaN(fecha.getTime())) return null

  return fecha.toLocaleString('es-CL', {
    dateStyle: 'short',
    timeStyle: 'short',
  })
}

function CampanaNotificaciones({ usuario, alExpirarSesion }) {
  const usuarioId =
    usuario?.id ?? usuario?._id ?? usuario?.email ?? 'usuario'
  const [abierta, setAbierta] = useState(false)
  const [notificaciones, setNotificaciones] = useState([])
  const [noLeidas, setNoLeidas] = useState(null)
  const [modoLocal, setModoLocal] = useState(estaEnModoLocal)
  const [cargando, setCargando] = useState(false)
  const [cargandoMas, setCargandoMas] = useState(false)
  const [siguienteCursor, setSiguienteCursor] = useState(null)
  const [marcando, setMarcando] = useState(null)
  const [error, setError] = useState('')
  const contenedorRef = useRef(null)

  const refrescarConteo = useCallback(async () => {
    try {
      const conteo = await obtenerConteoNoLeidas(usuarioId)
      setNoLeidas(conteo)
      setModoLocal(estaEnModoLocal())
      setError('')
    } catch (e) {
      if (e.status === 401) {
        alExpirarSesion?.()
        return
      }
      setError(e.message)
    }
  }, [alExpirarSesion, usuarioId])

  const cargarNotificaciones = useCallback(async () => {
    setCargando(true)
    setError('')

    try {
      const [pagina, conteo] = await Promise.all([
        obtenerNotificaciones(undefined, usuarioId),
        obtenerConteoNoLeidas(usuarioId),
      ])
      setNotificaciones(pagina.notifications)
      setSiguienteCursor(pagina.nextCursor)
      setNoLeidas(conteo)
      setModoLocal(estaEnModoLocal())
    } catch (e) {
      if (e.status === 401) {
        alExpirarSesion?.()
        return
      }
      setError(e.message)
    } finally {
      setCargando(false)
    }
  }, [alExpirarSesion, usuarioId])

  useEffect(() => {
    let activa = true

    async function cargarConteoInicial() {
      try {
        const conteo = await obtenerConteoNoLeidas(usuarioId)
        if (activa) {
          setNoLeidas(conteo)
          setModoLocal(estaEnModoLocal())
          setError('')
        }
      } catch (e) {
        if (e.status === 401) {
          alExpirarSesion?.()
          return
        }
        if (activa) setError(e.message)
      }
    }

    cargarConteoInicial()

    const quitarMensajes = suscribirseMensajes((mensaje) => {
      if (mensaje.type !== 'notification:new' || !mensaje.notification) return

      const nueva = mensaje.notification
      try {
        registrarNotificacionLocal(nueva, usuarioId)
        setModoLocal(estaEnModoLocal())
      } catch (e) {
        setError(e.message)
      }
      setNotificaciones((actuales) => {
        const id = identificador(nueva)
        if (id != null && actuales.some((item) => identificador(item) === id)) {
          return actuales
        }
        return [nueva, ...actuales].slice(0, 20)
      })
      refrescarConteo()
    })
    const quitarReconexion = suscribirseReconexion(refrescarConteo)

    function refrescarAlVolver() {
      if (document.visibilityState === 'visible') refrescarConteo()
    }

    window.addEventListener('focus', refrescarConteo)
    document.addEventListener('visibilitychange', refrescarAlVolver)
    return () => {
      activa = false
      quitarMensajes()
      quitarReconexion()
      window.removeEventListener('focus', refrescarConteo)
      document.removeEventListener('visibilitychange', refrescarAlVolver)
    }
  }, [alExpirarSesion, refrescarConteo, usuarioId])

  useEffect(() => {
    if (!abierta) return

    function cerrarAlHacerClickFuera(evento) {
      if (!contenedorRef.current?.contains(evento.target)) {
        setAbierta(false)
      }
    }

    function cerrarConEscape(evento) {
      if (evento.key === 'Escape') setAbierta(false)
    }

    document.addEventListener('pointerdown', cerrarAlHacerClickFuera)
    document.addEventListener('keydown', cerrarConEscape)
    return () => {
      document.removeEventListener('pointerdown', cerrarAlHacerClickFuera)
      document.removeEventListener('keydown', cerrarConEscape)
    }
  }, [abierta])

  function alternarPanel() {
    const abrir = !abierta
    setAbierta(abrir)
    if (abrir) cargarNotificaciones()
  }

  async function marcarLeida(notificacion) {
    const id = identificador(notificacion)
    if (id == null) return

    setMarcando(id)
    setError('')
    try {
      await marcarNotificacionLeida(id, usuarioId)
      setModoLocal(estaEnModoLocal())
      setNotificaciones((actuales) =>
        actuales.map((item) =>
          identificador(item) === id ? { ...item, read: true } : item,
        ),
      )
      if (!estaLeida(notificacion)) {
        setNoLeidas((actual) =>
          actual == null ? actual : Math.max(0, actual - 1),
        )
      }
    } catch (e) {
      if (e.status === 401) {
        alExpirarSesion?.()
        return
      }
      setError(e.message)
    } finally {
      setMarcando(null)
    }
  }

  async function marcarTodasLeidas() {
    setMarcando('todas')
    setError('')
    try {
      await marcarTodasNotificacionesLeidas(usuarioId)
      setModoLocal(estaEnModoLocal())
      setNotificaciones((actuales) =>
        actuales.map((item) => ({ ...item, read: true })),
      )
      setNoLeidas(0)
    } catch (e) {
      if (e.status === 401) {
        alExpirarSesion?.()
        return
      }
      setError(e.message)
    } finally {
      setMarcando(null)
    }
  }

  async function cargarMasNotificaciones() {
    if (!siguienteCursor || cargandoMas) return

    setCargandoMas(true)
    setError('')
    try {
      const pagina = await obtenerNotificaciones(siguienteCursor, usuarioId)
      setNotificaciones((actuales) => {
        const idsActuales = new Set(actuales.map(identificador))
        return [
          ...actuales,
          ...pagina.notifications.filter(
            (notificacion) => !idsActuales.has(identificador(notificacion)),
          ),
        ]
      })
      setSiguienteCursor(pagina.nextCursor)
      setModoLocal(estaEnModoLocal())
    } catch (e) {
      if (e.status === 401) {
        alExpirarSesion?.()
        return
      }
      setError(e.message)
    } finally {
      setCargandoMas(false)
    }
  }

  return (
    <div ref={contenedorRef} className="relative">
      <button
        type="button"
        aria-label={
          noLeidas > 0
            ? `Notificaciones, ${noLeidas} sin leer`
            : 'Notificaciones'
        }
        aria-expanded={abierta}
        aria-controls="panel-notificaciones"
        onClick={alternarPanel}
        className="relative flex h-10 w-10 items-center justify-center rounded-full text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-cft-carbon"
      >
        <svg
          className="h-5 w-5"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.8}
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M14.25 18.75a2.25 2.25 0 0 1-4.5 0m9-3H5.25c1.25-1.35 2.25-2.85 2.25-7.5a4.5 4.5 0 0 1 9 0c0 4.65 1 6.15 2.25 7.5Z"
          />
        </svg>
        {noLeidas > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-cft-naranja px-1 text-[10px] font-bold leading-none text-white">
            {noLeidas > 99 ? '99+' : noLeidas}
          </span>
        )}
      </button>

      {abierta && (
        <section
          id="panel-notificaciones"
          aria-label="Historial de notificaciones"
          className="absolute right-0 z-30 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-xl"
        >
          <header className="flex items-center justify-between gap-3 border-b border-neutral-100 px-4 py-3">
            <h2 className="text-sm font-bold text-cft-carbon">
              Notificaciones
            </h2>
            <button
              type="button"
              onClick={marcarTodasLeidas}
              disabled={!noLeidas || marcando !== null}
              className="text-xs font-semibold text-cft-naranja transition-colors hover:text-cft-coral disabled:cursor-not-allowed disabled:text-neutral-400"
            >
              Marcar todas como leídas
            </button>
          </header>

          {modoLocal && (
            <p
              role="status"
              className="border-b border-amber-100 bg-amber-50 px-4 py-2 text-xs text-amber-800"
            >
              Modo local: se guarda en este navegador y no se sincroniza con el
              servidor.
            </p>
          )}

          {error && (
            <div className="border-b border-red-100 bg-red-50 px-4 py-3">
              <p role="alert" className="text-xs text-red-700">
                {error}
              </p>
              <button
                type="button"
                onClick={cargarNotificaciones}
                className="mt-2 text-xs font-semibold text-red-700 underline"
              >
                Reintentar
              </button>
            </div>
          )}

          <div className="max-h-96 overflow-y-auto">
            {cargando ? (
              <p role="status" className="px-4 py-8 text-center text-sm text-neutral-500">
                Cargando notificaciones…
              </p>
            ) : notificaciones.length === 0 && !error ? (
              <p className="px-4 py-8 text-center text-sm text-neutral-500">
                {modoLocal
                  ? 'No tienes notificaciones guardadas en este navegador.'
                  : 'No tienes notificaciones.'}
              </p>
            ) : (
              <ul>
                {notificaciones.map((notificacion, indice) => {
                  const id = identificador(notificacion)
                  const leida = estaLeida(notificacion)
                  const fecha = fechaNotificacion(notificacion.createdAt)

                  return (
                    <li
                      key={id ?? `${notificacion.createdAt ?? 'notificacion'}-${indice}`}
                      className={`border-b border-neutral-100 px-4 py-3 last:border-b-0 ${
                        leida ? 'bg-white' : 'bg-cft-durazno/10'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        {!leida && (
                          <span
                            className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-cft-naranja"
                            aria-label="Sin leer"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="break-words text-sm text-cft-carbon">
                            {textoNotificacion(notificacion)}
                          </p>
                          {fecha && (
                            <p className="mt-1 text-xs text-neutral-500">
                              {fecha}
                            </p>
                          )}
                          {!leida && (
                            <button
                              type="button"
                              disabled={marcando !== null || id == null}
                              onClick={() => marcarLeida(notificacion)}
                              className="mt-2 text-xs font-semibold text-cft-naranja hover:text-cft-coral disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {marcando === id
                                ? 'Marcando…'
                                : 'Marcar como leída'}
                            </button>
                          )}
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
            {siguienteCursor && !cargando && (
              <button
                type="button"
                onClick={cargarMasNotificaciones}
                disabled={cargandoMas}
                className="w-full border-t border-neutral-100 px-4 py-3 text-center text-xs font-semibold text-cft-naranja hover:bg-neutral-50 disabled:cursor-wait disabled:opacity-60"
              >
                {cargandoMas ? 'Cargando…' : 'Cargar más'}
              </button>
            )}
          </div>
        </section>
      )}
    </div>
  )
}

export default CampanaNotificaciones
