import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Checkout",
  description:
    "Choose office pickup or home delivery, add your address, and complete your SmartLink Technologies order.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function CheckoutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
