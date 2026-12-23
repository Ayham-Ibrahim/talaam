import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HelmetProvider } from "react-helmet-async";
import { AppRouter } from "@/routes/AppRouter";
import { DefaultSeo } from "@/components/seo/DefaultSeo";
import { LogoIntro } from "@/components/ui/LogoIntro";
import { Snowfall } from "@/components/common/Snowfall";
import { CursorLight } from "@/motion/ambient/AmbientEngine";
import { useEffect, useState } from "react";
import { useLocaleStore } from "@/store";
import { useSyncCurrentUser } from "@/hooks/useAuth";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 60 * 1000,
    },
  },
});

function CurrentUserSync() {
  useSyncCurrentUser();
  return null;
}

export default function App() {
  const [introFinished, setIntroFinished] = useState(() => {
    return !!sessionStorage.getItem("hasSeenIntro");
  });
  const locale = useLocaleStore((s) => s.locale);

  // Dashboard pages hardcode their own dir="rtl" wrapper, so this only
  // affects the public website's reading direction.
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "en" ? "ltr" : "rtl";
  }, [locale]);

  // The whole app tree stays mounted (display: none) behind the intro
  // screen, so every GSAP ScrollTrigger created while it's hidden measures
  // a zero-height layout and ends up with wrong trigger positions — some
  // animations fire late, others (once: true) never fire at all. Once the
  // intro clears and the real layout is visible, force GSAP to recompute
  // every trigger against the actual DOM.
  useEffect(() => {
    if (!introFinished) return;
    const id = requestAnimationFrame(() => {
      requestAnimationFrame(() => ScrollTrigger.refresh());
    });

    // Images/fonts that finish loading after that point can still shift
    // element heights and invalidate the trigger positions again.
    const onWindowLoad = () => ScrollTrigger.refresh();
    if (document.readyState === "complete") {
      onWindowLoad();
    } else {
      window.addEventListener("load", onWindowLoad);
    }

    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("load", onWindowLoad);
    };
  }, [introFinished]);

  return (
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <DefaultSeo />
        <CurrentUserSync />
        <CursorLight />
        {/* زخرفة ثلج موسمية مؤقتة حتى 2 كانون الثاني — راجع ملاحظة الحذف
            بـSnowfall.jsx */}
        <Snowfall />
        {!introFinished && (
          <LogoIntro onComplete={() => setIntroFinished(true)} />
        )}
        <div style={{ display: introFinished ? "block" : "none" }}>
          <AppRouter showWhatsAppWidget={introFinished} />
        </div>
      </QueryClientProvider>
    </HelmetProvider>
  );
}
