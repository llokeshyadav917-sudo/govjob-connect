export class SourceAdapter {
  constructor(source) {
    this.source = source;
  }

  async check() {
    throw new Error(`Source adapter is not implemented for ${this.source.name}`);
  }
}
