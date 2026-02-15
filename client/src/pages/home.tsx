import { useState, useEffect, useRef } from "react";
import { Trophy } from "lucide-react";
import MatcherOverlay from "@/components/overlay/matcher-overlay";
import { Button } from "@/components/ui/button";

// Mock data simulation
const MOCK_DONATIONS = [
  { user: "TetrisGod99", amount: 5 },
  { user: "BlockDropper", amount: 15 },
  { user: "LineClearer", amount: 30 },
  { user: "T-SpinMaster", amount: 75 },
  { user: "ComboKing", amount: 150 },
  { user: "PerfectClear", amount: 300 },
  { user: "GrandMaster", amount: 750 },
  { user: "WorldChamp", amount: 2500 },
  { user: "UltraWhale", amount: 7500 },
  { user: "LegendaryOne", amount: 25000 },
];

export default function Home() {
  const [prizePool, setPrizePool] = useState(1600);
  const [currentDonation, setCurrentDonation] = useState<{id: number, user: string, amount: number} | null>(null);
  const [donationQueue, setDonationQueue] = useState<{id: number, user: string, amount: number}[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const donationIdRef = useRef(0);
  
  const simulateDonation = () => {
    const randomDonation = MOCK_DONATIONS[Math.floor(Math.random() * MOCK_DONATIONS.length)];
    
    donationIdRef.current++;
    setDonationQueue(prev => [...prev, { ...randomDonation, id: donationIdRef.current }]);
  };

  // Queue Processing Loop
  useEffect(() => {
    if (isProcessing || donationQueue.length === 0) return;

    const processNext = async () => {
      setIsProcessing(true);
      const nextDonation = donationQueue[0];

      // 1. Show alert
      setCurrentDonation(nextDonation);
      
      // 2. Update Prize Pool (slightly delayed for visual sync)
      setTimeout(() => {
        setPrizePool(prev => prev + nextDonation.amount);
      }, 300);

      // 3. Wait for display duration before dismissing
      await new Promise(resolve => setTimeout(resolve, 2500));

      // 4. Cleanup and trigger next
      setCurrentDonation(null);
      setDonationQueue(prev => prev.slice(1));
      setIsProcessing(false);
    };

    processNext();
  }, [donationQueue, isProcessing]);

  return (
    <div className="relative w-full h-screen overflow-hidden bg-neutral-900">
      {/* Background - Simulating a Stream Feed */}
      <div className="absolute inset-0 z-0 opacity-40 pointer-events-none">
        <img 
          src="/attached_assets/image_1771050567987.png" 
          alt="Stream Background" 
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(18,18,18,0)_2px,transparent_2px),linear-gradient(90deg,rgba(18,18,18,0)_2px,transparent_2px)] bg-[size:40px_40px] [background-position:center] opacity-20"></div>
      </div>

      {/* Control Panel */}
      <div className="absolute top-8 left-8 z-50 bg-black/80 backdrop-blur-md p-6 border border-white/10 rounded-lg max-w-sm">
        <h1 className="text-2xl font-display font-bold uppercase tracking-wider text-white mb-2">
          Overlay <span className="text-primary">Controls</span>
        </h1>
        <p className="text-sm text-neutral-400 mb-6">
          Click the button below to simulate a live donation event.
        </p>
        
        <Button 
          onClick={simulateDonation}
          size="lg"
          className="w-full bg-primary hover:bg-primary/90 text-white font-bold tracking-widest uppercase rounded-none clip-path-slant"
        >
          <Trophy className="mr-2 h-5 w-5" />
          Simulate Donation
        </Button>
      </div>

      {/* OVERLAY LAYERS */}
      <div className="absolute inset-0 z-10 pointer-events-none p-8 flex flex-col justify-end">
        <div className="flex flex-col items-end">
          <MatcherOverlay
            prizePool={prizePool}
            lastDonationAmount={currentDonation?.amount}
            currentDonation={currentDonation}
            displayDuration={2.5}
          />
        </div>
      </div>
    </div>
  );
}
