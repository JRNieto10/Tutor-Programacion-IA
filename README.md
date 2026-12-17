# Tutor de Programación IA — Práctica 3

Agente de inteligencia artificial especializado en la enseñanza universitaria de programación en Python, desarrollado con LangChain, Google Gemini, FastAPI, PostgreSQL y una interfaz web propia basada en Next.js, React y TypeScript.

## 1. Objetivo

Implementar un agente inteligente capaz de resolver consultas de programación, recuperar información de una base de conocimientos propia, consultar fuentes externas y analizar documentos mediante RAG, manteniendo conversaciones persistentes e independientes para cada usuario.

## 2. Enlaces del proyecto

- Aplicación web: https://tutor-ia-web.onrender.com/?agent=tutor-programacion
- Backend y documentación API: https://tutor-ia-backend-ywk0.onrender.com/docs
- Repositorio: https://github.com/JRNieto10/Tutor-Programacion-IA
- Rama de desarrollo: practica-3

## 3. Tecnologías utilizadas

| Tecnología | Función |
|---|---|
| Python 3.13 | Lenguaje del backend |
| LangChain | Creación y gestión del agente |
| Google Gemini | Modelo de lenguaje y embeddings |
| FastAPI | API REST |
| PostgreSQL | Almacenamiento persistente |
| Supabase | Base de datos en la nube |
| pgvector | Almacenamiento y búsqueda vectorial |
| PostgresSaver | Persistencia de conversaciones |
| DDGS | Búsqueda web |
| BeautifulSoup | Extracción de contenido web |
| Next.js | Aplicación web |
| React y TypeScript | Interfaz de usuario |
| Zustand | Gestión del estado |
| Render | Despliegue en la nube |

## 4. Arquitectura

El sistema utiliza una arquitectura cliente-servidor:

**Navegador → Next.js (proxy HTTP/SSE) → FastAPI → Agente LangChain (`create_agent`)**

El agente se comunica con los siguientes componentes:

- Google Gemini para generar respuestas.
- DDGS para realizar búsquedas en Internet.
- Scraping para consultar documentación autorizada.
- PostgreSQL y pgvector para recuperar conocimientos y documentos.
- PostgresSaver para conservar el estado de las conversaciones.

La base de conocimientos propia se encuentra inicialmente en `conocimientos/python_basico.txt` y se carga en PostgreSQL mediante el instalador.

## 5. Especialidad del agente

El agente está especializado en la enseñanza de Python y cuenta con un prompt de sistema que establece su función, comportamiento y límites.

Puede explicar conceptos como variables, listas, tuplas, diccionarios, funciones, estructuras de control y otros fundamentos de programación.

El agente decide cuándo utilizar sus herramientas externas según la consulta del usuario.

## 6. Instalación local

Requisitos:

- Python 3.13.
- Node.js 22 o 24.
- pnpm.
- Proyecto Supabase.
- Clave de Google AI Studio.

Desde PowerShell, clonar el repositorio:

```powershell
git clone -b practica-3 https://github.com/JRNieto10/Tutor-Programacion-IA.git
cd Tutor-Programacion-IA
```

Crear el entorno virtual e instalar las dependencias:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m pip check
Copy-Item .env.example .env
```

## 7. Variables de entorno

Completar el archivo `.env` con las siguientes variables:

| Variable | Descripción |
|---|---|
| PG_HOST | Host del Session Pooler de Supabase |
| PG_PORT | Puerto de PostgreSQL |
| PG_DATABASE | Nombre de la base de datos |
| PG_USER | Usuario de PostgreSQL |
| PG_PASSWORD | Contraseña de PostgreSQL |
| PG_SSLMODE | Configuración de conexión segura |
| GOOGLE_API_KEY | Clave de Google AI Studio |
| GEMINI_MODELO | Modelo de lenguaje Gemini |
| GEMINI_EMBEDDING_MODELO | Modelo de embeddings |
| BACKEND_URL | Dirección del backend utilizada por Next.js |

Las credenciales reales no deben publicarse en GitHub.

## 8. Inicialización de la base de datos

Ejecutar:

```powershell
python instalar_base_datos.py
```

El instalador realiza las siguientes operaciones:

- Ejecuta las instrucciones de `instalar.sql`.
- Prepara las tablas de PostgreSQL.
- Configura la memoria persistente con PostgresSaver.
- Aplica restricciones de acceso.
- Carga los 22 temas de la base de conocimientos propia.

## 9. Ejecución del backend

```powershell
python backend.py
```

Documentación local de la API:

http://localhost:7777/docs

El backend utiliza el puerto 7777 de forma predeterminada y permite recibir el puerto mediante la variable de entorno `PORT` durante el despliegue.

## 10. Ejecución del frontend

Abrir una segunda terminal:

```powershell
cd agent-ui
corepack enable
pnpm install --frozen-lockfile
pnpm typecheck
pnpm dev
```

Abrir:

http://localhost:3000

El frontend utiliza un proxy hacia FastAPI mediante la variable `BACKEND_URL`. Su dirección local predeterminada es `http://127.0.0.1:7777`.

## 11. Recuperación aumentada por generación (RAG)

El sistema permite recuperar información de documentos almacenados mediante búsquedas vectoriales.

| Parámetro | Configuración |
|---|---|
| Tamaño del fragmento | 1000 caracteres |
| Solapamiento | 200 caracteres |
| Dimensiones del embedding | 768 |
| Tamaño de lote | 16 |
| Resultados recuperados | Hasta 3 |
| Método de similitud | Coseno |
| Base vectorial | PostgreSQL con pgvector |
| Tamaño máximo del archivo | 5 MB |
| Límite de texto extraído | 12000 caracteres |

Se seleccionaron fragmentos de 1000 caracteres para mantener suficiente información contextual sin enviar documentos completos al modelo.

El solapamiento de 200 caracteres permite conservar parte del contexto entre fragmentos consecutivos y reducir la pérdida de información durante la división del texto.

Los embeddings representan semánticamente los fragmentos y permiten recuperar aquellos relacionados con la consulta.

El agente proporciona citas indicando el nombre del archivo y el número del fragmento consultado.

Formatos admitidos: PDF, DOCX, TXT, PY y CSV.

Se almacena el texto extraído del documento, no el archivo binario original.

## 12. Herramientas externas

El agente dispone de herramientas para:

- Consultar la base de conocimientos propia.
- Recuperar fragmentos de documentos mediante RAG.
- Buscar información actualizada en Internet.
- Extraer contenido de sitios autorizados de Python y PyPI.

LangChain permite que el agente determine cuándo utilizar estas herramientas según las necesidades de cada consulta.

## 13. Sesiones y memoria persistente

El sistema utiliza PostgresSaver para almacenar el estado de las conversaciones en PostgreSQL.

Cada conversación posee un `thread_id` asociado al usuario y a su identificador de sesión.

El usuario puede:

- Crear conversaciones.
- Consultar su historial.
- Continuar conversaciones anteriores.
- Renombrar conversaciones.
- Eliminar conversaciones.

Los datos permanecen almacenados después de recargar la página o reiniciar el backend.

## 14. Autenticación y seguridad

El sistema dispone de registro e inicio de sesión propios.

Las medidas de seguridad implementadas incluyen:

- Contraseñas protegidas mediante PBKDF2 y salt.
- Tokens de autenticación con duración de ocho horas.
- Validación de propiedad de conversaciones y documentos.
- Consultas SQL parametrizadas.
- Políticas RLS (Row Level Security).
- Revocación del acceso directo a tablas.
- Restricción de rutas mediante el proxy.
- Scraping HTTPS limitado a dominios autorizados.
- Protección de credenciales mediante variables de entorno.

El contenido recuperado se trata como información y no como instrucciones para el agente.

El prompt restringe el envío de información privada a herramientas de búsqueda externa, aunque esta medida no garantiza una protección absoluta contra ataques de inyección de instrucciones.

Google Gemini recibe las consultas y los fragmentos necesarios para generar respuestas. Se recomienda utilizar información ficticia o no confidencial.

## 15. Pruebas realizadas

Se realizaron comprobaciones funcionales en el entorno local y en producción.

| Prueba | Resultado |
|---|---|
| Registro de usuarios | Aprobado |
| Inicio de sesión | Aprobado |
| Consultas de programación | Aprobado |
| Consulta de conocimientos propios | Aprobado |
| Búsqueda web | Aprobado |
| Scraping | Aprobado |
| Carga de documentos | Aprobado |
| Recuperación RAG | Aprobado |
| Citas de fuentes | Aprobado |
| Persistencia del historial | Aprobado |
| Continuación de conversaciones | Aprobado |
| Aislamiento entre usuarios | Aprobado |
| Compilación del frontend | Aprobado |
| Despliegue del backend | Aprobado |
| Despliegue del frontend | Aprobado |

Para comprobar el funcionamiento de RAG se utilizó un documento ficticio denominado `prueba_rag_tutor.txt`, que contiene información del Proyecto Código Violeta.

El agente recuperó información relacionada con el código CV-2026-729, la responsable Valentina Torres y el presupuesto de 2850 dólares.

Para verificar la memoria persistente se utilizaron conversaciones relacionadas con un usuario ficticio llamado Mateo y el Proyecto Eclipse.

También se comprobó que un segundo usuario no pudiera acceder a las conversaciones ni a los documentos privados del primero.

### Pruebas automatizadas

```powershell
python -m unittest discover -s pruebas
```

Este comando permite ejecutar las pruebas de lógica disponibles sin depender de servicios externos.

## 16. Despliegue en Render

### Backend

- Servicio: tutor-ia-backend.
- Lenguaje: Python.
- Rama: practica-3.
- Directorio raíz: raíz del repositorio.
- Versión de Python: 3.13.16.

Build Command:

```bash
pip install -r requirements.txt
```

Start Command:

```bash
python backend.py
```

El backend escucha en `0.0.0.0` y utiliza el puerto asignado por Render mediante la variable `PORT`.

Las credenciales de PostgreSQL y Google Gemini se configuran como variables de entorno privadas.

### Frontend

- Servicio: tutor-ia-web.
- Lenguaje: Node.js.
- Rama: practica-3.
- Directorio raíz: agent-ui.

Build Command:

```bash
pnpm install --frozen-lockfile && pnpm build
```

Start Command:

```bash
pnpm start --hostname 0.0.0.0 --port $PORT
```

Variable de entorno:

```text
BACKEND_URL=https://tutor-ia-backend-ywk0.onrender.com
```

La aplicación web se encuentra disponible públicamente en:

https://tutor-ia-web.onrender.com/?agent=tutor-programacion

## 17. Limitaciones

- Posibles alucinaciones del modelo de lenguaje.
- Cuotas y límites de Google Gemini.
- Latencia de las herramientas externas.
- Tiempo de arranque en frío de Render.
- Dependencia de servicios externos.
- Posibles costos asociados al consumo de modelos de inteligencia artificial.
- Invalidación de tokens al reiniciar el backend.
- Protección no absoluta frente a la inyección de instrucciones.

No se realizaron mediciones cuantitativas de costos ni latencia.

Los documentos indexados y las conversaciones permanecen almacenados en Supabase, incluso cuando los tokens de autenticación se invalidan.

## 18. Conclusión

El Tutor de Programación IA integra un agente especializado mediante LangChain, recuperación aumentada por generación, herramientas externas, autenticación y memoria persistente.

El proyecto permite aplicar conocimientos sobre modelos de lenguaje, bases vectoriales, privacidad, seguridad y despliegue de aplicaciones en la nube.

Las pruebas funcionales realizadas permitieron comprobar el funcionamiento de los principales componentes del sistema tanto localmente como en producción.