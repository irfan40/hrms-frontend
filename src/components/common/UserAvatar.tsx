import React, { useState } from 'react';

interface UserAvatarProps {
  name?: string;
  /** A real photo for this person, when the record has one. */
  src?: string;
  className?: string;
}

const initialsOf = (name?: string) =>
  (name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('') || '?';

/** A person's own photo when there is one, otherwise their initials. Never a stock photo. */
export const UserAvatar: React.FC<UserAvatarProps> = ({ name, src, className = 'w-9 h-9' }) => {
  const [failed, setFailed] = useState(false);
  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name || ''}
        onError={() => setFailed(true)}
        className={`${className} rounded-full object-cover shrink-0`}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`${className} rounded-full bg-teal-100 text-[#004848] font-medium text-xs flex items-center justify-center select-none shrink-0`}
    >
      {initialsOf(name)}
    </span>
  );
};

export default UserAvatar;
