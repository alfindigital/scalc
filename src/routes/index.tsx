import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { setupPWA, bindInstallPrompt, onUpdateAvailable, applyUpdate } from "@/lib/pwa";
// Import statis (bukan lazy): chunk kalkulator ikut di chunk rute yang sudah di-modulepreload
// HTML, jadi terunduh paralel dengan bundle utama. Dulu lazy() baru mengunduhnya setelah
// bundle utama jalan + mount, sehingga area utama putih lebih lama.
import Pyscal from "@/components/Pyscal";
import Footer from "@/components/Footer";

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({
    meta: [
      { property: "og:image", content: "https://scal.lotmetrik.my.id/og-image.jpg" },
      { property: "og:image:width", content: "1216" },
      { property: "og:image:height", content: "640" },
      {
        property: "og:image:alt",
        content: "PYSCAL — Pyramid Bid Calculator untuk trader saham IDX",
      },
      { name: "twitter:image", content: "https://scal.lotmetrik.my.id/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://scal.lotmetrik.my.id/" }],
  }),
});

function Index() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    setupPWA();
    const unbind = bindInstallPrompt();
    const unsubUpdate = onUpdateAvailable(() => {
      toast("Versi baru PYSCAL tersedia", {
        id: "sw-update-toast",
        description:
          "Reload untuk pakai versi terbaru. Kalkulator offline tetap jalan sampai kamu reload.",
        duration: Infinity,
        action: {
          label: "Reload sekarang",
          onClick: () => applyUpdate(),
        },
      });
    });
    return () => {
      unbind();
      unsubUpdate();
    };
  }, []);
  return (
    <>
      <main id="main">{mounted ? <Pyscal /> : null}</main>
      {mounted ? <Footer /> : null}
    </>
  );
}
