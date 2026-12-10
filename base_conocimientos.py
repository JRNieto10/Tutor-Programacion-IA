import os
import re
import unicodedata

from pathlib import Path
from getpass import getpass

import psycopg
from dotenv import load_dotenv


# ==========================================
# CONFIGURACION DEL PROYECTO
# ==========================================

CARPETA = Path(__file__).resolve().parent

ARCHIVO = CARPETA / "conocimientos" / "python_basico.txt"

load_dotenv(CARPETA / ".env")


# ==========================================
# CONEXION A POSTGRESQL
# ==========================================

def conectar_postgresql():
    configuracion = {
        "host": os.getenv("PGHOST", "localhost"),
        "port": int(os.getenv("PGPORT", "5432")),
        "dbname": os.getenv(
            "PGDATABASE",
            "tutor_python_db"
        ),
        "user": os.getenv(
            "PGUSER",
            "tutor_python"
        ),
        "password": os.getenv("PGPASSWORD"),
        "connect_timeout": 5
    }

    if not configuracion["password"]:
        raise ValueError(
            "Falta PGPASSWORD en el archivo .env"
        )

    return psycopg.connect(**configuracion)


# ==========================================
# NORMALIZAR TEXTO
# ==========================================

def normalizar(texto):
    texto = texto.lower()

    texto = "".join(
        caracter
        for caracter in unicodedata.normalize(
            "NFD", texto
        )
        if unicodedata.category(caracter) != "Mn"
    )

    return texto


def obtener_palabras(texto):
    texto = normalizar(texto)

    palabras = re.findall(
        r"[a-z0-9_]+",
        texto
    )

    ignorar = {
        "que", "como", "para", "cual",
        "cuales", "sobre", "donde",
        "cuando", "porque", "explica",
        "explicame", "ejemplo", "ejemplos",
        "quiero", "saber", "hacer",
        "python", "codigo", "programacion",
        "una", "uno", "unos", "unas",
        "los", "las", "del", "con",
        "por", "son", "sus", "esta",
        "este", "tiene", "puedo"
    }

    return {
        palabra
        for palabra in palabras
        if len(palabra) >= 3
        and palabra not in ignorar
    }


# ==========================================
# LEER SECCIONES DEL DOCUMENTO
# ==========================================

def obtener_secciones(texto):
    if re.search(
        r"(?im)^\s*TEMA\s*:",
        texto
    ):
        bloques = re.split(
            r"(?im)^\s*TEMA\s*:",
            texto
        )

        secciones = []

        for bloque in bloques[1:]:
            lineas = bloque.strip().splitlines()

            if not lineas:
                continue

            tema = lineas[0].strip()

            contenido = "\n".join(
                lineas[1:]
            ).strip()

            if tema and contenido:
                secciones.append(
                    (tema, contenido)
                )

        return secciones

    bloques = re.split(
        r"\n\s*\n",
        texto
    )

    secciones = []

    for numero, bloque in enumerate(
        bloques, start=1
    ):
        contenido = bloque.strip()

        if contenido:
            secciones.append(
                (
                    f"Seccion {numero}",
                    contenido
                )
            )

    return secciones


# ==========================================
# VERIFICAR TABLA DE POSTGRESQL
# ==========================================

def crear_base():
    with conectar_postgresql() as conexion:
        with conexion.cursor() as cursor:
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS conocimientos (
                    id INTEGER GENERATED ALWAYS
                        AS IDENTITY PRIMARY KEY,
                    tema VARCHAR(200) NOT NULL UNIQUE,
                    contenido TEXT NOT NULL,
                    fecha_creacion TIMESTAMPTZ
                        DEFAULT CURRENT_TIMESTAMP
                );
            """)


# ==========================================
# CARGAR CONOCIMIENTOS A POSTGRESQL
# ==========================================

def cargar_conocimientos():
    if not ARCHIVO.exists():
        print(
            "ERROR: No se encontro el archivo:",
            ARCHIVO
        )
        return

    texto = ARCHIVO.read_text(
        encoding="utf-8-sig"
    )

    secciones = obtener_secciones(texto)

    if not secciones:
        print(
            "No se encontraron secciones validas."
        )
        return

    crear_base()

    with conectar_postgresql() as conexion:
        with conexion.cursor() as cursor:

            # Actualizar o insertar los temas.
            # No eliminamos los datos existentes.

            for tema, contenido in secciones:
                cursor.execute(
                    """
                    INSERT INTO conocimientos
                        (tema, contenido)
                    VALUES (%s, %s)
                    ON CONFLICT (tema)
                    DO UPDATE SET
                        contenido = EXCLUDED.contenido;
                    """,
                    (tema, contenido)
                )

    print(
        "Base de conocimientos PostgreSQL "
        "actualizada correctamente."
    )

    print(
        "Temas procesados:",
        len(secciones)
    )


# ==========================================
# CONSULTAR CONOCIMIENTOS
# ==========================================

def consultar_conocimientos(pregunta: str):
    palabras_pregunta = obtener_palabras(
        pregunta
    )

    if not palabras_pregunta:
        return (
            "No se encontro informacion relacionada "
            "en la base de conocimientos."
        )

    with conectar_postgresql() as conexion:
        with conexion.cursor() as cursor:
            cursor.execute(
                """
                SELECT tema, contenido
                FROM conocimientos
                """
            )

            registros = cursor.fetchall()

    resultados = []

    for tema, contenido in registros:
        palabras_tema = obtener_palabras(
            tema
        )

        palabras_contenido = obtener_palabras(
            contenido
        )

        coincidencias_tema = len(
            palabras_pregunta & palabras_tema
        )

        coincidencias_contenido = len(
            palabras_pregunta & palabras_contenido
        )

        puntuacion = (
            coincidencias_tema * 5
            + coincidencias_contenido
        )

        if puntuacion > 0:
            resultados.append(
                (
                    puntuacion,
                    tema,
                    contenido
                )
            )

    resultados.sort(
        key=lambda resultado: resultado[0],
        reverse=True
    )

    if not resultados:
        return (
            "No se encontro informacion relacionada "
            "en la base de conocimientos."
        )

    respuesta = []

    for _, tema, contenido in resultados[:3]:
        respuesta.append(
            f"TEMA: {tema}\n{contenido}"
        )

    return "\n\n".join(respuesta)


# ==========================================
# PRUEBAS
# ==========================================

if __name__ == "__main__":
    print("=== PRUEBA DE POSTGRESQL ===")

    try:
        with conectar_postgresql() as conexion:
            with conexion.cursor() as cursor:
                cursor.execute(
                    "SELECT COUNT(*) FROM conocimientos;"
                )

                total = cursor.fetchone()[0]

        print("CONEXION EXITOSA")
        print("Base de datos: tutor_python_db")
        print("Temas encontrados:", total)

        preguntas = [
            "Que son las listas en Python",
            "Como funciona un bucle for",
            "Para que sirven las funciones",
            "Que es un diccionario"
        ]

        for pregunta in preguntas:
            print("\n" + "=" * 45)
            print("PREGUNTA:", pregunta)
            print("=" * 45)

            print(
                consultar_conocimientos(pregunta)
            )

    except Exception as error:
        print("\nERROR EN POSTGRESQL:")
        print(error)