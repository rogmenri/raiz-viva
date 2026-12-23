import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { and, count, desc, eq, gte } from 'drizzle-orm';
import { Database, InjectDb } from '../../database/database.module';
import { diagnoses, pests, trees } from '../../database/schema';
import { InterventionsService } from '../interventions/interventions.service';
import { PhotosService, UploadedImage } from '../photos/photos.service';
import { HEALTHY_LABEL } from '../trees/health';
import { TreesService } from '../trees/trees.service';
import { UsersService } from '../users/users.service';
import { DiagnosisClient } from './diagnosis.client';

/** Diagnósticos al mes incluidos en el plan gratuito. */
export const FREE_DIAGNOSES_PER_MONTH = 2;

/** Por debajo de esta confianza se sugiere consultar a un experto. */
export const LOW_CONFIDENCE = 0.5;

@Injectable()
export class DiagnosesService {
  constructor(
    @InjectDb() private readonly db: Database,
    private readonly trees: TreesService,
    private readonly users: UsersService,
    private readonly photos: PhotosService,
    private readonly interventions: InterventionsService,
    private readonly client: DiagnosisClient,
  ) {}

  /** Sube la foto, la analiza, guarda el resultado y lo anota en la bitácora. */
  async diagnose(ownerId: string, treeId: string, file: UploadedImage | undefined) {
    const tree = await this.trees.getOwned(ownerId, treeId);
    await this.assertWithinPlan(ownerId);

    const photo = await this.photos.upload(ownerId, treeId, file, 'Foto para diagnóstico');
    const [pending] = await this.db
      .insert(diagnoses)
      .values({ treeId, photoId: photo.id })
      .returning();

    try {
      const result = await this.client.predict(
        file!.buffer,
        file!.mimetype,
        tree.species.scientificName,
      );
      const pest = await this.db.query.pests.findFirst({ where: eq(pests.slug, result.label) });
      const [done] = await this.db
        .update(diagnoses)
        .set({
          status: 'COMPLETED',
          label: result.label,
          confidence: result.confidence,
          alternatives: result.alternatives,
          pestId: pest?.id ?? null,
        })
        .where(eq(diagnoses.id, pending.id))
        .returning();

      const healthy = result.label === HEALTHY_LABEL;
      await this.interventions.record(treeId, {
        type: 'DIAGNOSIS',
        title: healthy ? 'Sin problemas detectados' : `Posible ${pest?.name ?? result.label}`,
        notes: `Confianza ${Math.round(result.confidence * 100)} %. ${pest?.treatment ?? ''}`.trim(),
      });
      const healthStatus = await this.trees.refreshHealth(treeId);

      return {
        ...done,
        photo,
        pest: pest ?? null,
        healthStatus,
        suggestExpert: !healthy && result.confidence < LOW_CONFIDENCE,
        disclaimer: 'Es una orientación, no un diagnóstico definitivo. Si no mejora, consulta a un experto.',
      };
    } catch (err) {
      await this.db.update(diagnoses).set({ status: 'FAILED' }).where(eq(diagnoses.id, pending.id));
      throw err;
    }
  }

  async list(ownerId: string, treeId: string) {
    await this.trees.getOwned(ownerId, treeId);
    return this.db.query.diagnoses.findMany({
      where: eq(diagnoses.treeId, treeId),
      with: { pest: true, photo: true },
      orderBy: desc(diagnoses.createdAt),
    });
  }

  async get(ownerId: string, treeId: string, diagnosisId: string) {
    await this.trees.getOwned(ownerId, treeId);
    const found = await this.db.query.diagnoses.findFirst({
      where: and(eq(diagnoses.id, diagnosisId), eq(diagnoses.treeId, treeId)),
      with: { pest: true, photo: true },
    });
    if (!found) throw new NotFoundException('Diagnóstico no encontrado');
    return found;
  }

  private async assertWithinPlan(ownerId: string) {
    const user = await this.users.findById(ownerId);
    if (user.plan !== 'FREE') return;

    const monthStart = new Date();
    monthStart.setUTCDate(1);
    monthStart.setUTCHours(0, 0, 0, 0);
    const [{ used }] = await this.db
      .select({ used: count() })
      .from(diagnoses)
      .innerJoin(trees, eq(diagnoses.treeId, trees.id))
      .where(and(eq(trees.ownerId, ownerId), gte(diagnoses.createdAt, monthStart)));

    if (used >= FREE_DIAGNOSES_PER_MONTH) {
      throw new ForbiddenException(
        `El plan gratuito incluye ${FREE_DIAGNOSES_PER_MONTH} diagnósticos al mes. Cámbiate a Pro para tener diagnósticos ilimitados.`,
      );
    }
  }
}
