"use client";

import dynamic from "next/dynamic";
import type { RobotSceneProps } from "./RobotScene";

const RobotScene = dynamic(() => import("./RobotScene"), {
  ssr: false,
  loading: () => null,
});

export default function RobotCanvasDynamic(props: RobotSceneProps) {
  return <RobotScene {...props} />;
}
