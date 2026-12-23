import { DeleteObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';

/** Guarda imágenes en S3 (o MinIO en desarrollo). */
@Injectable()
export class StorageService {
  private readonly s3: S3Client;
  private readonly bucket: string;
  private readonly publicUrl: string;

  constructor(config: ConfigService) {
    const endpoint = config.get<string>('S3_ENDPOINT');
    this.bucket = config.get('S3_BUCKET', 'raiz-viva-fotos');
    this.publicUrl = config.get('S3_PUBLIC_URL', `${endpoint}/${this.bucket}`);
    this.s3 = new S3Client({
      region: config.get('S3_REGION', 'us-east-1'),
      endpoint,
      forcePathStyle: !!endpoint, // necesario para MinIO
      credentials: {
        accessKeyId: config.get('S3_ACCESS_KEY', ''),
        secretAccessKey: config.get('S3_SECRET_KEY', ''),
      },
    });
  }

  async upload(prefix: string, file: { buffer: Buffer; mimetype: string; originalname: string }) {
    const ext = file.originalname.split('.').pop()?.toLowerCase() ?? 'jpg';
    const key = `${prefix}/${randomUUID()}.${ext}`;
    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
      }),
    );
    return { key, url: `${this.publicUrl}/${key}` };
  }

  async remove(key: string) {
    await this.s3.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }
}
