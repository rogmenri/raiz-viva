import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useAddAddress } from '../api/hooks';
import type { Address } from '../api/types';
import { ErrorBox } from './ui';

const schema = z.object({
  fullName: z.string().min(2, 'Escribe el nombre de quien recibe'),
  street: z.string().min(3, 'Escribe calle y número'),
  district: z.string().optional(),
  city: z.string().min(2, 'Escribe la ciudad'),
  state: z.string().min(2, 'Escribe el estado'),
  postalCode: z.string().regex(/^\d{5}$/, 'El código postal tiene 5 dígitos'),
  phone: z.string().regex(/^\d{10}$/, 'El teléfono tiene 10 dígitos'),
});
type Values = z.infer<typeof schema>;

/** Dirección de envío (para comprar) o de origen (para vender). */
export function AddressForm({ onSaved, submitLabel = 'Guardar dirección' }: { onSaved: (a: Address) => void; submitLabel?: string }) {
  const add = useAddAddress();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  const field = (name: keyof Values, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label className="label" htmlFor={`addr-${name}`}>
        {label}
      </label>
      <input id={`addr-${name}`} className="field" {...register(name)} {...props} />
      {errors[name] && <p className="mt-1 mb-0 text-xs text-check-fg">{errors[name]?.message}</p>}
    </div>
  );

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={handleSubmit((v) => add.mutate({ ...v, isDefault: true }, { onSuccess: onSaved }))}
    >
      {field('fullName', 'Nombre completo', { autoComplete: 'name' })}
      {field('street', 'Calle y número', { autoComplete: 'street-address' })}
      {field('district', 'Colonia')}
      <div className="grid grid-cols-2 gap-3">
        {field('city', 'Ciudad', { autoComplete: 'address-level2' })}
        {field('state', 'Estado', { autoComplete: 'address-level1' })}
      </div>
      <div className="grid grid-cols-2 gap-3">
        {field('postalCode', 'Código postal', { inputMode: 'numeric', autoComplete: 'postal-code' })}
        {field('phone', 'Teléfono', { inputMode: 'tel', autoComplete: 'tel' })}
      </div>
      <ErrorBox error={add.error} />
      <button type="submit" className="btn-primary" disabled={add.isPending}>
        {add.isPending ? 'Guardando…' : submitLabel}
      </button>
    </form>
  );
}
