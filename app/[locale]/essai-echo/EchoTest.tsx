"use client";
// TEMPORAIRE : page d'essai du personnage d'Écho, à ne pas commiter.
import Image from "next/image";
import { useEffect, useState } from "react";
import EchoAvatar from "@/src/three/echo/EchoAvatar";
import echoPortrait from "@/public/images/echo/echo-portrait.webp";

export default function EchoTest() {
  const [params, setParams] = useState<URLSearchParams | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => setParams(new URLSearchParams(window.location.search)), []);
  const speaking = params?.get("speak") === "1";
  const glitch = Number(params?.get("glitch") ?? 0);
  useEffect(() => {
    if (!speaking) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 260);
    return () => window.clearInterval(id);
  }, [speaking]);
  if (!params) return null;
  const fallback = <Image src={echoPortrait} alt="" className="h-full w-full object-cover" />;
  return (
    <main className="flex flex-wrap items-start gap-6 bg-[#081a3d] p-6">
      <div id="bust" className="h-[500px] w-[400px] border border-text/25">
        <EchoAvatar speaking={speaking} wordTick={tick} glitch={glitch} framing="bust" fallback={fallback} className="h-full w-full" />
      </div>
      <div id="small" className="h-20 w-16 overflow-hidden rounded-sm border border-text/25">
        <EchoAvatar speaking={speaking} wordTick={tick} glitch={glitch} framing="bust" fallback={fallback} className="h-full w-full" />
      </div>
      <div id="full" className="h-[450px] w-[600px] border border-text/25">
        <EchoAvatar speaking={speaking} wordTick={tick} glitch={glitch} framing="full" fallback={fallback} className="h-full w-full" />
      </div>
    </main>
  );
}
