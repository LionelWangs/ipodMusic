import type { SkinDefinition } from "../../skins/types";

interface SkinAtmosphereProps {
  skin: SkinDefinition;
}

export function SkinAtmosphere({ skin }: SkinAtmosphereProps) {
  return (
    <div
      className={`skin-atmosphere skin-atmosphere--${skin.id}`}
      aria-hidden="true"
    >
      <span className="skin-atmosphere__sweep" />
      <span className="skin-atmosphere__edge" />
      {skin.id === "clear" ? (
        <span className="skin-atmosphere__chassis" />
      ) : null}
    </div>
  );
}

