import React from "react";
import { Composition } from "remotion";
import { FistikShort, VIDEO_FRAMES } from "./videos/fistik/FistikShort";

const FPS = 30;
const W = 1920;
const H = 1080;

export const Root: React.FC = () => {
  return (
    <>
      {[1, 2, 3, 4, 5, 6].map((v) => (
        <Composition
          key={v}
          id={`FistikP1V${v}`}
          component={FistikShort}
          durationInFrames={VIDEO_FRAMES}
          fps={FPS}
          width={W}
          height={H}
          defaultProps={{ vid: v }}
        />
      ))}
    </>
  );
};

