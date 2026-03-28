# Eris Rift - PRD & Progress

## Problema Original

Crear un bot de Discord para League of Legends llamado "Eris Rift":
- Asistente competitivo premium (no solo stats)
- Basado en datos del parche actual
- Solo datos oficiales de Riot API
- Enfocado en utilidad real (matchups, builds, análisis)
- Arquitectura modular y escalable

## User Personas

1. **Jugador Competitivo** - Busca mejorar su juego con análisis de matchups y builds óptimas
2. **Jugador Casual** - Quiere información rápida sobre su perfil y partidas
3. **Coach/Analista** - Necesita datos para analizar rendimiento de jugadores

## Arquitectura (V2)

```
src/
├── core/           # Dominio puro (entidades, servicios, ports)
├── integrations/   # Riot API, Data Dragon, Redis, MongoDB
├── discord/        # Bot, comandos, embeds, handlers
└── shared/         # Config, errores, logger, i18n
```

## Requisitos Core (Estáticos)

### MVP - 5 Comandos
| Comando | Descripción | Estado |
|---------|-------------|--------|
| `/perfil` | Perfil completo de jugador | ✅ **RIOT API REAL + RANK** |
| `/historial` | Últimas partidas | ✅ **RIOT API REAL** |
| `/matchup` | Análisis de enfrentamiento | ✅ **DATA DRAGON** |
| `/cooldown` | Cooldowns de habilidades | ✅ **DATA DRAGON** |
| `/build` | Build recomendada | ⏸️ **CONGELADO (mantenimiento)** |

### Fase 2 (Backlog)
| Comando | Prioridad |
|---------|-----------|
| `/analizar` (coach) | P1 |
| `/live` (partida en vivo) | P2 |
| `/comparar` (2 jugadores) | P2 |

## Implementado (Cronológico)

### 2026-01-XX - Fase 1: Scaffolding

**Completado:**
- [x] Estructura de carpetas según arquitectura V2
- [x] Configuración Node.js + discord.js v14
- [x] Sistema de handlers (comandos, eventos, botones, autocomplete)
- [x] 5 comandos slash con respuestas mock
- [x] Sistema de logging (Winston)
- [x] Manejo de errores estructurado
- [x] Preparación de integraciones:
  - [x] RiotApiClient con rate limiting (Bottleneck)
  - [x] Adapters para Riot API (account, summoner, league, match)
  - [x] DataDragonClient + PatchService
  - [x] CacheManager (Redis + Memory fallback)
  - [x] MongoDB repositories (players, matches)
- [x] Container de dependencias (DI)
- [x] i18n preparado (español)
- [x] Documentación de setup

### 2026-01-XX - Fase 2: Integración Riot API (/perfil, /historial)

**Completado:**
- [x] ProfileService - Servicio de dominio para perfiles
- [x] HistoryService - Servicio de dominio para historial
- [x] Integración real con Riot API:
  - [x] account-v1 (Riot ID → PUUID)
  - [x] summoner-v4 (nivel, icono)
  - [x] league-v4 (rango, LP, winrate)
  - [x] champion-mastery-v4 (campeones favoritos)
  - [x] match-v5 (historial de partidas)
- [x] Caché con TTLs según arquitectura:
  - [x] PUUID: 24h
  - [x] Summoner: 1h
  - [x] Ranks: 10min
  - [x] Match list: 5min
  - [x] Match details: 7 días (inmutable)
- [x] Manejo de errores (PlayerNotFound, RateLimit)
- [x] Respuestas en español
- [x] Documentación de Riot API

**Archivos principales:**
- `src/core/services/ProfileService.js` - Lógica de perfil
- `src/core/services/HistoryService.js` - Lógica de historial
- `src/discord/commands/perfil.js` - Comando actualizado
- `src/discord/commands/historial.js` - Comando actualizado
- `docs/RIOT_API.md` - Guía de integración

### 2026-02-XX - Fase 3: /matchup, /cooldown, /build con Data Dragon

**Completado:**
- [x] MatchupService integrado con Data Dragon (stats comparativos)
- [x] CooldownService integrado con Data Dragon (CDs reales por nivel + CDR)
- [x] BuildService reescrito con builds curadas (`builds.js`)
- [x] 27 campeones con builds curadas + arquetipos de fallback
- [x] Resolución de items contra Data Dragon: nombre localizado, gold, icono
- [x] Embed limpio: Core / Botas / Situacionales (vs Tanque, vs Burst) / Runas / Playstyle
- [x] Botones de rol funcionales para cambiar build
- [x] Eliminada lógica genérica vieja del BuildService
- [x] Deduplicación: buttonHandler importa embed/buttons desde build.js
- [x] 100% de ITEM_IDS verificados contra Data Dragon v16.6.1

**Archivos principales:**
- `src/core/data/builds.js` - Builds curadas (27 campeones + 8 arquetipos + ITEM_IDS)
- `src/core/services/BuildService.js` - Resolución curada → Data Dragon
- `src/discord/commands/build.js` - Embed + exportaciones compartidas
- `src/discord/handlers/buttonHandler.js` - Usa imports de build.js

## Backlog Priorizado

### P0 - Crítico (Completado)
- [x] Integrar Riot API real en `/perfil`
- [x] Integrar Riot API real en `/historial`
- [x] Cachear respuestas en Redis/Memory
- [x] Recuperar Elo/Rank via summoner-v4 id -> league-v4
- [x] Congelar `/build` temporalmente

### P1 - Alta prioridad
- [x] Integrar Data Dragon en `/matchup`
- [x] Integrar Data Dragon en `/cooldown`
- [x] Integrar Data Dragon en `/build` (builds curadas - CONGELADO)
- [ ] Implementar autocompletado con campeones reales
- [ ] MongoDB: persistir preferencias/perfiles de usuarios
- [ ] Redis: cache real para Riot API y Data Dragon

### P2 - Media prioridad
- [ ] Comando `/analizar` (coach basico)
- [ ] Paginación de historial
- [ ] Soporte multi-region
- [ ] Reactivar /build con builds mejoradas

### P3 - Baja prioridad
- [ ] Soporte multi-idioma (EN)
- [ ] Dashboard web
- [ ] Webhooks de alertas

## Configuración Requerida

```env
DISCORD_TOKEN=      # Requerido
DISCORD_CLIENT_ID=  # Requerido
DISCORD_GUILD_ID=   # Para desarrollo
RIOT_API_KEY=       # Para datos reales
MONGO_URL=          # Opcional
REDIS_URL=          # Opcional
```

## Próximos Pasos

1. Probar `/perfil` - verificar si el rank aparece con summoner-v4 id
2. Verificar `/build` muestra mensaje de mantenimiento
3. Verificar `/matchup` ya no tiene botón de build
4. Conectar MongoDB para persistencia
5. Implementar comando `/analizar` (coach)
