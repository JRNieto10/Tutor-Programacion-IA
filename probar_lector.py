from pathlib import Path
from lector_archivos import leer_archivo


def main():
    ruta = Path(__file__).resolve().parent / "base_conocimientos.py"

    print("=== PRUEBA DE LECTURA DE ARCHIVOS ===")

    if not ruta.exists():
        print("ERROR: No se encontro el archivo.")
        return

    contenido = ruta.read_bytes()

    try:
        texto = leer_archivo(ruta.name, contenido)

        print("Archivo:", ruta.name)
        print("Lectura exitosa")
        print("Caracteres recuperados:", len(texto))
        print("\n=== CONTENIDO EXTRAIDO ===")
        print(texto[:1000])

    except ValueError as error:
        print("ERROR:", error)


if __name__ == "__main__":
    main()