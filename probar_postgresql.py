import psycopg
from getpass import getpass

print("=== PRUEBA DE POSTGRESQL ===")

contrasena = getpass(
    "Contraseña del usuario tutor_python: "
)

try:
    with psycopg.connect(
        host="localhost",
        port=5432,
        dbname="tutor_python_db",
        user="tutor_python",
        password=contrasena,
        connect_timeout=5
    ) as conexion:

        with conexion.cursor() as cursor:
            cursor.execute("""
                SELECT
                    current_database(),
                    current_user,
                    current_setting('server_version');
            """)

            resultado = cursor.fetchone()

            print("\nCONEXION EXITOSA")
            print("Base de datos:", resultado[0])
            print("Usuario:", resultado[1])
            print("Version PostgreSQL:", resultado[2])

except Exception as error:
    print("\nERROR DE CONEXION")
    print(error)