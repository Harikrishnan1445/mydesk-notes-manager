import { useEffect, useState } from "react";
import { initials } from "../utils";

export default function Avatar({ user, size = 28 }) {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [user?.avatar_url]);

  const style = { width: size, height: size, fontSize: Math.max(10, size * 0.38) };
  if (user?.avatar_url && !broken) {
    return (
      <img className="avatar" style={style} src={user.avatar_url} alt={user.full_name}
        onError={() => setBroken(true)} />
    );
  }
  return (
    <span className="avatar avatar-initials" style={style}>
      {initials(user?.full_name)}
    </span>
  );
}
