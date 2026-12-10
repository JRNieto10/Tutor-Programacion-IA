
import { toast } from 'sonner'
import { APIRoutes } from './routes'
import { AgentDetails, Sessions, TeamDetails } from '@/types/os'

const createHeaders = (authToken?: string): HeadersInit => {
  const headers: HeadersInit = {
    'Content-Type': 'application/json'
  }

  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`
  }

  return headers
}

// Obtener los agentes disponibles
export const getAgentsAPI = async (
  endpoint: string,
  authToken?: string
): Promise<AgentDetails[]> => {
  const url = APIRoutes.GetAgents(endpoint)

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: createHeaders(authToken)
    })

    if (!response.ok) {
      toast.error(`Error al obtener agentes: ${response.statusText}`)
      return []
    }

    return await response.json()
  } catch {
    toast.error('Error al conectar con los agentes.')
    return []
  }
}

// Comprobar el estado del backend
export const getStatusAPI = async (
  base: string,
  authToken?: string
): Promise<number> => {
  const response = await fetch(APIRoutes.Status(base), {
    method: 'GET',
    headers: createHeaders(authToken)
  })

  return response.status
}

// Obtener las conversaciones del estudiante autenticado
export const getAllSessionsAPI = async (
  base: string,
  _type: 'agent' | 'team',
  _componentId: string,
  _dbId: string,
  authToken?: string
): Promise<Sessions | { data: [] }> => {
  if (!authToken) {
    throw new Error('Debes iniciar sesión.')
  }

  const response = await fetch(
    APIRoutes.GetSessions(base),
    {
      method: 'GET',
      headers: createHeaders(authToken),
      cache: 'no-store'
    }
  )

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Sesión vencida o no válida.')
    }

    throw new Error(
      `Error al cargar conversaciones: ${response.status}`
    )
  }

  return await response.json()
}

// Recuperar una conversación del estudiante
export const getSessionAPI = async (
  base: string,
  _type: 'agent' | 'team',
  sessionId: string,
  _dbId?: string,
  authToken?: string
) => {
  if (!authToken) {
    throw new Error('Debes iniciar sesión.')
  }

  if (!sessionId.trim()) {
    throw new Error('Identificador de conversación no válido.')
  }

  const response = await fetch(
    APIRoutes.GetSession(
      base,
      encodeURIComponent(sessionId)
    ),
    {
      method: 'GET',
      headers: createHeaders(authToken),
      cache: 'no-store'
    }
  )

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Sesión vencida o no válida.')
    }

    if (response.status === 404) {
      throw new Error('Conversación no disponible.')
    }

    throw new Error(
      `Error al recuperar conversación: ${response.status}`
    )
  }

  return await response.json()
}

// Eliminar una conversación
export const deleteSessionAPI = async (
  base: string,
  _dbId: string,
  sessionId: string,
  authToken?: string
) => {
  if (!authToken) {
    throw new Error('Debes iniciar sesión.')
  }

  if (!sessionId.trim()) {
    throw new Error('Identificador de conversación no válido.')
  }

  const response = await fetch(
    APIRoutes.DeleteSession(
      base,
      encodeURIComponent(sessionId)
    ),
    {
      method: 'DELETE',
      headers: createHeaders(authToken)
    }
  )

  return response
}

// Obtener equipos disponibles
export const getTeamsAPI = async (
  endpoint: string,
  authToken?: string
): Promise<TeamDetails[]> => {
  const url = APIRoutes.GetTeams(endpoint)

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: createHeaders(authToken)
    })

    if (!response.ok) {
      toast.error(
        `Error al obtener equipos: ${response.statusText}`
      )
      return []
    }

    return await response.json()
  } catch {
    toast.error('Error al conectar con los equipos.')
    return []
  }
}

// Eliminar una sesión de equipo
export const deleteTeamSessionAPI = async (
  base: string,
  teamId: string,
  sessionId: string,
  authToken?: string
) => {
  const response = await fetch(
    APIRoutes.DeleteTeamSession(
      base,
      encodeURIComponent(teamId),
      encodeURIComponent(sessionId)
    ),
    {
      method: 'DELETE',
      headers: createHeaders(authToken)
    }
  )

  if (!response.ok) {
    throw new Error(
      `Error al eliminar sesión: ${response.statusText}`
    )
  }

  return response
}
