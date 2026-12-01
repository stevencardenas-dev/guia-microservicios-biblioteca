# Guía de estudio para el previo de microservicios con Spring Boot

Si vienes de Java, el cambio principal es que Spring recibe la petición HTTP, convierte el JSON en un objeto, lo valida y llama a tu método. Tu trabajo sigue siendo Java conocido. Lee los campos, decide con un `if`, construye objetos y llama a sus métodos. Practica hasta poder reconstruir este recorrido en un enunciado nuevo.

**Ruta de estudio.** Haz correr [Biblioteca](biblioteca/README.md), sigue el recorrido de un préstamo en el código y repite el simulacro desde cero, sin IA ni apuntes. Trata el día del examen como si no hubiera acceso a Git. Si permiten material de consulta, lleva una copia local de esta guía y del proyecto.

## Capas y flujo de una petición

Una **capa** agrupa trabajo del mismo tipo. El controlador recibe y responde por HTTP. El cliente HTTP llama a otro servicio. El repositorio consulta o guarda en la base propia. Las entidades y los DTO representan los datos que pasan por esas capas. En tu simulacro, la regla de prestar y el cálculo de las fechas están en `PrestamoController`.

### Flujos

#### Sigue un POST de Préstamos

PowerShell es el cliente externo. Envía `POST /prestamos` a Préstamos en el puerto 8092 con `{"libroId":1,"codigoEstudiante":"1152001"}`. Desde ahí, Préstamos toma el papel de cliente HTTP cuando consulta a Libros.

1. **Recibir la petición.** Spring combina `@RequestMapping("/prestamos")` y `@PostMapping` para elegir `crearPrestamo`. `@RequestBody` convierte el JSON al `record PrestamoRequest` y `@Valid` comprueba el ID y el código estudiantil. [Abrir PrestamoController.java](biblioteca/prestamos/src/main/java/co/edu/ufps/prestamos/PrestamoController.java)
2. **Consultar a Libros.** El controlador llama a `librosClient.obtenerLibro(request.libroId())`. `LibrosClient` es la clase que usa `RestClient` para hacer `GET /libros/1`. Toma la dirección base de `libros.url` con `@Value` y reemplaza `{id}` con el número recibido. [Abrir LibrosClient.java](biblioteca/prestamos/src/main/java/co/edu/ufps/prestamos/LibrosClient.java)
3. **Leer el catálogo.** En el puerto 8091, `LibrosController` recibe el GET. `@PathVariable("id")` toma el `1` de la ruta y `LibrosRepository.findById(id)` busca ese ID en la base de Libros. Si lo encuentra, Spring devuelve el `Libro` como JSON. [Abrir LibrosController.java](biblioteca/libros/src/main/java/co/edu/ufps/libros/LibrosController.java)
4. **Aplicar la regla.** En Préstamos, `.body(LibroInfo.class)` lee el JSON de respuesta como `LibroInfo`. El controlador mira `ejemplaresDisponibles()`. Si hay ejemplares, crea un `Prestamo` con el título recibido, el código, la fecha de hoy, la devolución a quince días y el estado `ACTIVO`. [Abrir LibroInfo.java](biblioteca/prestamos/src/main/java/co/edu/ufps/prestamos/LibroInfo.java)
5. **Guardar y responder.** `PrestamoRepository.save(prestamo)` guarda el objeto en la base de Préstamos. La base genera el ID del préstamo y `@ResponseStatus(HttpStatus.CREATED)` hace que el cliente externo reciba 201 con el préstamo guardado como JSON. [Abrir PrestamoRepository.java](biblioteca/prestamos/src/main/java/co/edu/ufps/prestamos/PrestamoRepository.java)

Si PowerShell llama directamente a `GET /libros/1`, el recorrido empieza en el paso 3 y la respuesta vuelve a PowerShell. Con `GET /prestamos`, Préstamos ejecuta `prestamoRepository.findAll()` y devuelve su lista local sin llamar a Libros.

#### El cliente HTTP de Préstamos

Préstamos escucha en 8092, usa la base `jdbc:h2:mem:prestamos` y configura `libros.url=http://localhost:8091` al ejecutar ambos servicios fuera de Docker.

Dentro del cliente anotado con `@Component`, recibe `@Value("${libros.url}") String url` en el constructor. Crea el cliente con `RestClient.create(url)`.

```java
public LibroInfo obtenerLibro(Long id) {
    return restClient.get()
            .uri("/libros/{id}", id)
            .retrieve()
            .body(LibroInfo.class);
}
```

### Tipos y capas

| Tipo de Java | Archivos del simulacro | Qué representan |
| --- | --- | --- |
| `class` de controlador | `PrestamoController`, `LibrosController` | Objetos con métodos que atienden rutas y coordinan el trabajo. Spring les entrega las dependencias en el constructor. |
| `class` de cliente HTTP | `LibrosClient` | Objeto que guarda un `RestClient` configurado y sabe pedir un libro a otra aplicación. |
| `class` de entidad | `Prestamo`, `Libro` | Objetos que JPA puede guardar como filas. Sus campos representan los datos de la fila y su ID. |
| `record` de entrada | `PrestamoRequest` | Datos que aporta el usuario. Java genera accesores como `request.libroId()` a partir de los nombres de sus componentes. |
| `record` remoto | `LibroInfo` | Datos del JSON que devuelve Libros y que Préstamos necesita leer. Por ejemplo, `libro.titulo()` lee el título. |
| `interface` de repositorio | `PrestamoRepository`, `LibrosRepository` | Contrato que extiende `JpaRepository<Entidad, Long>`. El primer tipo es la entidad y el segundo es el tipo de su ID. Spring Data proporciona la implementación de `findById`, `findAll` y `save`. |
| `class` de arranque | `PrestamosApplication`, `LibrosApplication` | Punto de entrada de cada aplicación. El método `main` inicia Spring Boot. |

#### Entidad, repositorio y DTO en código

```java
public interface LibrosRepository extends JpaRepository<Libro, Long> {
}
```

`Libro` identifica la entidad y `Long` el tipo de su ID. Spring Data crea la implementación. `findAll()` lista, `findById(id)` devuelve un `Optional`, `save(objeto)` guarda y `delete(objeto)` borra.

Una entidad como `Libro` usa campos, getters y setters. Si defines constructores con parámetros, conserva un constructor sin argumentos para JPA. Cada `record` público se declara en su propio archivo.

```java
public record PrestamoRequest(@NotNull Long libroId, @NotBlank String codigoEstudiante) {}
public record LibroInfo(Long id, String titulo, Integer ejemplaresDisponibles) {}
```

Compara el [DTO de entrada](biblioteca/prestamos/src/main/java/co/edu/ufps/prestamos/PrestamoRequest.java) con la [entidad que se guarda](biblioteca/prestamos/src/main/java/co/edu/ufps/prestamos/Prestamo.java).

#### Configuración del primer servicio

1. Genera un proyecto Maven, Java, Jar, grupo `co.edu.ufps`. El laboratorio pide Spring Web, Spring Data JPA, H2 Database y Validation. Usa una versión estable de Spring Boot y el Java instalado que corresponda al proyecto. La referencia está compilada para Java 21. La clase `@SpringBootApplication` marca el paquete desde el que Spring detecta las clases. Para el previo, deja todo en ese paquete.
2. Configura `src/main/resources/application.properties`. Para Libros, la configuración queda así.

```properties
spring.application.name=libros
server.port=8091
spring.datasource.url=jdbc:h2:mem:libros
spring.jpa.defer-datasource-initialization=true
server.error.include-message=always
```

H2 en memoria crea una base temporal por aplicación. Si usas `src/main/resources/data.sql`, la propiedad `defer-datasource-initialization` hace que los INSERT esperen a que JPA cree la tabla. `spring.jpa.show-sql=true` sirve para ver las consultas. SQL usa `ejemplares_disponibles`. JSON y Java usan `ejemplaresDisponibles`.

### Anotaciones

En Java, los marcadores que empiezan por `@` se llaman **anotaciones**. Fíjate en si marcan la clase, el método, el parámetro o el campo. Eso te dice qué parte del flujo configuran.

| Dónde va | Anotaciones del simulacro | Qué indican |
| --- | --- | --- |
| Sobre la clase de arranque | `@SpringBootApplication` | Activa la configuración automática y la búsqueda de componentes desde el paquete de esa clase. El método `main` inicia la aplicación. |
| Sobre una clase de controlador | `@RestController` y `@RequestMapping` | Indican que atiende peticiones HTTP y fijan el prefijo de sus rutas. |
| Sobre un método del controlador | `@GetMapping`, `@PostMapping`, `@PutMapping`, `@DeleteMapping` y `@ResponseStatus` | Los mappings seleccionan el verbo y la ruta. `@ResponseStatus` fija estados como 201 al crear o 204 al borrar. |
| Sobre un parámetro del controlador | `@PathVariable`, `@RequestBody` y `@Valid` | Toman el dato de la ruta o del JSON y comprueban las restricciones del objeto recibido. |
| Sobre la clase del cliente HTTP y un parámetro de su constructor | `@Component` y `@Value` | Spring gestiona la instancia de `LibrosClient` e inyecta el valor de `libros.url`. |
| Sobre una clase de entidad y su campo ID | `@Entity`, `@Id` y `@GeneratedValue(strategy = GenerationType.IDENTITY)` | JPA reconoce la entidad, identifica la clave y deja que la base genere su valor al insertar. |
| Sobre campos de `Libro` y componentes de `PrestamoRequest` | `@NotNull`, `@NotBlank` y, en existencias de `Libro`, `@Min(0)` | Exigen que haya valor, que el texto tenga contenido y que las existencias puedan ser cero pero nunca negativas. |
| En `LibroInfo` y en las interfaces de repositorio | Sin anotaciones en esos archivos | `LibroInfo` declara los campos para leer el JSON. Las interfaces indican la persistencia con `extends JpaRepository`. |

Importa desde `jakarta.persistence` para JPA, `jakarta.validation` y `jakarta.validation.constraints` para validación, `org.springframework.web.bind.annotation` para rutas, `org.springframework.data.jpa.repository.JpaRepository`, `org.springframework.http.HttpStatus` y `org.springframework.web.server.ResponseStatusException`.

### Mappings y CRUD

Combina la ruta de clase `@RequestMapping("/libros")` con el mapping de método. Por ejemplo, `@GetMapping("/{id}")` recibe `GET /libros/1` cuando `id` vale 1.

| Operación | Anotación de método | Qué escribir |
| --- | --- | --- |
| Listar | `@GetMapping` | `return libroRepository.findAll();` |
| Obtener | `@GetMapping("/{id}")` | Recibe `@PathVariable("id") Long id`. Usa `findById(id).orElseThrow(...)` para 404. |
| Crear | `@PostMapping` y `@ResponseStatus(HttpStatus.CREATED)` | Recibe `@Valid @RequestBody Libro libro`. Limpia el ID y guarda. |
| Actualizar | `@PutMapping("/{id}")` | Recibe ID y cuerpo válido. Busca el registro existente, copia los campos editables y guarda ese registro. |
| Eliminar | `@DeleteMapping("/{id}")` y `@ResponseStatus(HttpStatus.NO_CONTENT)` | Busca por ID, borra y usa retorno `void`. |

```java
@GetMapping("/{id}")
public Libro obtenerLibro(@PathVariable("id") Long id) {
    return libroRepository.findById(id).orElseThrow(() ->
            new ResponseStatusException(HttpStatus.NOT_FOUND, "Libro no encontrado"));
}
```

`@RequestBody` lee JSON. `@PathVariable` lee un tramo de la ruta. `@RequestParam` lee un parámetro como `?nombre=cafe`, usado en el reto de búsqueda de la guía. En un PUT del taller envía todos los campos obligatorios. PATCH expresa un cambio parcial o una acción específica como `/libros/{id}/prestar`. Cada método necesita su propio mapping.

### Validaciones

| Validación | Significado |
| --- | --- |
| `@NotBlank` sobre `String` | Rechaza nulo, vacío y solo espacios. |
| `@NotNull` sobre `Integer` o `Long` | El valor es obligatorio. |
| `@Min(0)` sobre `Integer` | Acepta cero. Úsalo para existencias con `@NotNull`. |
| `@Positive` | Exige más de cero. Úsalo para precio o cantidad con `@NotNull`. |
| `@Valid` en el cuerpo | Activa las validaciones en la entrada del controlador y devuelve 400 si fallan. |

En `PrestamoRequest`, `@NotNull` comprueba que venga el ID y `@NotBlank` comprueba que el código estudiantil tenga texto. Con `@Valid`, Spring aplica esas reglas antes de llamar a `crearPrestamo`. La disponibilidad del libro se verifica después de consultar a Libros.

### Errores HTTP

#### Qué significa HttpClientErrorException

En esta llamada, Préstamos es el cliente de Libros. Cuando `RestClient` recibe una respuesta **4xx** de Libros, puede lanzar `HttpClientErrorException`. El número describe lo que respondió el servidor a esa petición. Dentro de la familia 4xx, **400** significa petición inválida, **404** significa recurso ausente y **409** significa conflicto con el estado actual del recurso.

El simulacro hace `GET /libros/{id}` y captura específicamente `HttpClientErrorException.NotFound`, que corresponde a **404**. Si Libros devolviera otro 4xx, ese `catch` específico no lo capturaría. El código de este ejercicio solo traduce el caso de libro inexistente.

#### Quién emite cada respuesta

1. **404 de Libros, 400 de Préstamos.** Para `GET /libros/99`, Libros no encuentra el registro y devuelve 404. Si ese mismo GET ocurre dentro de `POST /prestamos`, Préstamos captura `NotFound` y lanza `ResponseStatusException(HttpStatus.BAD_REQUEST, ...)`. El solicitante recibe 400 por usar un ID inválido para crear un préstamo.
2. **400 de validación.** Si falta el código estudiantil, `@Valid` ya rechaza el cuerpo de `POST /prestamos`. La llamada a Libros todavía no ocurrió.
3. **409 por disponibilidad.** Libros sí encuentra el libro y devuelve 200. Préstamos lee cero ejemplares y lanza `ResponseStatusException(HttpStatus.CONFLICT, ...)` por su propia regla.
4. **503 por conexión.** Si Libros está apagado, la conexión falla y el cliente recibe `ResourceAccessException`. Préstamos captura ese fallo y responde 503. En ese caso no recibió un 4xx de Libros.

Compara los dos `catch` y el `if` de existencias en [PrestamoController.java](biblioteca/prestamos/src/main/java/co/edu/ufps/prestamos/PrestamoController.java).

#### Casos de prueba

| Qué pasa | Quién lo detecta | Qué recibe el cliente externo |
| --- | --- | --- |
| Falta el código estudiantil o el ID del libro | Spring valida `PrestamoRequest` antes de ejecutar `crearPrestamo`. | 400. La petición termina antes de consultar a Libros. |
| El libro no existe | Libros responde 404 y el cliente HTTP lo recibe como `HttpClientErrorException.NotFound`. | 400. Préstamos traduce el 404 porque el ID enviado para crear el préstamo es inválido. |
| Libros no está disponible | `RestClient` produce `ResourceAccessException` cuando falla la conexión. | 503. La petición termina antes de guardar. |
| El libro tiene cero ejemplares | Préstamos revisa `libro.ejemplaresDisponibles()`. | 409. La disponibilidad actual impide prestar. |
| Se cumplen las condiciones | `PrestamoRepository.save(prestamo)` guarda el objeto. | 201 con el préstamo y su ID. |

#### Códigos para repasar

| HTTP | Memoriza el motivo |
| --- | --- |
| 200 | Lectura o actualización completa. |
| 201 | Registro creado. |
| 204 | Borrado con éxito y sin cuerpo. |
| 400 | El cuerpo es inválido o hace referencia a un libro o producto inexistente. |
| 404 | La ruta por ID de Libros o Catálogo no encontró su propio registro. |
| 409 | El registro existe y las existencias no alcanzan. |
| 503 | El servicio necesario no responde y la operación solicitada depende de él. |

## Ejecutar y probar en Windows

Desde la carpeta que tiene el `pom.xml`, usa `.\mvnw.cmd spring-boot:run` en PowerShell o `mvnw.cmd spring-boot:run` en CMD. Abre una ventana por servicio y una tercera para peticiones. Empieza por el servicio dueño del inventario. Confirma `java -version` y espera el mensaje `Started`. La primera descarga de dependencias requiere red o una caché preparada. Un JAR previamente compilado se ejecuta sin Maven con `java -jar ruta-al.jar`.

```powershell
Invoke-RestMethod -Uri http://localhost:8091/libros
Invoke-RestMethod -Method Post -Uri http://localhost:8091/libros -ContentType 'application/json' -Body '{"titulo":"Redes","autor":"Ana","ejemplaresDisponibles":2}'
# Si tu POST devolvió otro ID, úsalo en lugar de 4.
Invoke-RestMethod -Method Put -Uri http://localhost:8091/libros/4 -ContentType 'application/json' -Body '{"titulo":"Redes II","autor":"Ana","ejemplaresDisponibles":1}'
Invoke-RestMethod -Method Delete -Uri http://localhost:8091/libros/4
Invoke-RestMethod -Method Post -Uri http://localhost:8092/prestamos -ContentType 'application/json' -Body '{"libroId":1,"codigoEstudiante":"1152001"}'
```

Usa un verbo por petición. El DELETE de esta API lleva el ID en la URL y se envía sin `-Body`. `Invoke-RestMethod` muestra el cuerpo. Para comprobar el código HTTP, el simulacro usa `curl -i`. En PowerShell puedes llamar a `curl.exe`.

```powershell
curl.exe -i http://localhost:8091/libros/99
```

También puedes usar `curl.exe -i http://localhost:8091/libros` para GET. Para practicar con la app recién iniciada, pide la lista de tres libros, busca el 99, intenta crear un libro sin título y crea un préstamo válido. Después pide un préstamo con 99, con 3, sin código y con Libros apagado. Espera **200, 404, 400, 201, 400, 409, 400, 503**. Agrega el CRUD de un libro válido y comprueba **201 al crear, 200 al actualizar y 204 al borrar**.

## Dockerfile y Compose

### Empaquetar un servicio

El `Dockerfile` describe cómo construir una imagen. El contenedor es una instancia de esa imagen. El `Dockerfile` y `.dockerignore` van al lado del `pom.xml` de cada servicio.

```dockerfile
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -B dependency:go-offline
COPY src ./src
RUN mvn -B -DskipTests package

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8091
ENTRYPOINT ["java", "-jar", "app.jar"]
```

La primera etapa usa Maven y un JDK para construir el JAR. La segunda copia el JAR y lo ejecuta con el JRE. `dependency:go-offline` precarga dependencias y es opcional. En Préstamos, cambia `EXPOSE` a 8092. `EXPOSE` documenta el puerto interno. La publicación se hace con `-p` o `ports`.

```text
target/
.vscode/
```

Esas dos entradas de `.dockerignore` excluyen el build local y la configuración del editor del contexto que recibe Docker.

```powershell
docker --version
docker compose version
docker run hello-world

# Desde la carpeta libros, al lado del Dockerfile.
docker build -t libros .
docker run --rm -p 8091:8091 libros
# Ctrl+C para detenerlo. Para probar en segundo plano, arráncalo así.
docker run --rm -d -p 8091:8091 libros
docker ps
# Usa el ID que te muestra docker ps.
docker stop ID_DEL_CONTENEDOR
```

`-t libros` pone un nombre a la imagen y el punto usa la carpeta actual como contexto. `-d` deja el contenedor en segundo plano. `--rm` elimina ese contenedor cuando se detiene.

### Simulacro de Biblioteca con H2

El Compose base está en la carpeta raíz del simulacro, al lado de las carpetas `libros` y `prestamos`. Usa espacios para la sangría del YAML. [Ver Compose base](biblioteca/compose.yaml)

```yaml
services:
  libros:
    build: ./libros
    ports:
      - "8091:8091"
  prestamos:
    build: ./prestamos
    ports:
      - "8092:8092"
    environment:
      LIBROS_URL: http://libros:8091
    depends_on:
      - libros
```

`"8091:8091"` se lee como equipo y contenedor. Desde PowerShell usas `localhost:8091`. Préstamos usa el nombre `libros` dentro de la red de Compose. `LIBROS_URL` sobrescribe `libros.url`. El `depends_on` simple ordena el arranque. Espera a que los servicios Java estén listos antes de probar.

```powershell
# Desde la carpeta raíz del simulacro, con los puertos libres.
docker compose config
docker compose up --build
# Desde otra terminal en la misma carpeta.
docker compose ps
docker compose logs prestamos
docker compose logs -f libros
docker compose stop libros
docker compose start libros
docker compose restart libros
docker compose down
```

`docker compose ps` muestra los servicios y puertos del proyecto. Ctrl+C sale de `logs -f` sin detener los contenedores. Con `stop libros`, un POST a Préstamos que necesite consultar un libro devuelve 503. Después de `start libros`, espera a que arranque y repite el POST. Al reiniciar Libros con H2, los libros agregados se pierden y se vuelven a insertar los tres de `data.sql`.

### Reto de persistencia con PostgreSQL y volumen

El reto de Catálogo se aplica a **Libros** en el simulacro. `compose.postgres.yaml` contiene el Compose completo del reto. Agrega el contenedor `libros-db` y apunta Libros a PostgreSQL mediante `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME` y `SPRING_DATASOURCE_PASSWORD`. El `pom.xml` de Libros incluye el driver JDBC `org.postgresql:postgresql`. [Ver Compose con PostgreSQL](biblioteca/compose.postgres.yaml)

| Elemento | Para qué sirve |
| --- | --- |
| `jdbc:postgresql://libros-db:5432/libros` | Libros encuentra la base por el nombre del servicio, el puerto interno y el nombre de la base. |
| `libros-datos:/var/lib/postgresql/data` | Monta el volumen nombrado en la carpeta donde PostgreSQL escribe sus datos. Docker guarda el volumen fuera del ciclo de vida del contenedor. |
| `depends_on` y `restart: on-failure` | Compose arranca el contenedor de PostgreSQL primero. Si Libros sale con error porque la base aún no acepta conexiones, Docker vuelve a intentar iniciar Libros. |
| `SPRING_JPA_HIBERNATE_DDL_AUTO=update` | Hibernate crea o adapta el esquema al arrancar y conserva sus filas. |
| `data.sql` | Spring lo ejecuta por defecto con H2. Con PostgreSQL y un volumen nuevo, crea los libros de prueba por HTTP y usa los IDs que devuelve el POST. |

Si el Compose base está corriendo, ejecuta `docker compose down`. Guarda una copia de `compose.yaml` y reemplaza su contenido con el de `compose.postgres.yaml`, como en el taller. Préstamos conserva su propia H2, igual que Pedidos en el reto original.

```powershell
docker compose config
docker compose up --build
```

Cuando veas `Started`, prueba desde otra terminal. Sustituye el `1` por el ID que devuelva tu POST.

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:8091/libros -ContentType 'application/json' -Body '{"titulo":"Prueba de volumen","autor":"Ana","ejemplaresDisponibles":2}'
docker compose restart libros
# Espera el arranque de Libros y consulta el mismo ID.
Invoke-RestMethod -Uri http://localhost:8091/libros/1
docker compose down
```

Vuelve a ejecutar `docker compose up --build` y consulta el mismo ID desde otra terminal. El libro debe seguir disponible.

`down` elimina los contenedores y conserva el volumen nombrado. `down -v` también elimina el volumen y, con él, los libros guardados. Úsalo si quieres reiniciar la práctica con una base vacía.

```powershell
docker compose down -v
```

## Defender el código

- **¿Por qué dos DTO?** La petición tiene ID y código. La respuesta del otro servicio contiene datos del libro. Los DTO definen un contrato HTTP y permiten a Préstamos evolucionar con su propio modelo.
- **¿Por qué copiar el título?** El préstamo preserva el título visto al crearlo, y se puede listar aunque Libros esté apagado o haya cambiado el título.
- **¿Por qué 404 se vuelve 400?** Libros no encontró el recurso solicitado. Para Préstamos, el ID de la petición es una referencia inválida a la hora de crear el préstamo.
- **¿Qué pasa si el otro proceso cae o va lento?** El POST que depende de él puede devolver 503 ante un fallo de conexión. El GET local sigue disponible. Como la llamada es síncrona, una respuesta lenta de Libros retrasa la respuesta de Préstamos.
- **¿Quién cambia el inventario?** El servicio dueño, Libros o Catálogo. Si ambos servicios solo leen existencias antes de registrar, dos peticiones pueden aceptar la última unidad. Si Libros decrementa y luego Préstamos falla al guardar, una compensación debe devolver el ejemplar. Si se guarda primero y luego falla el descuento, queda un préstamo sin reserva que se debe compensar o conciliar.
- **¿Por qué cambió la URL en Docker sin tocar Java?** El código lee `libros.url`. Compose sobreescribe esa propiedad con `LIBROS_URL` y el nombre de servicio.
- **¿Por qué dos etapas de Docker y qué asegura `depends_on`?** La imagen final arrastra el JRE y el JAR, con menor tamaño al excluir herramientas de compilación. El orden de arranque por sí solo no asegura que la API ya acepte peticiones.

## Simular el examen sin IA ni Git

| Tiempo del simulacro | Qué dejar funcionando |
| --- | --- |
| 25 min | Primer servicio. Archivos de configuración, CRUD, validación y datos. Prueba GET, POST y 404. |
| 30 min | Segundo servicio. Configuración, entidad, DTO, cliente, POST y GET. Prueba 201, 400, 409 y 503. |
| 15 min | Dockerfile por servicio, `.dockerignore`, Compose y pruebas o evidencias disponibles. Practica la defensa. |

La rúbrica del simulacro asigna 1,5 a cada servicio, 1,0 a Docker y 1,0 a la defensa. Si la sala carece de Docker, el simulacro indica que dejes escritos los archivos. Si el examen permite `git clone`, úsalo como alternativa de consulta. Un clon trae los archivos versionados. Maven, su caché y los JAR ignorados en `target/` se preparan aparte. Practica al menos una vez con una carpeta vacía, como si solo tuvieras Java y un editor.

**Repaso de memoria.** `properties → Entity → JpaRepository → RestController → GET/POST/PUT/DELETE → 200/201/204/400/404`. Para la segunda aplicación, `DTO de entrada → @Value + RestClient → DTO remoto → 400/409/503 o guardar 201`. Para Compose, `build + ports + environment + depends_on`.

Si no arranca, lee la primera causa del error. Revisa Java y JAVA_HOME, el puerto ocupado, el paquete bajo la clase principal y el orden de `data.sql`. Si el CRUD funciona pero la llamada remota falla, prueba primero el GET del dueño del dato y verifica la URL que recibe el cliente.
