# Ubicación de la sede en el mapa
## Requerimientos funcionales de la tarea · 29 de diciembre de 2026

Afecta a Super Admin y Admin de sede, y al backend. Solo están los requerimientos nuevos o que cambian. Los documentos completos son los de Super Admin (v7.11) y Admin de sede (v9.12), en `documentacion/admin/`.

Remmitte necesita la latitud y la longitud de cada punto de pago, y hoy no se le envían en ningún caso. La dirección escrita no basta: es texto libre.

---

**FR-SA-SEDE-25 · Ubicación en el mapa** *(nuevo)*. Campo obligatorio de Nueva sede y de Editar datos, en Datos, entre el municipio y el teléfono.

- **Qué es.** Un mapa (OpenStreetMap) y los campos **Latitud** y **Longitud**, en grados decimales (WGS 84). Lo que se guarda son los dos campos.
- **Dos vías, el mismo resultado.** Un clic en el mapa, o arrastrar el marcador, escribe los dos campos. Escribir los campos coloca el marcador y acerca el mapa a él. Pegar el par tal como lo copia un mapa web («23.139600, -82.383200») en cualquiera de los dos campos lo reparte entre ambos.
- **Dónde se abre el mapa.** Con un punto, centrado en él a nivel de calle. Sin punto, en la capital de la provincia elegida, y se mueve si se elige otra; sin provincia, Cuba entera. Mientras no haya punto, el mapa dice «Haz clic donde está la sede».
- **Rueda del ratón.** No acerca el mapa: dentro del formulario desplaza la página. Se acerca con + y −, o con doble clic.
- **Validación.** La misma, se haya rellenado desde el mapa o desde los campos. La pantalla la adelanta al salir de un campo; el servidor la repite al guardar. Válida: dos números (se admite coma o punto decimal) dentro de Cuba, Isla de la Juventud y cayos incluidos (de 19.5 a 23.6 de latitud norte y de 73.9 a 85.2 de longitud oeste). Se guarda con 6 decimales.
- **Errores.** Se señalan bajo el mapa, con los dos campos en error; el foco va a Latitud.
- **Sin conexión.** Si el mapa no carga, los dos campos siguen sirviendo solos.
- **Sedes anteriores.** No tienen ubicación. En Editar datos el campo es obligatorio, así que se marca al guardar sus datos. PuntoCash la edita mientras la sede no tiene operador (**FR-SA-SEDE-24**); con operador, su administrador (**FR-AD-SEDE-18**).

**FR-SA-SEDE-26 · Envío a Remmitte** *(nuevo, backend)*. El backend envía a Remmitte la latitud y la longitud de la sede, con 6 decimales, **al crearla y cada vez que cambian**, desde Super Admin o desde Admin de sede. Una sede sin ubicación no se envía hasta que alguien la marca.

**FR-SA-SEDE-13 · Ficha de sede, Super Admin** *(cambia)*. En Datos de la sede, «Ubicación en el mapa»: las coordenadas y «Ver en el mapa», que abre OpenStreetMap en otra pestaña. Sin ubicación, «Sin marcar», con «Marcarla en el mapa» (lleva a Editar datos) si PuntoCash puede editarla.

**FR-AD-SEDE-18 · Admin de sede** *(nuevo)*. El administrador mantiene la ubicación junto con la dirección, con las mismas reglas que **FR-SA-SEDE-25**, en Editar datos (**FR-AD-SEDE-14**), y es obligatoria al guardar. El mapa se abre en la provincia de «Municipio y provincia». La ficha la muestra como en Super Admin (**FR-AD-SEDE-4**), con «Marcarla en el mapa» salvo en una sede cerrada.

**Auditoría** *(cambia)*. `sede.creada` y `sede.editada` incluyen la ubicación en el mapa, antes y después, y `sede.editada` del administrador la cuenta entre los campos cambiados.

---

**Rechazos**

| Condición | Código | Mensaje |
| --- | --- | --- |
| Sin marcar | `ubicacion-requerida` | Marca en el mapa dónde está la sede. |
| Uno de los dos campos vacío | `ubicacion-requerida` | Faltan la latitud o la longitud. Marca la sede en el mapa. |
| Latitud o longitud que no son un número | `ubicacion-mal-escrita` | Escribe la latitud y la longitud en grados decimales, por ejemplo 23.139600 y -82.383200. |
| Punto fuera de Cuba | `ubicacion-fuera-de-cuba` | Ese punto queda fuera de Cuba. |

**Dato.** La sede guarda `ubicacion`: `{ lat, lng }`, números con 6 decimales. Es opcional en el modelo, porque las sedes anteriores no la tienen, y obligatoria en los dos formularios.

**Dónde verlo:** en el demo, Super Admin → Sedes → Nueva sede (elegir La Habana y hacer clic en el mapa, o pegar «23.139600, -82.383200» en Latitud). PuntoCash Vedado la tiene marcada; PuntoCash Santiago sale «Sin marcar» y se marca en Editar datos. En Admin de sede, con `marta@malecon-sf.cu`, PuntoCash Vedado → Editar datos.
