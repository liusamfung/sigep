# SIGEP · Documentación del Flujo Completo

**Sistema de Gestión y Control Biométrico Penitenciario** — Penal de Ancón

Este documento describe la arquitectura y el flujo de extremo a extremo del sistema:
desde que un interno apoya el dedo en el lector de huellas hasta que el evento aparece
en tiempo real en la interfaz.

---

## 1. Visión general

SIGEP controla la asistencia/ubicación de internos mediante **huella dactilar**. Cuando un
interno marca, el sistema determina automáticamente si **entra** o **sale** de su celda,
lo registra de forma inmutable y lo difunde en vivo a un tablero de monitoreo.

El proyecto se compone de **4 piezas** que se comunican entre sí:

| Pieza | Carpeta | Tecnología | Puerto | Rol |
|---|---|---|---|---|
| Agente de hardware | [`agent-python/`](agent-python/) | Python 3.12 | — (cliente) | Lee la huella y la envía al backend |
| Backend / API | [`back-end/`](back-end/) | NestJS 11 + Prisma 7 | `3000` | Valida, registra y difunde marcaciones |
| Frontend | [`front-end/`](front-end/) | Angular 21 | `4200` | Tablero de monitoreo en tiempo real |
| Base de datos | [`docker-compose.yml`](docker-compose.yml) | PostgreSQL 15 | `5432` | Persistencia |

---

## 2. Arquitectura

```mermaid
flowchart LR
    subgraph HW["Hardware (Python)"]
        A["Lector SecuGen<br/>agent-python/main.py"]
    end
    subgraph API["Backend NestJS :3000"]
        C["AsistenciaController<br/>POST /asistencias/marcar"]
        S["AsistenciaService<br/>lógica entrada/salida"]
        G["AsistenciaGateway<br/>(Socket.IO)"]
        P["PrismaService"]
    end
    subgraph DB["PostgreSQL :5432"]
        D[("sigep_db")]
    end
    subgraph FE["Frontend Angular :4200"]
        FS["AsistenciaService<br/>(socket.io-client)"]
        UI["Componente App<br/>tablero en vivo"]
    end

    A -- "HTTP POST {huellaToken, lectorId}" --> C
    C --> S
    S -- "consulta / inserta" --> P
    P <--> D
    S -- "emite eventos" --> G
    G -- "WebSocket: asistencias-en-vivo" --> FS
    FS --> UI
    A -. "respuesta HTTP {movimiento}" .-> A
```

**Idea clave:** la comunicación es **bidireccional y desacoplada**:
- El **POST** (Python → Backend) es la *escritura* del evento.
- El **WebSocket** (Backend → Angular) es la *notificación push* del evento a todos los
  clientes conectados. Angular nunca consulta; recibe.

---

## 3. Stack tecnológico

- **Monorepo:** pnpm workspaces + **Turborepo** (`pnpm turbo dev` levanta back y front en paralelo).
- **Backend:** NestJS 11, Prisma 7 con *driver adapter* `@prisma/adapter-pg` (pool `pg`),
  `class-validator` para DTOs, `@nestjs/websockets` + `socket.io`.
- **Frontend:** Angular 21 (standalone components), RxJS, `socket.io-client`, Tailwind 4.
- **Agente:** Python 3.12, `requests` (HTTP), `websocket-client` (disponible).
- **BD:** PostgreSQL 15 en Docker.

---

## 4. Estructura del repositorio

```
sigep/
├── docker-compose.yml         # PostgreSQL (sigep_user / sigep_password / sigep_db)
├── turbo.json                 # Orquestación de tareas (dev, build)
├── pnpm-workspace.yaml        # Define back-end y front-end como paquetes
│
├── agent-python/
│   ├── main.py                # Cliente del lector de huellas (simulado)
│   └── requirements.txt
│
├── back-end/                  # API NestJS
│   ├── .env                   # DATABASE_URL (NO se versiona)
│   ├── prisma/
│   │   ├── schema.prisma      # Modelo de datos
│   │   ├── migrations/        # Historial de migraciones SQL
│   │   └── seed.ts            # Datos de prueba (16 internos)
│   └── src/
│       ├── main.ts            # Bootstrap (CORS + ValidationPipe)
│       ├── app.module.ts
│       ├── prisma/            # PrismaModule + PrismaService (global)
│       └── asistencia/        # Módulo principal
│           ├── asistencia.controller.ts
│           ├── asistencia.service.ts
│           ├── asistencia.gateway.ts
│           └── dto/
│
└── front-end/                 # Angular
    └── src/app/
        ├── app.ts             # Componente raíz (tablero)
        └── services/asistencia.service.ts
```

---

## 5. Modelo de datos

Definido en [`back-end/prisma/schema.prisma`](back-end/prisma/schema.prisma).

```mermaid
erDiagram
    Pabellon ||--o{ Celda : contiene
    Celda    ||--o{ Preso : aloja
    Preso    ||--o{ Asistencia : genera

    Pabellon {
        string id PK
        string nombre UK
    }
    Celda {
        string id PK
        string codigo UK "Ej. A-101"
        string pabellonId FK
    }
    Preso {
        string id PK
        string codigoUnico UK "DNI/código interno"
        string nombre
        string apellido
        EstadoPreso estado "ACTIVO | INACTIVO (baja lógica)"
        string huellaToken UK "token biométrico"
        string celdaId FK
    }
    Asistencia {
        string id PK
        string presoId FK
        datetime fechaHora
        EstadoAsistencia estado "PRESENTE | AUSENTE | FUGA"
    }
```

- **Baja lógica (RF03):** un interno no se borra; se pasa `estado` a `INACTIVO`.
- **Huella (RF07):** `huellaToken` es el identificador único de la huella (simulado).
- **Bitácora inmutable:** cada marcación es un registro nuevo en `Asistencia` (no se actualiza).

---

## 6. Flujo end-to-end de una marcación (el flujo principal)

```mermaid
sequenceDiagram
    participant I as Interno
    participant PY as Agente Python<br/>(lector)
    participant API as AsistenciaController
    participant SVC as AsistenciaService
    participant DB as PostgreSQL
    participant WS as Gateway (Socket.IO)
    participant NG as Angular

    I->>PY: Apoya el dedo
    PY->>API: POST /asistencias/marcar<br/>{ huellaToken, lectorId }
    API->>API: ValidationPipe valida el DTO
    API->>SVC: registrarMarcacion(dto)
    SVC->>DB: buscar Preso por huellaToken<br/>(+ celda + pabellón)
    alt huella no existe
        SVC-->>PY: 404 Not Found
    else interno INACTIVO
        SVC-->>PY: 400 Bad Request
    else interno ACTIVO
        SVC->>DB: contar asistencias de HOY
        Note over SVC: paridad → par = SALIDA<br/>impar = ENTRADA
        SVC->>DB: crear Asistencia
        SVC->>WS: emitirNuevaMarcacion(payload)
        SVC->>WS: emitirCambioEstadoPabellon(...)
        WS-->>NG: evento "asistencias-en-vivo"
        NG->>NG: muestra el evento en el tablero
        SVC-->>PY: 201 { status, movimiento, timestamp }
    end
```

### 6.1 La lógica entrada/salida (corazón del sistema)

En [`asistencia.service.ts`](back-end/src/asistencia/asistencia.service.ts) se cuentan las
marcaciones del interno **en el día actual** y se usa la **paridad** para decidir el movimiento:

```
conteo de hoy = 0, 2, 4 ...  (par)   → la marcación es una SALIDA  (sale de la celda)
conteo de hoy = 1, 3, 5 ...  (impar) → la marcación es una ENTRADA (regresa a la celda)
```

Se asume que el interno **empieza dentro** de su celda, por eso la primera marcación del día
es una salida. El backend devuelve `ENTRADA_REGISTRADA` / `SALIDA_REGISTRADA` y emite el estado
de ubicación (`DENTRO` / `FUERA`) para actualizar los contadores por pabellón del dashboard.

---

## 7. Detalle por componente

### 7.1 Agente Python — [`agent-python/main.py`](agent-python/main.py)

Simula el lector biométrico SecuGen. **No abre puertos**; es un cliente HTTP.

- `enviar_marcacion(url, token)` → hace `POST /asistencias/marcar`.
- Modos de uso:
  ```bash
  python main.py                       # menú interactivo (elige un interno)
  python main.py --demo                # ronda automática de 6 marcaciones
  python main.py --token token_huella_juan
  python main.py --url http://localhost:3000
  ```
- Usa los `huellaToken` que crea el `seed.ts` (`token_huella_juan`, `token_huella_carlos`, …).
- Maneja con claridad el backend apagado, huella no registrada (404) e interno inactivo (400).

### 7.2 Backend NestJS — [`back-end/src/`](back-end/src/)

| Archivo | Responsabilidad |
|---|---|
| [`main.ts`](back-end/src/main.ts) | Bootstrap: carga `.env`, habilita **CORS** (para Angular) y registra el **ValidationPipe** *antes* de escuchar. |
| [`asistencia/asistencia.controller.ts`](back-end/src/asistencia/asistencia.controller.ts) | Expone `POST /asistencias/marcar` (HTTP 201). |
| [`asistencia/dto/registrar-asistencia.dto.ts`](back-end/src/asistencia/dto/registrar-asistencia.dto.ts) | Valida que lleguen `huellaToken` y `lectorId` (string, no vacíos). |
| [`asistencia/asistencia.service.ts`](back-end/src/asistencia/asistencia.service.ts) | Lógica de negocio: valida preso, calcula entrada/salida, persiste y dispara eventos. |
| [`asistencia/asistencia.gateway.ts`](back-end/src/asistencia/asistencia.gateway.ts) | Gateway Socket.IO: `emitirNuevaMarcacion` y `emitirCambioEstadoPabellon`. |
| [`prisma/prisma.service.ts`](back-end/src/prisma/prisma.service.ts) | Cliente Prisma con driver adapter `pg`; conecta/desconecta con el ciclo de vida del módulo. |
| [`prisma/prisma.module.ts`](back-end/src/prisma/prisma.module.ts) | `@Global()` → `PrismaService` disponible en toda la app. |

### 7.3 Frontend Angular — [`front-end/src/app/`](front-end/src/app/)

- [`services/asistencia.service.ts`](front-end/src/app/services/asistencia.service.ts):
  - Abre el socket a `http://localhost:3000` y escucha el evento **`asistencias-en-vivo`**.
  - Reemite cada evento por un `Subject` (`escucharMarcaciones()`), envolviéndolo en `NgZone`
    para que Angular detecte el cambio.
  - `enviarMarcadoAsistencia(payload)` permite disparar un POST de prueba desde el navegador.
- [`app.ts`](front-end/src/app/app.ts): componente raíz. Se suscribe al servicio y pinta el
  último evento recibido; tiene un botón "Simular Marcación" para probar el flujo sin el agente.

---

## 8. Puesta en marcha

### 8.1 Requisitos
- Node.js (LTS) + **pnpm**
- **Docker** (para PostgreSQL)
- **Python 3.12** (para el agente)
- ⚠️ Si tienes PostgreSQL instalado localmente, **detén ese servicio** para que Node apunte
  al contenedor Docker (comparten el puerto 5432).

### 8.2 Instalación (primera vez)
```bash
git config --global core.autocrlf true        # Windows: normaliza saltos de línea
git clone https://github.com/liusamfung/sigep.git
cd sigep
pnpm install                                   # o: pnpm approve-builds --all

docker compose up -d                           # levanta PostgreSQL

# Copiar el .env a back-end/ (ya incluido con la DATABASE_URL del docker-compose)
pnpm --filter back-end exec prisma migrate dev # aplica migraciones
pnpm --filter back-end exec prisma generate    # genera el cliente Prisma
pnpm --filter back-end exec ts-node prisma/seed.ts  # carga 16 internos de prueba
```

`back-end/.env`:
```env
DATABASE_URL="postgresql://sigep_user:sigep_password@localhost:5432/sigep_db?schema=public"
```

### 8.3 Ejecución
```bash
# Terminal 1 — backend (:3000) + frontend (:4200) en paralelo
pnpm turbo dev

# Terminal 2 — agente del lector de huellas
cd agent-python
python -m venv env
.\env\Scripts\activate          # Windows  (Mac/Linux: source env/bin/activate)
pip install -r requirements.txt
python main.py                  # marca asistencias y míralas aparecer en Angular
```

---

## 9. Referencia de API y eventos

### HTTP
| Método | Ruta | Cuerpo | Respuesta |
|---|---|---|---|
| `POST` | `/asistencias/marcar` | `{ "huellaToken": string, "lectorId": string }` | `201 { status, movimiento, timestamp }` |
| `GET` | `/` | — | `"Hello World!"` (health check) |

**Errores:** `404` huella no registrada · `400` interno INACTIVO o DTO inválido.

### WebSocket (Socket.IO, origen del backend `:3000`)
| Evento | Emisor | Payload |
|---|---|---|
| `asistencias-en-vivo` | Backend → clientes | `{ asistenciaId, fechaHora, tipoMovimiento, lectorId, preso{...} }` |
| `actualizacion-pabellon` | Backend → clientes | `{ pabellonId, presoId, nuevoEstadoUbicacion }` |

> Nota: el frontend actual escucha `asistencias-en-vivo`. El evento `actualizacion-pabellon`
> ya se emite y está listo para alimentar los contadores por pabellón del dashboard.

---

## 10. Mapeo a requisitos

| Requisito | Dónde se cumple |
|---|---|
| **RF03** Baja lógica de internos | `Preso.estado = INACTIVO` (no se borra) |
| **RF07** Registro de huella | `Preso.huellaToken` único |
| **RNF02** Validación < 2 s | Verificación biométrica en el backend/agente |
| Bitácora de asistencia | Tabla `Asistencia` inmutable (insert-only) |
| Monitoreo en tiempo real | Gateway Socket.IO → Angular |

---

## 11. Notas y limitaciones

- El agente Python **simula** el lector SecuGen (envía tokens precargados por el seed).
- `back-end/.env` está en `.gitignore` (no se versiona): cada quien lo coloca localmente.
- El cálculo entrada/salida se basa en la **paridad de marcaciones del día**; asume que el
  interno inicia el día dentro de su celda.
```
