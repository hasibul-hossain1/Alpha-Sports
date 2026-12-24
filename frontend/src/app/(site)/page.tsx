import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <main className="relative flex flex-1 flex-col justify-end overflow-hidden bg-wall">
      <Image src="/turf.jpg" alt="The indoor turf, lit by floodlights" fill preload fetchPriority="high" sizes="100vw" className="object-cover" />
      <div className="relative mx-auto flex w-full max-w-6xl flex-col items-start gap-6 px-5 py-16 text-chalk sm:px-8">
        <h1 className="font-stencil text-6xl leading-none sm:text-8xl">Book the turf</h1>
        <Button asChild size="lg" className="bg-lit text-wall hover:bg-lit/85">
          <Link href="/book">See free times</Link>
        </Button>
      </div>
    </main>
  );
}
