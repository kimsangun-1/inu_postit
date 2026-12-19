import { redirect } from "next/navigation";

interface MyPostitRedirectProps {
  params: Promise<{ campus: string }>;
}

export default async function MyPostitRedirectPage({
  params,
}: MyPostitRedirectProps) {
  const { campus } = await params;
  redirect(`/${campus}/profile`);
}
