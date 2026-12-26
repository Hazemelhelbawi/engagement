import { eventConfig } from "@/config/event";

type CoupleNameProps = {
  name: string;
};

export function CoupleName({ name }: CoupleNameProps) {
  const text = name.trim();
  if (!text) return null;
  return <span className="couple-name">{text}</span>;
}

type CoupleNamesTitleProps = {
  className?: string;
  layout?: "inline" | "stack";
};

export function CoupleNamesTitle({ className = "", layout = "stack" }: CoupleNamesTitleProps) {
  const layoutClass = layout === "inline" ? "couple-names-title--inline" : "couple-names-title--stack";
  return (
    <span className={`couple-names-title ${layoutClass}${className ? ` ${className}` : ""}`}>
      <CoupleName name={eventConfig.couple.first} />
      <span className="couple-amp" aria-hidden="true">
        &amp;
      </span>
      <CoupleName name={eventConfig.couple.second} />
    </span>
  );
}