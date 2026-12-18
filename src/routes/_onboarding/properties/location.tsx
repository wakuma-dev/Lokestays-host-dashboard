import { createFileRoute } from "@tanstack/react-router";
import Location from "@/pages/Location";
export const Route = createFileRoute("/_onboarding/properties/location")({
  component: Location,
});
