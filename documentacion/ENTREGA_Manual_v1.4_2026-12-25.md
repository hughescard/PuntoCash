# Entrega · Manual de marca v1.4 en las aplicaciones
## Nota de entrega · 25 de diciembre de 2026

Las aplicaciones pasan a la última versión del manual de marca: colores de estado, campos, botones, avisos y tablas. Con ella llegan el bloqueo de pantalla por inactividad, el reinicio del kiosco y un solo formato de fecha.

El manual es `PuntoCash_Manual_de_Marca_y_UI_v1.4.pdf`. Sustituye a la v1.3.

---

## 1. Documentos

| Documento | Versión |
| --- | --- |
| `worker/PuntoCash_Worker_Functional_Requirements.md` | 2.14 → **2.15** |
| `admin/PuntoCash_Admin_Sede_Functional_Requirements_v1.md` | 9.8 → **9.9** |
| `admin/PuntoCash_Super_Admin_Functional_Requirements_v1.md` | 7.7 → **7.8** |
| `kiosko/PuntoCash_Kiosk_Autoservicio_Functional_Requirements_v1.md` | 2.6 → **2.7** |
| `kiosko/PuntoCash_Kiosk_Pantalla_Functional_Requirements_v1.md` | 2.2 → **2.3** |

---

## 2. Qué cambia

| Cambio | Dónde leerlo | Dónde verlo |
| --- | --- | --- |
| **Bloqueo por inactividad.** A los 10 minutos se tapa la pantalla y se pide solo la contraseña; la operación a medias se conserva | Worker **FR-AUTH-13**; Admin **FR-AD-ACC-12**; Super Admin **FR-SA-ACC-6** | Dejar cualquier pantalla de trabajo 10 minutos |
| **Reinicio del kiosco.** Pregunta a los 45 segundos; a los 60 vuelve al inicio y borra lo escrito | Kiosco **FR-AS-SHELL-5** | Kiosco → Cobrar remesa, sin tocar nada |
| **Trato de usted** en todo lo que lee el cliente. Worker y las consolas siguen en tú | Kiosco **FR-AS-SHELL-6** y Apéndice C | Cualquier pantalla del kiosco |
| **Fechas** `05/12/2026` y `05/12/2026 14:05`, sin meses en letras ni punto en medio, también en reportes y en el correo del código | Worker **FR-FMT-2** | Admin → Operaciones; Worker → Caja |
| **Logotipo** sin «CASA DE CAMBIO» | Manual, sección 2 | Pantallas de acceso; pantalla informativa; reporte en PDF |
| **Colores y componentes**: campos, botones, avisos, etiquetas de estado, tablas, ventanas e iconos | Manual, secciones 13 a 20 | `/design-system` |

---

## 3. Colores y componentes

| Pieza | Antes | Ahora |
| --- | --- | --- |
| Borde de los campos | `#E5E7EB` | **`#6B7280`**; al pasar el cursor, `#1A1D23` |
| Foco de un campo | Borde navy con halo suave | Borde navy de 2 px y **anillo navy de 2 px separado 2 px** |
| Error de un campo | Borde rojo de 1 px | Borde **`#DC2626` de 2 px**, icono y mensaje en `#B91C1C` |
| Campo deshabilitado | Fondo `#F8FAFC` | Fondo **`#E5E7EB`**, texto `#6B7280` |
| Dato calculado en un campo | Caja gris | **Sin borde ni fondo**: se lee como texto |
| Fondo tenue y cabecera de tabla | `#F8FAFC` | **`#F5F1E6`**, con el texto secundario en `#1A1D23` |
| Fondos de estado | Mezcla suave | Éxito **`#DCFCE7`**, advertencia **`#FEF3C7`**, error **`#FEE2E2`**, información **`#DBEAFE`**, neutro **`#E5E7EB`** |
| Texto de advertencia | `#A16207` | **`#B45309`** |
| Aviso | Borde fino en los cuatro lados | **Franja izquierda de 4 px**, radio 8, interior de 16 |
| Botón al pasar el cursor | Navy aclarado | Primario **`#1A1D23`**; secundario, fondo crema; destructivo `#B91C1C` |
| Botón cargando | Gris, con el texto de cada pantalla | Conserva su color y su ancho, con **«Procesando…»** |
| Fila seleccionada | Fondo dorado claro | **Borde izquierdo dorado de 3 px** |
| Fondo de las ventanas | Navy al 45 % | Navy al **60 %** |
| Texto de 14 px | Interlineado 22 | Interlineado **20** |
| Iconos | Trazo 2 | Trazo **1.5**; desde 32 px, 2 |

---

## 4. Para implementar

- **El bloqueo es también del servidor.** Con la sesión bloqueada, el servidor rechaza lecturas y escrituras. El demo solo tapa la pantalla y recuerda el bloqueo en una cookie.
- **Lo que hay debajo no se desmonta** al bloquear: de eso depende que la operación siga como estaba.
- **Los tiempos se miden contra el reloj**, no contando avisos del temporizador: un equipo que se durmió debe despertar bloqueado, y un kiosco, en el inicio.
- **Un campo, un estilo.** En el demo todos usan la clase `.pc-campo` (`src/app/globals.css`), sean del componente común o nativos.
- **Las fechas no salen de la configuración del equipo.** Todas pasan por `src/lib/format.ts`.
- **El horario de una sucursal sigue en 12 horas** («9:00 a.m. – 6:00 p.m.»), porque lo lee el público.
