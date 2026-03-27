/**
 * Error base de Eris Rift
 */
export class ErisError extends Error {
  constructor(message, code, details = {}) {
    super(message);
    this.name = 'ErisError';
    this.code = code;
    this.details = details;
    this.timestamp = new Date();
  }

  toEmbed() {
    return {
      title: '❌ Error',
      description: this.message,
      color: 0xF44336,
      footer: { text: `Código: ${this.code}` }
    };
  }
}
