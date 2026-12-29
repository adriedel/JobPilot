import ChevronDownIcon from "../../assets/icons/chevron-down.svg?react";
import "./Missionen.css";

/** Natives Auswahlfeld mit Pfeil (App.css entfernt den vom Browser). */
function MissionSelect({ children, ...props }) {
  return (
    <span className="mission-select">
      <select {...props}>{children}</select>
      <ChevronDownIcon className="mission-select-chevron" aria-hidden="true" />
    </span>
  );
}

export default MissionSelect;
