import ChatsListClient from "@/components/ChatsListClient";

interface ChatsListPageProps {
  params: Promise<{ campus: string }>;
}

export default async function ChatsListPage({ params }: ChatsListPageProps) {
  const { campus } = await params;
  return <ChatsListClient campus={campus} />;
}
