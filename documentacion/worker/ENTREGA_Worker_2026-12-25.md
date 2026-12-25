# Entrega · Worker, comprobante impreso
## Nota de entrega · 25 de diciembre de 2026

Diseño del comprobante que imprime la caja en las cuatro operaciones del cliente. Todo lo demás sigue igual.

---

## 1. Documentos

| Documento | Versión |
| --- | --- |
| `PuntoCash_Worker_Functional_Requirements_v1.md` | 2.12 → **2.13** |

---

## 2. Qué cambia

| Cambio | Dónde leerlo | Dónde verlo |
| --- | --- | --- |
| **Comprobante térmico de 58 mm** para Cambio de moneda, Cobro de remesa, Envío de giro y Cobro de giro. Al imprimir sale solo el comprobante, sin nada de la pantalla | Worker §1.7, **FR-PRINT-3, 5, 6, 7, 8** | `/design-system/comprobantes`, los cuatro a tamaño real o ampliados |
| **Dos copias iguales**, cada una en su página para que la impresora corte entre ellas | **FR-PRINT-4** | Vista previa de «Imprimir comprobante» |
| El resultado y el detalle imprimen el mismo papel, armado con lo registrado de la operación | **FR-PRINT-1** | Worker → terminar una operación; Worker → Operaciones → la misma operación |
| **Solo las operaciones completadas** tienen comprobante. En otro estado, el detalle lo dice y no ofrece imprimir | **FR-PRINT-1** | Worker → Operaciones → una operación rechazada o fallida |
| El encabezado lleva la dirección, el municipio y el teléfono de la sede: la caja tiene que recibirlos con los datos de su sede | **FR-PRINT-5** | El comprobante |

---

## 3. Demostración

- Con `jperez`, contraseña `puntocash` y código `123456`. En un navegador sin vincular, «Demostración · usar un equipo ya vinculado».
- Para probar en papel: impresora térmica con rollo de 58 mm, sin márgenes y con corte al final de cada página. Sin ella, «Guardar como PDF» enseña la tira en una hoja grande.
- La letra del comprobante (Cousine, licencia OFL) está en `assets/fuentes/cousine/`.
