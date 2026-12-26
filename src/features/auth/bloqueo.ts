/**
 * BLOQUEO POR INACTIVIDAD — lo común a Worker, Admin y Super administración.
 *
 * A los 10 minutos sin uso la pantalla se bloquea y pide solo la contraseña.
 * No cierra la sesión: cerrar obligaría a repetir el código de verificación
 * varias veces al día y borraría la operación a medias.
 *
 * Que está bloqueada lo recuerda el servidor en una cookie `httpOnly` propia de
 * cada aplicación, para que recargar la página no la desbloquee.
 *
 * **Para producción:** mientras la sesión esté bloqueada, el servidor debe
 * rechazar también las lecturas y escrituras, no solo tapar la pantalla.
 */
export const MINUTOS_DE_INACTIVIDAD = 10;
/** Contraseñas equivocadas seguidas antes de cerrar la sesión. */
export const INTENTOS_DE_DESBLOQUEO = 5;

export const BLOQUEO_COOKIE = "pc_bloqueo";

export type Desbloqueo = "ok" | "incorrecta" | "sin-conexion" | "sin-acceso";
