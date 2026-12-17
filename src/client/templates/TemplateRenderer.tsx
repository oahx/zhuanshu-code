import { Suspense, lazy } from "react";
import type { TemplateId, WorkConfig } from "../../shared/types";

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
}

function TemplateFallback() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[#0B0C10]">
      <div className="h-10 w-10 animate-pulse rounded-full bg-rose-500/25" />
    </div>
  );
}

export function TemplateRenderer({ templateId, config, preview = false }: Props) {
  const renderInner = () => {
    switch (templateId) {
      case "fireworks":
        return <FireworksTemplate config={config} preview={preview} />;
      case "heart3d":
        return <Heart3DTemplate config={config} preview={preview} />;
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
        return <CountdownTemplate config={config} preview={preview} />;
      case "textrain":
        return <TextRainTemplate config={config} preview={preview} />;
      case "typewriter":
        return <TypewriterTemplate config={config} preview={preview} />;
      case "mysterybox":
        return <MysteryBoxTemplate config={config} preview={preview} />;
      case "carousel":
        return <CarouselTemplate config={config} preview={preview} />;
      default:
        return <FireworksTemplate config={config} preview={preview} />;
    }
  };

  return <Suspense fallback={<TemplateFallback />}>{renderInner()}</Suspense>;
}
