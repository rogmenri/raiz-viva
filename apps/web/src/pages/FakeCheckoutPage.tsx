import { useNavigate, useParams } from 'react-router';
import { useFakePayment } from '../api/hooks';
import { ErrorBox, PageTitle } from '../components/ui';

/**
 * Solo en desarrollo: la pasarela de prueba de la API (PAYMENT_PROVIDER=fake)
 * manda aquí en lugar de a Mercado Pago, para simular que el pago se aprueba o rechaza.
 */
export function FakeCheckoutPage() {
  const { orderId = '' } = useParams();
  const navigate = useNavigate();
  const pay = useFakePayment();

  const finish = (status: 'APPROVED' | 'REJECTED') =>
    pay.mutate({ orderId, status }, { onSuccess: () => navigate('/pedidos', { replace: true }) });

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 px-6">
      <p className="m-0 self-start rounded-full bg-attention-bg px-3 py-1 text-xs font-semibold text-attention-fg">
        Modo de prueba · no se cobra nada
      </p>
      <PageTitle
        title="Pago de prueba"
        subtitle="En producción aquí aparece Mercado Pago. Elige qué resultado simular."
      />
      <ErrorBox error={pay.error} />
      <button type="button" className="btn-primary min-h-[52px] text-base" disabled={pay.isPending} onClick={() => finish('APPROVED')}>
        Simular pago aprobado
      </button>
      <button type="button" className="btn-secondary" disabled={pay.isPending} onClick={() => finish('REJECTED')}>
        Simular pago rechazado
      </button>
    </div>
  );
}
