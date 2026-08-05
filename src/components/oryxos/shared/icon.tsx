"use client";

import * as React from "react";
import * as Icons from "lucide-react";

export function Icon({
  name,
  className,
  size,
  ...props
}: {
  name: string;
  className?: string;
  size?: number;
} & React.SVGProps<SVGSVGElement>) {
  const Comp = (Icons as any)[name] as React.ComponentType<any> | undefined;
  if (!Comp) return null;
  return <Comp className={className} size={size} {...(props as any)} />;
}
