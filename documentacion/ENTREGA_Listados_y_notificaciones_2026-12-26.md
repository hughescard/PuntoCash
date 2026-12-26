# Entrega · Listados y notificaciones
## Nota de entrega · 26 de diciembre de 2026

Los listados pasan a verse por páginas y las confirmaciones dejan de pedir un «Cerrar» en cada ventana. Se especifica además cómo se ve una pantalla mientras carga.

El manual de marca pasa a la **v1.5**, que cambia una sola cosa: las notificaciones no desaparecen solas.

---

## 1. Documentos

| Documento | Versión |
| --- | --- |
| `PuntoCash_Manual_de_Marca_y_UI_v1.5.pdf` | 1.4 → **1.5** |
| `worker/PuntoCash_Worker_Functional_Requirements.md` | 2.15 → **2.16** |
| `admin/PuntoCash_Admin_Sede_Functional_Requirements_v1.md` | 9.9 → **9.10** |
| `admin/PuntoCash_Super_Admin_Functional_Requirements_v1.md` | 7.8 → **7.9** |

---

## 2. Qué cambia

| Cambio | Dónde leerlo | Dónde verlo |
| --- | --- | --- |
| **Páginas de 25**, con 50 y 100. Sustituyen a «Mostrar 50 más», a «Mostrar más eventos» y a las páginas de 20 de Worker; llegan también a los listados que salían enteros | Worker **FR-LIST-1**; Admin **FR-AD-STATE-9**; Super Admin **FR-SA-STATE-5** | Admin → Operaciones; Super Admin → Auditoría; Worker → Operaciones |
| **Notificaciones.** Al guardar, la ventana se cierra y la confirmación sale arriba a la derecha hasta que se toca la X | Worker **FR-LIST-2**; Admin **FR-AD-STATE-10**; Super Admin **FR-SA-STATE-5** | Admin → Tasas → PuntoCash Vedado → cambiar la tasa de USD |
| **Carga**: bloques grises a partir de 300 ms | Worker **FR-LIST-3**; Admin **FR-AD-STATE-11** | El demo no los tiene: sus datos no tardan |

---

## 3. Para implementar

- **La página la da el servidor**, con el total de lo filtrado. El demo pagina en el navegador porque ya tiene todos los datos.
- **El orden necesita desempate.** Dos filas con el mismo instante pueden repetirse o saltarse entre páginas si solo se ordena por fecha.
- **La notificación vive fuera de la pantalla que la lanza**: sigue ahí al navegar. Mientras haya alguna, el contenido baja lo que ocupa.
