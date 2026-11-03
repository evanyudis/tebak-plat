import { Composition } from "remotion";
import "./fonts";
import { Story } from "./Story";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="TebakPlatStory"
      component={Story}
      durationInFrames={450}
      fps={30}
      width={1080}
      height={1920}
    />
  );
};
