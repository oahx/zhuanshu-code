import type { TemplateId, WorkConfig } from "../../shared/types";
import { FireworksTemplate } from "./FireworksTemplate";
import { Heart3DTemplate } from "./Heart3DTemplate";
import { PopupsTemplate } from "./PopupsTemplate";
import { RunawayTemplate } from "./RunawayTemplate";
import { EnvelopeTemplate } from "./EnvelopeTemplate";

interface Props {
  templateId: TemplateId;
  config: WorkConfig;
  preview?: boolean;
}

export function TemplateRenderer({ templateId, config, preview = false }: Props) {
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
    default:
      return <FireworksTemplate config={config} preview={preview} />;
  }
}
