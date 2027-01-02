"use client";

import { BellIcon, BellOffIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { playChime } from "@/lib/chime";

interface NewOrderAlertProps {
  // Orders waiting in "Novos pedidos" (the page refreshes every 10 s).
  newOrderIds: number[];
}

// Rings and shows a toast when an order arrives, so the kitchen notices it
// even with the tablet on the counter. Browsers only allow sound after a
// click, hence the button.
const NewOrderAlert = ({ newOrderIds }: NewOrderAlertProps) => {
  const seen = useRef<Set<number> | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const [soundOn, setSoundOn] = useState(false);

  const key = newOrderIds.join(",");
  useEffect(() => {
    const current = key ? key.split(",").map(Number) : [];
    // First render: what's already on the board isn't new.
    if (!seen.current) {
      seen.current = new Set(current);
      return;
    }
    const arrived = current.filter((id) => !seen.current!.has(id));
    current.forEach((id) => seen.current!.add(id));
    if (arrived.length === 0) return;
    toast.success(
      arrived.length === 1
        ? `Pedido novo: #${arrived[0]}`
        : `${arrived.length} pedidos novos`,
      { duration: 10_000 },
    );
    if (audio.current) playChime(audio.current, [660, 880, 1320]);
  }, [key]);

  useEffect(() => () => void audio.current?.close(), []);

  const toggleSound = () => {
    if (soundOn) {
      audio.current?.close();
      audio.current = null;
      setSoundOn(false);
      return;
    }
    audio.current = new AudioContext();
    playChime(audio.current, [660, 880, 1320]);
    setSoundOn(true);
  };

  return (
    <Button
      type="button"
      variant={soundOn ? "secondary" : "default"}
      className="self-start rounded-full"
      onClick={toggleSound}
    >
      {soundOn ? <BellIcon /> : <BellOffIcon />}
      {soundOn ? "Som de pedido novo ligado" : "Ligar som de pedido novo"}
    </Button>
  );
};

export default NewOrderAlert;
