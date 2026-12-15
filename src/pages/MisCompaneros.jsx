import { useEffect, useMemo, useRef, useState } from 'react'
import {
  buscarUsuarios,
  dejarDeSeguirUsuario,
  obtenerAmigos,
  obtenerMiPerfil,
  obtenerSeguidores,
  seguirUsuario,
} from '../services/usuario'

const AVATAR_GRADIENTS = [
  'from-cft-naranja to-cft-coral',
  'from-cft-coral to-cft-durazno',
  'from-cft-carbon to-neutral-500',
  'from-cft-durazno to-cft-naranja',
  'from-cft-naranja to-cft-carbon',
]

function iniciales(usuario) {
  const n = usuario.name?.[0] ?? ''
  const a = usuario.lastName?.[0] ?? ''
  return (n + a).toUpperCase() || '?'
}

function nombreCompleto(usuario) {
  return `${usuario.name ?? ''} ${usuario.lastName ?? ''}`.trim()
}

// fila de resultado de búsqueda: compacta, sin borde propio — vive
// dentro del panel de resultados con divisores, como un menú de
// sugerencias (visualmente distinto del directorio de amigos)
function FilaResultado({
  usuario,
  indice,
  siguiendo,
  enviando,
  alSeguir,
  alConfirmarDejar,
}) {
  const gradiente = AVATAR_GRADIENTS[indice % AVATAR_GRADIENTS.length]

  return (
    <div className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-cft-durazno/10">
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${gradiente} text-xs font-bold text-white`}
      >
        {iniciales(usuario)}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-cft-carbon">
          {nombreCompleto(usuario)}
        </p>
        <p className="text-xs text-neutral-400">Compañero CFT</p>
      </div>

      {siguiendo ? (
        <button
          type="button"
          disabled={enviando}
          onClick={() => alConfirmarDejar(usuario)}
          className="group inline-flex shrink-0 items-center gap-1.5 rounded-full bg-neutral-100 px-3 py-1.5 text-xs font-semibold text-neutral-600 ring-1 ring-neutral-200 transition-colors hover:bg-red-50 hover:text-red-600 hover:ring-red-200 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <svg
            className="h-3.5 w-3.5"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m4.5 12.75 6 6 9-13.5"
            />
          </svg>
          <span className="group-hover:hidden">Siguiendo</span>
          <span className="hidden group-hover:inline">Dejar de seguir</span>
        </button>
      ) : (
        <button
          type="button"
          disabled={enviando}
          onClick={() => alSeguir(usuario)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-cft-naranja px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-cft-coral disabled:cursor-not-allowed disabled:opacity-60"
        >
          <svg
            className="h-3.5 w-3.5"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M18 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0ZM3 19.235v-.11a6.375 6.375 0 0 1 12.75 0v.109A12.318 12.318 0 0 1 9.374 21c-2.331 0-4.512-.645-6.374-1.766Z"
            />
          </svg>
          Seguir
        </button>
      )}
    </div>
  )
}

// tarjeta de amigo: vertical y centrada, con anillo en el avatar y
// badge "Amigo" — es el directorio de la gente que ya sigo
function TarjetaAmigo({ usuario, indice, enviando, alConfirmarDejar }) {
  const gradiente = AVATAR_GRADIENTS[indice % AVATAR_GRADIENTS.length]

  return (
    <article className="flex flex-col items-center rounded-2xl border border-neutral-200 bg-white p-5 text-center shadow-sm transition-shadow hover:shadow-md">
      <div className="rounded-full bg-gradient-to-tr from-cft-durazno via-cft-coral to-cft-naranja p-[3px]">
        <div
          className={`flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br ${gradiente} text-lg font-bold text-white ring-4 ring-white`}
        >
          {iniciales(usuario)}
        </div>
      </div>
      <h3 className="mt-3 w-full truncate text-sm font-semibold text-cft-carbon">
        {nombreCompleto(usuario)}
      </h3>
      <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-cft-durazno/30 px-2.5 py-0.5 text-[11px] font-medium text-cft-naranja">
        <svg
          className="h-3 w-3"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={2.2}
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="m4.5 12.75 6 6 9-13.5"
          />
        </svg>
        Amigo
      </span>
      <button
        type="button"
        disabled={enviando}
        onClick={() => alConfirmarDejar(usuario)}
        className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-neutral-300 px-3 py-2 text-xs font-semibold text-neutral-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <svg
          className="h-3.5 w-3.5"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={2}
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M22 10.5h-6m-2.25-4.125a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0ZM4 19.235v-.11a6.375 6.375 0 0 1 12.75 0v.109A12.318 12.318 0 0 1 10.374 21c-2.331 0-4.512-.645-6.374-1.766Z"
          />
        </svg>
        Dejar de seguir
      </button>
    </article>
  )
}

function TarjetaSeguidor({ usuario, indice }) {
  const gradiente = AVATAR_GRADIENTS[indice % AVATAR_GRADIENTS.length]

  return (
    <article className="flex items-center gap-3 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
      <div
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${gradiente} text-sm font-bold text-white`}
      >
        {iniciales(usuario)}
      </div>
      <div className="min-w-0">
        <h3 className="truncate text-sm font-semibold text-cft-carbon">
          {nombreCompleto(usuario)}
        </h3>
        <p className="mt-0.5 text-xs text-neutral-500">Te sigue</p>
      </div>
    </article>
  )
}

// alerta previa antes de dejar de seguir: modal de confirmación
function ModalDejarDeSeguir({ usuario, enviando, alCancelar, alConfirmar }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
      onClick={alCancelar}
      role="presentation"
    >
      <div
        className="w-full max-w-sm rounded-3xl border border-neutral-200 bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-dejar-seguir"
      >
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-500">
            <svg
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.8}
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M22 10.5h-6m-2.25-4.125a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0ZM4 19.235v-.11a6.375 6.375 0 0 1 12.75 0v.109A12.318 12.318 0 0 1 10.374 21c-2.331 0-4.512-.645-6.374-1.766Z"
              />
            </svg>
          </div>
          <h2
            id="titulo-dejar-seguir"
            className="mt-4 text-lg font-bold tracking-tight text-cft-carbon"
          >
            Dejar de seguir
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-neutral-500">
            ¿Seguro que quieres dejar de seguir a{' '}
            <span className="font-semibold text-cft-carbon">
              {nombreCompleto(usuario)}
            </span>
            ? Podrás volver a seguirlo cuando quieras.
          </p>
        </div>
        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={alCancelar}
            className="flex-1 rounded-full bg-neutral-100 px-4 py-2.5 text-sm font-semibold text-neutral-700 transition-colors hover:bg-neutral-200"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={enviando}
            onClick={alConfirmar}
            className="flex-1 rounded-full bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {enviando ? 'Dejando…' : 'Dejar de seguir'}
          </button>
        </div>
      </div>
    </div>
  )
}

function MisCompaneros({ alExpirarSesion, alActualizarUsuario }) {
  const [amigos, setAmigos] = useState([])
  const [seguidores, setSeguidores] = useState([])
  const [perfil, setPerfil] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)
  const [busqueda, setBusqueda] = useState('')
  const [resultados, setResultados] = useState([])
  const [buscando, setBuscando] = useState(false)
  const [errorBusqueda, setErrorBusqueda] = useState('')
  const [enviando, setEnviando] = useState({})
  const [errorAccion, setErrorAccion] = useState('')
  const [confirmarDejar, setConfirmarDejar] = useState(null)
  const busquedaId = useRef(0)

  // ids de los que sigo: sirve para pintar "Siguiendo" en resultados
  const siguiendoIds = useMemo(
    () => new Set(amigos.map((a) => a.id)),
    [amigos],
  )

  // carga listas y contadores del usuario autenticado al entrar a la vista
  useEffect(() => {
    let activo = true

    async function cargarRed() {
      setCargando(true)
      try {
        const [siguiendo, seguidoresUsuario, perfilUsuario] = await Promise.all([
          obtenerAmigos(),
          obtenerSeguidores(),
          obtenerMiPerfil(),
        ])
        if (!activo) return
        setAmigos(siguiendo)
        setSeguidores(seguidoresUsuario)
        setPerfil(perfilUsuario)
      } catch (e) {
        if (!activo) return
        if (e.status === 401) {
          alExpirarSesion?.()
          return
        }
        setError(e.message)
      } finally {
        if (activo) setCargando(false)
      }
    }

    cargarRed()
    return () => {
      activo = false
    }
  }, [alExpirarSesion])

  useEffect(() => {
    if (perfil) alActualizarUsuario?.(perfil)
  }, [perfil, alActualizarUsuario])

  // al teclear: menos de 2 caracteres limpia al tiro; con 2+ se marca
  // "buscando" y el efecto de abajo consulta tras el debounce
  function cambiarBusqueda(valor) {
    setBusqueda(valor)
    busquedaId.current += 1 // invalida respuestas de búsquedas viejas
    if (valor.trim().length < 2) {
      setResultados([])
      setErrorBusqueda('')
      setBuscando(false)
    } else {
      setBuscando(true)
    }
  }

  // búsqueda con debounce de 300ms; menos de 2 caracteres no consulta
  useEffect(() => {
    const q = busqueda.trim()
    if (q.length < 2) return

    const id = busquedaId.current
    const timer = setTimeout(async () => {
      try {
        const users = await buscarUsuarios(q)
        if (busquedaId.current !== id) return
        setResultados(users)
        setErrorBusqueda('')
      } catch (e) {
        if (e.status === 401) {
          alExpirarSesion?.()
          return
        }
        if (busquedaId.current !== id) return
        setResultados([])
        setErrorBusqueda(e.message)
      } finally {
        if (busquedaId.current === id) setBuscando(false)
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [busqueda, alExpirarSesion])

  function agregarAmigo(u) {
    setAmigos((a) =>
      a.some((x) => x.id === u.id)
        ? a
        : [...a, { id: u.id, name: u.name, lastName: u.lastName }],
    )
  }

  function quitarAmigo(id) {
    setAmigos((a) => a.filter((x) => x.id !== id))
    setConfirmarDejar(null)
  }

  function ajustarConteoSiguiendo(cambio) {
    setPerfil((actual) =>
      actual
        ? {
            ...actual,
            followingCount: Math.max(
              0,
              (Number(actual.followingCount) || 0) + cambio,
            ),
          }
        : actual,
    )
  }

  async function seguir(u) {
    if (enviando[u.id]) return
    const yaLoSigo = siguiendoIds.has(u.id)
    setEnviando((a) => ({ ...a, [u.id]: true }))
    setErrorAccion('')
    try {
      await seguirUsuario(u.id)
      agregarAmigo(u)
      if (!yaLoSigo) ajustarConteoSiguiendo(1)
    } catch (e) {
      if (e.status === 401) {
        alExpirarSesion?.()
        return
      }
      // 409 "ya lo sigues" → el estado queda correcto igual
      if (e.status === 409) {
        agregarAmigo(u)
        if (!yaLoSigo) ajustarConteoSiguiendo(1)
      } else setErrorAccion(e.message)
    } finally {
      setEnviando((a) => ({ ...a, [u.id]: false }))
    }
  }

  async function dejarDeSeguir() {
    const u = confirmarDejar
    if (!u || enviando[u.id]) return
    const yaLoSigo = siguiendoIds.has(u.id)
    setEnviando((a) => ({ ...a, [u.id]: true }))
    setErrorAccion('')
    try {
      await dejarDeSeguirUsuario(u.id)
      quitarAmigo(u.id)
      if (yaLoSigo) ajustarConteoSiguiendo(-1)
    } catch (e) {
      if (e.status === 401) {
        alExpirarSesion?.()
        return
      }
      // 409 "no sigues a este usuario" → sincroniza la lista igual
      if (e.status === 409) {
        quitarAmigo(u.id)
        if (yaLoSigo) ajustarConteoSiguiendo(-1)
      } else setErrorAccion(e.message)
    } finally {
      setEnviando((a) => ({ ...a, [u.id]: false }))
    }
  }

  const hayBusqueda = busqueda.trim().length >= 2

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-cft-carbon">
          Mis compañeros
        </h1>
        <p className="mt-1 text-sm text-neutral-500">
          {cargando
            ? 'Cargando tu red social…'
            : `${perfil?.followingCount ?? 0} siguiendo · ${perfil?.followersCount ?? 0} seguidores`}
        </p>
      </header>

      {/* buscador estilo Facebook: pill con icono, debounce 300ms */}
      <div className="relative">
        <svg
          className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-neutral-400"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={2}
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
          />
        </svg>
        <input
          type="search"
          value={busqueda}
          onChange={(e) => cambiarBusqueda(e.target.value)}
          placeholder="Buscar compañeros por nombre o correo…"
          aria-label="Buscar compañeros"
          className="w-full rounded-full border border-neutral-200 bg-white py-3 pr-11 pl-11 text-sm text-cft-carbon shadow-sm placeholder-neutral-400 transition-colors outline-none focus:border-cft-naranja focus:ring-2 focus:ring-cft-naranja/20"
        />
        {buscando && (
          <span className="absolute top-1/2 right-4 -translate-y-1/2" aria-hidden="true">
            <svg
              className="h-4 w-4 animate-spin text-cft-naranja"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 0 1 8-8V0C5.373 0 0 5.373 0 12h4Z"
              />
            </svg>
          </span>
        )}
      </div>

      {errorAccion && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-3 text-sm text-red-700">
          {errorAccion}
        </div>
      )}

      {/* resultados de búsqueda: solo con 2+ caracteres */}
      {hayBusqueda && (
        <section className="space-y-3" aria-live="polite">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-400">
            Resultados
          </p>
          {errorBusqueda ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-3 text-sm text-red-700">
              {errorBusqueda}
            </div>
          ) : !buscando && resultados.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-8 text-center">
              <p className="text-sm font-medium text-neutral-600">
                Nadie coincide con &quot;{busqueda.trim()}&quot;
              </p>
              <p className="mt-1 text-xs text-neutral-400">
                Prueba con el nombre, apellido o correo de tu compañero
              </p>
            </div>
          ) : (
            /* panel unificado con divisores: los resultados se leen
               como un menú de sugerencias, no como tarjetas sueltas */
            <div className="divide-y divide-neutral-100 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
              {resultados.map((u, i) => (
                <FilaResultado
                  key={u.id}
                  usuario={u}
                  indice={i}
                  siguiendo={siguiendoIds.has(u.id)}
                  enviando={!!enviando[u.id]}
                  alSeguir={seguir}
                  alConfirmarDejar={setConfirmarDejar}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="font-medium text-red-700">
            No se pudieron cargar tus listas
          </p>
          <p className="mt-1 text-sm text-red-500">{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 rounded-full bg-red-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* usuarios que sigo */}
      <section className="space-y-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-400">
          Siguiendo{!cargando && ` · ${perfil?.followingCount ?? 0}`}
        </p>

        {cargando && !error && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="flex animate-pulse flex-col items-center rounded-2xl border border-neutral-200 bg-white p-5"
              >
                <div className="h-16 w-16 rounded-full bg-neutral-200" />
                <div className="mt-3 h-4 w-28 rounded bg-neutral-200" />
                <div className="mt-2 h-4 w-14 rounded-full bg-neutral-100" />
                <div className="mt-4 h-8 w-full rounded-full bg-neutral-100" />
              </div>
            ))}
          </div>
        )}

        {!cargando && !error && amigos.length === 0 && (
          <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-cft-durazno/30 text-cft-naranja">
              <svg
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.8}
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z"
                />
              </svg>
            </div>
            <p className="mt-4 font-medium text-neutral-700">
              Aún no sigues a nadie
            </p>
            <p className="mt-1 text-sm text-neutral-400">
              Usa el buscador de arriba para encontrar a tus compañeros
            </p>
          </div>
        )}

        {!cargando && !error && amigos.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {amigos.map((u, i) => (
              <TarjetaAmigo
                key={u.id}
                usuario={u}
                indice={i}
                enviando={!!enviando[u.id]}
                alConfirmarDejar={setConfirmarDejar}
              />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-400">
          Seguidores{!cargando && ` · ${perfil?.followersCount ?? 0}`}
        </p>

        {cargando && !error && (
          <div className="grid gap-3 sm:grid-cols-2">
            {Array.from({ length: 2 }).map((_, i) => (
              <div
                key={i}
                className="flex animate-pulse items-center gap-3 rounded-2xl border border-neutral-200 bg-white p-4"
              >
                <div className="h-12 w-12 rounded-full bg-neutral-200" />
                <div className="h-4 w-28 rounded bg-neutral-200" />
              </div>
            ))}
          </div>
        )}

        {!cargando && !error && seguidores.length === 0 && (
          <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-8 text-center">
            <p className="text-sm font-medium text-neutral-600">
              Aún no tienes seguidores
            </p>
          </div>
        )}

        {!cargando && !error && seguidores.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2">
            {seguidores.map((usuario, indice) => (
              <TarjetaSeguidor
                key={usuario.id}
                usuario={usuario}
                indice={indice}
              />
            ))}
          </div>
        )}
      </section>

      {/* alerta previa al dejar de seguir */}
      {confirmarDejar && (
        <ModalDejarDeSeguir
          usuario={confirmarDejar}
          enviando={!!enviando[confirmarDejar.id]}
          alCancelar={() => setConfirmarDejar(null)}
          alConfirmar={dejarDeSeguir}
        />
      )}
    </div>
  )
}

export default MisCompaneros
