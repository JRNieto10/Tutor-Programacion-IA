from pathlib import Path
from conexion_db import conectar_db
from memoria import preparar_memoria
from base_conocimientos import cargar_conocimientos

if __name__ == '__main__':
    with conectar_db() as conexion:
        conexion.execute(Path(__file__).with_name('instalar.sql').read_text(encoding='utf-8'))
    preparar_memoria()
    cargar_conocimientos()
