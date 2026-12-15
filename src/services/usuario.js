import { apiFetch } from './api'

// GET /auth/me → { user } con los datos y contadores del usuario autenticado
export async function obtenerMiPerfil() {
  const datos = await apiFetch(
    '/auth/me',
    {},
    'No se pudieron obtener tus datos',
  )
  return datos.user
}

// PUT /auth/me → actualiza solo los datos editables del usuario autenticado
export async function actualizarMiPerfil(perfil) {
  const datos = await apiFetch(
    '/auth/me',
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: perfil.name,
        lastName: perfil.lastName,
        rut: perfil.rut,
      }),
    },
    'No se pudieron actualizar tus datos',
  )
  return datos?.user ?? datos
}

// GET /users → devuelve la lista de usuarios registrados
export async function obtenerUsuarios() {
  const datos = await apiFetch('/users', {}, 'No se pudieron obtener los usuarios')
  return datos.users
}

// todas las llamadas de amigos exigen token (apiFetch lo agrega solo)

// GET /users/search?q=<texto> → { users } con { id, name, lastName }
// (mínimo 2 caracteres, máximo 20 resultados, nunca incluye el correo)
export async function buscarUsuarios(texto) {
  const datos = await apiFetch(
    `/users/search?q=${encodeURIComponent(texto)}`,
    {},
    'No se pudieron buscar usuarios',
  )
  return datos.users
}

// GET /users/me/following → { following } con los usuarios que sigo
export async function obtenerAmigos() {
  const datos = await apiFetch(
    '/users/me/following',
    {},
    'No se pudieron obtener tus amigos',
  )
  return datos.following
}

// GET /users/me/followers → { followers } con quienes me siguen
export async function obtenerSeguidores() {
  try {
    const datos = await apiFetch(
      '/users/me/followers',
      {},
      'No se pudieron obtener tus seguidores',
    )

    if (!Array.isArray(datos?.followers)) {
      throw new Error('La respuesta de seguidores no tiene un formato válido')
    }

    return datos.followers
  } catch (e) {
    if (e.status !== 404) throw e

    // Algunas versiones del backend exponen los IDs en /auth/me, pero aún
    // no tienen /users/me/followers. En ese caso se resuelven desde /users.
    const [perfil, datosUsuarios] = await Promise.all([
      apiFetch('/auth/me', {}, 'No se pudieron obtener tus seguidores'),
      apiFetch('/users', {}, 'No se pudieron obtener tus seguidores'),
    ])
    const idsSeguidores = perfil?.user?.followers
    const usuarios = datosUsuarios?.users

    if (!Array.isArray(idsSeguidores) || !Array.isArray(usuarios)) {
      throw new Error(
        'El backend no permite obtener la lista de seguidores con las rutas disponibles',
        { cause: e },
      )
    }

    const usuariosPorId = new Map(
      usuarios
        .filter((usuario) => usuario?.id != null || usuario?._id != null)
        .map((usuario) => [String(usuario.id ?? usuario._id), usuario]),
    )
    const seguidores = idsSeguidores.map((id) =>
      usuariosPorId.get(String(id?.id ?? id?._id ?? id)),
    )

    if (seguidores.some((usuario) => !usuario)) {
      throw new Error(
        'No se pudieron encontrar los datos de todos tus seguidores',
        { cause: e },
      )
    }

    return seguidores
  }
}

// POST /users/:id/follow → { following: true, followersCount }
// 409 = ya lo sigo (el estado queda correcto igual)
export async function seguirUsuario(usuarioId) {
  return apiFetch(
    `/users/${usuarioId}/follow`,
    { method: 'POST' },
    'No se pudo seguir al usuario',
  )
}

// DELETE /users/:id/follow → { following: false, followersCount }
// 409 = no lo sigo (el estado queda correcto igual)
export async function dejarDeSeguirUsuario(usuarioId) {
  return apiFetch(
    `/users/${usuarioId}/follow`,
    { method: 'DELETE' },
    'No se pudo dejar de seguir al usuario',
  )
}

// POST /auth/login → inicia sesión y devuelve { user, token }
export async function iniciarSesion(credenciales) {
  return apiFetch(
    '/auth/login',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credenciales),
    },
    'No se pudo iniciar sesión',
  )
}

// POST /auth/register → crea un usuario y devuelve { user, token }
export async function registrarUsuario(usuario) {
  return apiFetch(
    '/auth/register',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }, // avisamos que enviamos JSON
      body: JSON.stringify(usuario), // el body debe viajar como texto
    },
    'No se pudo registrar el usuario',
  )
}
