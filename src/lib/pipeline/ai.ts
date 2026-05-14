export interface AIProvider {
  name: string;
  generateWorkbook(transcript: string, profile: { prompt: string }): Promise<string>;
}
