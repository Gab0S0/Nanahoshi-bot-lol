# Eris Rift

Asistente competitivo premium para League of Legends en Discord.

## Requisitos

- Node.js 18+
- Discord Bot Token
- Riot API Key (para datos reales)
- MongoDB (opcional)
- Redis (opcional)

## Instalación

```bash
# 1. Instalar dependencias
yarn install

# 2. Configurar variables de entorno
cp .env.example .env
# Editar .env con tus credenciales

# 3. Registrar comandos en Discord
yarn deploy:guild    # Para desarrollo (instantáneo en tu servidor)
# o
yarn deploy          # Para producción (global, tarda ~1 hora)

# 4. Iniciar el bot
yarn start
# o para desarrollo con hot-reload:
yarn dev
```

## Comandos Disponibles (MVP)

| Comando | Descripción |
|---------|-------------|
| `/perfil <invocador>` | Muestra el perfil completo de un jugador |
| `/historial <invocador>` | Últimas partidas de un jugador |
| `/matchup <tu_campeon> <enemigo>` | Análisis de matchup |
| `/cooldown <campeon>` | Cooldowns de habilidades |
| `/build <campeon>` | Build recomendada |

## Estructura del Proyecto

```
src/
├── core/           # Dominio puro (entidades, servicios)
├── integrations/   # Riot API, Redis, MongoDB
├── discord/        # Bot, comandos, embeds
└── shared/         # Config, errores, utils
```

## Configuración de Discord Bot

1. Ve a [Discord Developer Portal](https://discord.com/developers/applications)
2. Crea una nueva aplicación
3. Ve a "Bot" y crea un bot
4. Copia el Token → `DISCORD_TOKEN`
5. Ve a "OAuth2" → copia Client ID → `DISCORD_CLIENT_ID`
6. Habilita los intents necesarios:
   - Presence Intent ❌ (no necesario)
   - Server Members Intent ❌ (no necesario)
   - Message Content Intent ❌ (usamos slash commands)
7. Genera URL de invitación:
   - OAuth2 > URL Generator
   - Scopes: `bot`, `applications.commands`
   - Bot Permissions: `Send Messages`, `Embed Links`, `Use Slash Commands`

## Licencia

MIT
