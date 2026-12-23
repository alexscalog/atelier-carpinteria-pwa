# Atelier Demeter — Estudio 3D de Ebanistería Clásica (PWA)

Aplicación web progresiva (**PWA**) en una sola página para diseñar muebles de estilo en 3D, calcular madera por grosor y escuadría, conocer las herramientas manuales y eléctricas necesarias, presupuestar trabajos y exportar **vistas realistas** y **planos técnicos 3D**.

## Características principales

- **Identidad clásica griega (Atelier Demeter):** logo minimalista del busto de la diosa Deméter con espigas de trigo, tipografía clásica (`Cinzel` + `Cormorant Garamond`) y estética de taller de ebanistería.
- **Motor 3D paramétrico (Three.js):**
  - 5 estilos base (*Cómoda Luis XV*, *Aparador Art Déco*, *Cómoda Provenzal*, *Bahiut Acanalado*, *Vitrina Clásica*).
  - **Módulos asimétricos:** anchos independientes por columna y altos independientes por fila reflejados en 3D, planos técnicos y despiece.
  - Edición pieza por pieza (patas 0/4/6/8, estilos cabriolé/torneada/cónica/recta/acanalada, inclinación y orientación, puertas/cajones/vidrios, estantes internos e inclinación).
  - **Grabados y tallados procedurales:** *Liso*, *Floral clásico*, *Líneas rectas*, *Geométrico*, *Espiga*, *Moldura tablero* y *Medallón*.
- **Guía de Taller y Herramientas (Asistente para el carpintero):**
  - Listado dinámico de **herramientas eléctricas** (con fresas, discos y mechas exactas) y **herramientas manuales** (gubias de talla, bastren, transportador de ángulos y largo exacto de prensas sargento).
  - **Revisión técnica del diseño** (alertas de pandeo en estantes largos, palanca en puertas anchas, fijación anti-vuelco, espesores de tallado).
  - **Ensambles recomendados** y **plan de trabajo paso a paso** con checklist interactivo y exportación PNG/PDF.
- **Cálculo de madera y Presupuestador:**
  - Despiece automático agrupado por grosor y escuadría en **pies tablares (p²)**, **m²** y **placas estándar** con merma configurable.
  - Conteo automático de correderas, bisagras, tiradores, vidrio y lustre.
  - **Presupuesto Formal para Cliente (PNG/PDF)** sin costos internos y **Hoja de Despiece para Taller (PNG/PDF/CSV)**.

## Desarrollo local

```bash
npm install
npm run dev
```
