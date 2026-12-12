import Image from "next/image";
import { notFound } from "next/navigation";
import { updateOrderStatusAction } from "@backend/actions/admin";
import {
  AdminButton,
  AdminCard,
  AdminPageHeader,
  SelectField,
  StatusBadge,
  SubmitButton,
} from "@/components/admin/AdminShell";
import { AdminMapActions } from "@/components/admin/MapLink";
import { prisma } from "@backend/lib/db";
import { ORDER_STATUSES, formatDate, formatRwf, paymentLabel } from "@backend/lib/format";

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: true },
  });

  if (!order) notFound();

  const address = order.addressJson as Record<string, string> | null;
  const office = order.officeJson as Record<string, string> | null;

  return (
    <div>
      <AdminPageHeader
        title={order.id}
        subtitle={`Placed ${formatDate(order.createdAt)}`}
        actions={
          <div className="flex items-center gap-2">
            <StatusBadge status={order.status} />
            <AdminButton href="/admin/orders" variant="ghost">
              Back to orders
            </AdminButton>
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <AdminCard>
          <h2 className="font-display text-lg font-bold text-white">Items</h2>
          <ul className="mt-4 space-y-4">
            {order.items.map((item) => (
              <li key={item.id} className="flex gap-3 border-b border-white/8 pb-4">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-white/5">
                  <Image
                    src={item.productImage}
                    alt={item.productName}
                    fill
                    className="object-cover"
                    sizes="64px"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-white">{item.productName}</p>
                  <p className="text-sm text-white/45">
                    Qty {item.quantity} · {formatRwf(item.unitPrice)}
                  </p>
                </div>
                <p className="font-semibold text-white">
                  {formatRwf(item.unitPrice * item.quantity)}
                </p>
              </li>
            ))}
          </ul>
          <div className="mt-4 space-y-1 text-sm">
            <div className="flex justify-between text-white/60">
              <span>Subtotal</span>
              <span>{formatRwf(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-white/60">
              <span>Shipping</span>
              <span>{formatRwf(order.shipping)}</span>
            </div>
            <div className="flex justify-between border-t border-white/8 pt-2 text-base font-bold text-white">
              <span>Total</span>
              <span>{formatRwf(order.total)}</span>
            </div>
          </div>
        </AdminCard>

        <div className="space-y-6">
          <AdminCard>
            <h2 className="font-display text-lg font-bold text-white">Customer</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-white/40">Name</dt>
                <dd className="font-medium text-white">{order.contactName}</dd>
              </div>
              <div>
                <dt className="text-white/40">Phone</dt>
                <dd className="font-medium text-white">{order.contactPhone}</dd>
              </div>
              {order.contactEmail ? (
                <div>
                  <dt className="text-white/40">Email</dt>
                  <dd className="font-medium text-white">{order.contactEmail}</dd>
                </div>
              ) : null}
              {order.contactNotes ? (
                <div>
                  <dt className="text-white/40">Notes</dt>
                  <dd className="font-medium text-white">{order.contactNotes}</dd>
                </div>
              ) : null}
              <div>
                <dt className="text-white/40">Method</dt>
                <dd className="font-medium capitalize text-white">{order.method}</dd>
              </div>
            </dl>
          </AdminCard>

          <AdminCard>
            <h2 className="font-display text-lg font-bold text-white">XentriPay</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-white/40">Payment status</dt>
                <dd className="font-medium text-white">{paymentLabel(order.paymentStatus)}</dd>
              </div>
              <div>
                <dt className="text-white/40">Channel</dt>
                <dd className="font-medium uppercase text-white">
                  {order.paymentMethod || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-white/40">Customer ref</dt>
                <dd className="break-all font-medium text-white">
                  {order.paymentCustomerRef || order.id}
                </dd>
              </div>
              {order.paymentSessionId ? (
                <div>
                  <dt className="text-white/40">Session</dt>
                  <dd className="break-all font-medium text-white">{order.paymentSessionId}</dd>
                </div>
              ) : null}
              {order.paymentRefid ? (
                <div>
                  <dt className="text-white/40">Ref ID</dt>
                  <dd className="break-all font-medium text-white">{order.paymentRefid}</dd>
                </div>
              ) : null}
              {order.paidAt ? (
                <div>
                  <dt className="text-white/40">Paid at</dt>
                  <dd className="font-medium text-white">{formatDate(order.paidAt)}</dd>
                </div>
              ) : null}
              {order.paymentMessage ? (
                <div>
                  <dt className="text-white/40">Gateway message</dt>
                  <dd className="font-medium text-white/80">{order.paymentMessage}</dd>
                </div>
              ) : null}
            </dl>
          </AdminCard>

          <AdminCard>
            <h2 className="font-display text-lg font-bold text-white">
              {order.method === "pickup" ? "Pickup office" : "Delivery address"}
            </h2>
            <div className="mt-4 space-y-1 text-sm text-white/60">
              {order.method === "pickup" && office ? (
                <>
                  <p className="font-medium text-white">{office.name}</p>
                  <p>{office.address}</p>
                  <p>{office.city}</p>
                  <p>{office.phone}</p>
                </>
              ) : null}
              {order.method === "delivery" && address ? (
                <>
                  <p className="font-medium text-white">{address.fullName}</p>
                  <p>{address.line1}</p>
                  {address.line2 ? <p>{address.line2}</p> : null}
                  <p>
                    {address.city}, {address.state}
                  </p>
                  <p>{address.phone}</p>
                  <div className="pt-3">
                    <AdminMapActions
                      lat={address.lat}
                      lng={address.lng}
                      addressLabel={[
                        address.line1,
                        address.line2,
                        address.city,
                        address.state,
                        address.country || "Rwanda",
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    />
                  </div>
                </>
              ) : null}
            </div>
          </AdminCard>

          <AdminCard>
            <h2 className="font-display text-lg font-bold text-white">Update status</h2>
            <form action={updateOrderStatusAction} className="mt-4 space-y-4">
              <input type="hidden" name="id" value={order.id} />
              <SelectField
                label="Status"
                name="status"
                defaultValue={order.status}
                options={ORDER_STATUSES.map((status) => ({
                  value: status,
                  label: status.charAt(0).toUpperCase() + status.slice(1),
                }))}
              />
              <SubmitButton>Save status</SubmitButton>
            </form>
          </AdminCard>
        </div>
      </div>
    </div>
  );
}
