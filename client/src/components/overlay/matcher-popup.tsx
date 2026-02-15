import { motion } from "framer-motion";
import { getDonationTier } from "@/lib/donation-colors";

interface MatcherPopupProps {
  user: string;
  amount: number;
  displayDuration?: number;
}

export default function MatcherPopup({ user, amount, displayDuration = 2.5 }: MatcherPopupProps) {
  const tier = getDonationTier(amount);
  return (
    <motion.div
      initial={{ x: 100, opacity: 0, scale: 0.9 }}
      animate={{ x: 0, opacity: 1, scale: 1 }}
      exit={{ x: 50, opacity: 0, scale: 0.9 }}
      transition={{ type: "spring", stiffness: 300, damping: 25 }}
      className="relative w-[300px]"
    >
      {/* Background with Gradient Border */}
      <div className="absolute inset-0 rounded-lg blur-[2px] opacity-75" style={{ background: `linear-gradient(to right, ${tier.hex}, #a855f7, ${tier.hex})` }}></div>
      
      <div className="relative bg-black/95 text-white border border-white/10 rounded-lg px-4 py-3 shadow-2xl overflow-hidden">
        
        {/* Main Info Row: User & Amount */}
        <div className="flex justify-between items-center relative z-10 gap-4">
          <h3 className="font-display font-bold text-lg text-white leading-none truncate">
            {user}
          </h3>
          <span className="text-2xl font-number font-bold shrink-0" style={{ color: tier.hex, filter: `drop-shadow(0 0 8px ${tier.rgba})` }}>
            +${amount}
          </span>
        </div>


        {/* Timer Bar — solid primary, same style as the bar accent line */}
        <div className="absolute bottom-0 left-0 w-full h-0.5 bg-white/5">
          <motion.div
            initial={{ scaleX: 1 }}
            animate={{ scaleX: 0 }}
            transition={{ duration: displayDuration, ease: "linear" }}
            style={{ transformOrigin: "right", backgroundColor: tier.hex }}
            className="w-full h-full"
          />
        </div>

        {/* Animated Background Stripes */}
        <motion.div
          animate={{ backgroundPosition: ["0px 0px", "-40px 40px"] }}
          transition={{ duration: 2, ease: "linear", repeat: Infinity }}
          className="absolute inset-0 opacity-[0.04] bg-[linear-gradient(45deg,transparent_25%,#fff_25%,#fff_50%,transparent_50%,transparent_75%,#fff_75%,#fff_100%)] bg-[size:20px_20px]"
        />
      </div>
    </motion.div>
  );
}
