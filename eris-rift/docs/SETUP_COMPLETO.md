# Eris Rift - Guía Completa de Setup Local

## Tiempo estimado: 10-15 minutos

---

## PASO 1: Crear Aplicación en Discord Developer Portal

### 1.1 Acceder al Portal
1. Abrí https://discord.com/developers/applications
2. Iniciá sesión con tu cuenta de Discord
3. Click en el botón azul **"New Application"** (arriba a la derecha)

### 1.2 Configurar la Aplicación
1. **Name**: `Eris Rift` (o el nombre que prefieras)
2. Aceptá los términos de servicio
3. Click **"Create"**

### 1.3 Obtener el CLIENT ID
1. Estás en la pestaña **"General Information"**
2. Buscá **"Application ID"** (también llamado Client ID)
3. Click en **"Copy"**
4. **Guardá este valor** → `DISCORD_CLIENT_ID`

```
Ejemplo: 1234567890123456789
```

---

## PASO 2: Crear el Bot

### 2.1 Ir a la sección Bot
1. En el menú lateral izquierdo, click en **"Bot"**
2. Click en **"Add Bot"**
3. Confirmá clickeando **"Yes, do it!"**

### 2.2 Obtener el TOKEN
1. En la sección **"Token"**, click en **"Reset Token"**
2. Confirmá la acción (puede pedir tu contraseña o 2FA)
3. Click en **"Copy"** para copiar el token
4. **IMPORTANTE**: Guardá este token en un lugar seguro. Solo se muestra UNA vez.

```
Ejemplo: MTIzNDU2Nzg5MDEyMzQ1Njc4OQ.XXXXXX.XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
```

**⚠️ NUNCA compartas este token ni lo subas a GitHub**

### 2.3 Configurar el Bot
En la misma página de Bot, configurá:

**Username**: Podés cambiar el nombre del bot si querés

**Public Bot**: 
- ✅ ON si querés que otros puedan invitarlo
- ❌ OFF si solo lo usás vos (recomendado para desarrollo)

---

## PASO 3: Configurar Intents

### 3.1 Privileged Gateway Intents
En la sección de Bot, bajá hasta **"Privileged Gateway Intents"**

Configurá todo en **OFF** (no los necesitamos):

```
❌ Presence Intent          → OFF
❌ Server Members Intent    → OFF  
❌ Message Content Intent   → OFF
```

**¿Por qué OFF?** Eris Rift usa Slash Commands, no necesita leer mensajes ni presencia.

---

## PASO 4: Invitar el Bot a tu Servidor

### 4.1 Generar URL de Invitación
1. En el menú lateral, click en **"OAuth2"** → **"URL Generator"**

2. En **"Scopes"**, seleccioná:
   ```
   ✅ bot
   ✅ applications.commands
   ```

3. En **"Bot Permissions"** (aparece abajo), seleccioná:
   ```
   ✅ Send Messages
   ✅ Embed Links
   ✅ Use Slash Commands
   ```
   
   **Permission Integer**: `2147485696`

4. Copiá la **"Generated URL"** de abajo

### 4.2 Invitar al Servidor
1. Pegá la URL en tu navegador
2. Seleccioná tu servidor de prueba en el dropdown
3. Click **"Authorize"**
4. Completá el captcha si aparece
5. ✅ El bot aparecerá offline en tu servidor (es normal, aún no está corriendo)

---

## PASO 5: Obtener el GUILD ID (Server ID)

### 5.1 Activar Developer Mode en Discord
1. Abrí Discord (app o web)
2. Andá a **User Settings** (engranaje abajo a la izquierda)
3. **App Settings** → **Advanced**
4. Activá **"Developer Mode"** → ON

### 5.2 Copiar el Guild ID
1. En la lista de servidores (izquierda), hacé **click derecho** en tu servidor
2. Click en **"Copy Server ID"**
3. **Guardá este valor** → `DISCORD_GUILD_ID`

```
Ejemplo: 9876543210987654321
```

---

## PASO 6: Configurar el Archivo .env

### 6.1 Crear el archivo
```bash
cd /app/eris-rift
cp .env.example .env
```

### 6.2 Editar con tus credenciales
```bash
nano .env
# o
vim .env
```

### 6.3 Contenido del .env
```env
# ═══════════════════════════════════════════════════════════
# DISCORD (REQUERIDO)
# ═══════════════════════════════════════════════════════════

# Token del bot - Discord Developer Portal > Bot > Token
DISCORD_TOKEN=MTIzNDU2Nzg5MDEyMzQ1Njc4OQ.XXXXXX.XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX

# Client ID - Discord Developer Portal > General Information > Application ID
DISCORD_CLIENT_ID=1234567890123456789

# Guild ID - Click derecho en tu servidor > Copy Server ID
DISCORD_GUILD_ID=9876543210987654321

# ═══════════════════════════════════════════════════════════
# RIOT GAMES API (DEJAR VACÍO POR AHORA - USAMOS MOCK)
# ═══════════════════════════════════════════════════════════
RIOT_API_KEY=

# ═══════════════════════════════════════════════════════════
# BASE DE DATOS (OPCIONAL - NO NECESARIO PARA MOCK)
# ═══════════════════════════════════════════════════════════
MONGO_URL=
DB_NAME=eris_rift

# ═══════════════════════════════════════════════════════════
# REDIS (OPCIONAL - USA MEMORIA SI NO ESTÁ)
# ═══════════════════════════════════════════════════════════
REDIS_URL=

# ═══════════════════════════════════════════════════════════
# CONFIGURACIÓN
# ═══════════════════════════════════════════════════════════
DEFAULT_REGION=LAS
DEFAULT_LANGUAGE=es
LOG_LEVEL=info
NODE_ENV=development
```

### 6.4 Guardar y salir
- En nano: `Ctrl+X`, luego `Y`, luego `Enter`
- En vim: `Esc`, luego `:wq`, luego `Enter`

### 6.5 Verificar que se guardó bien
```bash
cat .env | grep DISCORD
```

Deberías ver tus 3 valores de Discord configurados.

---

## PASO 7: Registrar Slash Commands

### 7.1 Ejecutar el deploy
```bash
cd /app/eris-rift
yarn deploy:guild
```

### 7.2 Output esperado (éxito)
```
10:30:45 [info]: Cargando 5 comandos...
10:30:45 [info]:   ✓ /perfil
10:30:45 [info]:   ✓ /historial
10:30:45 [info]:   ✓ /matchup
10:30:45 [info]:   ✓ /cooldown
10:30:45 [info]:   ✓ /build
10:30:45 [info]: Registrando comandos en guild 9876543210987654321...
10:30:46 [info]: ✓ Comandos registrados en guild (instantáneo)
```

### 7.3 Si hay error
Ver sección de **Troubleshooting** más abajo.

---

## PASO 8: Arrancar el Bot

### 8.1 Iniciar
```bash
cd /app/eris-rift
yarn start
```

### 8.2 Output esperado (éxito)
```
10:31:00 [info]: Conectando a Discord...
10:31:00 [info]: Cargando comandos...
10:31:00 [info]:   ✓ /perfil
10:31:00 [info]:   ✓ /historial
10:31:00 [info]:   ✓ /matchup
10:31:00 [info]:   ✓ /cooldown
10:31:00 [info]:   ✓ /build
10:31:00 [info]: Total: 5 comandos cargados
10:31:00 [info]: Event handlers configurados
10:31:00 [warn]: Redis URL no configurada, usando cache en memoria
10:31:00 [info]: MemoryAdapter inicializado (fallback cache)
10:31:00 [info]: Cache: usando memoria (fallback)
10:31:00 [warn]: MongoDB URL no configurada
10:31:01 [info]: ═══════════════════════════════════════════
10:31:01 [info]:          ERIS RIFT - Bot Iniciado          
10:31:01 [info]: ═══════════════════════════════════════════
10:31:01 [info]: Usuario: ErisRift#1234
10:31:01 [info]: Servidores: 1
10:31:01 [info]: Comandos: 5
10:31:01 [info]: ═══════════════════════════════════════════
```

### 8.3 Verificar en Discord
- El bot debería aparecer **Online** (punto verde) en tu servidor

---

## PASO 9: Probar los Comandos

### 9.1 Abrir Discord
Andá al servidor donde invitaste el bot.

### 9.2 Probar cada comando

**Comando 1: /perfil**
```
/perfil invocador:Faker#KR1
```
✅ Debe mostrar un embed con perfil mock (Diamante II, nivel 287, etc.)

**Comando 2: /historial**
```
/historial invocador:Test#LAS cantidad:3
```
✅ Debe mostrar las últimas 3 partidas mock

**Comando 3: /matchup**
```
/matchup tu_campeon:Yasuo enemigo:Zed
```
✅ Debe mostrar comparación de stats y tips
✅ El autocomplete debería sugerir campeones mientras escribís

**Comando 4: /cooldown**
```
/cooldown campeon:Ahri cdr:20
```
✅ Debe mostrar cooldowns con 20% CDR aplicado

**Comando 5: /build**
```
/build campeon:Jinx rol:ADC
```
✅ Debe mostrar build recomendada con items

### 9.3 Verificar botones
- Los embeds tienen botones (Ver Historial, Actualizar, etc.)
- Hacer click en ellos debería mostrar un mensaje ephemeral de "[Mock] Cargando..."

### 9.4 Verificar autocomplete
- Al escribir `/matchup tu_campeon:ya` debería sugerir "Yasuo"
- Al escribir `/cooldown campeon:ah` debería sugerir "Ahri"

---

## PASO 10: Troubleshooting

### Error: "TOKEN_INVALID" o "Invalid token"
```
Error al conectar: An invalid token was provided.
```
**Solución:**
1. Regenerá el token en Discord Developer Portal > Bot > Reset Token
2. Copiá el nuevo token completo
3. Actualizá `DISCORD_TOKEN` en `.env`
4. Reiniciá el bot

### Error: "Missing Access" o "Missing Permissions"
**Solución:**
1. Verificá que el bot esté en el servidor
2. Regenerá la URL de invitación con los permisos correctos
3. Expulsá el bot y reinvitalo con la nueva URL

### Los comandos no aparecen en Discord
**Solución 1: Esperar y recargar**
1. Los comandos de guild son instantáneos, pero a veces Discord tarda
2. Presioná `Ctrl+R` en Discord para recargar
3. Esperá 30 segundos y probá de nuevo

**Solución 2: Verificar registro**
```bash
yarn deploy:guild
```
Asegurate de ver "✓ Comandos registrados"

**Solución 3: Verificar Guild ID**
1. El `DISCORD_GUILD_ID` debe ser del servidor correcto
2. Copiá el ID de nuevo y verificá que no tenga espacios

### Error: "Unknown Application" al registrar comandos
**Solución:**
1. Verificá que `DISCORD_CLIENT_ID` sea correcto
2. Debe ser el Application ID, no el Bot User ID
3. Copialo desde Discord Developer Portal > General Information

### El bot no responde a los comandos
**Solución 1: Verificar que esté corriendo**
```bash
# Si cerraste la terminal, volvé a iniciar
cd /app/eris-rift
yarn start
```

**Solución 2: Verificar logs**
- Mirá la terminal donde corre el bot
- Debería mostrar "Comando ejecutado: /perfil" cuando usás un comando

**Solución 3: Verificar permisos en el canal**
- El bot necesita poder enviar mensajes y embeds en el canal
- Probá en un canal donde tengas certeza de que tiene permisos

### Error: "Cannot read properties of undefined"
**Solución:**
1. Verificá que todos los campos requeridos del `.env` estén completos
2. No deben tener espacios antes o después del `=`

```env
# ❌ MAL
DISCORD_TOKEN = abc123

# ✅ BIEN  
DISCORD_TOKEN=abc123
```

### El autocomplete no funciona
**Causa**: Discord puede tardar en registrar el autocomplete
**Solución**: Esperá 1-2 minutos y probá de nuevo

---

## Comandos Útiles

### Ver logs en tiempo real
```bash
yarn start
# Los logs aparecen en la terminal
```

### Reiniciar el bot
```bash
# Ctrl+C para detener
# Luego:
yarn start
```

### Re-registrar comandos
```bash
yarn deploy:guild
```

### Verificar sintaxis del código
```bash
cd /app/eris-rift
node --check src/discord/bot/index.js
```

### Ver estructura del proyecto
```bash
cd /app/eris-rift
find src -name "*.js" | head -20
```

---

## Checklist Final

Antes de continuar con la integración real, verificá:

- [ ] El bot aparece Online en Discord
- [ ] `/perfil Faker#KR1` muestra embed con datos mock
- [ ] `/historial Test#LAS` muestra lista de partidas
- [ ] `/matchup Yasuo enemigo:Zed` muestra análisis
- [ ] `/cooldown Ahri` muestra cooldowns
- [ ] `/build Jinx rol:ADC` muestra items
- [ ] El autocomplete sugiere campeones
- [ ] Los botones responden (aunque sea con mock)
- [ ] No hay errores en la terminal

**Si todo funciona, estás listo para la Fase 2: Integración con Riot API** 🎮

---

## Resumen de Credenciales Necesarias

| Variable | Dónde obtenerla | Ejemplo |
|----------|-----------------|---------|
| `DISCORD_TOKEN` | Developer Portal > Bot > Token | `MTIzNDU...` |
| `DISCORD_CLIENT_ID` | Developer Portal > General > Application ID | `1234567890123456789` |
| `DISCORD_GUILD_ID` | Click derecho en servidor > Copy Server ID | `9876543210987654321` |

---

*Guía actualizada: Enero 2026*
