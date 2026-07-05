import { config } from '../config';
import { MemoryCache } from '../utils/cache';

// --- Tipos ---

export interface ConvocatoriaInterna {
  id: string | null;
  entidad: string;
  descripcion: string;
  estado: string;
  fechaPublicacion: string | null;
  fechaLimite: string | null;
  valor: number | null;
  modalidad: string | null;
  ciudad: string | null;
  departamento: string | null;
}

export interface ConvocatoriasResponse {
  totalAproximado: number;
  page: number;
  limit: number;
  data: ConvocatoriaInterna[];
}

interface SodaQueryParams {
  page: number;
  limit: number;
  entidad?: string;
  estado?: string;
  fechaDesde?: string;
  fechaHasta?: string;
  q?: string;
}

// --- Transformador ---

function transformarConvocatoria(item: Record<string, unknown>): ConvocatoriaInterna {
  return {
    id: (item.id_contrato as string) ?? null,
    entidad: (item.entidad as string) ?? 'Sin especificar',
    descripcion: (item.descripcion_del_proceso as string) ?? '',
    estado: (item.estado as string) ?? 'Desconocido',
    fechaPublicacion: (item.fecha_de_publicacion as string) ?? null,
    fechaLimite: (item.fecha_de_recepcion_de as string) ?? null,
    valor: parseFloat(item.valor_total_del_contrato as string) || null,
    modalidad: (item.modalidad_de_contratacion as string) ?? null,
    ciudad: (item.ciudad as string) ?? null,
    departamento: (item.departamento as string) ?? null,
  };
}

// --- SODA Service ---

export class SodaService {
  private cache: MemoryCache;

  constructor() {
    this.cache = new MemoryCache(config.soda.cacheTtlSeconds);
  }

  async fetchConvocatorias(params: SodaQueryParams): Promise<ConvocatoriasResponse> {
    const sodaUrl = this.buildSodaUrl(params);
    const cached = this.cache.get<ConvocatoriasResponse>(sodaUrl);
    if (cached) return cached;

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), config.soda.timeoutMs);

      const response = await fetch(sodaUrl, { signal: controller.signal });
      clearTimeout(timeout);

      if (!response.ok) {
        throw new Error(`SODA API error: ${response.status} ${response.statusText}`);
      }

      const rawData = (await response.json()) as Record<string, unknown>[];
      const data = rawData.map(transformarConvocatoria);

      const result: ConvocatoriasResponse = {
        totalAproximado: rawData.length > 0 ? rawData.length + (params.page - 1) * params.limit : 0,
        page: params.page,
        limit: params.limit,
        data,
      };

      this.cache.set(sodaUrl, result);
      return result;
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        throw new Error('SODA_TIMEOUT');
      }
      throw err;
    }
  }

  async fetchConvocatoriaById(id: string): Promise<ConvocatoriaInterna | null> {
    const url = `${config.soda.baseUrl}?$where=id_contrato='${encodeURIComponent(id)}'`;

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), config.soda.timeoutMs);

      const response = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);

      if (!response.ok) {
        throw new Error(`SODA API error: ${response.status}`);
      }

      const rawData = (await response.json()) as Record<string, unknown>[];
      if (rawData.length === 0) return null;

      return transformarConvocatoria(rawData[0]);
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        throw new Error('SODA_TIMEOUT');
      }
      throw err;
    }
  }

  private buildSodaUrl(params: SodaQueryParams): string {
    const parts: string[] = [];
    const where: string[] = [];

    parts.push(`$limit=${params.limit}`);
    parts.push(`$offset=${(params.page - 1) * params.limit}`);
    parts.push(`$order=fecha_de_publicacion DESC`);

    if (params.estado) {
      where.push(`estado='${params.estado.replace(/'/g, "''")}'`);
    }
    if (params.entidad) {
      where.push(`entidad like '%${params.entidad.replace(/'/g, "''")}%'`);
    }
    if (params.fechaDesde) {
      where.push(`fecha_de_publicacion >= '${params.fechaDesde}'`);
    }
    if (params.fechaHasta) {
      where.push(`fecha_de_publicacion <= '${params.fechaHasta}'`);
    }

    if (where.length > 0) {
      parts.push(`$where=${where.join(' AND ')}`);
    }

    if (params.q) {
      parts.push(`$q=${encodeURIComponent(params.q)}`);
    }

    return `${config.soda.baseUrl}?${parts.join('&')}`;
  }

  clearCache(): void {
    this.cache.clear();
  }
}

export const sodaService = new SodaService();
