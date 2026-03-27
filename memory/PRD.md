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
| `/perfil` | Perfil completo de jugador | ✅ Mock |
| `/historial` | Últimas partidas | ✅ Mock |
| `/matchup` | Análisis de enfrentamiento | ✅ Mock |
| `/cooldown` | Cooldowns de habilidades | ✅ Mock |
| `/build` | Build recomendada | ✅ Mock |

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

**Archivos principales:**
- `src/discord/bot/index.js` - Entry point
- `src/discord/commands/*.js` - 5 comandos
- `src/integrations/riot/*.js` - Adapters Riot API
- `src/integrations/cache/*.js` - Cache Redis/Memory
- `src/shared/config/index.js` - Configuración
- `docs/SETUP.md` - Guía de instalación

## Backlog Priorizado

### P0 - Crítico (Próxima iteración)
- [ ] Integrar Riot API real en `/perfil`
- [ ] Integrar Riot API real en `/historial`
- [ ] Cachear respuestas en Redis/Memory

### P1 - Alta prioridad
- [ ] Integrar Data Dragon en `/matchup`
- [ ] Integrar Data Dragon en `/cooldown`
- [ ] Integrar Data Dragon en `/build`
- [ ] Implementar autocompletado con campeones reales

### P2 - Media prioridad
- [ ] Comando `/analizar` (coach básico)
- [ ] Botones interactivos funcionales
- [ ] Paginación de historial
- [ ] Soporte multi-región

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

1. Usuario provee DISCORD_TOKEN y DISCORD_CLIENT_ID
2. Registrar comandos con `yarn deploy:guild`
3. Probar bot con comandos mock
4. Continuar con integración real de Riot API
