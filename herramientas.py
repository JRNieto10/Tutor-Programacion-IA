from langchain.tools import tool
from ddgs import DDGS
from conexion_db import conectar_db
from base_vectorial import buscar_fragmentos
from base_conocimientos import consultar_conocimientos
from scraping import extraer_pagina

def obtener_herramientas(usuario, archivo_id=None):
    @tool
    def buscar_documentos(pregunta: str) -> str:
        """Recupera pasajes semánticos de documentos propios con nombre y número de fragmento."""
        print('Herramienta RAG activada')
        try:
            with conectar_db() as conexion:
                filas = buscar_fragmentos(conexion, usuario, pregunta, archivo_id)
            return '\n\n'.join(f'Fuente: {nombre}\nFragmento: {numero}\nContenido: {texto}' for _, nombre, numero, texto, _ in filas) or 'No hay documentos disponibles.'
        except Exception as e:
            print(type(e).__name__)
            return 'No se pudo consultar RAG.'
    return [buscar_documentos, buscar_conocimientos, buscar_web, consultar_pagina]

@tool
def buscar_conocimientos(pregunta: str) -> str:
    """Consulta la base propia de fundamentos de Python y programación."""
    print('Base de conocimientos activada')
    try:
        return consultar_conocimientos(pregunta)
    except Exception:
        return 'No se pudo consultar la base de conocimientos.'

@tool
def buscar_web(consulta: str) -> str:
    """Busca información pública actualizada y devuelve títulos, enlaces y descripciones."""
    print('Busqueda web activada')
    for motor in ('auto','bing','duckduckgo'):
        try:
            filas = DDGS(timeout=20).text(consulta[:300], max_results=3, backend=motor)
            fuentes = [f"Título: {r.get('title','')}\nURL: {r.get('href','')}\n{r.get('body','')[:900]}" for r in filas if r.get('href','').startswith(('https://','http://'))]
            if fuentes:
                return '\n\n'.join(fuentes)
        except Exception:
            continue
    return 'No se pudo completar la búsqueda web.'

@tool
def consultar_pagina(url: str) -> str:
    """Extrae texto de páginas oficiales de Python y PyPI autorizadas mediante HTTPS."""
    print('Scraping activado')
    return extraer_pagina(url)
