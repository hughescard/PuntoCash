# Comprobante impreso: correcciones
## Requerimientos funcionales de la tarea · 27 de diciembre de 2026

Resultado de revisar en staging el comprobante de las cuatro operaciones. Solo están los requerimientos que cambian o que se precisan. El documento completo es `documentacion/worker/PuntoCash_Worker_Functional_Requirements.md` (v2.18, §1.7).

---

**Qué corregir**

| | Ahora | Debe decir o verse |
| --- | --- | --- |
| Envío de giro | El código sale solo | **CÓDIGO DEL GIRO** encima del código |
| Beneficiario de remesa y de cobro de giro | 85010112345 | **CI** 85010112345 |
| Total | Recibe · Entregado · Total | **RECIBE · ENTREGADO · TOTAL** |
| Servicio | Del tamaño del texto | En negrita, a **10 pt** |
| Nombre de la sede | En negrita | Letra normal |
| Municipio y provincia | «Plaza de la Revolución, La / Habana» | «Plaza de la Revolución, / La Habana» |
| Personas | Seguidas, sin separación | **3 mm** entre una y otra, y entre los códigos y la primera |

**FR-PRINT-6 · Liquidación.** Un solo renglón por concepto, con la equivalencia en la misma línea. No repite el importe con «Le corresponde» ni lleva explicaciones debajo. En la remesa de 95.00 USD pagada con 93.10 USD y 602.00 CUP:

- Importe: 95.00 USD
- **ENTREGADO: 93.10 USD** y, debajo, **602.00 CUP**
- Pagado en CUP por falta de billetes: 602.00 CUP por 1.90 USD
- A favor de la casa (redondeo en CUP): 0.30 CUP

**FR-PRINT-8 · Espacio.** Se quedan como están los cambios hechos tras imprimir en la térmica: interlineado de 2,2 y 25 mm en blanco al final de cada copia. El demo ya los lleva.

---

**Dónde verlo:** en el demo, `/design-system/comprobantes`.
