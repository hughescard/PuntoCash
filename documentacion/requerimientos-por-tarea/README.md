# Requerimientos funcionales por tarea

Cada tarea de Plane (feature nuevo o corrección de QA) enlaza un subdocumento
de esta carpeta. El subdocumento contiene **solo** los requerimientos
funcionales que esa tarea añade o modifica.

La documentación completa de cada módulo (Functional Requirements y PRD
generales) sigue en `documentacion/<módulo>/` y se actualiza a la vez: todo lo
que entra en un subdocumento se incorpora también al documento general.

## Carpetas

- `worker/` — aplicación del Worker
- `admin/` — Admin de sede y Super Admin
- `kiosko/` — kiosco de autoservicio y pantalla
- `transversal/` — cambios que afectan a más de un módulo

## Nombre de los archivos

`AAAA-MM-DD_Tema-en-pocas-palabras_FR.md` (y su `.pdf` con el mismo nombre).

Ejemplo: `worker/2026-12-27_Vuelto-en-CUP_FR.md`

La fecha va primero para que la carpeta quede en orden cronológico.
