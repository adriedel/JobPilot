import { useTranslation } from "react-i18next";
import PlaneIcon from "../../assets/icons/paperplane-applied.svg?react";
import { FLUG_STATIONEN } from "../../utils/missionen";

/** Stationen der Mission; der Flieger steht auf der weitesten erreichten. */
function Flugbahn({ station }) {
  const { t } = useTranslation();

  return (
    <div
      className="flugbahn"
      style={{ "--flug": station / (FLUG_STATIONEN.length - 1) }}
    >
      <div className="flugbahn-strecke" aria-hidden="true">
        <div className="flugbahn-geflogen" />
        <PlaneIcon className="flugbahn-flieger" />
      </div>
      <ol className="flugbahn-stationen" aria-label={t("missionen.flightPath")}>
        {FLUG_STATIONEN.map((name, index) => (
          <li
            key={name}
            className={index <= station ? "erreicht" : ""}
            aria-current={index === station ? "step" : undefined}
          >
            {t(`missionen.stations.${name}`)}
          </li>
        ))}
      </ol>
    </div>
  );
}

export default Flugbahn;
