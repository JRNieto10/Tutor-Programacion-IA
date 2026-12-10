import sqlite3
import psycopg
import os

from pathlib import Path
from dotenv import load_dotenv

CARPETA = Path(__file__).resolve().parent
load_dotenv(CARPETA / ".env")

RUTA_BD = CARPETA / "usuarios.db"

CONFIG_PG = {
    "host": os.getenv("PGHOST", "localhost"),
    "port": int(os.getenv("PGPORT", "5432")),
    "dbname": os.getenv("PGDATABASE", "tutor_python_db"),
    "user": os.getenv("PGUSER", "tutor_python"),
    "password": os.getenv("PGPASSWORD")
}


def migrar_usuarios():

    if not RUTA_BD.is_file():
        raise FileNotFoundError("No se encontro usuarios.db")

    with sqlite3.connect(
        RUTA_BD.as_uri() + "?mode=ro",
        uri=True
    ) as conexion_sqlite:

        usuarios = conexion_sqlite.execute("""
            SELECT id, usuario, salt, contrasena_hash
            FROM usuarios
        """).fetchall()

    with psycopg.connect(**CONFIG_PG) as conexion_pg:

        with conexion_pg.cursor() as cursor:

            for registro in usuarios:

                cursor.execute("""
                    INSERT INTO public.usuarios
                    (id, usuario, salt, contrasena_hash)
                    VALUES (%s, %s, %s, %s)
                    ON CONFLICT (usuario) DO NOTHING
                """, registro)

                if cursor.rowcount == 1:
                    print("Usuario migrado:", registro[1])
                else:
                    print("Usuario existente:", registro[1])

            cursor.execute("""
                SELECT setval(
                    pg_get_serial_sequence('public.usuarios', 'id'),
                    COALESCE(MAX(id), 1),
                    MAX(id) IS NOT NULL
                )
                FROM public.usuarios
            """)

    print("\nMigracion completada.")
    print("Usuarios encontrados en SQLite:", len(usuarios))


if __name__ == "__main__":
    migrar_usuarios()