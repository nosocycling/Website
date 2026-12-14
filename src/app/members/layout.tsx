import { MembersNav } from "@/components/community/MembersNav";

export default function MembersLayout({ children }: LayoutProps<"/members">) {
  return (
    <>
      <MembersNav />
      {children}
    </>
  );
}
