import ast
import unittest
from pathlib import Path
RAIZ = Path(__file__).resolve().parents[1]

def funciones(archivo, nombres):
    arbol = ast.parse((RAIZ / archivo).read_text(encoding='utf-8'))
    nodos = [n for n in arbol.body if isinstance(n, ast.FunctionDef) and n.name in nombres]
    contexto = {'TAMANO_FRAGMENTO': 1000, 'SUPERPOSICION': 200}
    exec(compile(ast.Module(body=nodos, type_ignores=[]), archivo, 'exec'), contexto)
    return contexto

class Pruebas(unittest.TestCase):
    def test_chunking(self):
        dividir = funciones('base_vectorial.py', ['dividir_texto'])['dividir_texto']
        texto = 'A'*800 + 'B'*200 + 'C'*1500
        fragmentos = dividir(texto)
        self.assertEqual([len(f) for f in fragmentos], [1000,1000,900])
        self.assertEqual(fragmentos[0][-200:], fragmentos[1][:200])
        self.assertEqual(dividir(''), [])
    def test_historial(self):
        texto = funciones('backend.py', ['texto_visible'])['texto_visible']
        self.assertEqual(texto('Hola'), 'Hola')
        self.assertEqual(texto([{'type':'text','text':'Ho'},{'type':'reasoning','text':'privado'},{'type':'text','text':'la'}]), 'Hola')
        self.assertEqual(texto([]), '')

if __name__ == '__main__':
    unittest.main()
