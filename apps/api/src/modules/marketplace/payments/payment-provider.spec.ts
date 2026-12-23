import { FakePaymentProvider } from './fake-payment.provider';
import { MercadoPagoProvider } from './mercadopago.provider';

describe('reembolsos', () => {
  const fetchMock = jest.spyOn(global, 'fetch');
  const provider = new MercadoPagoProvider('token-de-prueba', 'http://localhost/webhook');
  const respond = (status: number, body: unknown) =>
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(body), { status }));

  beforeEach(() => fetchMock.mockReset());
  afterAll(() => fetchMock.mockRestore());

  it('la pasarela de prueba confirma siempre', async () => {
    await expect(new FakePaymentProvider().refund('fake_1')).resolves.toBeUndefined();
  });

  it('pide el reembolso total con la misma clave de idempotencia en cada intento', async () => {
    respond(201, { status: 'approved' });
    respond(201, { status: 'approved' });
    await provider.refund('123');
    await provider.refund('123');

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [[url, first], [, second]] = fetchMock.mock.calls;
    expect(url).toBe('https://api.mercadopago.com/v1/payments/123/refunds');
    expect(first).toMatchObject({ method: 'POST', body: '{}' });
    expect(first?.headers).toMatchObject({
      Authorization: 'Bearer token-de-prueba',
      'X-Idempotency-Key': 'refund-123',
    });
    expect(second?.headers).toEqual(first?.headers);
  });

  it('acepta un pago que ya estaba reembolsado', async () => {
    respond(400, { message: 'Charge-already-refunded' });
    respond(200, { status: 'refunded' });
    await expect(provider.refund('123')).resolves.toBeUndefined();
  });

  it('falla si la pasarela rechaza el reembolso', async () => {
    respond(400, { message: 'Payment-too-old-to-be-refunded' });
    respond(200, { status: 'approved' });
    await expect(provider.refund('123')).rejects.toThrow('Mercado Pago respondió 400');
  });

  it('falla si el reembolso sigue en proceso', async () => {
    respond(201, { status: 'in_process' });
    respond(200, { status: 'approved' });
    await expect(provider.refund('123')).rejects.toThrow('in_process');
  });
});
