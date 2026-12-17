from psycopg.rows import dict_row
from langgraph.checkpoint.postgres import PostgresSaver
from conexion_db import conectar_db

def preparar_memoria():
    with conectar_db(autocommit=True) as conexion:
        conexion.row_factory = dict_row
        PostgresSaver(conexion).setup()
        for tabla in ('checkpoints','checkpoint_blobs','checkpoint_writes','checkpoint_migrations'):
            conexion.execute(f'ALTER TABLE public.{tabla} ENABLE ROW LEVEL SECURITY')
            conexion.execute(f'REVOKE ALL ON public.{tabla} FROM anon, authenticated, PUBLIC')
    print('Memoria persistente preparada')

if __name__ == '__main__':
    preparar_memoria()
