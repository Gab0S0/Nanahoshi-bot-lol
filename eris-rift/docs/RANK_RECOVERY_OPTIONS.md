# Análisis: Cómo Recuperar Elo/Rango

## Problema Actual

El endpoint `summoner-v4/summoners/by-puuid/{puuid}` **no retorna el campo `id`** (summonerId) que necesitamos para consultar `league-v4`.

**Respuesta actual de summoner-v4:**
```json
{
  "puuid": "...",
  "profileIconId": 6923,
  "revisionDate": 1774670510000,
  "summonerLevel": 995
  // FALTA: "id", "accountId"
}
```

**Lo que necesitamos:**
```json
{
  "id": "abc123",           // <- summonerId para league-v4
  "accountId": "xyz789",
  "puuid": "...",
  "profileIconId": 6923,
  "revisionDate": 1774670510000,
  "summonerLevel": 995
}
```

---

## Opciones Analizadas

### Opción 1: Esperar Fix de Riot (Recomendado a corto plazo)
**Estado**: En espera
**Esfuerzo**: Ninguno
**Riesgo**: Bajo

Es posible que Riot haya hecho un cambio temporal o haya un bug en su API. 
Monitorear los changelogs de Riot Developer Portal.

**Acción**: Dejar el código preparado para reactivar league-v4 cuando retorne `id`.

---

### Opción 2: Usar summoner-v4 by-name (Legacy)
**Estado**: Deprecado
**Esfuerzo**: Bajo
**Riesgo**: Alto (puede dejar de funcionar)

```
GET /lol/summoner/v4/summoners/by-name/{summonerName}
```

Este endpoint legacy SÍ retorna `id`, pero:
- Requiere el nombre del summoner SIN el tag
- Riot lo marcó como deprecado
- Solo funciona si el nombre legacy coincide con el gameName actual

**No recomendado** - puede romperse en cualquier momento.

---

### Opción 3: Extraer SummonerId de Match History
**Estado**: Viable (workaround)
**Esfuerzo**: Medio
**Riesgo**: Medio

El endpoint `match-v5` retorna datos de participantes que incluyen `summonerId`:

```json
{
  "metadata": { "matchId": "LA2_123" },
  "info": {
    "participants": [{
      "puuid": "...",
      "summonerId": "abc123",  // <- ¡Aquí está!
      "summonerName": "DixDi",
      ...
    }]
  }
}
```

**Flujo propuesto:**
1. account-v1 → obtener PUUID
2. match-v5/ids → obtener última partida
3. match-v5/{id} → extraer summonerId del participante
4. league-v4 → obtener rango con summonerId

**Pros:**
- Funciona con la API actual
- No requiere endpoints deprecados

**Contras:**
- Requiere que el jugador tenga al menos 1 partida
- Una llamada extra a la API
- Si el jugador no jugó recientemente, el summonerId podría estar desactualizado

---

### Opción 4: Usar league-v4/entries/by-puuid (Si Existe)
**Estado**: No disponible
**Esfuerzo**: N/A

Riot no tiene un endpoint `league-v4/entries/by-puuid/{puuid}`.
Los únicos endpoints de league-v4 son:
- `/lol/league/v4/entries/by-summoner/{summonerId}` ← requiere summonerId
- `/lol/league/v4/challengerleagues/by-queue/{queue}`
- `/lol/league/v4/grandmasterleagues/by-queue/{queue}`
- `/lol/league/v4/masterleagues/by-queue/{queue}`

---

### Opción 5: Usar Riot Sign On (RSO) 
**Estado**: No aplicable
**Esfuerzo**: Alto

RSO permite autenticar usuarios y obtener datos adicionales, pero:
- Requiere que el usuario inicie sesión con su cuenta de Riot
- No aplica para un bot de Discord que busca datos públicos

---

## Recomendación

### Corto plazo (ahora)
Usar **Opción 3** (extraer summonerId de match history) como workaround:
- Agregar lógica en ProfileService para obtener summonerId de la última partida
- Mostrar "Sin partidas recientes" si no hay historial

### Mediano plazo
- Monitorear si Riot arregla summoner-v4
- Evaluar si vale la pena el request extra por cada /perfil

### Código de Implementación (Opción 3)

```javascript
async getSummonerIdFromMatch(puuid, region) {
  // Obtener última partida
  const matchIds = await this.getMatchIds(puuid, region, 1);
  if (!matchIds || matchIds.length === 0) {
    return null; // Sin partidas recientes
  }

  // Obtener detalles de la partida
  const matchDetails = await this.getMatchDetails(matchIds[0], region);
  if (!matchDetails?.info?.participants) {
    return null;
  }

  // Buscar al jugador en los participantes
  const participant = matchDetails.info.participants.find(p => p.puuid === puuid);
  if (!participant?.summonerId) {
    return null;
  }

  return participant.summonerId;
}
```

---

## Estado Actual del Bot

| Comando | Estado | Datos |
|---------|--------|-------|
| /perfil | ✅ Funciona | Nivel, icono, maestrías. Rank NO disponible |
| /historial | ✅ Funciona | Partidas reales |
| /matchup | ✅ Funciona | Data Dragon real |
| /cooldown | ⏳ Mock | Pendiente Data Dragon |
| /build | ⏳ Mock | Pendiente Data Dragon |

---

*Documento actualizado: Enero 2026*
