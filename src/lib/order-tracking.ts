export type FulfillmentMethod = "pickup" | "delivery" | string;

export type TrackStep = {
  key: string;
  label: string;
  detail: string;
  state: "done" | "current" | "upcoming" | "failed";
};

const FULFILLMENT_ORDER = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "delivered",
] as const;

export function fulfillmentLabel(status: string, method: FulfillmentMethod = "delivery") {
  const pickup = method === "pickup";
  switch (status) {
    case "pending":
      return "Pending";
    case "confirmed":
      return "Confirmed";
    case "preparing":
      return "Preparing";
    case "ready":
      return pickup ? "Ready for pickup" : "Out for delivery";
    case "delivered":
      return pickup ? "Picked up" : "Delivered";
    case "cancelled":
      return "Cancelled";
    default:
      return status.replace(/_/g, " ");
  }
}

export function paymentTrackLabel(status: string) {
  switch (status) {
    case "paid":
      return "Paid";
    case "failed":
      return "Payment failed";
    case "awaiting_payment":
      return "Awaiting payment";
    case "unpaid":
      return "Unpaid";
    default:
      return status.replace(/_/g, " ");
  }
}

export function statusHeadline(input: {
  paymentStatus: string;
  status: string;
  method?: FulfillmentMethod;
}) {
  if (input.paymentStatus === "failed") return "Payment was not completed";
  if (input.paymentStatus !== "paid") return "Waiting for payment";
  if (input.status === "cancelled") return "Order cancelled";
  return fulfillmentLabel(input.status, input.method);
}

export function statusMessage(input: {
  paymentStatus: string;
  status: string;
  method?: FulfillmentMethod;
}) {
  const pickup = input.method === "pickup";
  if (input.paymentStatus === "failed") {
    return "No charge went through. You can place the order again from checkout.";
  }
  if (input.paymentStatus !== "paid") {
    return "Approve Mobile Money or finish card payment. We update this page as soon as XentriPay confirms.";
  }
  switch (input.status) {
    case "pending":
    case "confirmed":
      return pickup
        ? "Payment received. We will prepare your order for store pickup."
        : "Payment received. We are confirming your delivery and will prepare the order next.";
    case "preparing":
      return pickup
        ? "Your devices are being prepared for pickup."
        : "Your devices are being packed for delivery.";
    case "ready":
      return pickup
        ? "Your order is ready. Bring your order number to the pickup office."
        : "Your order is on the way. Keep your phone on for the rider or courier.";
    case "delivered":
      return pickup
        ? "This order was picked up. Thank you for shopping with SmartLink."
        : "This order was delivered. Thank you for shopping with SmartLink.";
    case "cancelled":
      return "This order was cancelled. Contact support if you need help.";
    default:
      return "Follow your order progress below. We email you when the status changes.";
  }
}

export function buildOrderTrackSteps(input: {
  paymentStatus: string;
  status: string;
  method?: FulfillmentMethod;
}): TrackStep[] {
  const method = input.method || "delivery";
  const pickup = method === "pickup";
  const paid = input.paymentStatus === "paid";
  const failedPay = input.paymentStatus === "failed";
  const cancelled = input.status === "cancelled";

  const paymentStep: TrackStep = failedPay
    ? {
        key: "payment",
        label: "Payment failed",
        detail: "No charge was completed for this attempt.",
        state: "failed",
      }
    : paid
      ? {
          key: "payment",
          label: "Payment received",
          detail: "XentriPay confirmed your payment.",
          state: "done",
        }
      : {
          key: "payment",
          label: "Awaiting payment",
          detail: "Approve MoMo or finish card checkout.",
          state: "current",
        };

  if (failedPay) {
    return [
      paymentStep,
      {
        key: "stopped",
        label: "Order not started",
        detail: "Fulfillment starts after a successful payment.",
        state: "upcoming",
      },
    ];
  }

  if (!paid) {
    return [
      paymentStep,
      {
        key: "confirmed",
        label: "Order confirmed",
        detail: "Starts after payment succeeds.",
        state: "upcoming",
      },
      {
        key: "preparing",
        label: "Preparing",
        detail: pickup ? "We pack your pickup order." : "We pack your delivery order.",
        state: "upcoming",
      },
      {
        key: "ready",
        label: pickup ? "Ready for pickup" : "Out for delivery",
        detail: pickup ? "Collect at the store." : "Rider / courier on the way.",
        state: "upcoming",
      },
      {
        key: "delivered",
        label: pickup ? "Picked up" : "Delivered",
        detail: "Order complete.",
        state: "upcoming",
      },
    ];
  }

  if (cancelled) {
    return [
      paymentStep,
      {
        key: "cancelled",
        label: "Cancelled",
        detail: "This order will not be fulfilled.",
        state: "failed",
      },
    ];
  }

  const currentIndex = Math.max(
    0,
    FULFILLMENT_ORDER.indexOf(
      (FULFILLMENT_ORDER as readonly string[]).includes(input.status)
        ? (input.status as (typeof FULFILLMENT_ORDER)[number])
        : "confirmed",
    ),
  );

  const labels: Record<(typeof FULFILLMENT_ORDER)[number], { label: string; detail: string }> = {
    pending: {
      label: "Order received",
      detail: "We have your paid order.",
    },
    confirmed: {
      label: "Confirmed",
      detail: pickup ? "Queued for store pickup prep." : "Queued for delivery prep.",
    },
    preparing: {
      label: "Preparing",
      detail: pickup ? "Packing for pickup." : "Packing for delivery.",
    },
    ready: {
      label: pickup ? "Ready for pickup" : "Out for delivery",
      detail: pickup ? "Waiting for you at the store." : "On the way to your address.",
    },
    delivered: {
      label: pickup ? "Picked up" : "Delivered",
      detail: "All done — thank you.",
    },
  };

  const fulfillmentSteps: TrackStep[] = FULFILLMENT_ORDER.filter((key) => key !== "pending").map(
    (key) => {
      const index = FULFILLMENT_ORDER.indexOf(key);
      let state: TrackStep["state"] = "upcoming";
      if (index < currentIndex) state = "done";
      else if (index === currentIndex) state = "current";
      // Treat pending paid orders as confirmed current
      if (input.status === "pending" && key === "confirmed") state = "current";
      if (input.status === "pending" && key !== "confirmed") state = "upcoming";
      return {
        key,
        label: labels[key].label,
        detail: labels[key].detail,
        state,
      };
    },
  );

  // If delivered, mark all done
  if (input.status === "delivered") {
    for (const step of fulfillmentSteps) step.state = "done";
  }

  return [paymentStep, ...fulfillmentSteps];
}

export function notificationCopy(input: {
  status: string;
  method?: FulfillmentMethod;
}) {
  const pickup = input.method === "pickup";
  const label = fulfillmentLabel(input.status, input.method);
  switch (input.status) {
    case "confirmed":
      return {
        title: `Order confirmed`,
        body: pickup
          ? "We confirmed your order and will prepare it for store pickup."
          : "We confirmed your order and will prepare it for delivery.",
      };
    case "preparing":
      return {
        title: `Order preparing`,
        body: pickup
          ? "Your order is being prepared for pickup."
          : "Your order is being packed for delivery.",
      };
    case "ready":
      return {
        title: label,
        body: pickup
          ? "Your order is ready at the store. Bring your order number when you come."
          : "Your order is out for delivery. Keep your phone nearby for the courier.",
      };
    case "delivered":
      return {
        title: label,
        body: pickup
          ? "Thanks — your order was marked as picked up."
          : "Thanks — your order was marked as delivered.",
      };
    case "cancelled":
      return {
        title: "Order cancelled",
        body: "This order was cancelled. Reply to support if you need help.",
      };
    default:
      return {
        title: `Order update: ${label}`,
        body: "Your SmartLink order status changed. Open tracking for the full progress.",
      };
  }
}
