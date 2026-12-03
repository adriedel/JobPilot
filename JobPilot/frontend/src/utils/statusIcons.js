import { STATUS } from "./constants";
import InPlanungIcon from "../assets/icons/plan.svg?react";
import BeworbenIcon from "../assets/icons/paperplane-applied.svg?react";
import StufeWeiterIcon from "../assets/icons/arrow-step-further.svg?react";
import AngenommenIcon from "../assets/icons/check-circle-accepted.svg?react";
import AbgelehntIcon from "../assets/icons/cross-circle-denied.svg?react";
import KeineAntwortIcon from "../assets/icons/clock-no-answer.svg?react";
import UnklarIcon from "../assets/icons/questionmark.svg?react";

/** Icon-Komponente je Status – eine Stelle für Karte, Modal, Suche und Panel. */
export const STATUS_ICON_COMPONENTS = {
  [STATUS.IN_PLANUNG]: InPlanungIcon,
  [STATUS.BEWORBEN]: BeworbenIcon,
  [STATUS.STUFE_WEITER]: StufeWeiterIcon,
  [STATUS.ANGENOMMEN]: AngenommenIcon,
  [STATUS.ABGELEHNT]: AbgelehntIcon,
  [STATUS.KEINE_ANTWORT]: KeineAntwortIcon,
  [STATUS.UNKLAR]: UnklarIcon,
};
