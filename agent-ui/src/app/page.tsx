'use client'

import ChatArea from '@/components/chat/ChatArea/ChatArea'
import { getAllSessionsAPI, getSessionAPI } from '@/api/os'
import { useStore } from '@/store'
import { Suspense, useEffect, useState } from 'react'
import { useQueryState } from 'nuqs'
import type { ChatMessage } from '@/types/os'

const temas = [
  { icono: '🐍', nombre: 'Python básico', descripcion: 'Variables y tipos de datos' },
  { icono: '📚', nombre: 'Estructuras', descripcion: 'Listas, tuplas y diccionarios' },
  { icono: '🧩', nombre: 'Funciones', descripcion: 'Parámetros y retorno' },
  { icono: '🤖', nombre: 'Inteligencia artificial', descripcion: 'Conceptos y aplicaciones' }
]

const API_URL = 'http://localhost:7777'
const AGENTE = 'tutor-programacion'
const CLAVE_SESION = 'tutor_python_token'

type Ejecucion = {
  run_input?: unknown
  content?: unknown
  created_at: number
  tools?: ChatMessage['tool_calls']
  extra_data?: ChatMessage['extra_data']
  images?: ChatMessage['images']
  videos?: ChatMessage['videos']
  audio?: ChatMessage['audio']
  response_audio?: ChatMessage['response_audio']
}

function texto(valor: unknown): string {
  if (typeof valor === 'string') return valor
  if (valor == null) return ''
  return JSON.stringify(valor) ?? ''
}

function TutorPage() {
  const [agentId, setAgentId] = useQueryState('agent')
  const [sessionId, setSessionId] = useQueryState('session')
  const authToken = useStore((state) => state.authToken)
  const setAuthToken = useStore((state) => state.setAuthToken)
  const setMessages = useStore((state) => state.setMessages)
  const sessionsData = useStore((state) => state.sessionsData)
  const setSessionsData = useStore((state) => state.setSessionsData)
  const isStreaming = useStore((state) => state.isStreaming)
  const setStreamingErrorMessage = useStore((state) => state.setStreamingErrorMessage)
  const setSelectedEndpoint = useStore((state) => state.setSelectedEndpoint)
  const setMode = useStore((state) => state.setMode)
  const [usuario, setUsuario] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [confirmacion, setConfirmacion] = useState('')
  const [registrando, setRegistrando] = useState(false)
  const [aviso, setAviso] = useState('')
  const [nombreEstudiante, setNombreEstudiante] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  const [cargandoHistorial, setCargandoHistorial] = useState(false)
  const [cambiandoChat, setCambiandoChat] = useState(false)
  const [errorHistorial, setErrorHistorial] = useState('')
  const [versionChat, setVersionChat] = useState(0)
  const [restaurando, setRestaurando] = useState(true)
  const [eliminando, setEliminando] = useState(false)
  const [renombrando, setRenombrando] = useState(false)
  const [revisionHistorial, setRevisionHistorial] = useState(0)
  const [chatRenombrar, setChatRenombrar] = useState<string | null>(null)
  const [tituloNuevo, setTituloNuevo] = useState('')
  const [errorTitulo, setErrorTitulo] = useState('')
  const ocupado = isStreaming || cambiandoChat || cargando || eliminando || renombrando || chatRenombrar !== null

  useEffect(() => {
    if (agentId !== AGENTE) void setAgentId(AGENTE)
  }, [agentId, setAgentId])

  useEffect(() => {
    let vigente = true
    const restaurar = async () => {
      try {
        const token = sessionStorage.getItem(CLAVE_SESION)
        if (!token) return
        const respuesta = await fetch(`${API_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store'
        })
        if (!vigente) return
        if (respuesta.status === 401 || respuesta.status === 403) {
          sessionStorage.removeItem(CLAVE_SESION)
          await setSessionId(null)
          return
        }
        if (!respuesta.ok) throw new Error('No se pudo validar la sesión.')
        const datos = await respuesta.json()
        const id = new URLSearchParams(window.location.search).get('session')
        let mensajes: ChatMessage[] = []
        if (id) {
          try {
            const runs: unknown = await getSessionAPI(API_URL, 'agent', id, undefined, token)
            if (!Array.isArray(runs)) throw new Error('Formato no válido.')
            mensajes = (runs as Ejecucion[]).flatMap((run): ChatMessage[] => [
              { role: 'user', content: texto(run.run_input), created_at: run.created_at },
              { role: 'agent', content: texto(run.content), created_at: run.created_at,
                tool_calls: run.tools, extra_data: run.extra_data, images: run.images,
                videos: run.videos, audio: run.audio, response_audio: run.response_audio }
            ])
          } catch {
            if (vigente) await setSessionId(null)
          }
        }
        if (!vigente) return
        setMessages(mensajes)
        setNombreEstudiante(datos.usuario)
        setSelectedEndpoint(API_URL)
        setMode('agent')
        setAuthToken(token)
      } catch {
        if (vigente) setError('No se pudo recuperar la sesión. Intenta nuevamente.')
      } finally {
        if (vigente) setRestaurando(false)
      }
    }
    void restaurar()
    return () => { vigente = false }
  }, [setAuthToken, setMessages, setMode, setSelectedEndpoint, setSessionId])

  useEffect(() => {
    if (!authToken || isStreaming || eliminando || renombrando) return
    let vigente = true
    setCargandoHistorial(true)
    setErrorHistorial('')
    getAllSessionsAPI(API_URL, 'agent', AGENTE, '', authToken)
      .then((datos) => {
        if (vigente) setSessionsData(datos.data ?? [])
      })
      .catch((err: unknown) => {
        if (vigente) setErrorHistorial(err instanceof Error ? err.message : String(err))
      })
      .finally(() => {
        if (vigente) setCargandoHistorial(false)
      })
    return () => { vigente = false }
  }, [authToken, isStreaming, eliminando, renombrando, revisionHistorial, setSessionsData])

  const limpiarChat = async () => {
    await setSessionId(null)
    setMessages([])
    setStreamingErrorMessage('')
    setVersionChat((valor) => valor + 1)
  }

  const iniciarSesion = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    setAviso('')
    setCargando(true)
    try {
      if (registrando) {
        if (!/^[a-zA-Z0-9_]{3,50}$/.test(usuario.trim())) throw new Error('Usuario: de 3 a 50 letras, números o guiones bajos.')
        if (contrasena.length < 8 || contrasena.length > 128) throw new Error('La contraseña debe tener entre 8 y 128 caracteres.')
        if (contrasena !== confirmacion) throw new Error('Las contraseñas no coinciden.')
        const registro = await fetch(`${API_URL}/auth/register`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ usuario: usuario.trim(), contrasena, confirmacion })
        })
        const resultado = await registro.json().catch(() => null)
        if (!registro.ok) throw new Error(typeof resultado?.detail === 'string' ? resultado.detail : 'No se pudo registrar el usuario.')
        setRegistrando(false)
        setContrasena('')
        setConfirmacion('')
        setAviso('Cuenta creada correctamente. Ahora inicia sesión.')
        return
      }
      const respuesta = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usuario: usuario.trim(), contrasena })
      })
      if (!respuesta.ok) throw new Error('Usuario o contraseña incorrectos.')
      const datos = await respuesta.json()
      await limpiarChat()
      await setAgentId(AGENTE)
      setSelectedEndpoint(API_URL)
      setMode('agent')
      setSessionsData([])
      setErrorHistorial('')
      setNombreEstudiante(datos.usuario)
      setContrasena('')
      sessionStorage.setItem(CLAVE_SESION, datos.token)
      setAuthToken(datos.token)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar sesión.')
    } finally {
      setCargando(false)
    }
  }

  const cerrarSesion = async () => {
    if (ocupado) return
    setCargando(true)
    try {
      await fetch(`${API_URL}/auth/logout`, {
        method: 'POST', headers: { Authorization: `Bearer ${authToken}` }
      })
    } catch {
      // Limpiar igualmente el estado local.
    } finally {
      sessionStorage.removeItem(CLAVE_SESION)
      setAuthToken('')
      setNombreEstudiante('')
      setUsuario('')
      setContrasena('')
      setSessionsData([])
      setErrorHistorial('')
      await limpiarChat()
      setCargando(false)
    }
  }

  const nuevoChat = async () => {
    if (ocupado) return
    setCambiandoChat(true)
    try { await limpiarChat() }
    finally { setCambiandoChat(false) }
  }

  const abrirChat = async (id: string) => {
    if (ocupado || id === sessionId) return
    setCambiandoChat(true)
    setErrorHistorial('')
    try {
      const datos: unknown = await getSessionAPI(API_URL, 'agent', id, undefined, authToken)
      if (!Array.isArray(datos)) throw new Error('Formato de conversación no válido.')
      const mensajes: ChatMessage[] = (datos as Ejecucion[]).flatMap((run) => [
        { role: 'user', content: texto(run.run_input), created_at: run.created_at },
        { role: 'agent', content: texto(run.content), created_at: run.created_at,
          tool_calls: run.tools, extra_data: run.extra_data, images: run.images,
          videos: run.videos, audio: run.audio, response_audio: run.response_audio }
      ])
      if (useStore.getState().authToken !== authToken) return
      await setSessionId(id)
      setMessages(mensajes)
      setStreamingErrorMessage('')
      setVersionChat((valor) => valor + 1)
    } catch (err) {
      setErrorHistorial(err instanceof Error ? err.message : String(err))
    } finally { setCambiandoChat(false) }
  }

  const renombrarChat = (id: string, titulo: string) => {
    if (ocupado || useStore.getState().isStreaming) return
    setTituloNuevo(titulo || 'Nuevo chat')
    setErrorTitulo('')
    setChatRenombrar(id)
  }

  const guardarTitulo = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!chatRenombrar || renombrando) return
    const id = chatRenombrar
    const titulo = tituloNuevo.trim()
    if (!titulo || Array.from(titulo).length > 150) {
      setErrorTitulo('El título debe tener entre 1 y 150 caracteres.')
      return
    }
    setRenombrando(true)
    setErrorTitulo('')
    try {
      const respuesta = await fetch(`${API_URL}/chats/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${authToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ titulo })
      })
      const datos = await respuesta.json().catch(() => null)
      if (!respuesta.ok) throw new Error(typeof datos?.detail === 'string' ? datos.detail : `No se pudo guardar (${respuesta.status}).`)
      if (typeof datos?.titulo !== 'string') throw new Error('Respuesta del servidor no válida.')
      setSessionsData((useStore.getState().sessionsData ?? []).map((chat) => chat.session_id === id ? { ...chat, session_name: datos.titulo } : chat))
      setChatRenombrar(null)
      setRevisionHistorial((valor) => valor + 1)
    } catch (err) {
      setErrorTitulo(err instanceof Error ? err.message : String(err))
    } finally {
      setRenombrando(false)
    }
  }

  const eliminarChat = async (id: string, titulo: string) => {
    if (ocupado || useStore.getState().isStreaming) return
    if (!window.confirm(`¿Eliminar "${titulo || 'Nuevo chat'}"? Esta acción no se puede deshacer.`)) return
    setEliminando(true)
    setErrorHistorial('')
    try {
      const respuesta = await fetch(`${API_URL}/chats/${encodeURIComponent(id)}`, {
        method: 'DELETE', headers: { Authorization: `Bearer ${authToken}` }
      })
      if (!respuesta.ok) {
        const datos = await respuesta.json().catch(() => null)
        throw new Error(datos?.detail || 'No se pudo eliminar la conversación.')
      }
      setSessionsData((actual) => (actual ?? []).filter((chat) => chat.session_id !== id))
      if (sessionId === id) await limpiarChat()
      setRevisionHistorial((valor) => valor + 1)
    } catch (err) {
      setErrorHistorial(err instanceof Error ? err.message : String(err))
    } finally {
      setEliminando(false)
    }
  }

  if (restaurando) return <div className="p-8 text-[#7852bc]">Verificando sesión...</div>

  if (!authToken) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#f3eaff] via-[#faf7ff] to-[#e8dcff] p-5">
        <div className="grid w-full max-w-4xl overflow-hidden rounded-[32px] bg-white shadow-xl md:grid-cols-2">
          <div className="flex flex-col justify-center bg-[#8056cc] p-10 text-white">
            <div className="mb-8 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 text-3xl">{'</>'}</div>
            <h1 className="text-3xl font-bold">Aprende a programar a tu ritmo.</h1>
            <p className="mt-5 leading-7 text-[#eee5ff]">Bienvenido a Tutor de Programación, tu espacio de aprendizaje con inteligencia artificial.</p>
            <div className="mt-10 rounded-2xl border border-white/20 bg-white/10 p-5"><p className="text-sm">✨ Explora Python, resuelve dudas y aprende mediante ejemplos prácticos.</p></div>
          </div>
          <div className="flex flex-col justify-center p-8 md:p-12">
            <div className="mb-3 text-3xl">💜</div>
            <h2 className="text-2xl font-bold text-[#49316d]">{registrando ? 'Crea tu cuenta' : 'Accede a tu tutor'}</h2>
            <p className="mt-2 text-sm text-[#8976a4]">{registrando ? 'Registra tus datos de estudiante.' : 'Ingresa tus credenciales de estudiante.'}</p>
            <form onSubmit={iniciarSesion} className="mt-8 space-y-5">
              <div>
                <label htmlFor="usuario" className="mb-2 block text-sm font-semibold text-[#49316d]">Usuario</label>
                <input id="usuario" type="text" value={usuario} onChange={(e) => setUsuario(e.target.value)} placeholder="Tu nombre de usuario" autoComplete="username" required className="w-full rounded-xl border border-[#e2d5f8] bg-[#faf7ff] px-4 py-3 text-[#49316d] outline-none focus:border-[#8056cc]" />
              </div>
              <div>
                <label htmlFor="contrasena" className="mb-2 block text-sm font-semibold text-[#49316d]">Contraseña</label>
                <input id="contrasena" type="password" value={contrasena} onChange={(e) => setContrasena(e.target.value)} placeholder="Tu contraseña" autoComplete={registrando ? "new-password" : "current-password"} required className="w-full rounded-xl border border-[#e2d5f8] bg-[#faf7ff] px-4 py-3 text-[#49316d] outline-none focus:border-[#8056cc]" />
              </div>
              {registrando && <div>
                <label htmlFor="confirmacion" className="mb-2 block text-sm font-semibold text-[#49316d]">Confirmar contraseña</label>
                <input id="confirmacion" type="password" value={confirmacion} onChange={(e) => setConfirmacion(e.target.value)} autoComplete="new-password" required className="w-full rounded-xl border border-[#e2d5f8] bg-[#faf7ff] px-4 py-3 text-[#49316d] outline-none focus:border-[#8056cc]" />
              </div>}
              {aviso && <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-700">{aviso}</p>}
              {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>}
              <button type="submit" disabled={cargando} className="w-full rounded-xl bg-[#8056cc] px-5 py-3 font-semibold text-white hover:bg-[#6e45b7] disabled:opacity-60">{cargando ? 'Procesando...' : registrando ? 'Registrarse' : 'Comenzar a aprender'}</button>
            </form>
            <button type="button" disabled={cargando} onClick={() => {
              setRegistrando(!registrando)
              setContrasena('')
              setConfirmacion('')
              setError('')
              setAviso('')
            }} className="mt-5 text-sm font-semibold text-[#7852bc] disabled:opacity-50">{registrando ? 'Ya tengo cuenta. Iniciar sesión' : '¿No tienes cuenta? Regístrate'}</button>
            <p className="mt-8 text-center text-xs text-[#9b8cae]">Plataforma educativa · Acceso para estudiantes</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen flex-col bg-[#f7f3ff] text-[#392658]">
      {chatRenombrar !== null && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#392658]/50 p-4">
          <form role="dialog" aria-modal="true" aria-labelledby="titulo-modal" onSubmit={guardarTitulo} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl" onKeyDown={(e) => { if (e.key === 'Escape' && !renombrando) setChatRenombrar(null) }}>
            <h2 id="titulo-modal" className="text-xl font-bold text-[#68469f]">Renombrar conversación</h2>
            <p className="mt-2 text-sm text-[#8976a4]">Elige un nuevo nombre para tu conversación.</p>
            <label htmlFor="nuevo-titulo" className="mt-5 block text-sm font-semibold">Nuevo título</label>
            <input id="nuevo-titulo" autoFocus value={tituloNuevo} disabled={renombrando} onChange={(e) => setTituloNuevo(e.target.value)} className="mt-2 w-full rounded-xl border border-[#e2d5f8] bg-[#faf7ff] px-4 py-3 outline-none focus:border-[#8056cc]" />
            <p className="mt-1 text-right text-xs text-[#8976a4]">{Array.from(tituloNuevo).length}/150</p>
            {errorTitulo && <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-600">{errorTitulo}</p>}
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" disabled={renombrando} onClick={() => setChatRenombrar(null)} className="rounded-xl bg-[#eee5ff] px-4 py-2 text-[#68469f]">Cancelar</button>
              <button type="submit" disabled={renombrando} className="rounded-xl bg-[#8056cc] px-4 py-2 font-semibold text-white disabled:opacity-50">{renombrando ? 'Guardando...' : 'Guardar cambios'}</button>
            </div>
          </form>
        </div>
      )}
      <header className="flex items-center justify-between border-b border-purple-100 bg-white px-7 py-4">
        <div><h1 className="text-2xl font-bold text-[#7852bc]">✦ Tutor de Programación</h1><p className="text-sm text-[#8976a4]">Tu espacio de aprendizaje con inteligencia artificial</p></div>
        <div className="flex items-center gap-4">
          <span className="hidden text-sm text-[#7852bc] sm:block">👤 {nombreEstudiante || 'Estudiante'}</span>
          <button onClick={cerrarSesion} disabled={ocupado} className="rounded-xl bg-[#eee5ff] px-4 py-2 text-sm font-medium text-[#7852bc] hover:bg-[#e4d5ff] disabled:opacity-50">Cerrar sesión</button>
        </div>
      </header>
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-5 p-5 lg:grid-cols-[290px_minmax(0,1fr)]">
        <aside className="overflow-y-auto rounded-3xl bg-white p-5 shadow-sm">
          <button onClick={nuevoChat} disabled={ocupado} className="mb-5 w-full rounded-xl bg-[#8056cc] px-4 py-3 font-semibold text-white hover:bg-[#6e45b7] disabled:opacity-50">＋ Nuevo chat</button>
          <h2 className="mb-3 text-lg font-bold">Mis conversaciones</h2>
          {cargandoHistorial && <p className="mb-2 text-xs text-[#8976a4]">Cargando historial...</p>}
          {errorHistorial && <p role="alert" className="mb-3 text-sm text-red-600">{errorHistorial}</p>}
          {!cargandoHistorial && !sessionsData?.length && !errorHistorial && <p className="text-sm text-[#8976a4]">Aún no tienes conversaciones.</p>}
          <div className="max-h-64 space-y-2 overflow-y-auto">
            {sessionsData?.map((chat) => (
              <div key={chat.session_id} className="flex items-center gap-1">
              <button onClick={() => abrirChat(chat.session_id)} disabled={ocupado} title={chat.session_name} aria-pressed={sessionId === chat.session_id} className={`block w-full truncate rounded-xl px-3 py-3 text-left text-sm disabled:opacity-50 ${sessionId === chat.session_id ? 'bg-[#e9ddff] font-semibold text-[#68469f]' : 'bg-[#faf7ff] hover:bg-[#eee5ff]'}`}>
                {chat.session_name || 'Nuevo chat'}
              </button>
              <button type="button" disabled={ocupado} onClick={() => renombrarChat(chat.session_id, chat.session_name)} title="Renombrar conversación" aria-label={`Renombrar ${chat.session_name || 'Nuevo chat'}`} className="shrink-0 rounded-lg px-2 py-2 text-[#7852bc] hover:bg-[#eee5ff] disabled:opacity-50">✎</button>
              <button type="button" disabled={ocupado} onClick={() => eliminarChat(chat.session_id, chat.session_name)} title="Eliminar conversación" aria-label={`Eliminar ${chat.session_name || 'Nuevo chat'}`} className="shrink-0 rounded-lg px-2 py-2 text-red-600 hover:bg-red-50 disabled:opacity-50">🗑</button>
              </div>
            ))}
          </div>
          <div className="my-5 border-t border-purple-100" />
          <h2 className="mb-2 text-lg font-bold">Explora y aprende</h2>
          <p className="mb-6 text-sm text-[#8976a4]">Consulta tus dudas y practica programación.</p>
          <div className="space-y-3">{temas.map((tema) => (
            <div key={tema.nombre} className="rounded-2xl border border-[#eee5ff] bg-[#faf7ff] p-4">
              <div className="mb-2 text-2xl">{tema.icono}</div><h3 className="font-semibold">{tema.nombre}</h3><p className="mt-1 text-xs text-[#8976a4]">{tema.descripcion}</p>
            </div>
          ))}</div>
          <div className="mt-6 rounded-2xl bg-[#e9ddff] p-4 text-sm text-[#68469f]">💡 Consejo: solicita ejemplos prácticos para aprender mejor.</div>
        </aside>
        <section className="flex min-h-0 flex-col overflow-hidden rounded-3xl border border-purple-100 bg-white shadow-sm">
          <div className="border-b border-purple-100 px-6 py-4"><h2 className="font-bold text-[#68469f]">Conversa con tu tutor</h2><p className="text-xs text-[#8976a4]">Pregunta, aprende y resuelve tus dudas.</p></div>
          <div className="relative min-h-0 flex-1" inert={eliminando || renombrando || chatRenombrar !== null || undefined}>
            {cambiandoChat ? <p className="p-6 text-sm text-[#8976a4]">Cargando conversación...</p> : <ChatArea key={versionChat} />}
          </div>
        </section>
      </div>
    </div>
  )
}

export default function Home() {
  return <Suspense fallback={<div>Cargando tutor...</div>}><TutorPage /></Suspense>
}
