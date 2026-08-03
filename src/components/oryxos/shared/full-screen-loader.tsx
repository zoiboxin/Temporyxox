"use client";

export function FullScreenLoader() {
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <div className="relative h-12 w-12">
          <div className="absolute inset-0 rounded-[4px] bg-primary/20 animate-ping" />
          <div className="absolute inset-0 flex items-center justify-center rounded-[4px] bg-primary text-primary-foreground font-black text-lg shadow-lg">
            O
          </div>
        </div>
        <div className="text-sm font-medium text-muted-foreground">
          Loading OryxOS…
        </div>
        <div className="h-1 w-32 overflow-hidden rounded-[4px] bg-muted">
          <div className="h-full w-1/2 animate-[loading_1.2s_ease-in-out_infinite] bg-primary" />
        </div>
      </div>
      <style>{`
        @keyframes loading {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(200%); }
        }
      `}</style>
    </div>
  );
}
