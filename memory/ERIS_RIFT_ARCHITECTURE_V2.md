# Eris Rift - Arquitectura Refinada v2

## 1. Separación Estricta de Capas

```
eris-rift/
│
├── src/
│   │
│   ├── core/                              # DOMINIO PURO (sin dependencias externas)
│   │   │
│   │   ├── domain/                        # Entidades y lógica de negocio
│   │   │   ├── entities/
│   │   │   │   ├── Player.js              # Entidad jugador
│   │   │   │   ├── Match.js               # Entidad partida
│   │   │   │   ├── Champion.js            # Entidad campeón
│   │   │   │   └── Build.js               # Entidad build
│   │   │   │
│   │   │   ├── value-objects/
│   │   │   │   ├── RiotId.js              # { gameName, tagLine }
│   │   │   │   ├── Rank.js                # { tier, division, lp }
│   │   │   │   ├── KDA.js                 # { kills, deaths, assists }
│   │   │   │   └── Cooldown.js            # { base, perLevel, cdr }
│   │   │   │
│   │   │   └── enums/
│   │   │       ├── Tier.js                # IRON, BRONZE, SILVER...
│   │   │       ├── Role.js                # TOP, JUNGLE, MID, ADC, SUPPORT
│   │   │       ├── QueueType.js           # RANKED_SOLO, RANKED_FLEX...
│   │   │       └── Region.js              # LAS, LAN, NA, EUW...
│   │   │
│   │   ├── services/                      # Lógica de negocio (casos de uso)
│   │   │   ├── MatchupService.js          # Cálculo de matchups
│   │   │   ├── BuildService.js            # Recomendación de builds
│   │   │   ├── CooldownService.js         # Cálculo de cooldowns
│   │   │   ├── ProfileService.js          # Agregación de perfil
│   │   │   └── HistoryService.js          # Procesamiento de historial
│   │   │
│   │   └── ports/                         # Interfaces (contratos)
│   │       ├── PlayerRepository.js        # Interface para datos de jugador
│   │       ├── MatchRepository.js         # Interface para partidas
│   │       ├── ChampionRepository.js      # Interface para campeones
│   │       └── CachePort.js               # Interface para caché
│   │
│   ├── integrations/                      # ADAPTERS (implementaciones externas)
│   │   │
│   │   ├── riot/                          # Riot Games API
│   │   │   ├── RiotApiClient.js           # HTTP client con rate limiting
│   │   │   ├── RiotAccountAdapter.js      # Implementa PlayerRepository (account-v1)
│   │   │   ├── RiotSummonerAdapter.js     # summoner-v4
│   │   │   ├── RiotLeagueAdapter.js       # league-v4
│   │   │   ├── RiotMatchAdapter.js        # match-v5 → MatchRepository
│   │   │   ├── RiotMasteryAdapter.js      # champion-mastery-v4
│   │   │   └── mappers/
│   │   │       ├── SummonerMapper.js      # API response → Domain entity
│   │   │       ├── MatchMapper.js
│   │   │       └── LeagueMapper.js
│   │   │
│   │   ├── datadragon/                    # Data Dragon CDN
│   │   │   ├── DataDragonClient.js        # HTTP client para CDN
│   │   │   ├── ChampionDataAdapter.js     # Implementa ChampionRepository
│   │   │   ├── ItemDataAdapter.js
│   │   │   ├── PatchService.js            # Detección de parche actual
│   │   │   └── mappers/
│   │   │       ├── ChampionMapper.js
│   │   │       └── ItemMapper.js
│   │   │
│   │   ├── cache/                         # Caché
│   │   │   ├── RedisAdapter.js            # Implementa CachePort (hot data)
│   │   │   ├── MemoryAdapter.js           # Fallback si Redis no disponible
│   │   │   └── CacheManager.js            # Orquestador de caché
│   │   │
│   │   └── persistence/                   # Persistencia
│   │       ├── MongoPlayerRepository.js   # MongoDB para Player
│   │       ├── MongoMatchRepository.js    # MongoDB para Match
│   │       └── MongoConfigRepository.js   # MongoDB para ServerConfig
│   │
│   ├── discord/                           # INTERFAZ DISCORD
│   │   │
│   │   ├── bot/
│   │   │   ├── client.js                  # Discord.js Client extendido
│   │   │   ├── deploy-commands.js         # Registro de slash commands
│   │   │   └── index.js                   # Entry point
│   │   │
│   │   ├── commands/                      # Slash Commands
│   │   │   ├── perfil.js
│   │   │   ├── historial.js
│   │   │   ├── matchup.js
│   │   │   ├── cooldown.js
│   │   │   └── build.js
│   │   │
│   │   ├── handlers/
│   │   │   ├── commandHandler.js          # Loader de comandos
│   │   │   ├── buttonHandler.js           # Handler de botones
│   │   │   └── autocompleteHandler.js     # Autocompletado
│   │   │
│   │   ├── embeds/                        # Builders de embeds
│   │   │   ├── ProfileEmbed.js
│   │   │   ├── HistoryEmbed.js
│   │   │   ├── MatchupEmbed.js
│   │   │   ├── CooldownEmbed.js
│   │   │   ├── BuildEmbed.js
│   │   │   └── components/
│   │   │       ├── RankBadge.js           # Componente visual de rango
│   │   │       ├── StatBar.js             # Barra de stats
│   │   │       └── ChampionIcon.js        # Icono de campeón
│   │   │
│   │   ├── buttons/                       # Definición de botones
│   │   │   ├── HistoryNavigation.js       # Anterior/Siguiente partida
│   │   │   ├── MatchDetails.js            # Ver detalles de partida
│   │   │   └── BuildSwitch.js             # Cambiar tipo de build
│   │   │
│   │   └── utils/
│   │       ├── formatters.js              # Formateo para Discord
│   │       ├── colors.js                  # Paleta de colores por tier
│   │       └── emojis.js                  # Emojis custom del bot
│   │
│   ├── shared/                            # COMPARTIDO
│   │   ├── config/
│   │   │   ├── index.js                   # Carga de configuración
│   │   │   ├── regions.js                 # Mapeo de regiones
│   │   │   └── constants.js               # Constantes globales
│   │   ├── errors/
│   │   │   ├── RiotApiError.js
│   │   │   ├── PlayerNotFoundError.js
│   │   │   ├── RateLimitError.js
│   │   │   └── CacheError.js
│   │   ├── logger.js
│   │   └── i18n/
│   │       ├── index.js
│   │       └── locales/
│   │           └── es.json
│   │
│   └── container.js                       # Dependency Injection Container
│
├── tests/
├── docs/
├── .env.example
├── package.json
└── README.md
```

### Principio de Dependencias

```
┌─────────────────────────────────────────────────────────────────┐
│                        DISCORD LAYER                            │
│         (commands, embeds, buttons, handlers)                   │
│                           DEPENDE DE ↓                          │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                         CORE LAYER                              │
│    (domain entities, services, ports/interfaces)                │
│              NO DEPENDE DE NADA EXTERNO                         │
└─────────────────────────────────────────────────────────────────┘
                              ▲
                              │
┌─────────────────────────────────────────────────────────────────┐
│                     INTEGRATIONS LAYER                          │
│       (riot adapters, datadragon, redis, mongodb)               │
│                    IMPLEMENTA PORTS DE ↑                        │
└─────────────────────────────────────────────────────────────────┘
```

---

## 2. Estrategia de Almacenamiento: MongoDB vs Redis

### Redis (Caché Hot - Datos Volátiles)

| Clave | Valor | TTL | Justificación |
|-------|-------|-----|---------------|
| `patch:current` | `"15.1.1"` | 30 min | Verificación frecuente |
| `puuid:{riotId}` | `"abc-123..."` | 24h | Raramente cambia |
| `summoner:{puuid}` | `{level, icon}` | 1h | Datos de perfil |
| `rank:{puuid}:{queue}` | `{tier, div, lp}` | 10 min | Cambia frecuentemente |
| `matchlist:{puuid}` | `["LA2_1", "LA2_2"]` | 5 min | Lista de IDs recientes |
| `champion:{id}:{patch}` | `{name, spells, stats}` | Infinito | Invalida con parche |
| `item:{id}:{patch}` | `{name, stats, gold}` | Infinito | Invalida con parche |
| `cooldowns:{championId}:{patch}` | `{Q, W, E, R}` | Infinito | Invalida con parche |
| `ratelimit:riot` | `{remaining, reset}` | 1-2 min | Control de rate limit |

### MongoDB (Persistencia - Datos Permanentes)

```javascript
// Collection: players
{
  _id: ObjectId,
  puuid: String,                    // Index único
  riotId: { gameName, tagLine },    // Index compuesto
  region: String,                   // Index
  summonerId: String,
  profileIconId: Number,
  summonerLevel: Number,
  
  // Snapshot para evitar re-fetch
  lastKnownRanks: [{
    queueType: String,
    tier: String,
    rank: String,
    lp: Number,
    wins: Number,
    losses: Number,
    snapshotAt: Date
  }],
  
  topMasteries: [{
    championId: Number,
    level: Number,
    points: Number
  }],
  
  createdAt: Date,
  updatedAt: Date                   // Index para cleanup
}

// Collection: matches (INMUTABLE - nunca se actualiza)
{
  _id: ObjectId,
  matchId: String,                  // Index único
  region: String,
  gameVersion: String,              // Parche
  gameCreation: Date,               // Index
  gameDuration: Number,
  queueId: Number,
  
  // Solo participantes relevantes (no los 10)
  participants: [{
    puuid: String,                  // Index
    championId: Number,
    championName: String,
    role: String,
    win: Boolean,
    kills: Number,
    deaths: Number,
    assists: Number,
    cs: Number,
    csPerMin: Number,
    visionScore: Number,
    damageDealt: Number,
    items: [Number],
    summoners: [Number]
  }]
}

// Collection: server_configs
{
  _id: ObjectId,
  guildId: String,                  // Index único
  language: String,
  defaultRegion: String,
  createdAt: Date,
  updatedAt: Date
}

// Collection: static_data (versionado por parche)
{
  _id: ObjectId,
  type: String,                     // "champions" | "items"
  patch: String,                    // Index compuesto con type
  data: Object,                     // Datos completos
  fetchedAt: Date
}
```

### Flujo de Decisión de Almacenamiento

```
┌──────────────────────────────────────────────────────────────────┐
│                    ¿QUÉ DATO NECESITO?                           │
└──────────────────────────────────────────────────────────────────┘
                              │
          ┌───────────────────┼───────────────────┐
          ▼                   ▼                   ▼
   ┌──────────────┐    ┌──────────────┐    ┌──────────────┐
   │ Dato estático│    │ Dato de API  │    │ Dato de API  │
   │ (champions,  │    │  que cambia  │    │  inmutable   │
   │  items, etc) │    │ (rank, level)│    │  (matches)   │
   └──────┬───────┘    └──────┬───────┘    └──────┬───────┘
          │                   │                   │
          ▼                   ▼                   ▼
   ┌──────────────┐    ┌──────────────┐    ┌──────────────┐
   │ Redis (∞ TTL)│    │ Redis (short │    │ MongoDB ONLY │
   │ + MongoDB    │    │  TTL) + Mongo│    │ (permanente) │
   │ (backup)     │    │  (snapshot)  │    │              │
   └──────────────┘    └──────────────┘    └──────────────┘
```

---

## 3. Estrategia de Rate Limiting, Cache, Retries y Errores

### Rate Limiting (Development Key)

```
Límites Riot API (Dev):
├── 20 requests / 1 segundo
└── 100 requests / 2 minutos
```

#### Implementación con Bottleneck

```javascript
// RiotApiClient.js - Pseudocódigo detallado

class RiotApiClient {
  constructor(config) {
    // Rate limiter principal
    this.limiter = new Bottleneck({
      // Límite por segundo
      reservoir: 18,                    // 18 de 20 (margen de seguridad)
      reservoirRefreshAmount: 18,
      reservoirRefreshInterval: 1000,   // 1 segundo
      
      // Límite por 2 minutos
      reservoirIncreaseMaximum: 90,     // 90 de 100
      reservoirIncreaseAmount: 90,
      reservoirIncreaseInterval: 120000, // 2 minutos
      
      // Control de concurrencia
      maxConcurrent: 5,                 // Máximo 5 requests simultáneos
      minTime: 60,                      // Mínimo 60ms entre requests
      
      // Queue strategy
      highWater: 50,                    // Max 50 en cola
      strategy: Bottleneck.strategy.OVERFLOW_PRIORITY
    });

    // Listener para rate limit headers
    this.limiter.on('depleted', () => {
      logger.warn('Rate limit cerca del límite');
    });
  }

  // Prioridades de requests
  static PRIORITY = {
    CRITICAL: 1,    // Datos para respuesta inmediata
    HIGH: 3,        // Datos para caché
    LOW: 5          // Pre-fetch opcional
  };
}
```

### Política de Caché por Endpoint

| Endpoint | TTL Redis | Persistir Mongo | Estrategia |
|----------|-----------|-----------------|------------|
| account-v1 (PUUID) | 24h | Sí | Cache-aside |
| summoner-v4 | 1h | Sí (snapshot) | Cache-aside |
| league-v4 | 10 min | Sí (snapshot) | Cache-aside |
| match-v5/ids | 5 min | No | Cache-aside |
| match-v5/{id} | ∞ | Sí | Write-through |
| champion-mastery | 1h | Sí | Cache-aside |
| Data Dragon | ∞ (hasta nuevo parche) | Sí | Cache-aside + invalidación |

### Estrategia de Retries

```javascript
// RetryPolicy.js

const RETRY_CONFIG = {
  // Errores que SÍ hacen retry
  retryable: [
    500, // Internal Server Error
    502, // Bad Gateway
    503, // Service Unavailable
    504, // Gateway Timeout
    'ECONNRESET',
    'ETIMEDOUT',
    'ENOTFOUND'
  ],

  // Errores que NO hacen retry
  nonRetryable: [
    400, // Bad Request (error nuestro)
    401, // Unauthorized (API key inválida)
    403, // Forbidden
    404, // Not Found (jugador no existe)
    415, // Unsupported Media Type
    429  // Rate Limited (manejado por Bottleneck)
  ],

  // Configuración de backoff
  backoff: {
    type: 'exponential',
    baseDelay: 1000,      // 1 segundo inicial
    maxDelay: 30000,      // 30 segundos máximo
    maxRetries: 3,
    jitter: true          // Randomización para evitar thundering herd
  }
};

// Cálculo de delay: delay = min(baseDelay * 2^attempt + jitter, maxDelay)
// Attempt 0: ~1000ms
// Attempt 1: ~2000ms
// Attempt 2: ~4000ms
```

### Manejo de Errores

```javascript
// Jerarquía de errores custom

class ErisError extends Error {
  constructor(message, code, details = {}) {
    super(message);
    this.code = code;
    this.details = details;
    this.timestamp = new Date();
  }
}

// Errores de Riot API
class RiotApiError extends ErisError {
  constructor(statusCode, endpoint, message) {
    super(message, `RIOT_${statusCode}`);
    this.statusCode = statusCode;
    this.endpoint = endpoint;
  }
}

class PlayerNotFoundError extends ErisError {
  constructor(riotId) {
    super(`Jugador no encontrado: ${riotId}`, 'PLAYER_NOT_FOUND');
    this.riotId = riotId;
  }
}

class RateLimitExceededError extends ErisError {
  constructor(retryAfter) {
    super('Rate limit excedido', 'RATE_LIMIT');
    this.retryAfter = retryAfter;
  }
}

class RegionNotSupportedError extends ErisError {
  constructor(region) {
    super(`Región no soportada: ${region}`, 'INVALID_REGION');
  }
}

// Errores de Caché
class CacheError extends ErisError {
  constructor(operation, key) {
    super(`Error de caché: ${operation}`, 'CACHE_ERROR');
    this.operation = operation;
    this.key = key;
  }
}
```

### Flujo de Request con Caché y Retry

```
┌────────────────────────────────────────────────────────────────────────┐
│                         REQUEST FLOW                                   │
└────────────────────────────────────────────────────────────────────────┘

Usuario: /perfil Faker#KR1
           │
           ▼
┌─────────────────────────────────────────────────────────────┐
│ 1. VALIDACIÓN                                               │
│    - Validar formato Riot ID (gameName#tagLine)             │
│    - Validar región                                         │
│    - Si inválido → respuesta de error inmediata             │
└─────────────────────────────────────────────────────────────┘
           │
           ▼
┌─────────────────────────────────────────────────────────────┐
│ 2. CHECK REDIS                                              │
│    - Key: `puuid:Faker#KR1:KR`                              │
│    - HIT → continuar con PUUID                              │
│    - MISS → ir a paso 3                                     │
└─────────────────────────────────────────────────────────────┘
           │
           ▼
┌─────────────────────────────────────────────────────────────┐
│ 3. CHECK MONGODB                                            │
│    - Query: { "riotId.gameName": "Faker", region: "KR" }    │
│    - HIT → guardar en Redis, continuar                      │
│    - MISS → ir a paso 4                                     │
└─────────────────────────────────────────────────────────────┘
           │
           ▼
┌─────────────────────────────────────────────────────────────┐
│ 4. CALL RIOT API                                            │
│    - Pasar por Rate Limiter                                 │
│    - GET account-v1/accounts/by-riot-id/Faker/KR1           │
│    - Si 429 → wait y retry automático (Bottleneck)          │
│    - Si 404 → throw PlayerNotFoundError                     │
│    - Si 5xx → retry con backoff (max 3)                     │
│    - Si falla todo → throw RiotApiError                     │
└─────────────────────────────────────────────────────────────┘
           │
           ▼
┌─────────────────────────────────────────────────────────────┐
│ 5. GUARDAR EN CACHÉ                                         │
│    - Redis: SET puuid:Faker#KR1:KR = "abc123" EX 86400      │
│    - MongoDB: upsert player document                        │
└─────────────────────────────────────────────────────────────┘
           │
           ▼
┌─────────────────────────────────────────────────────────────┐
│ 6. CONTINUAR FLUJO                                          │
│    - Obtener summoner data (mismo flujo)                    │
│    - Obtener rank data (mismo flujo)                        │
│    - Agregar todos los datos                                │
│    - Construir embed                                        │
│    - Responder a Discord                                    │
└─────────────────────────────────────────────────────────────┘
```

---

## 4. Fuente de Verdad por Módulo

### Tabla de Fuentes de Verdad

| Módulo | Fuente Primaria | Fuente Secundaria | Lógica Local |
|--------|-----------------|-------------------|--------------|
| **Perfil** | Riot API (account-v1, summoner-v4, league-v4) | MongoDB (snapshot) | Agregación de datos |
| **Historial** | Riot API (match-v5) | MongoDB (partidas vistas) | Formateo, stats derivados |
| **Matchup** | Data Dragon (stats base) | MongoDB (análisis histórico futuro) | Comparación de stats, tips |
| **Cooldowns** | Data Dragon (champion.json) | Redis (caché) | Cálculo con CDR |
| **Build** | Data Dragon (items, runes) | MongoDB (builds populares futuro) | Selección por rol/matchup |

### Detalle por Módulo

#### Perfil / Rank / Historial

```
FUENTE DE VERDAD: Riot API (siempre actualizada)

Datos:
├── account-v1 → PUUID, Riot ID
├── summoner-v4 → Nivel, icono, fecha revisión
├── league-v4 → Rangos (Solo/Duo, Flex)
├── champion-mastery-v4 → Top campeones
└── match-v5 → Historial de partidas

Caché:
├── Redis: Datos volátiles (rank 10min, summoner 1h)
└── MongoDB: Snapshot para cuando API no disponible

Lógica local:
├── Calcular winrate
├── Determinar "main role" de últimas partidas
└── Calcular KDA promedio
```

#### Cooldowns

```
FUENTE DE VERDAD: Data Dragon (estático por parche)

Datos:
└── champion/{version}/data/es_MX/champion/{championName}.json
    └── spells[].cooldown[] (array por nivel de habilidad)

Caché:
├── Redis: Infinito hasta cambio de parche
└── MongoDB: Backup de datos estáticos

Lógica local:
├── Aplicar fórmula de CDR: cooldown_final = cooldown_base × (1 - CDR)
├── Mostrar cooldowns a nivel 1, 6, 11, 16 de ulti
└── Mostrar con CDR común (0%, 10%, 20%, 30%, 40%)
```

#### Matchups

```
FUENTE DE VERDAD: Data Dragon (stats base) + Lógica curada

Datos:
├── Data Dragon → Stats base de ambos campeones
│   ├── HP, armor, MR, AD, AS, range
│   └── Tipo de daño (AP/AD)
│
└── Base de datos curada (MVP: hardcoded, v2: MongoDB)
    └── Tips genéricos por tipo de matchup

Lógica local:
├── Comparar stats base (quién gana trades nivel 1)
├── Identificar power spikes (nivel 2, 3, 6)
├── Clasificar matchup: FAVORABLE / SKILL / DESFAVORABLE
└── Determinar win condition

NO usa datos de winrate real (requiere análisis masivo de partidas)
```

#### Builds

```
FUENTE DE VERDAD: Data Dragon + Lógica de recomendación

Datos MVP (estáticos):
├── Data Dragon → Items del parche actual
└── Builds predefinidas por rol (hardcoded)
    └── TOP: {mythic, boots, core1, core2, situational}

Datos v2 (dinámicos):
└── Análisis de partidas → Builds más usadas en alto elo

Lógica local:
├── Seleccionar build base por rol
├── Ajustar items situacionales por enemigos
│   ├── vs AP heavy → más MR
│   ├── vs AD heavy → más Armor
│   └── vs tanks → penetración/corte
└── Ordenar por gold efficiency
```

---

## 5. MVP Redefinido

### Alcance MVP (5 comandos)

| Comando | Complejidad | Prioridad | Sprint |
|---------|-------------|-----------|--------|
| `/perfil` | Media | P0 | 1 |
| `/historial` | Media | P0 | 1 |
| `/cooldown` | Baja | P1 | 2 |
| `/matchup` | Media | P1 | 2 |
| `/build` | Media | P2 | 3 |

### Fuera del MVP (Fase 2+)

| Comando | Razón de exclusión |
|---------|-------------------|
| `/analizar` (coach) | Requiere análisis de múltiples partidas, métricas complejas |
| `/live` (partida en vivo) | Requiere spectator API, polling constante |
| `/comparar` (2 jugadores) | Nice-to-have, no core |
| `/equipo` (analizar 5) | Complejidad alta, v2 |

### Definición de "Done" para MVP

- [ ] Bot conecta a Discord y responde a slash commands
- [ ] 5 comandos funcionando con datos reales de Riot API
- [ ] Caché funcionando (Redis + MongoDB)
- [ ] Rate limiting implementado y testeado
- [ ] Manejo de errores con mensajes amigables
- [ ] Embeds visuales con colores por tier
- [ ] Navegación básica con botones
- [ ] Soporte para región LAS
- [ ] Idioma español
- [ ] Documentación de uso

---

## 6. Especificación Funcional por Comando

### Comando: `/perfil`

```yaml
nombre: perfil
descripción: "Muestra el perfil completo de un jugador"

inputs:
  - name: invocador
    type: string
    required: true
    description: "Riot ID del jugador (Nombre#TAG)"
    autocomplete: false
    validation: 
      - regex: ^.{3,16}#.{3,5}$
      - ejemplo: "Faker#KR1"

  - name: region
    type: string
    required: false
    default: "LAS"
    choices: ["LAS", "LAN", "NA", "EUW", "EUNE", "KR", "BR"]

datos_consultados:
  1. account-v1:
     - endpoint: /riot/account/v1/accounts/by-riot-id/{gameName}/{tagLine}
     - obtiene: puuid
     - cache: 24h Redis

  2. summoner-v4:
     - endpoint: /lol/summoner/v4/summoners/by-puuid/{puuid}
     - obtiene: summonerId, summonerLevel, profileIconId
     - cache: 1h Redis

  3. league-v4:
     - endpoint: /lol/league/v4/entries/by-summoner/{summonerId}
     - obtiene: [{ queueType, tier, rank, lp, wins, losses }]
     - cache: 10min Redis

  4. champion-mastery-v4:
     - endpoint: /lol/champion-mastery/v4/champion-masteries/by-puuid/{puuid}/top?count=3
     - obtiene: [{ championId, championLevel, championPoints }]
     - cache: 1h Redis

logica_aplicada:
  - Calcular winrate: wins / (wins + losses) * 100
  - Determinar tier color para embed
  - Formatear LP con separador de miles
  - Obtener nombre de campeón desde Data Dragon

formato_respuesta:
  type: embed
  estructura:
    author: "{gameName}#{tagLine}"
    author_icon: profileIcon URL
    thumbnail: rank emblem URL
    color: tier_color (gold=#FFD700, plat=#00CED1, etc)
    
    fields:
      - name: "Nivel"
        value: "{summonerLevel}"
        inline: true
      
      - name: "Solo/Duo"
        value: "{tier} {rank} | {lp} LP"
        inline: true
      
      - name: "Winrate"
        value: "{winrate}% ({wins}W {losses}L)"
        inline: true
      
      - name: "Campeones Favoritos"
        value: |
          {champ1} - M{level} ({points})
          {champ2} - M{level} ({points})
          {champ3} - M{level} ({points})
        inline: false
    
    footer: "Región: {region} | Actualizado: hace X minutos"

botones:
  - id: "historial_{puuid}"
    label: "Ver Historial"
    style: PRIMARY
    emoji: "📜"

  - id: "refresh_{puuid}"
    label: "Actualizar"
    style: SECONDARY
    emoji: "🔄"

errores:
  - PLAYER_NOT_FOUND: "No encontré a **{riotId}** en {region}. Verificá el nombre y tag."
  - RATE_LIMIT: "Estoy procesando muchas solicitudes. Intentá de nuevo en unos segundos."
  - API_ERROR: "Riot API no responde. Intentá más tarde."
```

---

### Comando: `/historial`

```yaml
nombre: historial
descripción: "Muestra las últimas partidas de un jugador"

inputs:
  - name: invocador
    type: string
    required: true
    description: "Riot ID del jugador"
    validation: ^.{3,16}#.{3,5}$

  - name: cantidad
    type: integer
    required: false
    default: 5
    min: 1
    max: 10

  - name: region
    type: string
    required: false
    default: "LAS"

datos_consultados:
  1. Resolver PUUID (igual que /perfil)

  2. match-v5 (lista):
     - endpoint: /lol/match/v5/matches/by-puuid/{puuid}/ids?start=0&count={cantidad}
     - obtiene: ["LA2_123", "LA2_456", ...]
     - cache: 5min Redis

  3. match-v5 (detalle) - por cada match:
     - endpoint: /lol/match/v5/matches/{matchId}
     - obtiene: { info: { participants, gameDuration, ... } }
     - cache: Permanente MongoDB (partida inmutable)

logica_aplicada:
  - Filtrar participante por PUUID
  - Calcular KDA: (kills + assists) / max(deaths, 1)
  - Calcular CS/min: totalMinionsKilled / (gameDuration / 60)
  - Determinar rol jugado
  - Calcular "hace cuánto" fue la partida
  - Determinar victoria/derrota

formato_respuesta:
  type: embed
  estructura:
    title: "Historial de {gameName}"
    color: neutral (#2F3136)
    
    description: |
      Mostrando últimas {cantidad} partidas

    fields: # Repetir por cada partida
      - name: "{champion} - {resultado}"
        value: |
          **{kills}/{deaths}/{assists}** ({kda} KDA)
          {cs} CS ({csPerMin}/min) | {role}
          {queueType} | hace {tiempo}
        inline: false
    
    footer: "Página 1 de X"

botones:
  - id: "match_detail_{matchId}"
    label: "Ver Partida 1"
    style: SECONDARY
    row: 1 # Hasta 5 botones por fila

  - id: "history_prev_{puuid}_{page}"
    label: "◀ Anterior"
    style: PRIMARY
    disabled: true # Si es página 1
    row: 2

  - id: "history_next_{puuid}_{page}"
    label: "Siguiente ▶"
    style: PRIMARY
    row: 2

navegacion:
  - "Ver Partida" → Muestra embed detallado de esa partida
  - "Siguiente" → Carga siguientes 5 partidas
  - Timeout de botones: 5 minutos
```

---

### Comando: `/matchup`

```yaml
nombre: matchup
descripción: "Analiza el enfrentamiento entre dos campeones"

inputs:
  - name: tu_campeon
    type: string
    required: true
    description: "El campeón que vas a jugar"
    autocomplete: true # Lista de campeones

  - name: enemigo
    type: string
    required: true
    description: "El campeón enemigo"
    autocomplete: true

  - name: fase
    type: string
    required: false
    default: "early"
    choices: ["early", "mid", "late"]

datos_consultados:
  1. Data Dragon - Champion data (ambos campeones):
     - endpoint: /cdn/{version}/data/es_MX/champion/{championName}.json
     - obtiene: stats base, spells, tags (Fighter, Mage, etc)
     - cache: Infinito Redis (por parche)

logica_aplicada:
  - Comparar stats nivel 1:
    - HP, Armor, MR, AD, AS, Range
  - Determinar tipo de campeón:
    - Melee vs Ranged
    - AD vs AP
    - Early vs Late game (basado en scalings)
  - Clasificar matchup:
    - FAVORABLE: >60% advantage en stats relevantes
    - SKILL: 40-60%
    - DESFAVORABLE: <40%
  - Generar tips básicos:
    - Si ranged vs melee: "Aprovechá tu rango para pokear"
    - Si enemigo AD: "Considerá armadura temprana"
    - etc.
  - Identificar power spikes:
    - Nivel 2 (primera skill extra)
    - Nivel 6 (ultimate)
    - Nivel 11, 16 (mejoras de ulti)

formato_respuesta:
  type: embed
  estructura:
    title: "{tu_champion} vs {enemigo}"
    color: 
      FAVORABLE: #4CAF50 (verde)
      SKILL: #FFC107 (amarillo)
      DESFAVORABLE: #F44336 (rojo)
    
    thumbnail: tu_champion icon
    image: enemigo icon (o side-by-side)
    
    fields:
      - name: "Veredicto"
        value: "{FAVORABLE/SKILL/DESFAVORABLE}"
        inline: false
      
      - name: "Stats Nivel 1"
        value: |
          HP: {tu_hp} vs {enemy_hp} {emoji_comparacion}
          AD: {tu_ad} vs {enemy_ad} {emoji}
          Armor: {tu_armor} vs {enemy_armor} {emoji}
        inline: true
      
      - name: "Tipo de Matchup"
        value: "{melee_vs_ranged}, {ad_vs_ap}"
        inline: true
      
      - name: "Power Spikes"
        value: |
          Tu pico: Nivel {X}
          Su pico: Nivel {Y}
        inline: true
      
      - name: "Tips"
        value: |
          • {tip1}
          • {tip2}
          • {tip3}
        inline: false
    
    footer: "Parche {version} | Datos base de Data Dragon"

botones:
  - id: "cooldowns_{enemy_champion}"
    label: "Ver Cooldowns Enemigo"
    style: SECONDARY

  - id: "build_{tu_champion}_vs_{enemy}"
    label: "Build Recomendada"
    style: PRIMARY

errores:
  - CHAMPION_NOT_FOUND: "No reconozco el campeón **{name}**. Revisá la ortografía."
  - SAME_CHAMPION: "No podés hacer matchup contra vos mismo."
```

---

### Comando: `/cooldown`

```yaml
nombre: cooldown
descripción: "Muestra los cooldowns de las habilidades de un campeón"

inputs:
  - name: campeon
    type: string
    required: true
    description: "Nombre del campeón"
    autocomplete: true

  - name: cdr
    type: integer
    required: false
    default: 0
    choices: [0, 10, 20, 30, 40, 45]
    description: "% de Reducción de Cooldown"

datos_consultados:
  1. Data Dragon - Champion full data:
     - endpoint: /cdn/{version}/data/es_MX/champion/{championName}.json
     - obtiene: 
       - spells[0-3].cooldown (array por nivel)
       - spells[0-3].name
       - spells[0-3].description
     - cache: Infinito Redis (por parche)

logica_aplicada:
  - Para cada habilidad (Q, W, E, R):
    - Obtener cooldown base por nivel (array de 5 valores)
    - Aplicar CDR: cooldown_final = cooldown_base × (1 - CDR/100)
    - Redondear a 1 decimal
  - Formatear tiempos
  - Destacar cooldowns largos (>60s) vs cortos (<5s)

formato_respuesta:
  type: embed
  estructura:
    title: "Cooldowns de {championName}"
    thumbnail: champion icon
    color: champion_color (basado en clase)
    
    description: |
      CDR aplicado: **{cdr}%**
      Parche: {version}

    fields:
      - name: "Q - {spell_name}"
        value: |
          Base: {cd[1]}/{cd[2]}/{cd[3]}/{cd[4]}/{cd[5]}s
          Con {cdr}% CDR: {cd_reduced[1]}/{cd_reduced[5]}s
        inline: true
      
      - name: "W - {spell_name}"
        value: (mismo formato)
        inline: true
      
      - name: "E - {spell_name}"
        value: (mismo formato)
        inline: true
      
      - name: "R - {spell_name}"
        value: |
          Base: {cd[6]}/{cd[11]}/{cd[16]}s
          Con {cdr}% CDR: {cd_reduced}s
        inline: true
    
    footer: "Tip: Los cooldowns pueden variar por habilidad mejorada"

botones:
  - id: "cooldown_{champion}_10"
    label: "10% CDR"
    style: SECONDARY
  - id: "cooldown_{champion}_20"
    label: "20% CDR"
    style: SECONDARY
  - id: "cooldown_{champion}_40"
    label: "40% CDR"
    style: SECONDARY

errores:
  - CHAMPION_NOT_FOUND: "No encontré al campeón **{name}**."
```

---

### Comando: `/build`

```yaml
nombre: build
descripción: "Muestra la build recomendada para un campeón"

inputs:
  - name: campeon
    type: string
    required: true
    autocomplete: true

  - name: rol
    type: string
    required: false
    default: auto_detect
    choices: ["TOP", "JUNGLE", "MID", "ADC", "SUPPORT"]

  - name: vs
    type: string
    required: false
    description: "Campeón enemigo para adaptar build"
    autocomplete: true

datos_consultados:
  1. Data Dragon - Items:
     - endpoint: /cdn/{version}/data/es_MX/item.json
     - obtiene: { id: { name, description, gold, stats, tags } }
     - cache: Infinito Redis (por parche)

  2. Builds predefinidas (MVP: hardcoded):
     - Archivo local: builds/{championId}/{role}.json
     - Estructura: { mythic, boots, core, situational, runes }

logica_aplicada:
  - Determinar rol si no especificado:
    - Basado en tags del campeón (Marksman → ADC, Support → SUPPORT)
  - Cargar build base para rol
  - Si hay "vs" especificado:
    - Determinar tipo de daño enemigo (AP/AD)
    - Ajustar items situacionales:
      - vs AP: MR items (Maw, Spirit Visage)
      - vs AD: Armor items (Randuin's, Thornmail)
      - vs tanks: %HP damage, penetration
  - Calcular gold total de build completa
  - Obtener iconos de items desde Data Dragon

formato_respuesta:
  type: embed
  estructura:
    title: "Build para {championName} ({role})"
    thumbnail: champion icon
    color: role_color
    
    description: |
      {vs_info si aplica}
      Gold total estimado: **{total_gold}**

    fields:
      - name: "🗡️ Mítico"
        value: "{mythic_name}\n{mythic_stats}"
        inline: true
      
      - name: "👟 Botas"
        value: "{boots_name}"
        inline: true
      
      - name: "⚔️ Core Items"
        value: |
          1. {core1_name}
          2. {core2_name}
          3. {core3_name}
        inline: false
      
      - name: "🛡️ Situacionales"
        value: |
          vs AP: {mr_item}
          vs AD: {armor_item}
          vs Tanks: {pen_item}
        inline: false
      
      - name: "📜 Runas"
        value: |
          Principal: {keystone} ({tree1})
          Secundario: {tree2}
        inline: false
    
    image: build_path_image (si disponible)
    
    footer: "Parche {version} | Build estándar"

botones:
  - id: "build_{champion}_TOP"
    label: "TOP"
    style: role == TOP ? PRIMARY : SECONDARY
  - id: "build_{champion}_JG"
    label: "JG"
    style: SECONDARY
  - id: "build_{champion}_MID"
    label: "MID"
    style: SECONDARY
  # etc.

errores:
  - CHAMPION_NOT_FOUND: "No encontré al campeón **{name}**."
  - NO_BUILD_FOR_ROLE: "No tengo build de **{champion}** para **{role}**. Probá otro rol."
```

---

## Resumen de Cambios vs Arquitectura v1

| Aspecto | v1 | v2 (Refinada) |
|---------|----|----|
| Estructura | Por tipo (services, commands) | Por capa (core, integrations, discord) |
| Dominio | Mezclado con integrations | Aislado, sin dependencias |
| Caché | Descripción general | TTLs específicos por endpoint |
| Rate Limiting | Bottleneck básico | Configuración detallada con prioridades |
| Errores | Mención general | Jerarquía completa de errores custom |
| MVP | 6 comandos incluyendo coach | 5 comandos, coach en fase 2 |
| Specs | Lista de features | Especificación completa por comando |

---

*Arquitectura Refinada v2 - Eris Rift*
*Enero 2026*
