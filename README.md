# Raíz Viva · Backend

Backend del sistema web para dar seguimiento a la salud de bonsáis y prebonsáis, y para venderlos cuando su dueño lo decida, con cobro y envío incluidos.

## Arquitectura

```
raiz-viva-backend/
├── apps/api/              API principal · NestJS + TypeScript + Drizzle ORM + PostgreSQL
├── services/diagnosis/    Diagnóstico por foto · Python + FastAPI
├── docker-compose.yml     PostgreSQL, MinIO (fotos), diagnóstico y API
└── .github/workflows/     CI: compila y prueba ambos servicios
```

- **API (NestJS):** módulos independientes por dominio, validación de datos en cada entrada, autenticación JWT, documentación automática en `/api/docs`.
- **Base de datos:** PostgreSQL con Drizzle ORM (100 % TypeScript, sin binarios). Las tablas están en el esquema `raizviva` y las migraciones en `apps/api/drizzle/`.
- **Fotos:** S3 en producción; MinIO en desarrollo.
- **Diagnóstico:** servicio aparte en Python para poder mejorar el modelo sin tocar la API. Hoy usa un modelo provisional (`HeuristicModel`); ver `services/diagnosis/app/model.py`.
- **Pagos y envíos:** detrás de interfaces (`PaymentProvider`, `ShippingProvider`), con proveedores de prueba y Mercado Pago listo para configurar.

## Módulos

| Módulo | Ruta base | Qué hace |
| --- | --- | --- |
| Autenticación | `/api/auth` | Registro e inicio de sesión (JWT) |
| Usuarios | `/api/users/me` | Perfil, ubicación y direcciones de envío |
| Especies | `/api/species` | Catálogo de especies y sus reglas de cuidado |
| Mi colección | `/api/trees` | Árboles, ficha completa e indicador de salud |
| Fotos | `/api/trees/:id/photos` | Galería de evolución |
| Calendario | `/api/calendar`, `/api/care-tasks` | Cuidados automáticos según especie y clima |
| Bitácora | `/api/trees/:id/interventions` | Historial de poda, abonado, tratamientos… |
| Diagnóstico | `/api/trees/:id/diagnoses` | Foto → posible plaga, confianza y tratamiento |
| Venta | `/api/listings` | Publicar un árbol de la colección |
| Pedidos | `/api/orders`, `/api/webhooks/payments` | Compra, cobro, guía de envío y entrega |

### Flujo de venta

1. El dueño crea una publicación de un árbol suyo (`DRAFT`) y la publica (`ACTIVE`).
2. Un comprador hace el pedido: la publicación se aparta (`RESERVED`), se cotiza el envío y se abre el cobro. La API devuelve `checkoutUrl`.
3. La pasarela avisa por webhook: pago aprobado → pedido `PAID` y publicación `SOLD`.
4. El vendedor genera la guía → pedido `SHIPPED`.
5. Al entregarse → pedido `DELIVERED` y **el árbol pasa a la colección del comprador con toda su bitácora**.

### Tareas automáticas

- 4:00 a. m. (hora de CDMX): planea los cuidados de los próximos 14 días y recalcula la salud de cada árbol.
- 8:00 a. m.: envía a cada usuario los cuidados del día.

## Arranque rápido

Requisitos: Node 22, Python 3.12 y Docker.

```bash
cp .env.example .env

# Base de datos y almacenamiento
docker compose up -d db storage
# Crea el bucket "raiz-viva-fotos" en la consola de MinIO: http://localhost:9001 (minioadmin / minioadmin)

# Servicio de diagnóstico
cd services/diagnosis
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --port 8000

# API (en otra terminal)
cd apps/api
npm install
npm run db:migrate   # crea las tablas
npm run db:seed      # especies y plagas iniciales
npm run start:dev
```

Abre la documentación interactiva en http://localhost:3000/api/docs.

O todo con Docker: `docker compose up --build`.

## Comandos de la API

| Comando | Para qué |
| --- | --- |
| `npm run start:dev` | Servidor con recarga automática |
| `npm run typecheck` | Revisar tipos, incluidas las pruebas |
| `npm test` | Pruebas unitarias |
| `npm run build` | Compilar a `dist/` |
| `npm run db:generate` | Crear una migración tras cambiar `src/database/schema` |
| `npm run db:check` | Revisar la coherencia de las migraciones |
| `npm run db:migrate` | Aplicar migraciones |
| `npm run db:studio` | Explorador visual de la base de datos |
| `npm run db:seed` | Cargar especies y plagas |

## Pendientes antes de producción

- **Modelo de diagnóstico real:** reunir y etiquetar fotos, entrenar el clasificador y reemplazar `HeuristicModel`.
- **Mercado Pago:** validar la firma `x-signature` del webhook (`mercadopago.provider.ts`).
- **Paquetería real:** implementar `ShippingProvider` (Skydropx, Envia.com…) y su webhook de rastreo; hoy un administrador marca la entrega.
- **Notificaciones:** conectar correo y push en `notifications.service.ts` (hoy solo se registran en el log).
- **Reglas de cuidado:** los intervalos del seed son valores de partida; deben revisarse con un maestro de bonsái.
- La pasarela de prueba (`PAYMENT_PROVIDER=fake`) acepta pagos sin cobrar; la API se niega a arrancar con ella en producción.
