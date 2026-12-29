# Planning Poker EPF

Aplicación de estimación colaborativa para equipos de hasta 15 participantes.
Usa React, Vite y TypeScript en el frontend y Cloudflare Workers, Durable Objects
y WebSockets en el backend. No necesita Supabase ni una base de datos D1.

## Arquitectura

- **Workers Static Assets** publica la aplicación y resuelve las rutas de React.
- **Worker** recibe las solicitudes de `/api/rooms`.
- **Durable Object** independiente por código de sala administra las conexiones,
  las reglas de votación y el almacenamiento SQLite persistente de esa sala.
- **WebSockets con hibernación** notifican cambios en tiempo real; al reconectar
  se recupera el estado actual.

Los datos de cada Durable Object son independientes: no hay una tabla global de
salas ni un historial de estimaciones entre rondas.

## Requisitos

- Node.js 22.19 o posterior y npm moderno compatible con el lockfile v3.
- Una cuenta de Cloudflare para publicar. Para desarrollo local no es necesaria.

## Desarrollo local

```bash
npm ci
npm run dev
```

Abre la dirección que muestra Wrangler, normalmente `http://localhost:8787`.
Este comando compila primero el frontend y luego ejecuta el Worker local. No
hay recarga automática del frontend: después de modificar React, vuelve a
ejecutar `npm run dev`. Los datos locales de Wrangler quedan en `.wrangler/`
y son independientes de los de producción.

Para comprobar cambios sin arrancar el servidor:

```bash
npm run build
```

## Pruebas

Con `npm run dev` ejecutándose en otra terminal:

```bash
npm test
```

Las pruebas crean salas en el servidor indicado. Por defecto usan
`http://127.0.0.1:8787`; usa `TEST_BASE_URL` para elegir otro servidor local.
No ejecutes estas pruebas contra producción: crean datos de prueba.

## Despliegue en Cloudflare

1. Inicia sesión con `npx wrangler login`.
2. Si el nombre ya está en uso en tu cuenta, cambia `name` en `wrangler.jsonc`.
3. Ejecuta `npm run deploy`.
4. Abre la URL `workers.dev` que indique Wrangler y comparte el código de la
   sala o su enlace directo. También puedes configurar un dominio personalizado
   desde Cloudflare.

El primer despliegue registra la clase SQLite `PokerRoom` mediante la migración
de `wrangler.jsonc`. No hay que crear manualmente una base D1, configurar
variables de entorno ni ejecutar scripts SQL. Los despliegues posteriores deben
conservar las migraciones existentes; no elimines ni renombres la clase sin
planificar una migración de Durable Objects.

El plan gratuito incluye cuotas de Workers y Durable Objects, sujetas a cambios.
Revisa el consumo y los [precios de Cloudflare](https://developers.cloudflare.com/workers/platform/pricing/);
el tamaño del equipo por sí solo no garantiza que no existan cargos.

## Uso y comportamiento

1. Una persona crea la sala con su nombre y pasa a ser moderadora.
2. El equipo ingresa con el código o el enlace y su nombre. El máximo es de
   15 participantes por sala, incluyendo al moderador.
3. El moderador inicia la votación, revela los votos y comienza nuevas rondas.
4. Las cartas disponibles son `0`, `1`, `2`, `3`, `5`, `8`, `13`, `21`, `?`
   y `☕`. Los resultados incluyen distribución, moda, promedio y consenso.

El servidor valida las transiciones, los votos y los permisos del moderador.
Antes de revelar, a otros participantes solo se les comunica si alguien votó,
no el valor. Si el moderador sale, el participante más antiguo recibe el rol;
si la sala queda vacía, la siguiente persona que ingrese será moderadora.

La sesión se guarda en `sessionStorage` de esa pestaña para recuperarla al
recargar. Si se cierra la pestaña sin usar **Salir**, el participante permanece
registrado y ocupa un lugar: todavía no hay limpieza automática por inactividad.
Las salas tampoco expiran automáticamente.

## Seguridad y migración

La aplicación **no autentica identidades**: quien conozca un código puede unirse
con cualquier nombre, sujeto al límite de participantes. La sesión de cada
participante es una credencial; no se debe compartir ni guardar en enlaces.
Para restringir el acceso al equipo, configura una capa adicional como
Cloudflare Access. La validación de roles no reemplaza la autenticación de
usuarios ni la protección contra abuso.

Esta versión empieza con salas nuevas en Cloudflare. No importa ni elimina los
datos existentes de Supabase; respáldalos si son necesarios antes de retirar
ese proyecto. Las sesiones y códigos anteriores no se trasladan.
