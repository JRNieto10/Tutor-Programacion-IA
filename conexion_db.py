import os
from pathlib import Path
import psycopg
from dotenv import load_dotenv
load_dotenv(Path(__file__).resolve().parent / '.env')

def conectar_db(autocommit=False):
    return psycopg.connect(host=os.environ['PG_HOST'], port=os.getenv('PG_PORT','5432'), dbname=os.getenv('PG_DATABASE','postgres'), user=os.environ['PG_USER'], password=os.environ['PG_PASSWORD'], sslmode=os.getenv('PG_SSLMODE','require'), options='-c search_path=public,extensions', connect_timeout=10, autocommit=autocommit)
