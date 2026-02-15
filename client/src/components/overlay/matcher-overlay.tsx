import SlotCounter from "@/components/ui/slot-counter";
import { useEffect, useState, useRef, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import helmetImage from "@assets/mhelmet_1771051346816.png";
import { getDonationTier } from "@/lib/donation-colors";

interface DonationInfo {
  id: number;
  user: string;
  amount: number;
}

interface MatcherOverlayProps {
  prizePool: number;
  lastDonationAmount?: number;
  currentDonation?: DonationInfo | null;
  displayDuration?: number;
}

export default function MatcherOverlay({
  prizePool,
  lastDonationAmount = 20,
  currentDonation = null,
  displayDuration = 2.5,
}: MatcherOverlayProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const popupGridRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const snakeRef = useRef<SVGPathElement>(null);
  const [dimensions, setDimensions] = useState({ width: 400, height: 64 });
  const waveIdRef = useRef(0);
  const activeWavesRef = useRef(0);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const initialPrizeRef = useRef(prizePool);
  const prevDonationIdRef = useRef<number | null>(null);
  const snakeAnimRef = useRef<Animation | null>(null);
  const [labelOffset, setLabelOffset] = useState({ x: 105, y: 41.5 });
  const [snakeIdle, setSnakeIdle] = useState(true);

  // Derive color tier from current donation amount
  const donationTier = useMemo(
    () => getDonationTier(currentDonation?.amount ?? lastDonationAmount ?? 0),
    [currentDonation?.amount, lastDonationAmount]
  );

  const alertH = 52;
  const alertW = 300;
  const trainLen = 80; // visible segment length while moving

  // Measure bar dimensions
  useEffect(() => {
    if (containerRef.current) {
      setDimensions({
        width: containerRef.current.offsetWidth,
        height: containerRef.current.offsetHeight,
      });
    }
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setDimensions({ width: entry.contentRect.width, height: entry.contentRect.height });
      }
    });
    if (containerRef.current) resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  // Measure label position relative to bar
  useEffect(() => {
    if (labelRef.current && containerRef.current) {
      const barRect = containerRef.current.getBoundingClientRect();
      const labelRect = labelRef.current.getBoundingClientRect();
      setLabelOffset({
        x: labelRect.left - barRect.left,
        y: labelRect.bottom - barRect.top + 3,
      });
    }
  }, [dimensions]);

  const spacing = 20;
  const cols = Math.ceil(dimensions.width / spacing);
  const rows = Math.ceil(dimensions.height / spacing);

  const dots = useMemo(() => {
    const d = [];
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        d.push({ id: `${i}-${j}`, x: i * spacing + 10, y: j * spacing + 10, colIndex: i });
      }
    }
    return d;
  }, [cols, rows]);

  const popupCols = 15;
  const popupRows = 3;
  const popupDots = useMemo(() => {
    const d = [];
    for (let i = 0; i < popupCols; i++) {
      for (let j = 0; j < popupRows; j++) {
        d.push({ id: `p-${i}-${j}`, x: i * spacing + 10, y: j * spacing + 6, colIndex: i });
      }
    }
    return d;
  }, []);

  // --- LOOP PATH ---
  // All coordinates relative to bar top-left. y<0 = above bar (alert zone).
  // The alert box is: left=alertLeft, right=barRight, top=-alertH, bottom=0
  //
  // Loop circuit (train travels this clockwise):
  //   1. Start: label position (labelOffset.x, labelOffset.y) — the "station"
  //   2. Right along bar to bar right edge
  //   3. Up the right side to alert top-right corner
  //   4. Left along alert top to alert top-left corner
  //   5. Down left side of alert to alert bottom-left (= bar top)
  //   6. Left along bar back to the station
  //
  // The "timer" segment is leg 4 (top of alert, left-to-right reversed = right-to-left).

  const barW = dimensions.width;
  const barRight = barW - 14;
  const alertRight = barRight;
  const alertLeft = alertRight - alertW + 20;
  const alertTop = -alertH;
  const alertBottom = 0;
  const stationX = labelOffset.x;
  const stationY = labelOffset.y;
  // The dollar amount starts at ~278px from bar left. Route the line
  // under it by dropping to near the bar bottom before crossing.
  const dodgeX = 265;     // x where line drops down (before dollar)
  const underY = 58;      // y near bar bottom (bar is 64px tall)
  // The loop path — NOT closed with Z so dash works predictably
  // Outbound: station → right to dodge point → down under dollar → right to bar edge → up to alert
  // Timer: left along alert top
  // Return: down alert left side → left along bar top → down to station
  const loopPath = [
    `M ${stationX} ${stationY}`,          // station
    `L ${dodgeX} ${stationY}`,            // leg 1a: right to dodge point
    `L ${dodgeX} ${underY}`,              // leg 1b: drop under the dollar
    `L ${barRight} ${underY}`,            // leg 1c: right along bar bottom to edge
    `L ${barRight} ${alertTop}`,           // leg 2: up right side to alert top
    `L ${alertLeft} ${alertTop}`,          // leg 3: left along alert top (timer leg)
    `L ${alertLeft} ${alertBottom}`,       // leg 4: down left side of alert
    `L ${stationX} ${alertBottom}`,        // leg 5: left along bar top back toward station
    `L ${stationX} ${stationY}`,           // leg 6: down to station
  ].join(" ");
  const [pathLength, setPathLength] = useState(0);
  useEffect(() => {
    if (snakeRef.current) {
      setPathLength(snakeRef.current.getTotalLength());
    }
  }, [loopPath]);
  const restLen = 48;
  // --- Segment lengths for timing ---
  const leg1a = dodgeX - stationX;
  const leg1b = underY - stationY;
  const leg1c = barRight - dodgeX;
  const leg2 = underY + alertH;  // underY to alertTop = underY - (-alertH)
  const leg3 = alertRight - alertLeft;  // timer
  const leg4 = alertH;           // alertTop to alertBottom
  const leg5 = alertLeft - stationX;
  const leg6 = stationY;         // alertBottom(0) to stationY

  // Distance from station to start of timer leg
  const distToTimer = leg1a + leg1b + leg1c + leg2;
  const distAfterTimer = leg4 + leg5 + leg6;

  // ---- Train animation (Web Animations API) ----
  // dasharray = `${vis} ${pathLength - vis}` — one visible segment, rest gap
  // dashoffset = -tailPos — positions tail at `tailPos` along path
  //
  // PHASES:
  //   1. Depart: train grows from restLen to trainLen while head races to timer start
  //   2. Timer: head traverses leg3, tail follows (constant trainLen) — this IS the drain
  //   3. Return: train continues around the loop back to station, shrinks to restLen at arrival

  useEffect(() => {
    const donationId = currentDonation?.id ?? null;
    if (donationId === prevDonationIdRef.current) return;
    prevDonationIdRef.current = donationId;

    if (snakeAnimRef.current) {
      snakeAnimRef.current.cancel();
      snakeAnimRef.current = null;
    }

    const el = snakeRef.current;
    if (!el || pathLength === 0) return;

    if (currentDonation) {
      setSnakeIdle(false);
      runLoop(el);
    } else {
      setSnakeIdle(true);
    }
  }, [currentDonation, pathLength]);

  const runLoop = useCallback((el: SVGPathElement) => {
    if (pathLength === 0) return;

    const departDur = 400;   // ms — station to timer start
    const timerDur = (displayDuration - 0.8) * 1000; // drain/timer duration
    const returnDur = 350;   // ms — timer end back to station
    const totalDur = departDur + timerDur + returnDur;


    // Helper: compute style for a frame given head position and visible length
    const frame = (head: number, vis: number): Keyframe => {
      const v = Math.max(0, vis);
      const tail = Math.max(0, head - v);
      return {
        strokeDasharray: `${v} ${pathLength - v}`,
        strokeDashoffset: `${-tail}`,
      };
    };

    const frames: Keyframe[] = [];

    // t=0: idle at station
    frames.push({ ...frame(restLen, restLen), offset: 0 });

    // t=departDur: head at timer start (distToTimer), vis grown to trainLen
    const t1 = departDur / totalDur;
    frames.push({ ...frame(distToTimer, trainLen), offset: t1 });

    // t=departDur+timerDur: head at timer end (distToTimer + leg3), vis still trainLen
    // Train has traversed the timer segment at constant speed — this is the drain visual
    const t2 = (departDur + timerDur) / totalDur;
    frames.push({ ...frame(distToTimer + leg3, trainLen), offset: t2 });

    // t=end: head completes the loop back to station (pathLength ≈ restLen on the loop),
    // vis shrinks back to restLen
    // head at pathLength = back at station
    frames.push({ ...frame(pathLength, restLen), offset: 1 });

    const anim = el.animate(frames, {
      duration: totalDur,
      easing: "linear",
      fill: "none",
    });

    snakeAnimRef.current = anim;
    anim.onfinish = () => {
      anim.cancel();
      setSnakeIdle(true);
      snakeAnimRef.current = null;
    };
  }, [pathLength, displayDuration, distToTimer, leg3, restLen, trainLen]);

  // Idle style
  const idleStyle: React.CSSProperties = pathLength > 0
    ? { strokeDasharray: `${restLen} ${pathLength - restLen}`, strokeDashoffset: "0" }
    : { strokeDasharray: "0 99999", strokeDashoffset: "0" };

  // Shockwave — quick right-to-left burst
  const fireWave = useCallback(
    (intensity: number, color: string) => {
      const grid = gridRef.current;
      if (!grid) return;
      const barDots = grid.querySelectorAll<HTMLDivElement>(".dot-particle");
      const pDots = popupGridRef.current?.querySelectorAll<HTMLDivElement>(".popup-dot") || [];
      if (barDots.length === 0) return;
      activeWavesRef.current++;
      if (resetTimerRef.current) { clearTimeout(resetTimerRef.current); resetTimerRef.current = null; }
      let kickX = -8, peakScale = 1.4, peakOpacity = 0.45;
      if (intensity > 50) { kickX = -16; peakScale = 2.2; peakOpacity = 0.7; }
      else if (intensity < 20) { kickX = -5; peakScale = 1.2; peakOpacity = 0.3; }
      const sweepMs = 400;
      const totalCols = Math.max(cols, popupCols);
      const perColDelay = totalCols > 0 ? sweepMs / totalCols : 10;
      const animateDots = (els: NodeListOf<HTMLDivElement> | HTMLDivElement[]) => {
        els.forEach((el) => {
          const col = parseInt(el.dataset.col || "0", 10);
          const delay = (totalCols - 1 - col) * perColDelay;
          el.animate(
            [
              { transform: "translate(0px, 0px) scale(1)", backgroundColor: "rgba(255, 255, 255, 0.1)", offset: 0 },
              { transform: `translate(${kickX}px, 0px) scale(${peakScale})`, backgroundColor: color, offset: 0.5 },
              { transform: "translate(0px, 0px) scale(1)", backgroundColor: "rgba(255, 255, 255, 0.1)", offset: 1 },
            ],
            { duration: sweepMs, delay, easing: "ease-in-out", fill: "forwards" }
          );
        });
      };
      animateDots(barDots);
      if (pDots.length > 0) animateDots(pDots as unknown as NodeListOf<HTMLDivElement>);
      // Cleanup tracking
      setTimeout(() => {
        activeWavesRef.current = Math.max(0, activeWavesRef.current - 1);
      }, sweepMs + sweepMs);
    },
    [cols, popupCols]
  );

  // Fire wave on prize pool change (donation received)
  useEffect(() => {
    if (prizePool !== initialPrizeRef.current) {
      fireWave(lastDonationAmount ?? 20, donationTier.rgbaParticle);
      initialPrizeRef.current = prizePool;
    }
  }, [prizePool, lastDonationAmount, fireWave]);

  return (
    <div className="relative flex flex-col items-end">
      {/* Donation Alert */}
      <AnimatePresence mode="wait">
        {currentDonation && (
          <motion.div
            key={currentDonation.id}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: alertH, opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="overflow-hidden mb-0 w-full flex justify-end"
          >
            <div className="relative mr-2" style={{ width: alertW }}>
              <div className="relative bg-black/90 border border-white/10 border-b-0 rounded-t-lg px-4 py-3 overflow-hidden h-full">
                <div className="flex justify-between items-center relative z-10 gap-4">
                  <h3 className="font-display font-bold text-lg text-white leading-none truncate">
                    {currentDonation.user}
                  </h3>
                  <span className="text-2xl font-number font-bold shrink-0" style={{ color: donationTier.hex, filter: `drop-shadow(0 0 8px ${donationTier.rgba})` }}>
                    +${currentDonation.amount}
                  </span>
                </div>

                <div ref={popupGridRef} className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
                  {popupDots.map((dot) => (
                    <div
                      key={dot.id}
                      data-col={dot.colIndex}
                      style={{
                        position: "absolute", left: dot.x, top: dot.y,
                        width: 4, height: 4, borderRadius: "50%",
                        backgroundColor: "rgba(255, 255, 255, 0.1)",
                        willChange: "transform, background-color",
                      }}
                      className="popup-dot"
                    />
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Bar */}
      <div className="relative flex items-center w-full justify-end">
        <div className="absolute -inset-1 bg-primary/20 blur-md rounded-full opacity-50 animate-pulse"></div>

        <div
          ref={containerRef}
          className="relative flex items-stretch h-16 bg-black/90 border-t-2 border-primary/20 shadow-2xl rounded-bl-3xl overflow-visible"
        >
          {/* SVG snake line — bar-relative, overflows upward into alert zone */}
          <svg
            className="absolute pointer-events-none z-50"
            style={{ left: 0, top: 0, width: barW, height: dimensions.height, overflow: "visible" }}
          >
            <path
              ref={snakeRef}
              d={loopPath}
              fill="none"
              stroke={donationTier.hex}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={snakeIdle ? idleStyle : undefined}
            />
          </svg>

          {/* Helmet */}
          <div className="relative z-20 flex items-center justify-center px-5 bg-gradient-to-r from-neutral-900 to-black border-r border-white/10 rounded-bl-3xl">
            <div className="relative w-10 h-10">
              <img src={helmetImage} alt="Spartan Helmet" className="w-full h-full object-contain drop-shadow-[0_0_10px_rgba(239,58,66,0.5)]" />
            </div>
          </div>

          {/* Content */}
          <div className="relative z-10 flex flex-1 items-center px-6 min-w-[300px] justify-between bg-gradient-to-r from-black via-neutral-900 to-black">
            <div className="flex flex-col justify-center mr-8 pointer-events-none z-20">
              <span
                ref={labelRef}
                className="text-[10px] font-display font-bold uppercase tracking-[0.2em] text-neutral-400 mb-0.5"
              >
                Current Prize Pool
              </span>
              <div className="h-0.5 w-12 bg-transparent" />
            </div>

            <div className="flex items-center relative z-20">
              <div className="text-4xl font-number font-bold text-white drop-shadow-md">
                <SlotCounter value={prizePool} />
              </div>
              <span className="ml-1 text-xs font-bold text-primary align-top mb-4">.00</span>
            </div>

            <div ref={gridRef} className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
              {dots.map((dot) => (
                <div
                  key={dot.id}
                  data-col={dot.colIndex}
                  style={{
                    position: "absolute", left: dot.x, top: dot.y,
                    width: 4, height: 4, borderRadius: "50%",
                    backgroundColor: "rgba(255, 255, 255, 0.1)",
                    willChange: "transform, background-color",
                  }}
                  className="dot-particle"
                />
              ))}
            </div>
          </div>

          <div className="w-4 bg-primary skew-x-[-12deg] origin-bottom translate-x-2 h-full absolute right-0 top-0 border-l border-white/20 z-20"></div>
        </div>
      </div>
    </div>
  );
}
