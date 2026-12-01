# Biblioteca UFPS | Proyecto de referencia

Dos aplicaciones Spring Boot con Java 21 y bases H2 independientes. **Libros** (8091) administra el catálogo. **Préstamos** (8092) consulta a Libros por HTTP, verifica disponibilidad y guarda un préstamo con el título, las fechas y el estado. Implementa la parte obligatoria del [simulacro](https://github.com/JorgeHernandez18/guia-springboot-microservicios/blob/main/simulacro-biblioteca-github.html).

## Arrancar en Windows

Ejecuta estos comandos desde la carpeta `Proyecto-Referencia-Biblioteca`, en dos ventanas distintas de PowerShell.

**Ventana 1**

```powershell
cd libros
.\mvnw.cmd spring-boot:run
```

**Ventana 2**

```powershell
cd prestamos
.\mvnw.cmd spring-boot:run
```

Espera a que ambos muestren `Started`. La primera vez, Maven Wrapper puede descargar Maven y dependencias. En CMD puedes usar `mvnw.cmd spring-boot:run`. En Linux o macOS, usa `./mvnw spring-boot:run`.

Si ya tienes los dos JAR compilados en `target/`, también puedes arrancarlos con Java 21 desde la raíz del proyecto, uno por terminal. Esto permite practicar sin red.

```powershell
java -jar .\libros\target\libros-0.0.1-SNAPSHOT.jar
java -jar .\prestamos\target\prestamos-0.0.1-SNAPSHOT.jar
```

## Probar en PowerShell

En una tercera ventana, consulta los tres libros iniciales, crea un préstamo y revisa lo guardado.

```powershell
Invoke-RestMethod http://localhost:8091/libros
Invoke-RestMethod -Method Post -Uri http://localhost:8092/prestamos -ContentType 'application/json' -Body '{"libroId":1,"codigoEstudiante":"1152001"}'
Invoke-RestMethod http://localhost:8092/prestamos
```

| Prueba | Resultado |
| --- | --- |
| `GET /libros` | 200 con tres libros al arrancar |
| `GET /libros/99` | 404 |
| `POST /libros` con `titulo` vacío | 400 |
| `POST /prestamos` con `libroId: 1` y código | 201, estado `ACTIVO` y devolución 15 días después |
| Mismo préstamo con `libroId: 99` | 400 |
| Mismo préstamo con `libroId: 3` | 409 |
| Préstamo con `libroId: 1` y sin código | 400 |
| Préstamo válido con Libros apagado y Préstamos en ejecución | 503 |

Para el último caso, pulsa Ctrl+C en la ventana 1 y repite el POST en la tercera. `GET /prestamos` sigue funcionando. Al arrancar Libros otra vez, puedes volver a prestar sin reiniciar Préstamos. Cada H2 se reinicia con su propio servicio. Libros vuelve a cargar `data.sql`. Prestar comprueba la disponibilidad que informa Libros. El descuento de ejemplares corresponde al reto opcional.

## Ejecutar con Docker Compose

Detén antes los dos procesos Java con Ctrl+C para liberar los puertos. Desde la raíz del proyecto, con el motor de Docker iniciado:

```powershell
docker compose config
docker compose up --build
# Desde otra terminal.
docker compose ps
docker compose logs libros prestamos
```

Espera a que ambos servicios hayan arrancado y repite las mismas peticiones a `localhost`. Para practicar el 503 ejecuta `docker compose stop libros`. Para recuperar el servicio usa `docker compose start libros`. Al terminar ejecuta `docker compose down`. Compose configura `LIBROS_URL=http://libros:8091` dentro de Préstamos.

### Variante con PostgreSQL

El [Compose del reto](compose.postgres.yaml) añade PostgreSQL a Libros y monta el volumen `libros-datos`. Préstamos conserva su H2. Si el Compose base está corriendo, detenlo con `docker compose down`. Guarda una copia de `compose.yaml` y reemplaza su contenido con el del reto, como en el taller.

```powershell
docker compose up --build
```

Cuando Libros termine de arrancar, crea un libro por HTTP y guarda su ID. La base PostgreSQL nueva empieza vacía. Reinicia Libros y consulta el mismo ID para comprobar que persiste. `down` conserva el volumen. `down -v` lo borra.

## Leer el código en orden

1. `libros/src/main/resources/application.properties` y `data.sql` fijan puerto, base propia y datos iniciales.
2. `Libro.java`, `LibrosRepository.java` y `LibrosController.java` muestran entidad, persistencia y CRUD.
3. `PrestamoRequest.java` define el JSON entrante. `LibroInfo.java` representa los datos recibidos de Libros.
4. `LibrosClient.java` obtiene el libro. `PrestamoController.java` valida, traduce errores y guarda.
5. Los dos `Dockerfile` empaquetan las aplicaciones. `compose.yaml` publica puertos y configura la comunicación interna. `compose.postgres.yaml` añade la base persistente para Libros.

La [guía de estudio](../GUIA-DE-ESTUDIO.md) explica las capas del simulacro, los códigos HTTP y los comandos de PowerShell.
