import { UserRound } from "lucide-react";
import { Photo } from "./ui";

export default function Avatar({ user, className = "size-11" }) {
  return user.avatar ? (
    <Photo src={user.avatar} alt="" className={`rounded-full object-cover ${className}`} />
  ) : (
    <span className={`grid place-items-center rounded-full bg-sun text-ink ${className}`}><UserRound className="size-1/2" /></span>
  );
}
