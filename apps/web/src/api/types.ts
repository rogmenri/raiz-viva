// Tipos de las respuestas de la API (apps/api). Mantener en sincronía con el backend.

export type Role = 'HOBBYIST' | 'NURSERY' | 'CLUB' | 'ADMIN';
export type Plan = 'FREE' | 'PRO' | 'BUSINESS';
export type HealthStatus = 'HEALTHY' | 'ATTENTION' | 'CHECK';
export type TreeStage = 'PREBONSAI' | 'BONSAI';

export type CareTaskType =
  | 'WATERING'
  | 'FERTILIZING'
  | 'PRUNING'
  | 'PINCHING'
  | 'WIRING'
  | 'WIRE_CHECK'
  | 'REPOTTING'
  | 'DEFOLIATION'
  | 'ROTATION'
  | 'TREATMENT';
export type CareTaskStatus = 'PENDING' | 'DONE' | 'SKIPPED';

export type InterventionType =
  | 'WATERING'
  | 'FERTILIZING'
  | 'PRUNING'
  | 'WIRING'
  | 'REPOTTING'
  | 'DEFOLIATION'
  | 'TREATMENT'
  | 'DIAGNOSIS'
  | 'OTHER';

export type ListingStatus = 'DRAFT' | 'ACTIVE' | 'RESERVED' | 'SOLD' | 'CANCELLED';
export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'PAID'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'REFUNDED';

export interface AuthUser {
  id: string;
  email: string;
  role: Role;
}

export interface AuthResponse {
  accessToken: string;
  user: AuthUser;
}

export interface Me extends AuthUser {
  name: string;
  plan: Plan;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
}

export interface Address {
  id: string;
  fullName: string;
  street: string;
  district: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string;
  isDefault: boolean;
}

export interface Species {
  id: string;
  commonName: string;
  scientificName: string;
  light: string;
  watering: string;
  substrate: string;
  notes: string | null;
}

export interface Pest {
  id: string;
  slug: string;
  name: string;
  symptoms: string;
  treatment: string;
}

export interface Photo {
  id: string;
  treeId: string;
  url: string;
  takenAt: string;
  notes: string | null;
}

export interface CareTask {
  id: string;
  treeId: string;
  type: CareTaskType;
  dueDate: string; // YYYY-MM-DD
  status: CareTaskStatus;
  notes: string | null;
}

export interface CalendarTask {
  id: string;
  type: CareTaskType;
  dueDate: string;
  status: CareTaskStatus;
  notes: string | null;
  treeId: string;
  treeNickname: string;
}

export interface Diagnosis {
  id: string;
  treeId: string;
  photoId: string;
  status: 'PENDING' | 'COMPLETED' | 'FAILED';
  label: string | null;
  confidence: number | null;
  alternatives: { label: string; confidence: number }[] | null;
  createdAt: string;
  pest: Pest | null;
  photo?: Photo;
}

export interface Tree {
  id: string;
  ownerId: string;
  speciesId: string;
  nickname: string;
  stage: TreeStage;
  style: string | null;
  estimatedAgeYears: number | null;
  pot: string | null;
  substrate: string | null;
  acquiredAt: string | null;
  healthStatus: HealthStatus;
  createdAt: string;
}

export interface TreeListItem extends Tree {
  species: Pick<Species, 'commonName' | 'scientificName'>;
}

export interface TreeDetail extends Tree {
  species: Species;
  photos: Photo[];
  careTasks: CareTask[];
  diagnoses: Diagnosis[];
}

export interface Intervention {
  id: string;
  treeId: string;
  type: InterventionType;
  performedAt: string;
  title: string;
  products: string | null;
  notes: string | null;
}

export interface WeatherDay {
  date: string;
  maxTempC: number;
  minTempC: number;
  precipitationMm: number;
}

export interface Weather {
  hasLocation: boolean;
  city: string | null;
  days: WeatherDay[];
  alert: { kind: 'HEAT' | 'FROST'; date: string; tempC: number } | null;
}

export interface Seller {
  id: string;
  name: string;
  city: string | null;
}

export interface ListingSummary {
  id: string;
  treeId: string;
  sellerId: string;
  title: string;
  description: string;
  priceCents: number;
  currency: string;
  status: ListingStatus;
  createdAt: string;
  tree: Pick<Tree, 'id' | 'stage' | 'style' | 'estimatedAgeYears' | 'healthStatus'> & {
    species: Pick<Species, 'commonName' | 'scientificName'>;
    photos: Photo[];
  };
  seller: Seller;
}

export interface ListingDetail extends Omit<ListingSummary, 'tree'> {
  tree: Tree & { species: Species; photos: Photo[]; interventions: Intervention[] };
}

export interface MyListing extends Omit<ListingSummary, 'tree' | 'seller'> {
  tree: { nickname: string };
}

export interface Payment {
  id: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'REFUNDED';
  checkoutUrl: string | null;
  amountCents: number;
}

export interface Shipment {
  id: string;
  carrier: string | null;
  trackingNumber: string | null;
  labelUrl: string | null;
  status: 'PENDING' | 'LABEL_CREATED' | 'IN_TRANSIT' | 'DELIVERED' | 'RETURNED';
}

export interface Order {
  id: string;
  listingId: string;
  buyerId: string;
  sellerId: string;
  itemCents: number;
  shippingCents: number;
  totalCents: number;
  currency: string;
  status: OrderStatus;
  createdAt: string;
  listing: { title: string; treeId: string };
  payment: Payment | null;
  shipment: Shipment | null;
}

export interface CreateOrderResponse {
  order: Order;
  checkoutUrl: string;
  shippingQuote: { carrier: string; priceCents: number; estimatedDays: number };
}
