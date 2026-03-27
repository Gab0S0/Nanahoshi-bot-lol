import { ErisError } from './ErisError.js';

export class PlayerNotFoundError extends ErisError {
  constructor(riotId, region) {
    super(
      `No encontré al jugador **${riotId}** en **${region}**. Verificá el nombre y tag.`,
      'PLAYER_NOT_FOUND'
    );
    this.name = 'PlayerNotFoundError';
    this.riotId = riotId;
    this.region = region;
  }

  toEmbed() {
    return {
      title: '🔍 Jugador no encontrado',
      description: this.message,
      color: 0xFFC107,
      fields: [
        {
          name: '💡 Sugerencias',
          value: [
            '• Verificá que el nombre esté bien escrito',
            '• El formato correcto es: `Nombre#TAG`',
            '• Asegurate de usar la región correcta',
          ].join('\n'),
        }
      ]
    };
  }
}
