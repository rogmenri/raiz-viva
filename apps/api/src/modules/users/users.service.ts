import { Injectable, NotFoundException } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import { Database, InjectDb } from '../../database/database.module';
import { addresses, User, users } from '../../database/schema';
import { CreateAddressDto, UpdateProfileDto } from './users.dto';

/** Quita el hash de contraseña antes de devolver un usuario. */
export const toPublicUser = ({ passwordHash: _hash, ...rest }: User) => rest;

@Injectable()
export class UsersService {
  constructor(@InjectDb() private readonly db: Database) {}

  findByEmail(email: string) {
    return this.db.query.users.findFirst({ where: eq(users.email, email.toLowerCase()) });
  }

  async findById(id: string) {
    const user = await this.db.query.users.findFirst({ where: eq(users.id, id) });
    if (!user) throw new NotFoundException('Usuario no encontrado');
    return user;
  }

  async create(data: typeof users.$inferInsert) {
    const [user] = await this.db.insert(users).values(data).returning();
    return user;
  }

  async updateProfile(id: string, dto: UpdateProfileDto) {
    const [user] = await this.db.update(users).set(dto).where(eq(users.id, id)).returning();
    return toPublicUser(user);
  }

  listAddresses(userId: string) {
    return this.db.query.addresses.findMany({ where: eq(addresses.userId, userId) });
  }

  async addAddress(userId: string, dto: CreateAddressDto) {
    const [address] = await this.db
      .insert(addresses)
      .values({ ...dto, userId })
      .returning();
    return address;
  }

  async getOwnedAddress(userId: string, addressId: string) {
    const address = await this.db.query.addresses.findFirst({
      where: and(eq(addresses.id, addressId), eq(addresses.userId, userId)),
    });
    if (!address) throw new NotFoundException('Dirección no encontrada');
    return address;
  }
}
