import { useCallback, useEffect, useRef, useState } from 'react'
import { HashRouter, NavLink, Navigate, Route, Routes } from 'react-router-dom'
import CampanaNotificaciones from './components/CampanaNotificaciones'
import ModalBienvenida from './components/ModalBienvenida'
import Acceso from './pages/Acceso'
import MiMural from './pages/MiMural'
import MiPerfil from './pages/MiPerfil'
import MisCompaneros from './pages/MisCompaneros'
import Mural from './pages/Mural'
import Publicaciones from './pages/Publicaciones'
import { conectarStream, desconectarStream } from './services/stream'

const logoCft = `${import.meta.env.BASE_URL}logo_cft.svg`

const linkNav = ({ isActive }) =>
  `inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors sm:flex-none ${
    isActive
      ? 'bg-cft-durazno/40 text-cft-naranja'
      : 'text-neutral-600 hover:bg-neutral-100 hover:text-cft-carbon'
  }`

// lee el usuario guardado; si el JSON está corrupto devuelve null
function usuarioGuardado() {
  try {
    return JSON.parse(localStorage.getItem('user'))
  } catch {
    return null
  }
}

function App() {
  const [usuario, setUsuario] = useState(usuarioGuardado)
  const [mostrarBienvenida, setMostrarBienvenida] = useState(false)
  const [mensajeAcceso, setMensajeAcceso] = useState('')
  const [menuUsuarioAbierto, setMenuUsuarioAbierto] = useState(false)
  const menuUsuarioRef = useRef(null)

  // el canal de tiempo real vive mientras haya sesión: se abre al entrar
  // (o al recargar con sesión guardada) y se cierra al salir
  useEffect(() => {
    if (!usuario) return
    conectarStream()
    return () => desconectarStream()
  }, [usuario])

  function entrar(datos, cuentaNueva = false) {
    localStorage.setItem('token', datos.token)
    localStorage.setItem('user', JSON.stringify(datos.user))
    setMensajeAcceso('')
    setUsuario(datos.user)

    if (cuentaNueva) {
      const claveBienvenida = `bienvenida-mural-cft:${datos.user.id ?? datos.user.email}`
      if (!localStorage.getItem(claveBienvenida)) {
        localStorage.setItem(claveBienvenida, 'true')
        window.location.hash = '/'
        setMostrarBienvenida(true)
      }
    }
  }

  const salir = useCallback((mensaje = '') => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setMensajeAcceso(mensaje)
    setUsuario(null)
    setMostrarBienvenida(false)
  }, [])

  const expirarSesion = useCallback(() => {
    salir('Tu sesión expiró. Inicia sesión nuevamente para continuar.')
  }, [salir])

  const actualizarUsuario = useCallback((datosUsuario) => {
    localStorage.setItem('user', JSON.stringify(datosUsuario))
    setUsuario(datosUsuario)
  }, [])

  useEffect(() => {
    if (!menuUsuarioAbierto) return

    function cerrarAlHacerClickFuera(evento) {
      if (!menuUsuarioRef.current?.contains(evento.target)) {
        setMenuUsuarioAbierto(false)
      }
    }

    function cerrarConEscape(evento) {
      if (evento.key === 'Escape') setMenuUsuarioAbierto(false)
    }

    document.addEventListener('pointerdown', cerrarAlHacerClickFuera)
    document.addEventListener('keydown', cerrarConEscape)
    return () => {
      document.removeEventListener('pointerdown', cerrarAlHacerClickFuera)
      document.removeEventListener('keydown', cerrarConEscape)
    }
  }, [menuUsuarioAbierto])

  // sin sesión no se puede ver nada de la app: solo la pantalla de acceso
  if (!usuario || !localStorage.getItem('token')) {
    return <Acceso alEntrar={entrar} mensajeInicial={mensajeAcceso} />
  }

  return (
    <HashRouter>
      <div className="min-h-svh bg-neutral-50 text-cft-carbon">
        <header className="sticky top-0 z-10 border-b border-neutral-200 bg-white/80 backdrop-blur-md">
          <nav className="mx-auto flex max-w-5xl flex-wrap items-center gap-2 px-4 py-2 sm:h-16 sm:flex-nowrap sm:justify-between sm:gap-4 sm:py-0">
            <NavLink to="/" className="flex shrink-0 items-center gap-2.5">
              <img src={logoCft} alt="Logo CFT" className="h-8 w-auto" />
              <span className="text-lg font-bold tracking-tight">MiCompañero</span>
            </NavLink>

            {/* en móvil las rutas bajan a una segunda fila como pestañas;
                en desktop quedan centradas en la misma fila */}
            <div className="order-3 flex w-full items-center justify-center gap-1 pb-1 sm:order-2 sm:w-auto sm:pb-0">
              <NavLink to="/" className={linkNav} end>
                <svg
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.8}
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25"
                  />
                </svg>
                Mural CFT
              </NavLink>
              <NavLink to="/mi-mural" className={linkNav}>
                <svg
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.8}
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3.75 4.5h16.5v15H3.75zM3.75 9.75h16.5M3.75 15h16.5M9 4.5v5.25M15 9.75V15M8.25 15v4.5M14.25 15v4.5"
                  />
                </svg>
                Mi mural
              </NavLink>
            </div>

            <div className="order-2 ml-auto flex shrink-0 items-center gap-2 sm:order-3 sm:ml-0 sm:gap-3">
              <CampanaNotificaciones
                usuario={usuario}
                alExpirarSesion={expirarSesion}
              />
              <div ref={menuUsuarioRef} className="relative">
                <button
                  type="button"
                  aria-expanded={menuUsuarioAbierto}
                  aria-haspopup="true"
                  aria-label="Abrir opciones de perfil"
                  onClick={() =>
                    setMenuUsuarioAbierto((abierto) => !abierto)
                  }
                  className="flex items-center gap-2 rounded-full transition-opacity hover:opacity-80"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-cft-naranja to-cft-coral text-xs font-bold text-white">
                    {usuario.name?.[0]?.toUpperCase() || 'U'}
                  </span>
                  <span className="hidden max-w-32 truncate text-sm font-medium text-cft-carbon sm:inline">
                    {usuario.name} {usuario.lastName}
                  </span>
                  <svg
                    className="h-4 w-4 text-neutral-500"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.8}
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="m6 9 6 6 6-6"
                    />
                  </svg>
                </button>
                {menuUsuarioAbierto && (
                  <div className="absolute right-0 z-20 mt-2 w-52 rounded-2xl border border-neutral-200 bg-white p-2 shadow-lg">
                    <NavLink
                      to="/mi-perfil"
                      onClick={() => setMenuUsuarioAbierto(false)}
                      className="block rounded-xl px-3 py-2.5 text-sm font-medium text-neutral-700 transition-colors hover:bg-cft-durazno/20 hover:text-cft-carbon"
                    >
                      Mi perfil
                    </NavLink>
                    <NavLink
                      to="/mis-companeros"
                      onClick={() => setMenuUsuarioAbierto(false)}
                      className="block rounded-xl px-3 py-2.5 text-sm font-medium text-neutral-700 transition-colors hover:bg-cft-durazno/20 hover:text-cft-carbon"
                    >
                      Mis compañeros
                    </NavLink>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={salir}
                aria-label="Cerrar sesión"
                className="flex items-center gap-1.5 rounded-full border border-neutral-300 px-3.5 py-2 text-sm font-medium text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-cft-carbon"
              >
                <svg
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.8}
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9"
                  />
                </svg>
                Salir
              </button>
            </div>
          </nav>
        </header>

        <main className="mx-auto max-w-5xl px-4 py-10">
          <Routes>
            <Route
              path="/"
              element={
                <Publicaciones usuario={usuario} alExpirarSesion={expirarSesion} />
              }
            />
            <Route
              path="/mi-mural"
              element={
                <MiMural usuario={usuario} alExpirarSesion={expirarSesion} />
              }
            />
            <Route
              path="/mi-mural/:id"
              element={
                <Mural usuario={usuario} alExpirarSesion={expirarSesion} />
              }
            />
            <Route
              path="/mis-companeros"
              element={
                <MisCompaneros
                  alExpirarSesion={expirarSesion}
                  alActualizarUsuario={actualizarUsuario}
                />
              }
            />
            <Route
              path="/mi-perfil"
              element={
                <MiPerfil
                  alExpirarSesion={expirarSesion}
                  alActualizarUsuario={actualizarUsuario}
                />
              }
            />
            <Route
              path="/publicaciones"
              element={<Navigate to="/" replace />}
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        {mostrarBienvenida && (
          <ModalBienvenida alCerrar={() => setMostrarBienvenida(false)} />
        )}
      </div>
    </HashRouter>
  )
}

export default App
