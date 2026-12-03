import type { ReactNode } from 'react';

export const AuthLayout = ({ children }: { children: ReactNode }) => {
  return (
    <div className="bg-[#F8FAFC] text-[#0F172A] min-h-screen flex items-center justify-center p-4">
      {children}
    </div>
  );
};
