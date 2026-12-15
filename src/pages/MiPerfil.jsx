import { useEffect, useState } from 'react'
import {
  actualizarMiPerfil,
  obtenerMiPerfil,
} from '../services/usuario'

const inputClass =
  'w-full rounded-xl border border-neutral-300 bg-neutral-50 px-3.5 py-2.5 text-sm text-cft-carbon outline-none transition-colors placeholder:text-neutral-400 focus:border-cft-naranja focus:bg-white focus:ring-2 focus:ring-cft-naranja/20'

const labelClass = 'mb-1.5 block text-sm font-medium text-neutral-700'

const botonClass =
  'rounded-full bg-cft-naranja px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-cft-coral disabled:cursor-wait disabled:opacity-60'

function MiPerfil({ alExpirarSesion, alActualizarUsuario }) {
  const [perfil, setPerfil] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [intento, setIntento] = useState(0)
  const [datosEditables, setDatosEditables] = useState({
    name: '',
    lastName: '',
    rut: '',
  })
  const [guardandoPerfil, setGuardandoPerfil] = useState(false)
  const [feedbackPerfil, setFeedbackPerfil] = useState(null)
  const [editando, setEditando] = useState(false)

  useEffect(() => {
    let activo = true

    async function cargarPerfil() {
      setCargando(true)
      setError('')

      try {
        const datos = await obtenerMiPerfil()
        if (activo) {
          setPerfil(datos)
          setDatosEditables({
            name: datos.name ?? '',
            lastName: datos.lastName ?? '',
            rut: datos.rut ?? '',
          })
        }
      } catch (e) {
        if (e.status === 401) {
          alExpirarSesion?.()
          return
        }
        if (activo) setError(e.message)
      } finally {
        if (activo) setCargando(false)
      }
    }

    cargarPerfil()
    return () => {
      activo = false
    }
  }, [intento, alExpirarSesion])

  if (cargando) {
    return (
      <div
        role="status"
        className="rounded-2xl border border-neutral-200 bg-white p-8 text-center text-sm text-neutral-500 shadow-sm"
      >
        Cargando tu perfil…
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-neutral-200 bg-white p-8 text-center shadow-sm">
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
        <button
          type="button"
          onClick={() => setIntento((actual) => actual + 1)}
          className="mt-4 rounded-full bg-cft-naranja px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-cft-coral"
        >
          Reintentar
        </button>
      </div>
    )
  }

  if (!perfil) return null

  const iniciales =
    `${perfil.name?.[0] ?? ''}${perfil.lastName?.[0] ?? ''}`.toUpperCase() ||
    'U'

  function iniciarEdicion() {
    setDatosEditables({
      name: perfil.name ?? '',
      lastName: perfil.lastName ?? '',
      rut: perfil.rut ?? '',
    })
    setFeedbackPerfil(null)
    setEditando(true)
  }

  function cancelarEdicion() {
    setDatosEditables({
      name: perfil.name ?? '',
      lastName: perfil.lastName ?? '',
      rut: perfil.rut ?? '',
    })
    setFeedbackPerfil(null)
    setEditando(false)
  }

  async function guardarPerfil(e) {
    e.preventDefault()
    setFeedbackPerfil(null)
    setGuardandoPerfil(true)

    try {
      const usuarioActualizado = await actualizarMiPerfil(datosEditables)
      const nuevoPerfil = {
        ...perfil,
        ...datosEditables,
        name: usuarioActualizado?.name ?? datosEditables.name,
        lastName: usuarioActualizado?.lastName ?? datosEditables.lastName,
        rut: usuarioActualizado?.rut ?? datosEditables.rut,
      }
      setPerfil(nuevoPerfil)
      alActualizarUsuario?.(nuevoPerfil)
      setEditando(false)
      setFeedbackPerfil({ tipo: 'exito', mensaje: 'Tus datos se actualizaron.' })
    } catch (e) {
      if (e.status === 401) {
        alExpirarSesion?.()
        return
      }
      setFeedbackPerfil({ tipo: 'error', mensaje: e.message })
    } finally {
      setGuardandoPerfil(false)
    }
  }

  return (
    <section
      aria-labelledby="titulo-perfil"
      className="mx-auto max-w-2xl overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm"
    >
      <div className="bg-gradient-to-r from-cft-naranja to-cft-coral px-6 py-8 text-white sm:px-8">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-white/20 text-xl font-bold ring-2 ring-white/70">
            {iniciales}
          </div>
          <div className="min-w-0">
            <h1 id="titulo-perfil" className="truncate text-2xl font-bold">
              {perfil.name} {perfil.lastName}
            </h1>
            <p className="mt-1 text-sm text-white/85">Mi perfil</p>
          </div>
        </div>
      </div>

      <div className="px-6 py-6 sm:px-8">
        {!editando ? (
          <>
            <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                  Nombre
                </p>
                <p className="mt-1 text-sm font-medium text-cft-carbon">
                  {perfil.name}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                  Apellido
                </p>
                <p className="mt-1 text-sm font-medium text-cft-carbon">
                  {perfil.lastName}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                  RUT
                </p>
                <p className="mt-1 text-sm font-medium text-cft-carbon">
                  {perfil.rut}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                  Correo electrónico
                </p>
                <p className="mt-1 break-all text-sm font-medium text-cft-carbon">
                  {perfil.email}
                </p>
              </div>
            </div>
            <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-cft-naranja/20 bg-cft-durazno/20 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <div>
                <h2 className="text-sm font-semibold text-cft-carbon">
                  ¿Quieres actualizar tus datos?
                </h2>
                <p className="mt-1 text-sm text-neutral-600">
                  Edita tu nombre, apellido o RUT.
                </p>
              </div>
              <button
                type="button"
                onClick={iniciarEdicion}
                aria-expanded={editando}
                aria-controls="formulario-editar-perfil"
                className={`${botonClass} shrink-0`}
              >
                Editar perfil
              </button>
            </div>
          </>
        ) : (
          <form
            id="formulario-editar-perfil"
            onSubmit={guardarPerfil}
            className="rounded-2xl border border-neutral-200 bg-neutral-50/70 p-4 sm:p-5"
          >
            <h2 className="mb-5 text-lg font-semibold text-cft-carbon">
              Editar datos del perfil
            </h2>
            <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              <div>
                <label htmlFor="perfil-nombre" className={labelClass}>
                  Nombre
                </label>
                <input
                  id="perfil-nombre"
                  name="name"
                  autoComplete="given-name"
                  value={datosEditables.name}
                  onChange={(e) =>
                    setDatosEditables((actual) => ({
                      ...actual,
                      name: e.target.value,
                    }))
                  }
                  className={inputClass}
                  required
                />
              </div>
              <div>
                <label htmlFor="perfil-apellido" className={labelClass}>
                  Apellido
                </label>
                <input
                  id="perfil-apellido"
                  name="lastName"
                  autoComplete="family-name"
                  value={datosEditables.lastName}
                  onChange={(e) =>
                    setDatosEditables((actual) => ({
                      ...actual,
                      lastName: e.target.value,
                    }))
                  }
                  className={inputClass}
                  required
                />
              </div>
              <div>
                <label htmlFor="perfil-rut" className={labelClass}>
                  RUT
                </label>
                <input
                  id="perfil-rut"
                  name="rut"
                  autoComplete="off"
                  value={datosEditables.rut}
                  onChange={(e) =>
                    setDatosEditables((actual) => ({
                      ...actual,
                      rut: e.target.value,
                    }))
                  }
                  className={inputClass}
                  required
                />
              </div>
              <div>
                <label htmlFor="perfil-email" className={labelClass}>
                  Correo electrónico
                </label>
                <input
                  id="perfil-email"
                  type="email"
                  value={perfil.email ?? ''}
                  className={`${inputClass} cursor-not-allowed text-neutral-500`}
                  readOnly
                  aria-describedby="perfil-email-ayuda"
                />
                <p
                  id="perfil-email-ayuda"
                  className="mt-1 text-xs text-neutral-500"
                >
                  El correo no se puede modificar.
                </p>
              </div>
            </div>
            {feedbackPerfil?.tipo === 'error' && (
              <p
                role="alert"
                className="mt-4 text-sm text-red-700"
              >
                {feedbackPerfil.mensaje}
              </p>
            )}
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={guardandoPerfil}
                className={botonClass}
              >
                {guardandoPerfil ? 'Guardando…' : 'Guardar cambios'}
              </button>
              <button
                type="button"
                onClick={cancelarEdicion}
                disabled={guardandoPerfil}
                className="rounded-full border border-neutral-300 px-4 py-2 text-sm font-semibold text-neutral-700 transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}
        {feedbackPerfil?.tipo === 'exito' && (
          <p role="status" className="mt-4 text-sm text-green-700">
            {feedbackPerfil.mensaje}
          </p>
        )}

        <p className="mt-7 border-t border-neutral-200 pt-5 text-center text-sm text-neutral-600">
          <strong className="font-semibold text-cft-carbon">
            {perfil.followersCount}
          </strong>{' '}
          {perfil.followersCount === 1 ? 'seguidor' : 'seguidores'}
          <span className="mx-2 text-neutral-300" aria-hidden="true">
            ·
          </span>
          <strong className="font-semibold text-cft-carbon">
            {perfil.followingCount}
          </strong>{' '}
          siguiendo
        </p>
      </div>
    </section>
  )
}

export default MiPerfil
