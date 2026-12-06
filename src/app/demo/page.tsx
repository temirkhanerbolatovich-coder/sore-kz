import ShopPage, { generateMetadata as shopMetadata } from "../[slug]/page";
import { isDemoSlug } from "@/lib/slug";

type Props = { searchParams: Promise<{ lang?: string; cat?: string }> };
const params = () => {
  const slug = process.env.DEMO_SLUG ?? "demo";
  return Promise.resolve({ slug: isDemoSlug(slug) ? slug : "demo" });
};
export function generateMetadata(props: Props) {
  return shopMetadata({ ...props, params: params() });
}
export default function DemoPage(props: Props) {
  return <ShopPage {...props} params={params()} />;
}
