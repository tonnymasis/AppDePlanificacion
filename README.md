# 🃏 Planning Poker EPF

Aplicación web de estimación colaborativa estilo Planning Poker para equipos pequeños (hasta 15 personas). Construida con **React + Vite + TypeScript** y **Supabase** como backend completo. Sin costos: funciona en el free tier de Supabase y se despliega gratis en Vercel o Netlify.

---

## Arquitectura

```
┌─────────────────────────────────────────────────────────┐
│                    CLIENTE (React)                       │
│  ┌──────────┐  ┌──────────┐  ┌───────────────────────┐  │
│  │  Home    │  │  Room    │  │ Components            │  │
│  │  Page    │  │  Page    │  │ PokerTable            │  │
│  └────┬─────┘  └────┬─────┘  │ VotingCards           │  │
│       │              │        │ ControlPanel          │  │
│       │              │        │ ResultsPanel          │  │
│  ┌────▼──────────────▼─────┐  └───────────────────────┘  │
│  │   Supabase JS Client    │                             │
│  │  (REST + Realtime WS)   │                             │
│  └────────────┬────────────┘                             │
└───────────────│─────────────────────────────────────────┘
                │ HTTPS / WebSocket
┌───────────────▼─────────────────────────────────────────┐
│                    SUPABASE (backend)                    │
│  ┌────────────────┐   ┌────────────────────────────────┐ │
│  │  PostgreSQL DB │   │  Realtime Engine               │ │
│  │  rooms         │◄──│  postgres_changes              │ │
│  │  participants  │   │  (INSERT / UPDATE / DELETE)    │ │
│  └────────────────┘   └────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
```

---

## Flujo de datos

```
Moderador crea sala           Participante ingresa código
       │                               │
       ▼                               ▼
  INSERT rooms                 SELECT rooms WHERE code=X
  INSERT participants          INSERT participants
  sessionStorage[code]=id      sessionStorage[code]=id
       │                               │
       └──────────────┬────────────────┘
                      ▼
           /room/:code  (React Router)
                      │
          ┌───────────▼────────────┐
          │  useRoom(roomCode)     │  ← SELECT + Realtime UPDATE
          │  useParticipants(id)   │  ← SELECT + Realtime I/U/D
          └───────────┬────────────┘
                      │
        ┌─────────────▼─────────────┐
        │     Estado: waiting       │
        │  [Moderador] → Iniciar    │
        └─────────────┬─────────────┘
                      │ UPDATE rooms SET status='voting'
        ┌─────────────▼─────────────┐
        │     Estado: voting        │
        │  Participante vota        │
        │  UPDATE participants      │
        │  SET vote='8'             │
        │  [Moderador] → Revelar    │
        └─────────────┬─────────────┘
                      │ UPDATE rooms SET status='revealed'
        ┌─────────────▼─────────────┐
        │     Estado: revealed      │
        │  Votos visibles para todos│
        │  Promedio + consenso      │
        │  [Moderador] → Nueva vot. │
        └─────────────┬─────────────┘
                      │ UPDATE participants SET vote=null
                      │ UPDATE rooms SET status='voting'
                      └─► vuelve al estado voting
```

---

## Modelo de datos

### Tabla `rooms`

| Columna      | Tipo        | Descripción                                 |
|--------------|-------------|---------------------------------------------|
| `id`         | UUID (PK)   | Identificador único de la sala              |
| `code`       | TEXT UNIQUE | Código de 6 caracteres para compartir       |
| `name`       | TEXT        | Nombre descriptivo de la sala               |
| `status`     | TEXT        | `waiting` \| `voting` \| `revealed`         |
| `created_at` | TIMESTAMPTZ | Fecha/hora de creación                      |

### Tabla `participants`

| Columna        | Tipo      | Descripción                                          |
|----------------|-----------|------------------------------------------------------|
| `id`           | UUID (PK) | Identificador único del participante                 |
| `room_id`      | UUID (FK) | Referencia a `rooms.id` (CASCADE DELETE)             |
| `name`         | TEXT      | Nombre mostrado en la mesa                           |
| `vote`         | TEXT      | Valor votado (`null` = sin voto aún)                 |
| `is_moderator` | BOOLEAN   | `true` = tiene controles de sala                     |
| `session_id`   | TEXT      | UUID generado por el cliente (para reconexión)       |
| `created_at`   | TIMESTAMPTZ | Orden de llegada                                   |

---

## Estructura del proyecto

```
planning-poker-epf/
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
├── tailwind.config.js
├── postcss.config.js
├── .env.example             ← copia a .env y completa
├── .gitignore
├── supabase/
│   └── setup.sql            ← script SQL completo
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── index.css
    ├── types/
    │   └── index.ts         ← Room, Participant, RoomStatus
    ├── lib/
    │   └── supabase.ts      ← cliente Supabase singleton
    ├── hooks/
    │   ├── useRoom.ts       ← estado de sala + realtime
    │   └── useParticipants.ts ← lista de participantes + realtime
    ├── pages/
    │   ├── Home.tsx         ← crear/unirse a sala
    │   └── Room.tsx         ← mesa de juego principal
    └── components/
        ├── PokerTable.tsx   ← distribución circular de asientos
        ├── ParticipantSeat.tsx ← nombre + tarjeta de voto
        ├── VotingCards.tsx  ← strip de cartas seleccionables
        ├── ControlPanel.tsx ← botones del moderador
        └── ResultsPanel.tsx ← promedio + consenso + distribución
```

---

## Configuración y puesta en marcha

### 1. Crear proyecto en Supabase

1. Ve a [supabase.com](https://supabase.com) y crea un proyecto gratuito.
2. En el dashboard, ve a **SQL Editor** y ejecuta el contenido de `supabase/setup.sql`.
3. Ve a **Settings → API** y copia:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon public key** → `VITE_SUPABASE_ANON_KEY`

### 2. Configurar variables de entorno

```bash
cp .env.example .env
```

Edita `.env`:

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-anon-key-aqui
```

### 3. Instalar dependencias y desarrollar localmente

```bash
npm install
npm run dev
```

La app estará disponible en `http://localhost:5173`.

---

## Despliegue en Vercel (recomendado)

```bash
# 1. Instala Vercel CLI (si no lo tienes)
npm i -g vercel

# 2. Desde la raíz del proyecto
vercel

# 3. Configura las variables de entorno cuando lo solicite, o en el dashboard de Vercel:
#    VITE_SUPABASE_URL
#    VITE_SUPABASE_ANON_KEY
```

También puedes conectar el repositorio directamente desde [vercel.com](https://vercel.com) → "Import Git Repository".

## Despliegue en Netlify

```bash
npm run build
# Sube la carpeta dist/ a Netlify
# O conecta el repositorio en netlify.com:
#   Build command: npm run build
#   Publish directory: dist
# Agrega las variables de entorno en Site settings → Environment variables
```

---

## Uso de la aplicación

### Moderador (quien crea la sala)
1. Ve a la URL de la app → **Crear sala** → ingresa nombre de sala y tu nombre.
2. Comparte el **código de 6 caracteres** (aparece en el header) con el equipo.
3. Cuando todos estén conectados, haz clic en **🃏 Iniciar votación**.
4. Cuando el equipo haya votado, haz clic en **👁 Revelar votos**.
5. Analiza el promedio y el indicador de consenso.
6. Haz clic en **🔄 Nueva votación** para la siguiente historia.

### Participante
1. Ve a la URL → **Unirse a sala** → ingresa el código y tu nombre.  
   (O usa el enlace directo `/room/CÓDIGO` que el moderador comparte.)
2. Selecciona una carta cuando comience la votación.
3. Puedes cambiar tu voto antes de que el moderador lo revele.
4. Espera la revelación para ver todos los resultados.

### Cartas disponibles
`0` · `½` · `1` · `2` · `3` · `5` · `8` · `13` · `21` · `?` · `☕`

---

## Indicador de consenso

| Nivel  | Rango entre votos | Significado                               |
|--------|-------------------|-------------------------------------------|
| ✓ Alto  | ≤ 2 puntos        | El equipo está alineado, se puede commitear |
| ~ Medio | 3–5 puntos        | Discrepancias moderadas, discutir brevemente |
| ✗ Bajo  | > 5 puntos        | Re-estimar tras debate                    |

---

## Límites del free tier de Supabase

| Recurso            | Límite free tier | Uso esperado (15 users) |
|--------------------|-----------------|------------------------|
| Conexiones activas | 200             | ~15–30 (OK)             |
| Realtime messages  | 2M / mes        | ~50K/sesión (OK)        |
| DB storage         | 500 MB          | < 1 MB (OK)             |
| Ancho de banda     | 5 GB / mes      | Mínimo (OK)             |

---

## Mejoras futuras recomendadas

### Funcionalidad
- [ ] **Historial de estimaciones**: tabla `estimation_history` para guardar resultados por sesión y poder consultarlos después.
- [ ] **Roles avanzados**: co-moderadores que puedan revelar o reiniciar votos.
- [ ] **Descripción de la historia**: campo de texto libre en la sala para que el moderador describa qué se está estimando.
- [ ] **Conteo de votos en progreso**: barra de progreso en lugar del contador numérico.
- [ ] **Timer de votación**: temporizador configurable que auto-revela los votos al expirar.
- [ ] **Modo observador**: participantes que pueden ver pero no votar (ej. stakeholders).

### Seguridad
- [ ] **Autenticación básica**: añadir Supabase Auth (magic link o Google OAuth) para evitar suplantación de nombres.
- [ ] **RLS con auth**: usar `auth.uid()` en las políticas RLS para que cada participante solo pueda modificar su propio registro.
- [ ] **Códigos de sala con expiración**: añadir campo `expires_at` y limpiar con pg_cron.

### Infraestructura
- [ ] **Heartbeat / presencia**: actualizar un campo `last_seen` cada 30 s y mostrar participantes inactivos con opacidad reducida.
- [ ] **Cleanup automático**: configurar pg_cron para borrar salas antiguas.
- [ ] **Variables de entorno en CI/CD**: secretos en GitHub Actions para despliegue automatizado.

---

## Stack técnico

| Capa       | Tecnología                   |
|------------|------------------------------|
| Frontend   | React 18 + Vite + TypeScript |
| Estilos    | Tailwind CSS v3              |
| Routing    | React Router v6              |
| Backend    | Supabase (PostgreSQL + REST) |
| Realtime   | Supabase Realtime (WebSocket)|
| Despliegue | Vercel / Netlify             |

---

*Planning Poker EPF – solución interna gratuita.*
