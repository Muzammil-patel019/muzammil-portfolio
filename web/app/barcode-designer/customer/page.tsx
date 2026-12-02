import { BarcodeCustomer } from "@/components/BarcodeCustomer";

export const metadata = {
  title: "Customer label workspace",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <BarcodeCustomer />;
}
