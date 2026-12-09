import { ShippingView } from "@/components/globe/ShippingView";
import { getFleet } from "@/lib/data";

export const metadata = { title: "Depth1.0 · Global Shipping" };

export default async function ShippingPage() {
  const vessels = await getFleet();
  return <ShippingView vessels={vessels} />;
}
