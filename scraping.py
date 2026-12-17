
import requests
from urllib.parse import urlsplit
from bs4 import BeautifulSoup

def extraer_pagina(url: str) -> str:
    """Extrae el titulo, encabezados y parrafos de una pagina web publica."""

    try:
        partes = urlsplit(url)
        if partes.scheme != 'https' or partes.hostname not in {'python.org','www.python.org','docs.python.org','pypi.org','www.pypi.org'} or partes.username or partes.password or partes.port not in (None,443):
            return 'URL no autorizada. Usa sitios oficiales de Python o PyPI mediante HTTPS.'
    except ValueError:
        return 'URL invalida.' 

    try:
        respuesta = requests.get(
            url,
            timeout=15,
            allow_redirects=False,
            headers={"User-Agent": "Mozilla/5.0"}
        )

        if respuesta.status_code != 200:
            return "No se pudo consultar la pagina sin redireccion."
        respuesta.raise_for_status()

        if "text/html" not in respuesta.headers.get("Content-Type", ""):
            return "Error: la pagina no contiene HTML."

        soup = BeautifulSoup(respuesta.text, "html.parser")

        for elemento in soup(["script", "style", "nav", "footer"]):
            elemento.decompose()

        titulo = soup.title.get_text(strip=True) if soup.title else "Sin titulo"

        contenido = []

        for elemento in soup.find_all(["h1", "h2", "h3", "p"]):
            texto = elemento.get_text(" ", strip=True)

            if texto and texto not in contenido:
                contenido.append(texto)

        resultado = "\n".join(contenido)

        return f"URL: {url}\nTitulo: {titulo}\nContenido:\n{resultado[:6000]}"

    except requests.RequestException as error:
        return f"No se pudo consultar la pagina: {error}"


if __name__ == "__main__":
    print(extraer_pagina("https://www.python.org/about/"))
