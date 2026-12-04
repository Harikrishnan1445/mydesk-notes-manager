import { initials } from "../utils";

export default function Avatar({ user, size = 28 }) {
  const style = { width: size, height: size, fontSize: Math.max(10, size * 0.38) };
  if (user?.avatar_url) {
    return <img className="avatar" style={style} src={user.avatar_url} alt={user.full_name} />;
  }
  return (
    <span className="avatar avatar-initials" style={style}>
      {initials(user?.full_name)}
    </span>
  );
}
