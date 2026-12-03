import { useEffect, useState } from "react";
import { motion, useSpring, useMotionValue } from "framer-motion";

// Global Cursor Light Engine Context (Vercel/Linear style glow)
export function CursorLight() {
  const [isMounted, setIsMounted] = useState(false);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  
  // Spring parameters to make it silky smooth
  const springConfig = { damping: 40, stiffness: 200, mass: 1 };
  const smoothX = useSpring(mouseX, springConfig);
  const smoothY = useSpring(mouseY, springConfig);

  useEffect(() => {
    setIsMounted(true);
    // Ignore mobile devices entirely
    if (window.matchMedia("(max-width: 768px)").matches) return;

    const handleMouseMove = (e) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
    };
    
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [mouseX, mouseY]);

  if (!isMounted) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden mix-blend-screen hidden lg:block">
      <motion.div
        className="absolute w-[800px] h-[800px] rounded-full"
        style={{
          left: smoothX,
          top: smoothY,
          x: "-50%",
          y: "-50%",
          background: "radial-gradient(circle, rgba(107,206,238,0.03) 0%, rgba(255,255,255,0) 70%)"
        }}
      />
    </div>
  );
}
