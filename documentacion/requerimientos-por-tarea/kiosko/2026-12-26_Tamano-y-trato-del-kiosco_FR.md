# Kiosco: tamaño y trato
## Requerimientos funcionales de la tarea · 26 de diciembre de 2026

El kiosco de autoservicio se lee y se toca de pie. Tenía la letra y los botones de una aplicación de escritorio, y algunos textos seguían tuteando al cliente.

Solo están los requerimientos que cambian. El documento completo es `documentacion/kiosko/PuntoCash_Kiosk_Autoservicio_Functional_Requirements_v1.md` (v2.8).

---

**FR-AS-SHELL-4 · Tamaño.** Se usa de pie, con el dedo y a un brazo de distancia:

- **Letra:** 20 px como mínimo; títulos de pantalla, 40 px; el código de la solicitud, 48 px.
- **Controles:** 64 px de alto como mínimo, y la misma zona de toque para los enlaces de texto («Volver al inicio»). Iconos de los controles, 32 px.
- **Pantalla:** todo cabe a lo ancho en vertical, a 1080×1920, y en horizontal, a 1440×900. Los desplegables y las ventanas llevan los mismos tamaños.

El modelo de terminal no está fijado (**FR-AS-IMP-2**).

**FR-AS-SHELL-5 · Reinicio por inactividad** *(solo cambia cuándo se cierra el aviso)*. El aviso «¿Sigue ahí?» se cierra **al levantar el dedo**, no al apoyarlo: si se quitara antes, el toque acabaría en lo que hay debajo y podría pulsar un botón que el cliente no ve. Tocar en cualquier parte sigue contando como seguir.

**FR-AS-SHELL-6 · Trato.** Todo lo que lee el cliente va de usted. Textos que cambian:

| Dónde | Antes | Ahora |
| --- | --- | --- |
| Cambio de moneda, primer paso | ¿Qué sabes del cambio? | **¿Qué sabe del cambio?** |
| Cambio de moneda, revisión, código y papel | Entregas · Recibes | **Entrega · Recibe** |
| Enviar giro, monto | ¿Qué sabes del giro? | **¿Qué sabe del giro?** |
| Datos del cliente | ¿Tienes carné de identidad? | **¿Tiene carné de identidad?** |
| Consultar tarifas | Pagas de tarifa | **Paga de tarifa** |

---

**Dónde verlo:** en el demo, `/kiosk/autoservicio`, con la ventana a 1080×1920 y a 1440×900.
