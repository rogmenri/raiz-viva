import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { and, desc, eq } from 'drizzle-orm';
import { Database, InjectDb } from '../../database/database.module';
import { photos } from '../../database/schema';
import { TreesService } from '../trees/trees.service';
import { StorageService } from './storage.service';

export interface UploadedImage {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
}

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic'];
export const MAX_PHOTO_BYTES = 10 * 1024 * 1024; // 10 MB

@Injectable()
export class PhotosService {
  constructor(
    @InjectDb() private readonly db: Database,
    private readonly trees: TreesService,
    private readonly storage: StorageService,
  ) {}

  async list(ownerId: string, treeId: string) {
    await this.trees.getOwned(ownerId, treeId);
    return this.db.query.photos.findMany({
      where: eq(photos.treeId, treeId),
      orderBy: desc(photos.takenAt),
    });
  }

  async upload(ownerId: string, treeId: string, file: UploadedImage | undefined, notes?: string) {
    if (!file) throw new BadRequestException('Falta la foto (campo "file")');
    if (!ALLOWED_TYPES.includes(file.mimetype)) {
      throw new BadRequestException('Formato no permitido. Usa JPG, PNG, WEBP o HEIC.');
    }
    await this.trees.getOwned(ownerId, treeId);
    const { key, url } = await this.storage.upload(`trees/${treeId}`, file);
    const [photo] = await this.db
      .insert(photos)
      .values({ treeId, storageKey: key, url, notes })
      .returning();
    return photo;
  }

  async getOwned(ownerId: string, treeId: string, photoId: string) {
    await this.trees.getOwned(ownerId, treeId);
    const photo = await this.db.query.photos.findFirst({
      where: and(eq(photos.id, photoId), eq(photos.treeId, treeId)),
    });
    if (!photo) throw new NotFoundException('Foto no encontrada');
    return photo;
  }

  async remove(ownerId: string, treeId: string, photoId: string) {
    const photo = await this.getOwned(ownerId, treeId, photoId);
    await this.storage.remove(photo.storageKey);
    await this.db.delete(photos).where(eq(photos.id, photoId));
  }
}
