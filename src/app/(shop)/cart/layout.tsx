import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cart",
  description: "Review your SmartLink Technologies cart before checkout.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function CartLayout({ children }: { children: React.ReactNode }) {
  return children;
}
