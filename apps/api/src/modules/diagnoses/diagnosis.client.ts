import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface Prediction {
  label: string;
  confidence: number;
}

export interface PredictionResponse {
  label: string;
  confidence: number;
  alternatives: Prediction[];
  model_version: string;
}

/** Cliente HTTP del servicio de diagnóstico (services/diagnosis, FastAPI). */
@Injectable()
export class DiagnosisClient {
  private readonly logger = new Logger(DiagnosisClient.name);
  private readonly baseUrl: string;

  constructor(config: ConfigService) {
    this.baseUrl = config.get('DIAGNOSIS_SERVICE_URL', 'http://localhost:8000');
  }

  async predict(image: Buffer, mimetype: string, speciesHint?: string): Promise<PredictionResponse> {
    const form = new FormData();
    form.append('file', new Blob([new Uint8Array(image)], { type: mimetype }), 'photo');
    if (speciesHint) form.append('species', speciesHint);

    try {
      const res = await fetch(`${this.baseUrl}/predict`, {
        method: 'POST',
        body: form,
        signal: AbortSignal.timeout(20_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as PredictionResponse;
    } catch (err) {
      this.logger.error(`Fallo el servicio de diagnóstico: ${(err as Error).message}`);
      throw new ServiceUnavailableException(
        'El diagnóstico no está disponible en este momento. Intenta de nuevo en unos minutos.',
      );
    }
  }
}
