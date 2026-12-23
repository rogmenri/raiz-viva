import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './client';
import type {
  Address,
  CalendarTask,
  CareTaskStatus,
  CreateOrderResponse,
  Diagnosis,
  Intervention,
  InterventionType,
  ListingDetail,
  ListingSummary,
  Me,
  MyListing,
  Order,
  Photo,
  Species,
  Tree,
  TreeDetail,
  TreeListItem,
  TreeStage,
  Weather,
} from './types';

/** Claves de caché: un solo lugar para invalidar después de cada cambio. */
export const keys = {
  me: ['me'] as const,
  addresses: ['addresses'] as const,
  species: ['species'] as const,
  trees: ['trees'] as const,
  tree: (id: string) => ['trees', id] as const,
  calendar: (from: string, to: string) => ['calendar', from, to] as const,
  weather: ['weather'] as const,
  interventions: (treeId: string, type?: string) => ['interventions', treeId, type ?? 'all'] as const,
  diagnosis: (treeId: string, id: string) => ['diagnosis', treeId, id] as const,
  listings: ['listings'] as const,
  listing: (id: string) => ['listings', id] as const,
  myListings: ['myListings'] as const,
  orders: ['orders'] as const,
};

// ─────────────── Perfil ───────────────

export const useMe = () => useQuery({ queryKey: keys.me, queryFn: () => api<Me>('/users/me') });

export function useUpdateMe() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<Pick<Me, 'name' | 'city' | 'latitude' | 'longitude'>>) =>
      api<Me>('/users/me', { method: 'PATCH', body }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.me });
      qc.invalidateQueries({ queryKey: keys.weather });
    },
  });
}

export const useAddresses = () =>
  useQuery({ queryKey: keys.addresses, queryFn: () => api<Address[]>('/users/me/addresses') });

export function useAddAddress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Omit<Address, 'id' | 'country' | 'district'> & { district?: string }) =>
      api<Address>('/users/me/addresses', { method: 'POST', body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.addresses }),
  });
}

// ─────────────── Colección ───────────────

export const useSpecies = () =>
  useQuery({ queryKey: keys.species, queryFn: () => api<Species[]>('/species'), staleTime: Infinity });

export const useTrees = () =>
  useQuery({ queryKey: keys.trees, queryFn: () => api<TreeListItem[]>('/trees') });

export const useTree = (id: string | undefined) =>
  useQuery({
    queryKey: keys.tree(id ?? ''),
    queryFn: () => api<TreeDetail>(`/trees/${id}`),
    enabled: !!id,
  });

export interface NewTree {
  speciesId: string;
  nickname: string;
  stage?: TreeStage;
  style?: string;
  estimatedAgeYears?: number;
  pot?: string;
  substrate?: string;
}

export function useCreateTree() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: NewTree) => {
      const tree = await api<Tree>('/trees', { method: 'POST', body: { ...body } });
      // Arma su calendario de cuidados en cuanto se registra.
      await api(`/trees/${tree.id}/care-tasks/plan`, { method: 'POST' });
      return tree;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.trees });
      qc.invalidateQueries({ queryKey: ['calendar'] });
    },
  });
}

export function useUploadPhoto(treeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => {
      const form = new FormData();
      form.append('file', file);
      return api<Photo>(`/trees/${treeId}/photos`, { method: 'POST', body: form });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.tree(treeId) }),
  });
}

// ─────────────── Calendario y clima ───────────────

export const useCalendar = (from: string, to: string) =>
  useQuery({
    queryKey: keys.calendar(from, to),
    queryFn: () => api<CalendarTask[]>(`/calendar?from=${from}&to=${to}`),
  });

export function useSetTaskStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: CareTaskStatus }) =>
      api(`/care-tasks/${id}`, { method: 'PATCH', body: { status } }),
    // La casilla cambia al instante; si la API falla, se regresa a como estaba.
    onMutate: async ({ id, status }) => {
      await qc.cancelQueries({ queryKey: ['calendar'] });
      const previous = qc.getQueriesData<CalendarTask[]>({ queryKey: ['calendar'] });
      qc.setQueriesData<CalendarTask[]>({ queryKey: ['calendar'] }, (tasks) =>
        tasks?.map((t) => (t.id === id ? { ...t, status } : t)),
      );
      return { previous };
    },
    onError: (_err, _vars, ctx) => ctx?.previous.forEach(([key, data]) => qc.setQueryData(key, data)),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['calendar'] });
      qc.invalidateQueries({ queryKey: keys.trees }); // la salud puede cambiar
    },
  });
}

export const useWeather = () =>
  useQuery({ queryKey: keys.weather, queryFn: () => api<Weather>('/weather'), staleTime: 30 * 60_000 });

// ─────────────── Bitácora ───────────────

export const useInterventions = (treeId: string | undefined, type?: InterventionType) =>
  useQuery({
    queryKey: keys.interventions(treeId ?? '', type),
    queryFn: () =>
      api<Intervention[]>(`/trees/${treeId}/interventions${type ? `?type=${type}` : ''}`),
    enabled: !!treeId,
  });

export function useAddIntervention(treeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { type: InterventionType; title: string; notes?: string; products?: string }) =>
      api<Intervention>(`/trees/${treeId}/interventions`, { method: 'POST', body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['interventions', treeId] }),
  });
}

// ─────────────── Diagnóstico ───────────────

export function useDiagnose() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ treeId, file }: { treeId: string; file: File }) => {
      const form = new FormData();
      form.append('file', file);
      return api<Diagnosis & { healthStatus: string }>(`/trees/${treeId}/diagnoses`, {
        method: 'POST',
        body: form,
      });
    },
    onSuccess: (_d, { treeId }) => {
      qc.invalidateQueries({ queryKey: keys.trees });
      qc.invalidateQueries({ queryKey: ['interventions', treeId] });
    },
  });
}

export const useDiagnosis = (treeId: string | undefined, id: string | undefined) =>
  useQuery({
    queryKey: keys.diagnosis(treeId ?? '', id ?? ''),
    queryFn: () => api<Diagnosis>(`/trees/${treeId}/diagnoses/${id}`),
    enabled: !!treeId && !!id,
  });

// ─────────────── Venta ───────────────

export const useListings = () =>
  useQuery({ queryKey: keys.listings, queryFn: () => api<ListingSummary[]>('/listings') });

export const useListing = (id: string | undefined) =>
  useQuery({
    queryKey: keys.listing(id ?? ''),
    queryFn: () => api<ListingDetail>(`/listings/${id}`),
    enabled: !!id,
  });

export const useMyListings = () =>
  useQuery({ queryKey: keys.myListings, queryFn: () => api<MyListing[]>('/listings/mine') });

export function usePublishTree() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { treeId: string; title: string; description: string; priceCents: number }) => {
      const draft = await api<{ id: string }>('/listings', { method: 'POST', body });
      return api<{ id: string }>(`/listings/${draft.id}/publish`, { method: 'POST' });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.listings });
      qc.invalidateQueries({ queryKey: keys.myListings });
    },
  });
}

export const useOrders = () => useQuery({ queryKey: keys.orders, queryFn: () => api<Order[]>('/orders') });

export function useCreateOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { listingId: string; shippingAddressId: string }) =>
      api<CreateOrderResponse>('/orders', { method: 'POST', body }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.orders });
      qc.invalidateQueries({ queryKey: keys.listings });
    },
  });
}

export function useShipOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (orderId: string) => api(`/orders/${orderId}/ship`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.orders }),
  });
}

/** Solo para la pasarela de prueba: simula el aviso de pago. */
export function useFakePayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { orderId: string; status: 'APPROVED' | 'REJECTED' }) =>
      api('/webhooks/payments', { method: 'POST', body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.orders }),
  });
}
