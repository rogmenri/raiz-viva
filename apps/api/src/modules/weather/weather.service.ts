import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface DailyForecast {
  date: string; // YYYY-MM-DD
  maxTempC: number;
  minTempC: number;
  precipitationMm: number;
}

/** Umbrales que disparan alertas de clima extremo. */
export const HEAT_ALERT_C = 30;
export const FROST_ALERT_C = 2;

/** Pronóstico diario vía Open-Meteo (gratuito, sin llave). */
@Injectable()
export class WeatherService {
  private readonly logger = new Logger(WeatherService.name);
  private readonly baseUrl: string;

  constructor(config: ConfigService) {
    this.baseUrl = config.get('WEATHER_API_URL', 'https://api.open-meteo.com/v1/forecast');
  }

  async getForecast(latitude: number, longitude: number, days = 7): Promise<DailyForecast[]> {
    const url = new URL(this.baseUrl);
    url.search = new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
      daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum',
      timezone: 'auto',
      forecast_days: String(days),
    }).toString();

    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = (await res.json()) as {
        daily: {
          time: string[];
          temperature_2m_max: number[];
          temperature_2m_min: number[];
          precipitation_sum: number[];
        };
      };
      return body.daily.time.map((date, i) => ({
        date,
        maxTempC: body.daily.temperature_2m_max[i],
        minTempC: body.daily.temperature_2m_min[i],
        precipitationMm: body.daily.precipitation_sum[i],
      }));
    } catch (err) {
      // El calendario sigue funcionando sin clima; solo pierde el ajuste por temperatura.
      this.logger.warn(`No se pudo obtener el clima: ${(err as Error).message}`);
      return [];
    }
  }
}
