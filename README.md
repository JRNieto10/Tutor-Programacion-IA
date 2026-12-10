Tutor de Programación IA
Práctica #2 — Universidad Laica Eloy Alfaro de Manabí (ULEAM).
Asistente educativo especializado en programación estructurada con Python, desarrollado con Agno y AgentOS, una interfaz personalizada y almacenamiento persistente en PostgreSQL con PgVector.
Funcionalidades
Registro e inicio de sesión de estudiantes.
Contraseñas protegidas mediante PBKDF2 y sesiones autenticadas mediante tokens.
Creación, consulta, renombrado y eliminación de conversaciones.
Historial persistente y separación de información por usuario.
Carga de documentos PDF, DOCX, TXT, PY y CSV (máximo 5 MB).
Recuperación semántica de fragmentos mediante PgVector.
Base de conocimientos de Python, búsqueda web y web scraping.
Tecnologías
Python, FastAPI, Agno, AgentOS, Ollama, Next.js, TypeScript, PostgreSQL 18 y PgVector 0.8.1. Se utilizan los modelos `qwen2.5:1.5b` y `nomic-embed-text`.
Instalación en Windows
1. Obtener el proyecto
```powershell
git clone https://github.com/JRNieto10/Tutor-Programacion-IA.git
cd Tutor-Programacion-IA
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m pip check
```
2. Preparar Ollama
Instalar Ollama y mantener su servicio activo.
```powershell
ollama pull qwen2.5:1.5b
ollama pull nomic-embed-text
ollama list
```
3. Preparar PostgreSQL
Instalar PostgreSQL 18 y una versión compatible de PgVector. Referencia: https://github.com/pgvector/pgvector
En el entorno utilizado se instaló PgVector 0.8.1 mediante una biblioteca compilada en otro equipo con PostgreSQL 18.4 de 64 bits. Los binarios no forman parte de este repositorio.
Crear el usuario `tutor_python` con una contraseña propia y la base `tutor_python_db` desde pgAdmin. Configurar los permisos de acceso y creación en el esquema `public`, así como los permisos necesarios para las tablas de Agno.
Conectarse a `tutor_python_db` como administrador y ejecutar:
```sql
CREATE EXTENSION IF NOT EXISTS vector;
GRANT USAGE, CREATE ON SCHEMA public TO tutor_python;
```
Copiar la plantilla de configuración:
```powershell
Copy-Item .env.example .env
```
Editar `.env` con los datos locales:
```ini
PGHOST=localhost
PGPORT=5432
PGDATABASE=tutor_python_db
PGUSER=tutor_python
PGPASSWORD=TU_CONTRASENA
```
La instalación requiere preparar las tablas de usuarios, conocimientos, archivos, conversaciones y sesiones/ejecuciones de Agno. El esquema utilizado incluye `public.usuarios`, `public.conocimientos`, `public.sesiones_autenticacion`, `public.archivos_estudiantes`, `public.chats_estudiantes`, `public.fragmentos_documentos`, `ai.agno_sessions` y `ai.agno_runs`. La preparación completa de una base vacía todavía requiere configuración manual; no se incluye un instalador automático validado.
Una vez creada `public.archivos_estudiantes` con su clave primaria UUID, crear la tabla vectorial:
```sql
CREATE TABLE IF NOT EXISTS public.fragmentos_documentos (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    archivo_id UUID NOT NULL REFERENCES public.archivos_estudiantes(id) ON DELETE CASCADE,
    usuario VARCHAR(150) NOT NULL,
    numero_fragmento INTEGER NOT NULL,
    contenido TEXT NOT NULL,
    embedding VECTOR(768) NOT NULL,
    UNIQUE (archivo_id, numero_fragmento)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.fragmentos_documentos TO tutor_python;
GRANT USAGE, SELECT ON SEQUENCE public.fragmentos_documentos_id_seq TO tutor_python;
```
Ejecución
Terminal 1, desde la raíz del proyecto con el entorno virtual activo:
```powershell
python backend.py
```
Backend: http://localhost:7777
Documentación REST: http://localhost:7777/docs
Terminal 2, desde la raíz del proyecto:
```powershell
cd agent-ui
npm install
npm run dev
```
Interfaz: http://localhost:3000 (o el puerto indicado por Next.js).
API REST
Método	Ruta	Función
POST	`/auth/register`	Registrar usuario
POST	`/auth/login`	Iniciar sesión
GET	`/auth/me`	Consultar identidad autenticada
POST	`/auth/logout`	Cerrar sesión
GET	`/chats`	Listar conversaciones propias
GET	`/chats/{sesion}`	Consultar mensajes
PATCH	`/chats/{sesion}`	Renombrar conversación
DELETE	`/chats/{sesion}`	Eliminar conversación
POST	`/archivos/subir`	Cargar e indexar documento
GET	`/archivos/contenido/{identificador}`	Consultar contenido propio
POST	`/agents/tutor-programacion/runs`	Ejecutar agente
Las rutas privadas requieren un token Bearer válido.
Configuración vectorial
Parámetro	Valor
Modelo	nomic-embed-text
Dimensiones	768
Tamaño de fragmento	1000 caracteres
Superposición configurada	200 caracteres
Recuperación	Hasta 3 fragmentos
Métrica	Distancia del coseno
Al cargar un documento se extrae su texto, se divide en fragmentos y se generan embeddings. Los fragmentos se almacenan en PostgreSQL y se recuperan según su similitud con la pregunta y el propietario autenticado.
Pruebas realizadas
Registro, inicio de sesión, historial, renombrado y eliminación de conversaciones.
Carga de `prueba_vectorial.txt`: un fragmento de 744 caracteres y 768 dimensiones.
Recuperación del código FENIX-5294 y presupuesto de 3650 dólares después de reiniciar el backend, sin volver a adjuntar el documento.
Carga de `prueba_chunking.txt`: seis fragmentos, todos de 768 dimensiones; cinco pares consecutivos con superposición comprobada.
Aislamiento de documentos entre usuarios desde la interfaz y mediante la función de recuperación.
Búsqueda web, scraping y consulta de conocimientos tradicionales.
Seguridad REST: HTTP 401 sin token o con token inválido; HTTP 404 al consultar, renombrar o eliminar conversaciones ajenas.
Limitaciones y pendientes
La instalación completa desde una base vacía no fue validada en la PC 2. Los documentos cargados antes de incorporar PgVector no se indexan automáticamente. El modelo puede producir respuestas imprecisas, por lo que se recomienda contrastarlas con los documentos y fuentes originales.
Créditos
Proyecto académico basado en Agno (https://www.agno.com/) y su interfaz Agent UI de código abierto, personalizada para el Tutor de Programación Python. Se conservan los avisos de licencia de los componentes originales.
Repositorio: https://github.com/JRNieto10/Tutor-Programacion-IA