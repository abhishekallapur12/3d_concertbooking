import { BookingExplorerClient } from "@/components/arena/BookingExplorerClient";

export default async function EventBookPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <BookingExplorerClient eventId={id} />;
}
