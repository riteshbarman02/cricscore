import Link from "next/link";
import { AvatarPlaceholder } from "@/components/ui/avatar";

type PerformerCardProps = {
  href: string;
  name: string;
  photoUrl: string | null;
  title: string;
  badge: string | null;
  value: string;
  unit: string;
};

/** A photo card in the style of the reference's "Top stories": the player's picture with the stat laid over it. */
export function PerformerCard({ href, name, photoUrl, title, badge, value, unit }: PerformerCardProps) {
  return (
    <Link href={href} className="group relative block h-60 w-44 flex-none snap-start overflow-hidden rounded-[28px] ring-1 ring-white/20 sm:w-48">
      {photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- remote photo from storage, already shrunk before upload
        <img src={photoUrl} alt="" loading="lazy" className="absolute inset-0 size-full object-cover transition duration-500 group-hover:scale-105" />
      ) : (
        <AvatarPlaceholder className="absolute inset-0 size-full scale-125" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-[#030f08] via-[#030f08]/35 to-transparent" />
      {badge ? (
        <span className="glass-bar absolute left-3 top-3 rounded-full px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-wide text-amber">{badge}</span>
      ) : null}
      <div className="absolute inset-x-0 bottom-0 p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-muted">{title}</p>
        <p className="truncate text-lg font-bold leading-tight">{name}</p>
        <p className="mt-0.5 text-3xl font-extrabold leading-none tabular-nums">
          {value} <span className="text-sm font-medium text-muted">{unit}</span>
        </p>
      </div>
    </Link>
  );
}
