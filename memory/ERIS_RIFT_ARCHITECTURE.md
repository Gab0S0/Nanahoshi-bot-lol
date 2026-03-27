# Eris Rift - Arquitectura del Sistema

## Visión General

**Eris Rift** es un asistente competitivo premium para League of Legends en Discord. No es un bot de stats genérico, sino una herramienta de análisis táctico enfocada en utilidad real.

### Principios de Diseño
- **Datos oficiales**: Solo Riot API + Data Dragon, sin trampas ni datos ocultos
- **Parche actual**: Siempre sincronizado con la versión más reciente del juego
- **Portable**: Arquitectura agnóstica al hosting
- **Escalable**: Preparado para múltiples regiones, idiomas y plataformas (web/app)

---

## 1. Arquitectura de Carpetas

```
eris-rift/
├── src/
│   ├── bot/                          # Core del bot de Discord
│   │   ├── client.js                 # Cliente Discord extendido
│   │   ├── deploy-commands.js        # Script de registro de slash commands
│   │   └── index.js                  # Entry point del bot
│   │
│   ├── commands/                     # Slash commands organizados por módulo
│   │   ├── perfil/
│   │   │   └── perfil.js             # /perfil <invocador>
│   │   ├── historial/
│   │   │   └── partidas.js           # /partidas <invocador> [cantidad]
│   │   ├── matchup/
│   │   │   └── matchup.js            # /matchup <tu_campeon> <enemigo>
│   │   ├── cooldowns/
│   │   │   └── cooldowns.js          # /cooldowns <campeon>
│   │   ├── build/
│   │   │   └── build.js              # /build <campeon> [rol] [vs]
│   │   └── coach/
│   │       └── analizar.js           # /analizar <invocador>
│   │
│   ├── events/                       # Event handlers de Discord
│   │   ├── ready.js                  # Bot listo
│   │   ├── interactionCreate.js      # Handler de comandos
│   │   └── error.js                  # Manejo de errores
│   │
│   ├── handlers/                     # Loaders dinámicos
│   │   ├── commandHandler.js         # Carga automática de comandos
│   │   └── eventHandler.js           # Carga automática de eventos
│   │
│   ├── services/                     # Lógica de negocio
│   │   ├── riot/
│   │   │   ├── riotApi.js            # Cliente HTTP para Riot API
│   │   │   ├── accountService.js     # Riot ID → PUUID → Summoner
│   │   │   ├── matchService.js       # Historial y detalles de partidas
│   │   │   └── leagueService.js      # Rangos y estadísticas ranked
│   │   │
│   │   ├── data/
│   │   │   ├── dataDragonService.js  # CDN de assets estáticos
│   │   │   ├── championService.js    # Datos de campeones
│   │   │   ├── itemService.js        # Datos de objetos
│   │   │   └── patchService.js       # Detección automática de parche
│   │   │
│   │   ├── analysis/
│   │   │   ├── matchupAnalyzer.js    # Lógica de matchups
│   │   │   ├── buildRecommender.js   # Recomendaciones de builds
│   │   │   └── coachAnalyzer.js      # Análisis de rendimiento
│   │   │
│   │   └── cache/
│   │       ├── cacheManager.js       # Abstracción de caché (Redis/Memory)
│   │       └── mongoStore.js         # Persistencia en MongoDB
│   │
│   ├── embeds/                       # Templates de embeds de Discord
│   │   ├── profileEmbed.js           # Embed de perfil de jugador
│   │   ├── matchEmbed.js             # Embed de partida
│   │   ├── matchupEmbed.js           # Embed de matchup
│   │   ├── cooldownEmbed.js          # Embed de cooldowns
│   │   ├── buildEmbed.js             # Embed de build
│   │   └── coachEmbed.js             # Embed de análisis
│   │
│   ├── utils/                        # Utilidades compartidas
│   │   ├── constants.js              # Constantes del juego (roles, queues)
│   │   ├── formatters.js             # Formateo de datos para Discord
│   │   ├── validators.js             # Validación de inputs
│   │   ├── logger.js                 # Sistema de logging
│   │   └── i18n.js                   # Sistema de internacionalización
│   │
│   ├── models/                       # Modelos MongoDB
│   │   ├── Player.js                 # Cache de jugadores
│   │   ├── Match.js                  # Cache de partidas
│   │   └── ServerConfig.js           # Configuración por servidor Discord
│   │
│   └── config/
│       ├── index.js                  # Carga de configuración
│       ├── regions.js                # Mapeo de regiones Riot
│       └── locales/                  # Archivos de traducción
│           ├── es.json
│           └── en.json
│
├── tests/                            # Tests unitarios e integración
│   ├── services/
│   └── commands/
│
├── docs/                             # Documentación
│   └── API.md
│
├── .env.example                      # Variables de entorno requeridas
├── package.json
├── docker-compose.yml                # Para desarrollo local
├── Dockerfile                        # Para despliegue
└── README.md
```

---

## 2. Estructura de Módulos

### Módulo 1: Perfil de Jugador
**Comando**: `/perfil <riot_id>`

| Dato | Fuente API | Caché |
|------|------------|-------|
| Riot ID | account-v1 | 24h |
| Nivel de invocador | summoner-v4 | 1h |
| Rango actual | league-v4 | 15min |
| Winrate | league-v4 | 15min |
| Campeones más jugados | champion-mastery-v4 | 1h |

### Módulo 2: Historial de Partidas
**Comando**: `/partidas <riot_id> [cantidad]`

| Dato | Fuente API | Caché |
|------|------------|-------|
| Lista de match IDs | match-v5 | 5min |
| Detalles de partida | match-v5 | Permanente |
| KDA, CS, visión | match-v5 | Permanente |

### Módulo 3: Matchup Assistant
**Comando**: `/matchup <tu_campeon> <enemigo>`

| Dato | Fuente | Caché |
|------|--------|-------|
| Stats base campeones | Data Dragon | Por parche |
| Tips de matchup | Base de datos curada | Permanente |
| Winrate histórico | Análisis de partidas | 24h |

### Módulo 4: Cooldowns Informativos
**Comando**: `/cooldowns <campeon> [nivel_ult]`

| Dato | Fuente | Caché |
|------|--------|-------|
| Cooldowns por habilidad | Data Dragon | Por parche |
| Cooldown base ulti | Data Dragon | Por parche |
| Reducción por nivel | Cálculo local | N/A |

### Módulo 5: Build Adaptativa
**Comando**: `/build <campeon> [rol] [vs_campeon]`

| Dato | Fuente | Caché |
|------|--------|-------|
| Items del parche | Data Dragon | Por parche |
| Builds populares | Análisis de partidas altas elos | 6h |
| Runas recomendadas | Análisis de partidas | 6h |

### Módulo 6: Coach (Análisis Básico)
**Comando**: `/analizar <riot_id>`

| Dato | Fuente | Caché |
|------|--------|-------|
| CS/min promedio | match-v5 (últimas 20) | 1h |
| Visión score promedio | match-v5 | 1h |
| Participación en kills | match-v5 | 1h |
| Consistencia de roles | match-v5 | 1h |

---

## 3. Flujo de Datos

```
┌─────────────────────────────────────────────────────────────────────┐
│                         USUARIO DISCORD                             │
│                    /perfil Faker#KR1                                │
└─────────────────────────────────┬───────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      DISCORD.JS CLIENT                              │
│  interactionCreate → commandHandler → commands/perfil/perfil.js     │
└─────────────────────────────────┬───────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      CAPA DE SERVICIOS                              │
│                                                                     │
│  ┌─────────────────┐    ┌─────────────────┐    ┌────────────────┐  │
│  │  accountService │───▶│   cacheManager  │◀───│  mongoStore    │  │
│  │                 │    │    (Redis)      │    │  (MongoDB)     │  │
│  └────────┬────────┘    └────────┬────────┘    └────────────────┘  │
│           │                      │                                  │
│           │ CACHE MISS           │ CACHE HIT                        │
│           ▼                      ▼                                  │
│  ┌─────────────────┐    ┌─────────────────┐                        │
│  │    riotApi      │    │  Retorna datos  │                        │
│  │   (HTTP Client) │    │    cacheados    │                        │
│  └────────┬────────┘    └────────┬────────┘                        │
│           │                      │                                  │
└───────────┼──────────────────────┼──────────────────────────────────┘
            │                      │
            ▼                      │
┌─────────────────────────────────────────────────────────────────────┐
│                        RIOT GAMES API                               │
│                                                                     │
│  americas.api.riotgames.com/riot/account/v1/accounts/by-riot-id/    │
│  la2.api.riotgames.com/lol/summoner/v4/summoners/by-puuid/          │
│  la2.api.riotgames.com/lol/league/v4/entries/by-summoner/           │
│                                                                     │
└─────────────────────────────────┬───────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      PROCESAMIENTO                                  │
│                                                                     │
│  riotApi response → accountService.normalize() → cacheManager.set() │
│                                                                     │
└─────────────────────────────────┬───────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      CAPA DE EMBEDS                                 │
│                                                                     │
│  profileEmbed.create(playerData) → Discord.EmbedBuilder            │
│  - Icono de invocador                                              │
│  - Rango con emblema                                                │
│  - Estadísticas formateadas                                         │
│  - Colores según tier                                               │
│                                                                     │
└─────────────────────────────────┬───────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      RESPUESTA DISCORD                              │
│                                                                     │
│  interaction.reply({ embeds: [profileEmbed], ephemeral: false })    │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 4. APIs y Endpoints

### Riot Account API (Identificación)
**Base URL**: `https://{routing}.api.riotgames.com`

| Routing | Regiones |
|---------|----------|
| americas | NA, BR, LAN, LAS, OCE |
| europe | EUW, EUNE, TR, RU |
| asia | KR, JP |

```
GET /riot/account/v1/accounts/by-riot-id/{gameName}/{tagLine}
→ { puuid, gameName, tagLine }
```

### Summoner API (Datos de Invocador)
**Base URL**: `https://{region}.api.riotgames.com`

| Región LAS | Platform |
|------------|----------|
| LAS | la2 |

```
GET /lol/summoner/v4/summoners/by-puuid/{puuid}
→ { id, accountId, puuid, profileIconId, revisionDate, summonerLevel }
```

### League API (Ranked)
```
GET /lol/league/v4/entries/by-summoner/{summonerId}
→ [{ queueType, tier, rank, leaguePoints, wins, losses }]
```

### Match API (Partidas)
**Base URL**: `https://{routing}.api.riotgames.com`

```
GET /lol/match/v5/matches/by-puuid/{puuid}/ids?start=0&count=20
→ ["LA2_123456789", "LA2_987654321", ...]

GET /lol/match/v5/matches/{matchId}
→ { metadata, info: { participants, teams, gameDuration, ... } }
```

### Champion Mastery API
```
GET /lol/champion-mastery/v4/champion-masteries/by-puuid/{puuid}/top?count=5
→ [{ championId, championLevel, championPoints }]
```

### Data Dragon (Assets Estáticos)
**Base URL**: `https://ddragon.leagueoflegends.com`

```
GET /api/versions.json
→ ["15.1.1", "15.0.1", ...]  (primer elemento = parche actual)

GET /cdn/{version}/data/es_MX/champion.json
→ { data: { Aatrox: {...}, Ahri: {...}, ... } }

GET /cdn/{version}/data/es_MX/item.json
→ { data: { 1001: { name: "Botas", ... }, ... } }

GET /cdn/{version}/img/champion/{championName}.png
→ Imagen del campeón

GET /cdn/{version}/img/profileicon/{iconId}.png
→ Icono de invocador
```

---

## 5. Manejo Automático del Parche

### Estrategia de Sincronización

```javascript
// patchService.js - Pseudocódigo

class PatchService {
  constructor(redis) {
    this.redis = redis;
    this.PATCH_KEY = 'eris:current_patch';
    this.CHECK_INTERVAL = 30 * 60 * 1000; // 30 minutos
  }

  async getCurrentPatch() {
    // 1. Intentar obtener de cache
    let patch = await this.redis.get(this.PATCH_KEY);
    if (patch) return patch;

    // 2. Obtener de Data Dragon
    patch = await this.fetchLatestPatch();
    await this.redis.setex(this.PATCH_KEY, 1800, patch); // 30 min TTL
    
    return patch;
  }

  async fetchLatestPatch() {
    const response = await fetch('https://ddragon.leagueoflegends.com/api/versions.json');
    const versions = await response.json();
    return versions[0]; // Primera versión = más reciente
  }

  // Ejecutar al iniciar el bot y cada 30 minutos
  async startPatchWatcher() {
    setInterval(async () => {
      const newPatch = await this.fetchLatestPatch();
      const currentPatch = await this.redis.get(this.PATCH_KEY);
      
      if (newPatch !== currentPatch) {
        await this.onPatchUpdate(newPatch, currentPatch);
      }
    }, this.CHECK_INTERVAL);
  }

  async onPatchUpdate(newPatch, oldPatch) {
    // 1. Actualizar cache de parche
    await this.redis.setex(this.PATCH_KEY, 1800, newPatch);
    
    // 2. Invalidar caches dependientes del parche
    await this.invalidateGameDataCaches();
    
    // 3. Pre-cargar nuevos datos
    await this.preloadChampionData(newPatch);
    await this.preloadItemData(newPatch);
    
    // 4. Log del cambio
    logger.info(`Parche actualizado: ${oldPatch} → ${newPatch}`);
  }
}
```

### Política de Caché por Tipo de Dato

| Tipo de Dato | TTL Redis | Persistencia MongoDB | Invalidación |
|--------------|-----------|---------------------|--------------|
| Parche actual | 30 min | No | Check periódico |
| Datos de campeones | Infinito (hasta nuevo parche) | Sí (versionado) | Cambio de parche |
| Datos de items | Infinito (hasta nuevo parche) | Sí (versionado) | Cambio de parche |
| PUUID de jugador | 24 horas | Sí | Manual |
| Datos de invocador | 1 hora | Sí | Expiración |
| Rango actual | 15 minutos | Sí | Expiración |
| Match IDs | 5 minutos | No | Expiración |
| Detalles de partida | Infinito | Sí | Nunca (inmutable) |

---

## 6. Plan de Desarrollo por Fases

### Fase 1: MVP (4-6 semanas)

**Objetivo**: Bot funcional con comandos básicos

#### Sprint 1: Infraestructura Base
- [ ] Setup proyecto Node.js + Discord.js v14
- [ ] Sistema de handlers (comandos, eventos)
- [ ] Cliente Riot API con rate limiting
- [ ] Conexión MongoDB + Redis
- [ ] Sistema de logging
- [ ] Variables de entorno

#### Sprint 2: Servicios Core
- [ ] patchService (detección automática de parche)
- [ ] dataDragonService (campeones, items, iconos)
- [ ] accountService (Riot ID → PUUID → Summoner)
- [ ] cacheManager (Redis + fallback memory)

#### Sprint 3: Comandos Básicos
- [ ] `/perfil` - Perfil de jugador con rango
- [ ] `/partidas` - Últimas 5-10 partidas
- [ ] `/cooldowns` - Cooldowns de habilidades

#### Sprint 4: Comandos Avanzados MVP
- [ ] `/matchup` - Comparación básica de stats
- [ ] `/build` - Build estática por rol
- [ ] `/analizar` - Métricas básicas (CS, KDA, visión)

#### Entregables MVP
- Bot desplegable
- 6 comandos funcionales
- Documentación de uso
- Tests básicos

---

### Fase 2: v2.0 - Inteligencia (4-6 semanas)

**Objetivo**: Análisis más profundo y personalizado

#### Mejoras de Análisis
- [ ] Matchup dinámico basado en datos reales
- [ ] Build adaptativa según enemigos
- [ ] Análisis de tendencias (mejora/empeora)
- [ ] Detección de main role y off-role

#### Multiregión
- [ ] Soporte para todas las regiones
- [ ] Auto-detección de región por Riot ID
- [ ] Manejo de rate limits por región

#### Internacionalización
- [ ] Sistema i18n completo
- [ ] Traducciones: ES, EN
- [ ] Configuración por servidor Discord

#### UX Mejorada
- [ ] Botones interactivos (ver más partidas)
- [ ] Menús de selección (elegir campeón)
- [ ] Paginación de resultados
- [ ] Autocompletado de nombres de campeones

---

### Fase 3: v3.0 - Plataforma (6-8 semanas)

**Objetivo**: Expandir a web y mobile

#### API REST
- [ ] Endpoints públicos para datos
- [ ] Autenticación con Discord OAuth
- [ ] Rate limiting por usuario

#### Dashboard Web
- [ ] Perfil de jugador extendido
- [ ] Gráficos de progresión
- [ ] Historial completo
- [ ] Builds guardadas

#### Funcionalidades Premium
- [ ] Alertas de cambio de rango
- [ ] Tracking de rivales
- [ ] Análisis de equipo completo
- [ ] Exportar datos

#### Integraciones
- [ ] Webhooks para notificaciones
- [ ] API para otros bots
- [ ] Integración con streamers (OBS overlay)

---

## Diagramas Adicionales

### Diagrama de Componentes

```
┌──────────────────────────────────────────────────────────────────┐
│                          ERIS RIFT                               │
│                                                                  │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌────────────┐ │
│  │  Discord   │  │   Riot     │  │   Data     │  │   Cache    │ │
│  │  Gateway   │  │   API      │  │   Dragon   │  │   Layer    │ │
│  └─────┬──────┘  └─────┬──────┘  └─────┬──────┘  └─────┬──────┘ │
│        │               │               │               │         │
│        ▼               ▼               ▼               ▼         │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │                    SERVICE LAYER                            ││
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐       ││
│  │  │ Account  │ │  Match   │ │ Champion │ │ Analysis │       ││
│  │  │ Service  │ │ Service  │ │ Service  │ │ Service  │       ││
│  │  └──────────┘ └──────────┘ └──────────┘ └──────────┘       ││
│  └─────────────────────────────────────────────────────────────┘│
│        │                                                         │
│        ▼                                                         │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │                    COMMAND LAYER                            ││
│  │  /perfil  /partidas  /matchup  /cooldowns  /build  /analizar││
│  └─────────────────────────────────────────────────────────────┘│
│        │                                                         │
│        ▼                                                         │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │                    EMBED LAYER                              ││
│  │  Formateo visual premium para Discord                       ││
│  └─────────────────────────────────────────────────────────────┘│
└──────────────────────────────────────────────────────────────────┘
```

### Modelo de Datos MongoDB

```javascript
// Player Collection
{
  _id: ObjectId,
  puuid: String,           // Identificador único Riot
  riotId: {
    gameName: String,      // "Faker"
    tagLine: String        // "KR1"
  },
  summonerId: String,
  region: String,          // "LAS"
  profileIconId: Number,
  summonerLevel: Number,
  lastUpdated: Date,
  
  // Datos cacheados
  ranks: [{
    queueType: String,     // "RANKED_SOLO_5x5"
    tier: String,          // "DIAMOND"
    rank: String,          // "II"
    lp: Number,
    wins: Number,
    losses: Number,
    updatedAt: Date
  }],
  
  topChampions: [{
    championId: Number,
    championLevel: Number,
    championPoints: Number
  }]
}

// Match Collection
{
  _id: ObjectId,
  matchId: String,         // "LA2_123456789"
  region: String,
  gameCreation: Date,
  gameDuration: Number,
  gameMode: String,
  gameVersion: String,     // Parche
  
  participants: [{
    puuid: String,
    championId: Number,
    championName: String,
    teamId: Number,
    win: Boolean,
    kills: Number,
    deaths: Number,
    assists: Number,
    cs: Number,
    visionScore: Number,
    items: [Number],
    summoners: [Number],
    runes: Object
  }],
  
  teams: [{
    teamId: Number,
    win: Boolean,
    objectives: Object
  }]
}

// ServerConfig Collection (configuración por servidor Discord)
{
  _id: ObjectId,
  guildId: String,
  language: String,        // "es" | "en"
  defaultRegion: String,   // "LAS"
  adminRoles: [String],
  features: {
    matchAlerts: Boolean,
    rankChanges: Boolean
  },
  createdAt: Date,
  updatedAt: Date
}
```

---

## Variables de Entorno Requeridas

```env
# Discord
DISCORD_TOKEN=
DISCORD_CLIENT_ID=
DISCORD_GUILD_ID=          # Para desarrollo (comandos de guild)

# Riot Games
RIOT_API_KEY=

# Base de Datos
MONGO_URL=
DB_NAME=eris_rift

# Redis
REDIS_URL=redis://localhost:6379

# Configuración
DEFAULT_REGION=LAS
DEFAULT_LANGUAGE=es
LOG_LEVEL=info
NODE_ENV=development
```

---

## Rate Limiting de Riot API

### Límites (Development Key)
- **20 requests / 1 segundo**
- **100 requests / 2 minutos**

### Estrategia de Manejo

```javascript
// riotApi.js - Rate Limiter
class RiotApiClient {
  constructor() {
    this.limiter = new Bottleneck({
      reservoir: 20,           // 20 requests
      reservoirRefreshAmount: 20,
      reservoirRefreshInterval: 1000, // por segundo
      maxConcurrent: 10,
      minTime: 50              // 50ms mínimo entre requests
    });
  }

  async request(endpoint) {
    return this.limiter.schedule(() => 
      fetch(endpoint, { headers: { 'X-Riot-Token': process.env.RIOT_API_KEY }})
    );
  }
}
```

---

## Consideraciones de Escalabilidad

### Para Producción (Production Key)
1. **Rate limits aumentados**: ~3000 req/min
2. **Redis Cluster** para caché distribuido
3. **MongoDB ReplicaSet** para alta disponibilidad
4. **Load Balancer** para múltiples instancias del bot
5. **Sharding de Discord.js** para +2500 servidores

### Preparación para Web/App
1. **API REST separada**: NestJS o Fastify
2. **Autenticación**: Discord OAuth2 + JWT
3. **CDN**: Para assets estáticos
4. **WebSockets**: Para actualizaciones en tiempo real

---

## Próximos Pasos

1. **Confirmar arquitectura** - ¿Algún ajuste necesario?
2. **Obtener Riot API Key** - developer.riotgames.com
3. **Crear bot en Discord** - discord.com/developers
4. **Iniciar Sprint 1** - Setup de infraestructura

---

*Documento creado para Eris Rift v1.0 MVP*
*Última actualización: Enero 2026*
