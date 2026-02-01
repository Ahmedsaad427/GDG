import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ExternalLink } from "lucide-react";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import Autoplay from "embla-carousel-autoplay";

type PartnerAd = {
  id: string;
  title: string;
  description?: string;
  imageUrl?: string;
  linkUrl?: string;
  partnerName: string;
  isActive: boolean;
  displayOrder: number;
};

export function PartnerAdsSlider() {
  const { data: ads, isLoading } = useQuery<PartnerAd[]>({
    queryKey: ["/api/partner-ads"],
  });

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-4">
          <Skeleton className="h-32 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (!ads || ads.length === 0) {
    return null;
  }

  return (
    <Card className="overflow-hidden" data-testid="partner-ads-slider">
      <CardContent className="p-0">
        <Carousel
          opts={{
            align: "start",
            loop: true,
          }}
          plugins={[
            Autoplay({
              delay: 5000,
              stopOnInteraction: false,
              stopOnMouseEnter: false,
            }),
          ]}
          className="w-full"
        >
          <CarouselContent>
            {ads.map((ad) => (
              <CarouselItem key={ad.id}>
                <a
                  href={ad.linkUrl || "#"}
                  target={ad.linkUrl ? "_blank" : undefined}
                  rel={ad.linkUrl ? "noopener noreferrer" : undefined}
                  className="block"
                  data-testid={`partner-ad-slide-${ad.id}`}
                >
                  <div className="relative">
                    {ad.imageUrl ? (
                      <img
                        src={ad.imageUrl}
                        alt={ad.title}
                        className="h-40 w-full object-cover sm:h-48"
                      />
                    ) : (
                      <div className="flex h-40 items-center justify-center bg-gradient-to-r from-[#4285F4] to-[#0F9D58] sm:h-48">
                        <span className="text-2xl font-bold text-white">{ad.partnerName}</span>
                      </div>
                    )}
                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-semibold text-white">{ad.title}</h3>
                          <p className="text-sm text-white/80">{ad.partnerName}</p>
                        </div>
                        {ad.linkUrl && (
                          <ExternalLink className="h-5 w-5 text-white" />
                        )}
                      </div>
                    </div>
                  </div>
                </a>
              </CarouselItem>
            ))}
          </CarouselContent>
        </Carousel>
      </CardContent>
    </Card>
  );
}
