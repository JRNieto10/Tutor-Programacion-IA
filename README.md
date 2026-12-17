# Tutor de Programación IA — Práctica 3
Tutor universitario de Python, con interfaz lila Next.js/React/TypeScript, LangChain y Gemini.

## Arquitectura
Navegador → Next.js (proxy HTTP/SSE) → FastAPI → agente LangChain (`create_agent`) → Gemini, DDGS, scraping autorizado y PostgreSQL/Supabase. PostgresSaver guarda el estado por `thread_id` (usuario + conversación). La base propia `conocimientos/python_basico.txt` se carga en PostgreSQL; los documentos adjuntos se indexan con pgvector.

## Instalación local (PowerShell)
Usar Python 3.13 y Node 22 o 24 con pnpm. Crear un proyecto Supabase **nuevo**, obtener los datos del Session Pooler (puerto 5432), y una clave de Google AI Studio. No reutilizar la base de PC1 ni la de Agno.

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m pip check
Copy-Item .env.example .env
```
Completar `.env` con PG_HOST, PG_PORT, PG_DATABASE, PG_USER, PG_PASSWORD, PG_SSLMODE, GOOGLE_API_KEY, GEMINI_MODELO y GEMINI_EMBEDDING_MODELO. No publicar valores reales. El modelo y las versiones fijadas corresponden a la configuración usada en PC1; verificar disponibilidad con la cuenta nueva.

```powershell
python instalar_base_datos.py
python backend.py
```
El instalador ejecuta `instalar.sql`, prepara PostgresSaver, restringe tablas y carga los conocimientos. Alternativamente ejecutar `instalar.sql` en SQL Editor de Supabase y después el instalador. Swagger: http://localhost:7777/docs.

En otra terminal:
```powershell
cd agent-ui
corepack enable
pnpm install --frozen-lockfile
pnpm typecheck
pnpm dev
```
Abrir http://localhost:3000. El proxy usa BACKEND_URL del servidor Next.js (por defecto http://127.0.0.1:7777).

## RAG
Fragmentos de 1000 caracteres y solapamiento de 200 para conservar contexto entre límites y limitar el texto recuperado. Embeddings Gemini de 768 dimensiones, lotes de 16, hasta 3 resultados por similitud coseno, filtrados por propietario tanto del documento como del fragmento. Se cita archivo y número de fragmento. Formatos PDF, DOCX, TXT, PY, CSV; máximo 5 MB y 12000 caracteres extraídos. Se conserva el texto extraído, no el archivo binario original.

## Seguridad
PBKDF2 con salt, tokens de 8 horas en memoria, comprobación de propiedad en backend, SQL parametrizado, RLS y revocación de acceso directo a tablas, proxy de rutas permitidas, scraping HTTPS de dominios oficiales Python/PyPI sin redirecciones. El prompt trata contenido recuperado como datos y prohíbe enviar datos privados a búsquedas web; no es una garantía absoluta contra inyección. Gemini recibe consultas y fragmentos: utilizar datos ficticios o no confidenciales.

## Pruebas pendientes en PC2
Registrar dos cuentas; probar listas, funciones y diccionarios; pedir búsqueda web sobre Python y resumen de https://www.python.org/; adjuntar `prueba_vectorial.txt` y consultar código FENIX-5294, presupuesto 3650 dólares y responsable Laura Mendoza, con fuente; abrir historial tras F5 y reiniciar backend; comprobar aislamiento y rechazo de rutas sin token. Probar renombrado y eliminación. `python -m unittest discover -s pruebas` ejecuta pruebas estáticas de lógica sin servicios externos.

## Render
Backend: Python, raíz del repositorio, build `pip install -r requirements.txt`, start `python backend.py`, PYTHON_VERSION=3.13.16 y variables de `.env` configuradas en Render. Frontend: Node, root `agent-ui`, build `corepack enable && pnpm install --frozen-lockfile && pnpm build`, start `pnpm start --hostname 0.0.0.0`, BACKEND_URL con URL pública del backend. Configurar Node 22/24. Añadir URLs reales tras despliegue.

## Límites
Cuotas de Gemini, arranque en frío de Render, latencia de herramientas externas y posibles alucinaciones. Los tokens se invalidan al reiniciar, pero los textos indexados y las conversaciones permanecen en Supabase. No se han medido costos ni latencia de PC2. La instalación y despliegue reales requieren credenciales y pruebas posteriores.
