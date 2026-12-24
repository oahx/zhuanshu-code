import { Suspense, lazy } from "react";
import type { TemplateId, WorkConfig } from "../../shared/types";

const ChristmasEveTemplate = lazy(() =>
  import("./ChristmasEveTemplate").then((m) => ({
    default: m.ChristmasEveTemplate,
  }))
);
const SnowGlobeTemplate = lazy(() =>
  import("./SnowGlobeTemplate").then((m) => ({
    default: m.SnowGlobeTemplate,
  }))
);
const IceTreeTemplate = lazy(() =>
  import("./IceTreeTemplate").then((m) => ({ default: m.IceTreeTemplate }))
);
const CakeLetterTemplate = lazy(() =>
  import("./CakeLetterTemplate").then((m) => ({ default: m.CakeLetterTemplate }))
);
const HeartPopupsTemplate = lazy(() =>
  import("./HeartPopupsTemplate").then((m) => ({
    default: m.HeartPopupsTemplate,
  }))
);
const FireworksTemplate = lazy(() =>
  import("./FireworksTemplate").then((m) => ({ default: m.FireworksTemplate }))
);
const Heart3DTemplate = lazy(() =>
  import("./Heart3DTemplate").then((m) => ({ default: m.Heart3DTemplate }))
);
const PopupsTemplate = lazy(() =>
  import("./PopupsTemplate").then((m) => ({ default: m.PopupsTemplate }))
);
const RunawayTemplate = lazy(() =>
  import("./RunawayTemplate").then((m) => ({ default: m.RunawayTemplate }))
);
const EnvelopeTemplate = lazy(() =>
  import("./EnvelopeTemplate").then((m) => ({ default: m.EnvelopeTemplate }))
);
const Cake3DTemplate = lazy(() =>
  import("./Cake3DTemplate").then((m) => ({ default: m.Cake3DTemplate }))
);
const MilkTeaTemplate = lazy(() =>
  import("./MilkTeaTemplate").then((m) => ({ default: m.MilkTeaTemplate }))
);
const CountdownTemplate = lazy(() =>
  import("./CountdownTemplate").then((m) => ({ default: m.CountdownTemplate }))
);
const TextRainTemplate = lazy(() =>
  import("./TextRainTemplate").then((m) => ({ default: m.TextRainTemplate }))
);
const TypewriterTemplate = lazy(() =>
  import("./TypewriterTemplate").then((m) => ({ default: m.TypewriterTemplate }))
);
const MysteryBoxTemplate = lazy(() =>
  import("./MysteryBoxTemplate").then((m) => ({ default: m.MysteryBoxTemplate }))
);
const CarouselTemplate = lazy(() =>
  import("./CarouselTemplate").then((m) => ({ default: m.CarouselTemplate }))
);

interface Props {
  templateId: TemplateId;
  config: WorkConfig;
  preview?: boolean;
  onRequestMusicStart?: () => void;
  replayToken?: number;
}

function TemplateFallback() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[#05070D]">
      <div className="h-10 w-10 animate-pulse rounded-full bg-[#e8c987]/25" />
    </div>
  );
}

export function TemplateRenderer({
  templateId,
  config,
  preview = false,
  onRequestMusicStart,
  replayToken = 0,
}: Props) {
  const renderInner = () => {
    switch (templateId) {
      case "christmaseve":
        return (
          <ChristmasEveTemplate
            config={config}
            preview={preview}
            onRequestMusicStart={onRequestMusicStart}
            replayToken={replayToken}
          />
        );
      case "snowglobe":
        return (
          <SnowGlobeTemplate
            config={config}
            preview={preview}
            onRequestMusicStart={onRequestMusicStart}
            replayToken={replayToken}
          />
        );
      case "icetree":
        return (
          <IceTreeTemplate
            config={config}
            preview={preview}
            onRequestMusicStart={onRequestMusicStart}
            replayToken={replayToken}
          />
        );
      case "cakeletter":
        return (
          <CakeLetterTemplate
            config={config}
            preview={preview}
            onRequestMusicStart={onRequestMusicStart}
            replayToken={replayToken}
          />
        );
      case "heartpopups":
        return (
          <HeartPopupsTemplate
            config={config}
            preview={preview}
            onRequestMusicStart={onRequestMusicStart}
            replayToken={replayToken}
          />
        );
      case "fireworks":
        return <FireworksTemplate config={config} preview={preview} />;
      case "heart3d":
        return (
          <Heart3DTemplate
            config={config}
            preview={preview}
            onRequestMusicStart={onRequestMusicStart}
            replayToken={replayToken}
          />
        );
      case "popups":
        return <PopupsTemplate config={config} preview={preview} />;
      case "runaway":
        return <RunawayTemplate config={config} preview={preview} />;
      case "envelope":
        return <EnvelopeTemplate config={config} preview={preview} />;
      case "cake3d":
        return <Cake3DTemplate config={config} preview={preview} />;
      case "milktea":
        return <MilkTeaTemplate config={config} preview={preview} />;
      case "countdown":
        return (
          <CountdownTemplate
            config={config}
            preview={preview}
            onRequestMusicStart={onRequestMusicStart}
            replayToken={replayToken}
          />
        );
      case "textrain":
        return <TextRainTemplate config={config} preview={preview} />;
      case "typewriter":
        return <TypewriterTemplate config={config} preview={preview} />;
      case "mysterybox":
        return <MysteryBoxTemplate config={config} preview={preview} />;
      case "carousel":
        return <CarouselTemplate config={config} preview={preview} />;
      default:
        return (
          <ChristmasEveTemplate
            config={config}
            preview={preview}
            onRequestMusicStart={onRequestMusicStart}
            replayToken={replayToken}
          />
        );
    }
  };

  return <Suspense fallback={<TemplateFallback />}>{renderInner()}</Suspense>;
}
