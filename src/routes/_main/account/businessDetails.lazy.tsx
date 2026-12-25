import { createLazyFileRoute } from "@tanstack/react-router";
import BusinessDetails from "@/pages/BusinessDetails";
export const Route = createLazyFileRoute("/_main/account/businessDetails")({
  component: BusinessDetails,
});
