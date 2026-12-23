import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { Database, InjectDb } from '../../database/database.module';
import { listings, trees } from '../../database/schema';
import { TreesService } from '../trees/trees.service';
import { CreateListingDto, ListingsQueryDto, UpdateListingDto } from './marketplace.dto';

/** Publicaciones de venta: el dueño decide cuándo poner un árbol a la venta. */
@Injectable()
export class ListingsService {
  constructor(
    @InjectDb() private readonly db: Database,
    private readonly trees: TreesService,
  ) {}

  /** Catálogo público: solo publicaciones activas, con especie, salud y fotos. */
  async browse({ speciesId, stage }: ListingsQueryDto) {
    const rows = await this.db.query.listings.findMany({
      where: eq(listings.status, 'ACTIVE'),
      with: {
        tree: {
          columns: {
            id: true,
            speciesId: true,
            stage: true,
            style: true,
            estimatedAgeYears: true,
            healthStatus: true,
          },
          with: {
            species: { columns: { commonName: true, scientificName: true } },
            photos: { orderBy: (p, { desc }) => desc(p.takenAt), limit: 3 },
          },
        },
        seller: { columns: { id: true, name: true, city: true } },
      },
      orderBy: desc(listings.createdAt),
    });
    return rows.filter(
      (l) => (!speciesId || l.tree.speciesId === speciesId) && (!stage || l.tree.stage === stage),
    );
  }

  /** Detalle público, incluida la bitácora del árbol: el historial de cuidados da confianza al comprador. */
  async getPublic(id: string) {
    const listing = await this.db.query.listings.findFirst({
      where: and(eq(listings.id, id), inArray(listings.status, ['ACTIVE', 'RESERVED', 'SOLD'])),
      with: {
        tree: {
          with: {
            species: true,
            photos: { orderBy: (p, { desc }) => desc(p.takenAt) },
            interventions: { orderBy: (i, { desc }) => desc(i.performedAt), limit: 20 },
          },
        },
        seller: { columns: { id: true, name: true, city: true, role: true } },
      },
    });
    if (!listing) throw new NotFoundException('Publicación no encontrada');
    return listing;
  }

  mine(sellerId: string) {
    return this.db.query.listings.findMany({
      where: eq(listings.sellerId, sellerId),
      with: { tree: { columns: { nickname: true } } },
      orderBy: desc(listings.createdAt),
    });
  }

  async create(sellerId: string, dto: CreateListingDto) {
    await this.trees.getOwned(sellerId, dto.treeId);
    const open = await this.db.query.listings.findFirst({
      where: and(
        eq(listings.treeId, dto.treeId),
        inArray(listings.status, ['DRAFT', 'ACTIVE', 'RESERVED']),
      ),
    });
    if (open) throw new ConflictException('Este árbol ya tiene una publicación abierta');

    const [listing] = await this.db
      .insert(listings)
      .values({ ...dto, sellerId })
      .returning();
    return listing;
  }

  async update(sellerId: string, id: string, dto: UpdateListingDto) {
    const listing = await this.getOwned(sellerId, id);
    if (!['DRAFT', 'ACTIVE'].includes(listing.status)) {
      throw new ConflictException('Ya no se puede editar esta publicación');
    }
    const [updated] = await this.db
      .update(listings)
      .set({ title: dto.title, description: dto.description, priceCents: dto.priceCents })
      .where(eq(listings.id, id))
      .returning();
    return updated;
  }

  publish(sellerId: string, id: string) {
    return this.transition(sellerId, id, ['DRAFT'], 'ACTIVE');
  }

  cancel(sellerId: string, id: string) {
    return this.transition(sellerId, id, ['DRAFT', 'ACTIVE'], 'CANCELLED');
  }

  private async transition(
    sellerId: string,
    id: string,
    from: ('DRAFT' | 'ACTIVE')[],
    to: 'ACTIVE' | 'CANCELLED',
  ) {
    const listing = await this.getOwned(sellerId, id);
    if (!from.includes(listing.status as 'DRAFT' | 'ACTIVE')) {
      throw new ConflictException(`No se puede pasar de ${listing.status} a ${to}`);
    }
    const [updated] = await this.db
      .update(listings)
      .set({ status: to })
      .where(eq(listings.id, id))
      .returning();
    return updated;
  }

  private async getOwned(sellerId: string, id: string) {
    const listing = await this.db.query.listings.findFirst({
      where: and(eq(listings.id, id), eq(listings.sellerId, sellerId)),
    });
    if (!listing) throw new NotFoundException('Publicación no encontrada');
    return listing;
  }

  /** Transfiere el árbol (con todo su historial) al comprador. */
  async transferTree(treeId: string, buyerId: string) {
    await this.db.update(trees).set({ ownerId: buyerId }).where(eq(trees.id, treeId));
  }
}
