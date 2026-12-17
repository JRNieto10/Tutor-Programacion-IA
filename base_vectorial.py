import os
from conexion_db import conectar_db
from langchain_google_genai import GoogleGenerativeAIEmbeddings
import numpy as np

from pgvector.psycopg import register_vector


TAMANO_FRAGMENTO = 1000
SUPERPOSICION = 200
MODELO = os.getenv("GEMINI_EMBEDDING_MODELO", "models/gemini-embedding-001")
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
    modelo = GoogleGenerativeAIEmbeddings(model=MODELO, google_api_key=os.environ['GOOGLE_API_KEY'])
    if prefijo == 'search_document: ':
        datos = modelo.embed_documents(textos, task_type='RETRIEVAL_DOCUMENT', output_dimensionality=DIMENSIONES)
    elif prefijo == 'search_query: ':
        datos = [modelo.embed_query(t, task_type='RETRIEVAL_QUERY', output_dimensionality=DIMENSIONES) for t in textos]
    else:
        raise ValueError('Tipo de embedding invalido')
    vectores = np.asarray(datos, dtype=np.float32)
    if vectores.shape != (len(textos), DIMENSIONES) or not np.isfinite(vectores).all():
        raise ValueError('Embeddings invalidos')
    return vectores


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