import requests
from pathlib import Path
from getpass import getpass


URL_BACKEND = "http://localhost:7777"


def main():
    print("=== PRUEBA DE SUBIDA DE ARCHIVOS ===")

    usuario = input("Usuario: ").strip()
    contrasena = getpass("Contrasena: ")

    respuesta_login = requests.post(
        f"{URL_BACKEND}/auth/login",
        json={
            "usuario": usuario,
            "contrasena": contrasena
        },
        timeout=15
    )

    if respuesta_login.status_code != 200:
        print("ERROR DE LOGIN:", respuesta_login.text)
        return

    token = respuesta_login.json()["token"]
    print("Inicio de sesion correcto.")

    ruta = Path(__file__).resolve().parent / "base_conocimientos.py"

    if not ruta.exists():
        print("ERROR: No se encontro el archivo.")
        return

    with ruta.open("rb") as archivo:
        respuesta = requests.post(
            f"{URL_BACKEND}/archivos/subir",
            headers={
                "Authorization": f"Bearer {token}"
            },
            files={
                "archivo": (
                    ruta.name,
                    archivo,
                    "text/x-python"
                )
            },
            timeout=30
        )

    print("Estado HTTP:", respuesta.status_code)
    print("Respuesta del servidor:")
    print(respuesta.text)


if __name__ == "__main__":
    main()