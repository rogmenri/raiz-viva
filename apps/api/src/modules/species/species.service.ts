import { Injectable, NotFoundException } from '@nestjs/common';
import { asc, eq, ilike, or } from 'drizzle-orm';
import { Database, InjectDb } from '../../database/database.module';
import { species } from '../../database/schema';
import { CreateSpeciesDto } from './species.dto';

@Injectable()
export class SpeciesService {
  constructor(@InjectDb() private readonly db: Database) {}

  list(search?: string) {
    return this.db.query.species.findMany({
      where: search
        ? or(ilike(species.commonName, `%${search}%`), ilike(species.scientificName, `%${search}%`))
        : undefined,
      orderBy: asc(species.commonName),
    });
  }

  async findById(id: string) {
    const found = await this.db.query.species.findFirst({ where: eq(species.id, id) });
    if (!found) throw new NotFoundException('Especie no encontrada');
    return found;
  }

  async create(dto: CreateSpeciesDto) {
    const [created] = await this.db.insert(species).values(dto).returning();
    return created;
  }
}
