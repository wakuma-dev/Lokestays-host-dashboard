import { useParams } from "@tanstack/react-router";
import { Helmet } from "react-helmet-async";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  usePropertyQuery,
  PropertyDetailsHeader,
  PropertyAmenities,
  PropertyLocation,
  PropertyPhotos,
  PropertyRooms,
  PropertyDetailsSkeleton,
  PropertySubmissionInfo,
  PropertyBasicInfo,
  PropertyPayment,
} from "@/features/properties";
export default function PropertyDetails() {
  const { propertyId } = useParams({
    from: "/_main/properties/$propertyId",
  });
  const {
    data: property,
    isPending,
    isError,
    error,
    refetch,
    isFetching,
  } = usePropertyQuery(propertyId);
  if (isPending) {
    return <PropertyDetailsSkeleton />;
  }
  return (
    <main
      className="p-4 md:px-6 h-auto min-w-0 bg-[#ffffff] text-[#201b15]
     dark:bg-[#0A0A0A] dark:text-[#FFFFFF]"
    >
      <Helmet>
        <title>Property Details | Lokestays</title>
        <meta
          name="description"
          content="View complete property information, photos, location, amenities, and submission details."
        />
      </Helmet>
      <div className="w-full flex flex-col space-y-6 md:space-y-8">
        {isError ? (
          <section className="min-h-[50vh] flex flex-col items-center justify-center gap-4">
            <AlertCircle className="size-10 text-destructive" />
            <div className="flex flex-col items-center gap-2 text-center">
              <h2 className="text-[18px] leading-[24px] font-medium">
                Unable to load property
              </h2>
              <p className="text-[14px] leading-[20px] text-muted-foreground">
                {error instanceof Error
                  ? error.message
                  : "Something went wrong while loading this property."}
              </p>
            </div>
            <Button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
            >
              <RefreshCw
                className={`size-4 ${isFetching ? "animate-spin" : ""}`}
              />
              Try Again
            </Button>
          </section>
        ) : !property ? (
          <section className="min-h-[50vh] flex flex-col items-center justify-center gap-3">
            <AlertCircle className="size-10 text-muted-foreground" />
            <h2 className="text-[18px] leading-[24px] font-medium">
              Property Not Found
            </h2>
            <p className="text-[14px] leading-[20px] text-muted-foreground">
              This property doesn't exist or is no longer available.
            </p>
          </section>
        ) : (
          <>
            <PropertyDetailsHeader />
            <PropertyPhotos property={property} />
            <PropertyBasicInfo property={property} />
            <PropertyRooms property={property} />
            <PropertyLocation property={property} />
            <PropertyAmenities property={property} />
            <PropertySubmissionInfo property={property} />
            <PropertyPayment property={property} />
          </>
        )}
      </div>
    </main>
  );
}
