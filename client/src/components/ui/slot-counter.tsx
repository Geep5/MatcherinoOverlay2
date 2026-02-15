import { useEffect, useRef, useState } from "react";
import { motion, useSpring, useTransform } from "framer-motion";

interface SlotCounterProps {
  value: number;
}

export default function SlotCounter({ value }: SlotCounterProps) {
  let [displayValue, setDisplayValue] = useState(value);
  
  // Use spring physics for smooth number rolling
  let spring = useSpring(value, { mass: 0.8, stiffness: 75, damping: 15 });
  let display = useTransform(spring, (current) => Math.round(current));

  useEffect(() => {
    spring.set(value);
  }, [value, spring]);

  useEffect(() => {
    const unsubscribe = display.on("change", (v) => setDisplayValue(v));
    return unsubscribe;
  }, [display]);

  // Format with commas
  const formatted = displayValue.toLocaleString();

  return (
    // Fixed width container prevents jittering when number length changes or during animation
    <div className="inline-flex justify-end min-w-[140px] tabular-nums tracking-wider text-right">
      <span>${formatted}</span>
    </div>
  );
}
