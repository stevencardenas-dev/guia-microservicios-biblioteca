-- Cargar cada libro inicial solo si todavía no existe. Compatible con H2 y PostgreSQL.
INSERT INTO libro (titulo, autor, ejemplares_disponibles)
SELECT 'Cien anios de soledad', 'Gabriel Garcia Marquez', 3
WHERE NOT EXISTS (SELECT 1 FROM libro WHERE titulo = 'Cien anios de soledad' AND autor = 'Gabriel Garcia Marquez');
INSERT INTO libro (titulo, autor, ejemplares_disponibles)
SELECT 'Building Microservices', 'Sam Newman', 1
WHERE NOT EXISTS (SELECT 1 FROM libro WHERE titulo = 'Building Microservices' AND autor = 'Sam Newman');
INSERT INTO libro (titulo, autor, ejemplares_disponibles)
SELECT 'Clean Code', 'Robert C. Martin', 0
WHERE NOT EXISTS (SELECT 1 FROM libro WHERE titulo = 'Clean Code' AND autor = 'Robert C. Martin');
