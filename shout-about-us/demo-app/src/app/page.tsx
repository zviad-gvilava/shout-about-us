import { ReviewInbox } from "@/components/inbox/ReviewInbox";
import { AppHeader } from "@/components/layout/AppHeader";

const DEFAULT_LOCATION_NAME = "Your location";

export default function Home() {
  return (
    <div className="flex h-dvh flex-col">
      <AppHeader locationName={process.env.LOCATION_NAME || DEFAULT_LOCATION_NAME} />
      <ReviewInbox />
    </div>
  );
}
