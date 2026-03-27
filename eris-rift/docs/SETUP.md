# Eris Rift - Guía de Instalación Local

## Requisitos Previos

- **Node.js 18+** - [Descargar](https://nodejs.org/)
- **Cuenta de Discord Developer** - [Portal](https://discord.com/developers/applications)
- **API Key de Riot Games** (para datos reales) - [Portal](https://developer.riotgames.com/)

---

## Paso 1: Crear Bot en Discord

1. Ve a [Discord Developer Portal](https://discord.com/developers/applications)
2. Click en **"New Application"** → Nombre: `Eris Rift`
3. Ve a **Bot** en el menú lateral
4. Click en **"Add Bot"** → Confirmar
5. En **Token**, click **"Reset Token"** → Copiar el token
6. **IMPORTANTE**: Guarda este token, solo se muestra una vez

### Configurar Permisos del Bot

En la sección **Bot**:
- `Public Bot`: ❌ (opcional, desactivar si es privado)
- `Presence Intent`: ❌ No necesario
- `Server Members Intent`: ❌ No necesario  
- `Message Content Intent`: ❌ No necesario (usamos slash commands)

---

## Paso 2: Invitar el Bot a tu Servidor

1. Ve a **OAuth2** > **URL Generator**
2. Selecciona scopes:
   - ✅ `bot`
   - ✅ `applications.commands`
3. Selecciona permisos de bot:
   - ✅ `Send Messages`
   - ✅ `Embed Links`
   - ✅ `Use Slash Commands`
4. Copia la URL generada y ábrela en tu navegador
5. Selecciona tu servidor y autoriza

---

## Paso 3: Obtener IDs Necesarios

### Client ID
1. Ve a **OAuth2** en el menú lateral
2. Copia el **Client ID**

### Guild ID (Server ID)
1. En Discord, activa **Developer Mode**:
   - Settings > Advanced > Developer Mode: ON
2. Click derecho en tu servidor → **"Copy Server ID"**

---

## Paso 4: Configurar el Proyecto

```bash
# 1. Ir al directorio del proyecto
cd /app/eris-rift

# 2. Copiar archivo de entorno
cp .env.example .env

# 3. Editar .env con tus credenciales
nano .env
# o
vim .env
```

### Contenido mínimo del .env:

```env
# Discord (REQUERIDO)
DISCORD_TOKEN=tu_token_aqui
DISCORD_CLIENT_ID=tu_client_id_aqui
DISCORD_GUILD_ID=tu_guild_id_aqui

# Riot Games (OPCIONAL para mock)
RIOT_API_KEY=

# Configuración
DEFAULT_REGION=LAS
DEFAULT_LANGUAGE=es
LOG_LEVEL=info
NODE_ENV=development
```

---

## Paso 5: Registrar Comandos

```bash
# Registrar comandos en tu servidor (instantáneo)
yarn deploy:guild

# O registrar globalmente (tarda ~1 hora)
yarn deploy
```

Deberías ver:

```
Cargando 5 comandos...
  ✓ /perfil
  ✓ /historial
  ✓ /matchup
  ✓ /cooldown
  ✓ /build
✓ Comandos registrados en guild (instantáneo)
```

---

## Paso 6: Iniciar el Bot

```bash
# Modo normal
yarn start

# Modo desarrollo (hot reload)
yarn dev
```

Deberías ver:

```
═══════════════════════════════════════════
         ERIS RIFT - Bot Iniciado          
═══════════════════════════════════════════
Usuario: ErisRift#1234
Servidores: 1
Comandos: 5
═══════════════════════════════════════════
```

---

## Paso 7: Probar el Bot

En Discord, escribe:

```
/perfil invocador:Faker#KR1
/historial invocador:Test#LAS
/matchup tu_campeon:Yasuo enemigo:Zed
/cooldown campeon:Ahri
/build campeon:Jinx rol:ADC
```

Los comandos responderán con **datos mock** (de prueba).

---

## Troubleshooting

### "TOKEN_INVALID"
- Verificá que copiaste el token completo
- Regenerá el token en Discord Developer Portal

### "Missing Access"
- El bot no tiene permisos en el servidor
- Reinvitá el bot con los permisos correctos

### Comandos no aparecen
- Ejecutá `yarn deploy:guild` nuevamente
- Esperá unos segundos y recargá Discord (Ctrl+R)

### "Missing required parameter"
- Los slash commands pueden tardar en sincronizar
- Probá salir y entrar al servidor

---

## Estructura del Proyecto

```
eris-rift/
├── src/
│   ├── core/               # Dominio (vacío en Fase 1)
│   ├── discord/
│   │   ├── bot/            # Cliente y entry point
│   │   ├── commands/       # 5 comandos slash
│   │   └── handlers/       # Event handlers
│   ├── integrations/       # Riot API, Cache, MongoDB (preparado)
│   └── shared/             # Config, errores, logger
├── .env                    # Tus credenciales (no commitear)
├── .env.example            # Template de credenciales
└── package.json
```

---

## Próximos Pasos

1. ✅ Bot funcionando con datos mock
2. ⏳ Fase 2: Integrar Riot API para `/perfil` y `/historial`
3. ⏳ Fase 3: Integrar Data Dragon para `/matchup`, `/cooldown`, `/build`

---

*Última actualización: Enero 2026*
