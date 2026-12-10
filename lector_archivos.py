from pathlib import Path
from io import BytesIO, StringIO
import csv

from pypdf import PdfReader
from docx import Document


EXTENSIONES_PERMITIDAS = {
    ".pdf", ".docx", ".txt", ".py", ".csv"
}

TAMANO_MAXIMO = 5 * 1024 * 1024
MAX_CARACTERES = 12000


def leer_archivo(nombre: str, contenido: bytes) -> str:
    extension = Path(nombre).suffix.lower()

    if extension not in EXTENSIONES_PERMITIDAS:
        raise ValueError("Formato de archivo no permitido.")

    if not contenido:
        raise ValueError("El archivo esta vacio.")

    if len(contenido) > TAMANO_MAXIMO:
        raise ValueError("El archivo supera el limite de 5 MB.")

    try:
        if extension == ".pdf":
            lector = PdfReader(BytesIO(contenido))
            paginas = []

            for numero, pagina in enumerate(lector.pages, start=1):
                texto = pagina.extract_text() or ""
                if texto.strip():
                    paginas.append(
                        f"Pagina {numero}:\n{texto}"
                    )

            resultado = "\n\n".join(paginas)

        elif extension == ".docx":
            documento = Document(BytesIO(contenido))
            partes = []

            for parrafo in documento.paragraphs:
                if parrafo.text.strip():
                    partes.append(parrafo.text)

            for tabla in documento.tables:
                for fila in tabla.rows:
                    partes.append(
                        " | ".join(
                            celda.text for celda in fila.cells
                        )
                    )

            resultado = "\n".join(partes)

        elif extension == ".csv":
            texto = contenido.decode("utf-8-sig")
            lector = csv.reader(StringIO(texto))
            resultado = "\n".join(
                " | ".join(fila) for fila in lector
            )

        else:
            resultado = contenido.decode("utf-8-sig")

    except (UnicodeDecodeError, csv.Error) as error:
        raise ValueError(
            "No se pudo interpretar la codificacion del archivo."
        ) from error

    except Exception as error:
        raise ValueError(
            f"No se pudo leer el archivo: {error}"
        ) from error

    if not resultado.strip():
        raise ValueError(
            "No se encontro texto legible en el archivo."
        )

    if len(resultado) > MAX_CARACTERES:
        resultado = (
            resultado[:MAX_CARACTERES]
            + "\n\n[Contenido recortado por limite de lectura]"
        )

    return resultado