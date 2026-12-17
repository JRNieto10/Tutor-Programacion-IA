import { NextRequest } from 'next/server'
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
async function proxy(request: NextRequest, context: { params: Promise<{ ruta: string[] }> }) {
  const { ruta } = await context.params
  const path = ruta.join('/')
  if (!/^(auth\/(register|login|logout|me)|chats(\/[0-9a-fA-F-]{36})?|archivos\/(subir|contenido\/[0-9a-fA-F-]{36})|agents\/tutor-programacion\/runs)$/.test(path)) return new Response('No disponible', { status: 404 })
  const base = (process.env.BACKEND_URL || 'http://127.0.0.1:7777').replace(/\/+$/, '')
  const headers = new Headers()
  for (const name of ['authorization', 'content-type']) {
    const value = request.headers.get(name)
    if (value) headers.set(name, value)
  }
  try {
    const response = await fetch(`${base}/${path}`, { method: request.method, headers, body: ['GET','HEAD'].includes(request.method) ? undefined : await request.arrayBuffer(), cache: 'no-store', redirect: 'error' })
    return new Response(response.body, { status: response.status, headers: { 'Content-Type': response.headers.get('content-type') || 'application/json', 'Cache-Control': 'no-store, no-transform' } })
  } catch {
    return Response.json({ detail: 'No se pudo conectar con el backend.' }, { status: 502 })
  }
}
export { proxy as GET, proxy as POST, proxy as PATCH, proxy as DELETE }
