import re
from pathlib import Path
from getpass import getpass

import psycopg


# Archivo original de conocimientos
ARCHIVO = Path(__file__).resolve().parent / "conocimientos" / "python_basico.txt"


def leer_temas():
    if not ARCHIVO.exists():
        raise FileNotFoundError(
            f"No se encontro el archivo: {ARCHIVO}"
        )

    texto = ARCHIVO.read_text(encoding="utf-8-sig")

    # Cada tema comienza con TEMA:
    bloques = re.split(
        r"(?im)^\s*TEMA\s*:\s*",
        texto
    )

    temas = []

    for bloque in bloques[1:]:
        lineas = bloque.strip().splitlines()

        if not lineas:
            continue

        nombre = lineas[0].strip()
        contenido = "\n".join(lineas[1:]).strip()

        if nombre and contenido:
            temas.append((nombre, contenido))

    return temas


def migrar():
    print("=== MIGRACION A POSTGRESQL ===")

    temas = leer_temas()

    print("Temas encontrados:", len(temas))

    if not temas:
        print("No se encontraron temas para migrar.")
        return

    contrasena = getpass(
        "Contraseña de tutor_python: "
    )

    with psycopg.connect(
        host="localhost",
        port=5432,
        dbname="tutor_python_db",
        user="tutor_python",
        password=contrasena,
        connect_timeout=5
    ) as conexion:

        with conexion.cursor() as cursor:
            for nombre, contenido in temas:
                cursor.execute(
                    """
                    INSERT INTO conocimientos
                        (tema, contenido)
                    VALUES (%s, %s)
                    ON CONFLICT (tema)
                    DO UPDATE SET
                        contenido = EXCLUDED.contenido;
                    """,
                    (nombre, contenido)
                )

            cursor.execute(
                "SELECT COUNT(*) FROM conocimientos;"
            )

            total = cursor.fetchone()[0]

        conexion.commit()

    print("\nMIGRACION COMPLETADA")
    print("Total de temas en PostgreSQL:", total)


if __name__ == "__main__":
    try:
        migrar()
    except Exception as error:
        print("\nERROR EN LA MIGRACION:")
        print(error)