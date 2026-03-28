# Integración con Riot API - Guía

## Obtener tu API Key

### Paso 1: Acceder al Portal
1. Ve a https://developer.riotgames.com/
2. Inicia sesión con tu cuenta de Riot/League of Legends

### Paso 2: Obtener la Key
1. En el Dashboard, verás **"Development API Key"**
2. Click en **"Regenerate API Key"** si es necesario
3. Copia la key completa (empieza con `RGAPI-`)

```
Ejemplo: RGAPI-12345678-abcd-1234-efgh-567890abcdef
```

### Paso 3: Configurar en .env
```env
RIOT_API_KEY=RGAPI-12345678-abcd-1234-efgh-567890abcdef
```

---

## Limitaciones de Development Key

| Límite | Valor |
|--------|-------|
| Requests por segundo | 20 |
| Requests por 2 minutos | 100 |
| Expiración | 24 horas |

**IMPORTANTE**: La key expira cada 24 horas. Deberás regenerarla diariamente.

---

## Endpoints Utilizados

### account-v1 (Riot ID → PUUID)
```
GET /riot/account/v1/accounts/by-riot-id/{gameName}/{tagLine}
```
- **Uso**: Obtener PUUID desde Riot ID
- **Región**: Regional (americas, europe, asia)
- **Caché**: 24 horas

### summoner-v4 (Datos de Invocador)
```
GET /lol/summoner/v4/summoners/by-puuid/{puuid}
```
- **Uso**: Nivel, icono de perfil
- **Región**: Platform (la2, na1, etc.)
- **Caché**: 1 hora

### league-v4 (Ranked)
```
GET /lol/league/v4/entries/by-summoner/{summonerId}
```
- **Uso**: Tier, rank, LP, wins, losses
- **Región**: Platform
- **Caché**: 10 minutos

### champion-mastery-v4 (Maestrías)
```
GET /lol/champion-mastery/v4/champion-masteries/by-puuid/{puuid}/top
```
- **Uso**: Campeones más jugados
- **Región**: Platform
- **Caché**: 1 hora

### match-v5 (Partidas)
```
GET /lol/match/v5/matches/by-puuid/{puuid}/ids
GET /lol/match/v5/matches/{matchId}
```
- **Uso**: Historial de partidas
- **Región**: Regional
- **Caché**: Lista 5min, Detalles 7 días (inmutable)

---

## Mapeo de Regiones

| Región | Platform | Regional |
|--------|----------|----------|
| LAS | la2 | americas |
| LAN | la1 | americas |
| NA | na1 | americas |
| BR | br1 | americas |
| EUW | euw1 | europe |
| EUNE | eun1 | europe |
| KR | kr | asia |
| JP | jp1 | asia |

---

## Ejemplos de Prueba

### Jugadores conocidos por región:

**LAS (Latin America South)**
```
/perfil invocador:TuNombreReal#LAS
```

**NA (North America)**
```
/perfil invocador:Doublelift#NA1 region:NA
```

**KR (Korea)**
```
/perfil invocador:Faker#KR1 region:KR
```

**EUW (Europe West)**
```
/perfil invocador:Caps#EUW region:EUW
```

### Probar historial:
```
/historial invocador:TuNombre#TAG cantidad:5
```

---

## Manejo de Errores

### 404 - Jugador no encontrado
- Verificar nombre y tag exactos
- Verificar región correcta
- El jugador debe haber jugado al menos una partida

### 429 - Rate Limit
- El bot maneja esto automáticamente con Bottleneck
- Espera unos segundos y reintenta

### 403 - API Key inválida o expirada
- Regenera tu API Key en el portal
- Actualiza el .env y reinicia el bot

### 500/503 - Error de servidor Riot
- El bot reintenta automáticamente (3 intentos)
- Si persiste, es problema de Riot, espera unos minutos

---

## Solicitar Production Key

Para uso en producción (sin expiración, más rate limit):

1. Ve a https://developer.riotgames.com/
2. Click en **"Register Product"**
3. Completa el formulario describiendo tu bot
4. Espera aprobación (puede tardar días/semanas)

**Requisitos de Riot:**
- Describir claramente el propósito
- No usar para ventaja competitiva injusta
- Cumplir con las políticas de Riot
- Mostrar atribución a Riot Games

---

*Última actualización: Enero 2026*
