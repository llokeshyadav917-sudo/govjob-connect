export class DevelopmentEmailAdapter {
  async send({ to, subject, text }) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Configure an approved production email provider before sending alerts.');
    }
    console.log('[mail-development-sink]', JSON.stringify({ to, subject, text }));
    return { delivered: true };
  }
}
