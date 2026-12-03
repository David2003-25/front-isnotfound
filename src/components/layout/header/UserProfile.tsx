import { User } from 'lucide-react';

interface UserProfileProps {
  name?: string;
  surname?: string;
  avatarUrl?: string;
}

export const UserProfile = ({
  name = 'Usuario',
  surname,
  avatarUrl,
}: UserProfileProps) => {
  return (
    <div className="flex items-center gap-2">
      <div className="w-8 h-8 rounded-full bg-surface-container-high border border-outline-variant/30 flex items-center justify-center overflow-hidden">
        {avatarUrl ? (
          <img src={avatarUrl} alt={name} className="w-full h-full object-cover" />
        ) : (
          <User className="w-4 h-4 text-on-surface-variant" strokeWidth={1.75} />
        )}
      </div>
      <div className="hidden lg:flex flex-col text-left">
        <span className="text-[12px] font-medium text-on-surface leading-tight select-none">
          {name.trim().split(/\s+/)[0] || 'Usuario'}
        </span>
        {surname?.trim() && (
          <span className="text-[11px] text-on-surface-variant leading-tight select-none">
            {surname.trim().split(/\s+/)[0]}
          </span>
        )}
      </div>
    </div>
  );
};
