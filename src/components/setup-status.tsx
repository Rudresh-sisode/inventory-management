"use client";

import { Button } from "~/components/ui/button";
import { useAppDispatch, useAppSelector } from "~/lib/hooks";
import { setReady } from "~/lib/store";

export function SetupStatus() {
  const dispatch = useAppDispatch();
  const isReady = useAppSelector((state) => state.setup.isReady);

  return (
    <div className="bg-card text-card-foreground flex items-center gap-3 rounded-xl border p-4">
      <p className="text-sm">
        Redux Toolkit state:{" "}
        <span className="font-semibold">{isReady ? "Ready" : "Not Ready"}</span>
      </p>
      <Button
        size="sm"
        variant="outline"
        onClick={() => dispatch(setReady(!isReady))}
      >
        Toggle
      </Button>
    </div>
  );
}
