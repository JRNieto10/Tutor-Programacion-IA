import requests
import numpy as np

from pgvector.psycopg import register_vector


TAMANO_FRAGMENTO = 1000
SUPERPOSICION = 200
MODELO = "nomic-embed-text"
DIMENSIONES = 768


def dividir_texto(texto):
    fragmentos = []
    inicio = 0

    while inicio < len(texto):
        fin = inicio + TAMANO_FRAGMENTO

        fragmento = texto[inicio:fin].strip()

        if fragmento:
            fragmentos.append(fragmento)

        if fin >= len(texto):
            break

        inicio = fin - SUPERPOSICION

    return fragmentos


def generar_embeddings(textos, prefijo):
    respuesta = requests.post(
        "http://127.0.0.1:11434/api/embed",
        json={
            "model": MODELO,
            "input": [prefijo + texto for texto in textos],
            "truncate": False
        },
        timeout=120
    )

    respuesta.raise_for_status()

    embeddings = np.asarray(
        respuesta.json()["embeddings"],
        dtype=np.float32
    )

    if embeddings.shape != (len(textos), DIMENSIONES):
        raise ValueError("Dimensiones de embeddings incorrectas.")

    if not np.isfinite(embeddings).all():
        raise ValueError("Los embeddings contienen valores incorrectos.")

    return embeddings


def guardar_fragmentos(conexion, archivo_id, usuario, texto):
    fragmentos = dividir_texto(texto)

    if not fragmentos:
        raise ValueError("El documento no contiene texto.")

    register_vector(conexion)

    with conexion.cursor() as cursor:

        for inicio in range(0, len(fragmentos), 16):

            lote = fragmentos[inicio:inicio + 16]

            embeddings = generar_embeddings(
                lote,
                "search_document: "
            )

            for i in range(len(lote)):

                cursor.execute(
                    """
                    INSERT INTO public.fragmentos_documentos
                    (
                        archivo_id,
                        usuario,
                        numero_fragmento,
                        contenido,
                        embedding
                    )
                    VALUES (%s, %s, %s, %s, %s)
                    """,
                    (
                        archivo_id,
                        usuario,
                        inicio + i + 1,
                        lote[i],
                        embeddings[i]
                    )
                )

    return len(fragmentos)


def buscar_fragmentos(conexion, usuario, pregunta, archivo_id=None):

    register_vector(conexion)

    with conexion.cursor() as cursor:

        consulta = """
            SELECT
                f.archivo_id,
                a.nombre_original,
                f.numero_fragmento,
                f.contenido,
                1 - (f.embedding <=> %s) AS similitud

            FROM public.fragmentos_documentos f

            INNER JOIN public.archivos_estudiantes a
                ON f.archivo_id = a.id

            WHERE f.usuario = %s
                AND a.usuario = %s
        """

        embedding = generar_embeddings(
            [pregunta],
            "search_query: "
        )[0]

        parametros = [embedding, usuario, usuario]

        if archivo_id is not None:
            consulta += " AND f.archivo_id = %s"
            parametros.append(archivo_id)

        consulta += """
            ORDER BY similitud DESC
            LIMIT 3
        """

        cursor.execute(consulta, parametros)

        return cursor.fetchall()