def calcular_promedio(notas):
    total = 0

    for nota in notas:
        total += nota

    return total / len(notas)


calificaciones = [8, 9, 10]

print(calcular_promedio(calificaciones))