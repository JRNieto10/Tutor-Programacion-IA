import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import create_engine, text
from sqlalchemy.engine import URL
from agno.db.postgres import PostgresDb


# Cargar configuracion desde .env
CARPETA = Path(__file__).resolve().parent
load_dotenv(CARPETA / ".env")


def probar_conexion():
    print("=== PRUEBA AGNO + POSTGRESQL ===")

    password = os.getenv("PGPASSWORD")

    if not password:
        print("ERROR: Falta PGPASSWORD en .env")
        return

    # Crear URL segura para PostgreSQL
    url = URL.create(
        drivername="postgresql+psycopg",
        username=os.getenv("PGUSER", "tutor_python"),
        password=password,
        host=os.getenv("PGHOST", "localhost"),
        port=int(os.getenv("PGPORT", "5432")),
        database=os.getenv(
            "PGDATABASE",
            "tutor_python_db"
        )
    )

    try:
        # Configurar Agno con PostgreSQL
        db_agno = PostgresDb(
            db_url=url.render_as_string(
                hide_password=False
            )
        )

        # Verificar conexion con el mismo motor
        engine = create_engine(url)

        with engine.connect() as conexion:
            resultado = conexion.execute(
                text("""
                    SELECT
                        current_database(),
                        current_user
                """)
            ).fetchone()

            print("\nCONEXION EXITOSA")
            print("Base de datos:", resultado[0])
            print("Usuario:", resultado[1])
            print("PostgresDb de Agno configurado")

        engine.dispose()

    except Exception as error:
        print("\nERROR DE CONEXION:")
        print(error)


if __name__ == "__main__":
    probar_conexion()