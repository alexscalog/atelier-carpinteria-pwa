# Atelier Carpintería — Estudio 3D de Muebles de Estilo (PWA)

Aplicación web progresiva (**PWA**) en una sola página para diseñar muebles de estilo en 3D, personalizarlos pieza por pieza o mediante instrucciones en texto, y exportar **vistas realistas para clientes** y **planos técnicos 3D acotados**.

## Características principales

- **Motor 3D paramétrico en el navegador (Three.js):**
  - 5 estilos de partida: *Cómoda Luis XV (6 patas)*, *Aparador Art Déco*, *Cómoda Provenzal*, *Bahiut Acanalado* y *Vitrina de Estilo*.
  - Edición manual por pieza (o haciendo clic directamente sobre el mueble en 3D):
    - **Patas:** 0 (zócalo), 4, 6 u 8 patas; estilos *cabriolé*, *torneada*, *cónica*, *recta* y *acanalada*; altura, grosor, **inclinación** hacia afuera, **orientación axial**, regatones metálicos y edición individual por pata.
    - **Módulos:** cajones, puertas batientes izquierda/derecha, puertas vidriadas, nichos abiertos, estantes internos (cantidad e inclinación) y apertura interactiva en vivo.
    - **Grabados y tallados procedurales:** *Liso*, *Floral clásico*, *Líneas rectas / acanalado*, *Geométrico Art Déco*, *Espiga*, *Moldura tablero* y *Medallón*; control de relieve, escala, orientación (0°/45°/90°), pátina en el surco y zonas aplicadas.
    - **Maderas y herrajes:** Nogal, Petiribí, Roble, Cedro, Paraíso, Fresno Negro, Laqueado Crema, Verde Salvia, tapa en contraste y 4 acabados de herrajes.
- **Asistente por prompts en español (100% offline):**
  - Escribí instrucciones como *"Cómoda de 150 cm, 6 patas cabriolé en nogal oscuro con tallado floral y tiradores de bronce"* y seguí ajustando a mano sin perder tus cambios.
- **Exportación enfocada en carpintería y clientes:**
  - **Vistas realistas HD (PNG):** vista única o **lámina de presentación con 4 vistas** (3/4, frente, detalle de tallado y vista abierta).
  - **Planos técnicos 3D (PNG / PDF A4 horizontal):** perspectiva isométrica 3D con líneas CAD (opción explotada), alzado frontal, perfil lateral y planta superior acotados en cm, tabla de especificaciones y rótulo del taller.
- **PWA sin backend ni Firestore (por ahora):**
  - Funciona offline con Service Worker y guarda proyectos localmente en el navegador con respaldo en JSON, dejando la capa `src/services/storageService.js` lista para conectar Firestore más adelante.

## Desarrollo local

```bash
npm install
npm run dev
```

## Compilar para producción

```bash
npm run build
npm run preview
```
