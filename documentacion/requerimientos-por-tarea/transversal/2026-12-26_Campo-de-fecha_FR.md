# Campo de fecha
## Requerimientos funcionales de la tarea · 26 de diciembre de 2026

Afecta a Worker, Admin de sede y Super Admin. Solo están los requerimientos nuevos o que cambian. Los documentos completos son los de Worker (v2.17), Admin de sede (v9.11) y Super Admin (v7.10), en `documentacion/`.

---

**FR-FMT-9 · Campo de fecha.** Donde se pide una fecha, se escribe y se lee siempre `DD/MM/AAAA`, con ceros, sin depender del idioma del equipo ni del navegador. Un campo que lo dejara en manos del navegador enseñaría el 5 de diciembre como `12/05/2026` en un equipo en inglés.

- Al teclear solo números, el campo pone las barras. Lleva un botón de calendario, «Abrir el calendario».
- Una fecha incompleta o que no existe se dice al salir del campo, **«Escribe la fecha así: 05/12/2026.»**, y no cambia el filtro ni se envía. Vacío vale donde la fecha es opcional.
- **Rangos:** los listados con «Desde» y «Hasta» ofrecen los atajos «Hoy», «Últimos 7 días» y «Este mes»; el que coincide con las fechas puestas sale marcado. Los reportes conservan los suyos. En Worker son opciones del filtro Fecha.
- **«Hoy» es el día de hoy en Cuba**, no las últimas 24 horas. «Últimos 7 días» es hoy y los seis anteriores; «Este mes», del día 1 a hoy.
- El servidor recibe `AAAA-MM-DD` y la valida.

**FR-OPL-2 · Worker, Operaciones** *(cambia el filtro Fecha)*. «Hoy», «Últimos 7 días», «Últimos 30 días», «Este mes» o un intervalo. El libro de Caja ofrece los mismos, menos el intervalo.

**FR-AD-STATE-12 · Admin de sede.** Los atajos están en Jornadas, Operaciones y Aprobaciones. Reportes conserva los suyos.

**FR-SA-STATE-5 · Super Admin.** Los atajos están en Jornadas, Operaciones y Auditoría.

---

**Dónde está el campo**

| Aplicación | Pantallas |
| --- | --- |
| Worker | Operaciones (intervalo) y fecha de nacimiento al registrar un cliente |
| Admin de sede | Jornadas, Operaciones, Aprobaciones, Reportes y Promociones |
| Super Admin | Jornadas, Operaciones, Auditoría, Reportes y Promociones |

**Dónde verlo:** en el demo, Admin → Operaciones. Para comprobar que no depende del equipo, abrirlo con el navegador en inglés.
