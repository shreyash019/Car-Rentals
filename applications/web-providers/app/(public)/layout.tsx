import { PublicHeader } from "@/features/public-site";

export default function Layout({ children }: LayoutProps<"/">) {
  return (
    <>
      <PublicHeader />
      {children}
    </>
  );
}
