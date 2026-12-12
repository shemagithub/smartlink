import { NextRequest, NextResponse } from "next/server";
import { getCurrentCustomer } from "@backend/lib/customer-auth";
import { prisma } from "@backend/lib/db";

export async function GET(request: NextRequest) {
  const customer = await getCurrentCustomer();
  if (!customer) {
    return NextResponse.json({ customer: null, addresses: [] });
  }

  const includeAddresses =
    request.nextUrl.searchParams.get("include") === "addresses";

  if (!includeAddresses) {
    return NextResponse.json({ customer, addresses: [] });
  }

  const addresses = await prisma.customerAddress.findMany({
    where: { customerId: customer.id },
    orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
  });

  return NextResponse.json({
    customer,
    addresses: addresses.map((address) => ({
      id: address.id,
      label: address.label,
      fullName: address.fullName,
      phone: address.phone,
      line1: address.line1,
      line2: address.line2 || "",
      city: address.city,
      state: address.state,
      postalCode: address.postalCode,
      country: address.country,
      isDefault: address.isDefault,
    })),
  });
}
