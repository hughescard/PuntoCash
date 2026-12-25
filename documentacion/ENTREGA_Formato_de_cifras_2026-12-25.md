# Entrega · Formato de las cifras
## Nota de entrega · 25 de diciembre de 2026

Todo PuntoCash pasa a escribir los importes con coma para los miles y punto para los decimales. La moneda sigue detrás y las tasas conservan sus decimales.

| Dato | Antes | Ahora |
| --- | --- | --- |
| Importe | 1.250,00 USD | **1,250.00 USD** |
| Tasa | 1 USD = 318,00 CUP | **1 USD = 318.00 CUP** |
| Tasa con más decimales | 318,525 | **318.525** |
| Porcentaje | 1,5 % | **1.5 %** |
| Denominación | 1.000 · 0,25 | **1,000 · 0.25** |

---

## 1. Documentos

| Documento | Versión |
| --- | --- |
| `worker/PuntoCash_Worker_Functional_Requirements.md` | 2.13 → **2.14** |
| `admin/PuntoCash_Admin_Sede_Functional_Requirements_v1.md` | 9.7 → **9.8** |
| `admin/PuntoCash_Super_Admin_Functional_Requirements_v1.md` | 7.6 → **7.7** |
| `kiosko/PuntoCash_Kiosk_Autoservicio_Functional_Requirements_v1.md` | 2.5 → **2.6** |
| `kiosko/PuntoCash_Kiosk_Pantalla_Functional_Requirements_v1.md` | 2.1 → **2.2** |

---

## 2. Qué cambia

| Cambio | Dónde leerlo | Dónde verlo |
| --- | --- | --- |
| **Cómo se escriben las cifras**, en todas las aplicaciones, los mensajes, el comprobante impreso, la frase de la firma y los reportes en Excel y PDF | Worker **FR-FMT-1, 6**; Super Admin **FR-SA-FMT-1** | Cualquier pantalla con importes; `/design-system/comprobantes` |
| **Cómo se lee lo que se teclea.** «1,250» son mil doscientos cincuenta en todos los campos. En tasas, rangos, tarifas y denominaciones se leía como 1.25 | Worker **FR-FMT-8**; Admin y Super Admin remiten a él | Super Admin → Tarifas → una moneda; Admin → Tasas |
| **La tasa del kiosco** se escribe como en la caja, la divisa contra el peso | Kiosco **FR-AS-CM-4** | Kiosco → Cambio de moneda |

---

## 3. Para implementar

- **Va todo a la vez.** Si una aplicación cambia y otra no, «1.250» y «1,250» significan cosas distintas en la misma caja.
- El formato no puede salir de la configuración regional del navegador ni del equipo. En el demo está en un solo módulo, `src/lib/format.ts` (`es-CU`), y todo pasa por él: escribir y leer.
- Los importes guardados no cambian: es solo cómo se muestran y cómo se leen.
- En Excel las celdas siguen siendo números: los separadores los pone el programa según el equipo.
